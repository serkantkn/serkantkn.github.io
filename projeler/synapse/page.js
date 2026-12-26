/* Synapse: the two shores and what crosses between them. The hero's stage is in stage.js. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var RED = ISO.REDUCED, L = ST.L, D = null, isTr = function () { return document.documentElement.dataset.lang === "tr"; };
  var later = function (f, ms) { return setTimeout(f, RED ? 0 : ms); };

  function words() {
    var i = isTr() ? 0 : 1, put = function (at, name) { $$("[data-" + at + "]").forEach(function (e) { e.setAttribute(name, e.getAttribute("data-" + at).split("|")[i]); }); };
    put("ph", "placeholder"); put("label", "aria-label"); put("alt", "alt");
  }
  function clock() { var d = new Date(), s = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); $$(".kclk, .ck1 b").forEach(function (e) { if (!e.closest(".stage")) e.textContent = s; }); }

  /* ---------- the coastline ----------
     Reads where the water has to be (.wtr, and on narrow screens the blocks that park it at one edge) and walks both
     coasts down the page in steps of the grid, so the channel wanders from place to place.
     data-tl, data-tr: words stand on that side, the coast keeps off them. data-r: tiles the water runs on under what stands there.
     data-always: a block that parks the water on wide screens too. data-level: the channel comes to this place level, on any screen. */
  var RIGHT = { strait: ["#0F3D5C", "#0B2E46", "#124A6E", "#0D3853", "#092A40", "rgba(255,255,255,.03)"], windows: ["#83A03F", "#5F7A33", "#A9C867", "#83A03F", "#5F7A33", "rgba(35,75,20,.055)"] };
  function inside(p, x, y) { for (var i = 0, j = p.length - 1, c = false; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
  // where a coast turns back on its own line it would leave a loose slab of cliff in the water
  function clean(p) {
    var o = []; p.forEach(function (c) {
      o.push(c);
      while (o.length > 2) { var q = o[o.length - 3], b = o[o.length - 2], e = o[o.length - 1], ux = b[0] - q[0], uy = b[1] - q[1], vx = e[0] - b[0], vy = e[1] - b[1]; if (Math.abs(ux * vy - uy * vx) < .5 && ux * vx + uy * vy <= 0) o.splice(o.length - 2, 1); else break; }
    });
    return o;
  }
  function shores(strait) {
    var svg = $(".shores", strait), B = strait.getBoundingClientRect(), W = Math.round(B.width), H = Math.round(B.height), small = innerWidth <= 1080;
    var T = innerWidth <= 760 ? 16 : small ? 26 : 34, D = T * .7, seed = 90210, z = [], co = RIGHT[strait.id], id = strait.id;
    function rnd() { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }
    var lanes = [];
    $$(".wtr canvas", strait).forEach(function (c) { var r = c.getBoundingClientRect(); if (r.width) (c._bands || []).forEach(function (b) { lanes.push([r.top - B.top + b[0], r.top - B.top + b[1]]); }); });
    $$(small ? ".wtr:not(.free), [data-park]" : ".wtr, [data-always]", strait).forEach(function (e) {
      var q = e.getBoundingClientRect(), park = e.dataset.park, a = q.top - B.top, b = q.bottom - B.top; if (!q.width) return;
      if (park) z.push({ a: a, b: b + T * 1.5, l: park === "r" ? W - T * 1.3 : -T * 4, r: park === "r" ? W + T * 4 : T * (small ? 1.3 : -1.2), park: park, tr: !small && park === "l" });
      else z.push({ a: a, b: b, l: q.left - B.left, r: q.right - B.left + (small ? 0 : (+e.dataset.r || 0) * T), tl: "tl" in e.dataset, tr: "tr" in e.dataset, level: "level" in e.dataset });
    });
    // every line of words, a little wider than it is: no coast may run through one
    var boxes = [], rg = document.createRange();
    $$(".wd h2, .wd h3, .wd p, .fold b", strait).forEach(function (e) { rg.selectNodeContents(e); Array.prototype.forEach.call(rg.getClientRects(), function (q) { if (q.width > 2) boxes.push([q.left - B.left - 8, q.top - B.top, q.right - B.left + 8, q.bottom - B.top]); }); });
    z.sort(function (p, q) { return p.a - q.a; });
    if (!z.length) return;
    // zigzag from x0 to x1 (left to right), ending on the grid
    function rim(x1, n, y, back) {
      var p = [[x1, y]], lv = 0, x = x1, dir = 1;
      while (n > 0) { var k = Math.min(n, 1 + Math.floor(rnd() * 3)); if (lv + dir * k > 3 || lv + dir * k < -3) { dir = -dir; k = Math.min(n, Math.max(1, Math.min(k, 3))); } lv += dir * k; x += back * k * T; n -= k; p.push([x, y - lv * T / 2]); dir = -dir; }
      return p;
    }
    function coast(side, y1) {
      var left = side === "l", x = z[0][side] + (left ? T : -T), y = Math.max(T * 1.5 + 4, z[0].a - (innerWidth <= 760 ? 60 : 110)), dir = left ? 1 : -1, p = [[x, y]], guard = 0, streak = 0, reach, cur = -1, k, i, n;
      while (y < y1 && guard++ < 900) {
        i = Math.max(0, cur); while (i + 1 < z.length && z[i + 1].a <= y) i++;
        var goal = z[i][side], jump = 0, to = z[i]; n = z[i + 1]; reach = Math.max(1.2, Math.min(4.4, (z[i].r - z[i].l) / T * .29));
        // narrow screens: where the text ends the channel turns and runs across the page, level, between the two shores
        if (n && (small || n.level) && Math.abs(n[side] - goal) > T * 5) {
          var east = n[side] > goal; jump = (Math.min(z[i].b, n.a) + n.a) / 2 + ((east !== left) ? -1 : 1) * T * 1.75;
          if (y >= jump - T * .6) {
            var to2 = n[side] + (left ? -T * .8 : T * .8), sg = east ? 1 : -1, lv = 0, up = 1; k = Math.max(1, Math.round(Math.abs(to2 - x) / T));
            while (k > 0) { var st = Math.min(k, 1 + Math.floor(rnd() * 3)); if (Math.abs(lv + up * st) > 2) { up = -up; if (Math.abs(lv + up * st) > 2) st = 1; } if (n.park && y + up * st * T / 2 > n.a - T * .8) { up = -1; st = 1; } lv += up * st; x += sg * st * T; y += up * st * T / 2; k -= st; p.push([x, y]); up = -up; }
            cur = i + 1; dir = left ? 1 : -1; streak = 0; continue;
          }
        } else if (n) { // words waiting ahead on this side: be out of their way before they begin
          var off = (left ? n.tl : n.tr) && (left ? n[side] > goal : n[side] < goal); if (n.a - y <= Math.abs(n[side] - x) * .5 * (off ? 1.2 : 1.3) + T * (off ? 3.5 : 1)) { goal = n[side]; to = n; }
        }
        if (small) reach = 1.3; var words = left ? to.tl : to.tr, slack = small ? T * (to.park ? 1.2 : words ? .6 : 1.7) : words ? 0 : T * 1.05, lo = left ? goal - slack : goal - T * reach, hi = left ? goal + T * reach : goal + slack;
        if (x < lo || x > hi) {
          dir = x < lo ? 1 : -1; k = Math.ceil((dir > 0 ? lo - x : x - hi) / T);
          if (words && (dir > 0) === left && k < 9) streak = 0; else if (streak > 0) { dir = -dir; k = 1; streak = 0; } else if (k > 6) { k = 4 + Math.floor(rnd() * 3); streak = 1; }
        } else { // somewhere else in the strip this coast may use
          streak = 0; var here = Math.round((x - lo) / T), len = Math.max(1, Math.floor((hi - lo) / T)), spot; do { spot = Math.floor(rnd() * (len + 1)); } while ((spot === here && len) || (len > 2 && Math.abs(spot - here) < 2 && rnd() < .65)); dir = spot > here ? 1 : -1; k = Math.max(1, Math.abs(spot - here));
        }
        if (jump) k = Math.max(1, Math.min(k, Math.round((jump - y) / (T / 2))));
        x += dir * k * T; y += k * T / 2; p.push([x, y]);
      }
      return p;
    }
    var last = z[z.length - 1].b, cl, cr, landL, landR, go = 0, best = null;
    function wet(p) { // how many samples of this coast lie in the words
      var n = 0; for (var i = 1; i < p.length; i++) { var a = p[i - 1], b = p[i], k = Math.max(1, Math.ceil(Math.abs(b[0] - a[0]) / (T / 2))); for (var j = 0; j <= k; j++) { var x = a[0] + (b[0] - a[0]) * j / k, y = a[1] + (b[1] - a[1]) * j / k; if (boxes.some(function (q) { return x > q[0] && x < q[2] && y > q[1] && y < q[3]; })) n++; } }
      return n;
    }
    do { // the walk is drawn from a fixed seed; usually the first one is fine
      seed = 90210 + go * 7919; cl = coast("l", last + 80); cr = coast("r", last + 64);
      var A = cl[0], a = cr[0], E = cl[cl.length - 1], e = cr[cr.length - 1];
      landL = clean(rim(A[0], Math.ceil((A[0] + T * 3) / T), A[1], -1).reverse().concat(cl.slice(1), rim(E[0], Math.ceil((E[0] + T * 3) / T), E[1], -1).slice(1)));
      landR = clean(rim(a[0], Math.ceil((W + T * 3 - a[0]) / T), a[1], 1).concat(rim(e[0], Math.ceil((W + T * 3 - e[0]) / T), e[1], 1).reverse(), cr.slice(1, -1).reverse()));
      var bad = wet(landL) + wet(landR); if (!best || bad < best.bad) best = { bad: bad, seed: seed, l: landL, r: landR, cl: cl, cr: cr };
    } while (bad && ++go < 40);
    landL = best.l; landR = best.r; cl = best.cl; cr = best.cr; seed = best.seed + 13;
    strait._geo = { l: landL, r: landR, D: D, T: T, bad: best.bad, tries: go };
    var top = function (p) { return "M" + p.map(function (q) { return q[0].toFixed(1) + " " + q[1].toFixed(1); }).join("L") + "z"; };
    function cuts(p) {
      var o = { l: "", r: "", s: "" };
      p.forEach(function (q, i) {
        if (!i) return; var b = p[i - 1]; if (q[0] >= b[0]) return;
        var d = "M" + b[0].toFixed(1) + " " + b[1].toFixed(1) + "L" + q[0].toFixed(1) + " " + q[1].toFixed(1) + "v" + D + "L" + b[0].toFixed(1) + " " + (b[1] + D).toFixed(1) + "z";
        if (q[1] > b[1]) { o.r += d; o.s += "M" + b[0].toFixed(1) + " " + (b[1] + D).toFixed(1) + "L" + q[0].toFixed(1) + " " + (q[1] + D).toFixed(1) + "l" + T + " " + T / 2 + "L" + (b[0] + T).toFixed(1) + " " + (b[1] + D + T / 2).toFixed(1) + "z"; } else o.l += d;
      });
      return o;
    }
    // loose tiles that broke off
    function xAt(p, y) { for (var i = 1; i < p.length; i++) if (p[i][1] >= y) { var a = p[i - 1], b = p[i]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1] || 1); } return p[p.length - 1][0]; }
    var loose = [];
    function chips(p, sgn, far) {
      var o = { t: "", l: "", r: "", s: "" };
      p.forEach(function (q, i) {
        if (i % 4 !== 2 || rnd() < .3 || lanes.some(function (b) { return q[1] > b[0] - T * 2.2 && q[1] < b[1] + T * 1.5; })) return;
        var s = T * (.45 + rnd() * .5), x = q[0] + sgn * (T * (1.6 + rnd() * 1.2)), y = q[1] + (rnd() - .5) * T, d = D * .5;
        if ((xAt(far, y) - x) * sgn < T * 2.4 || (xAt(far, y + s + D) - x) * sgn < T * 2.4) return;
        if (x - s < 3 || x + s > W - 3) return;
        if (loose.some(function (c) { return Math.abs(c[0] - x) + Math.abs(c[1] - y - s / 2) * 2 < T * 2 + s + c[2]; })) return;
        if ([[0, 0], [s, s / 2], [-s, s / 2], [0, s]].some(function (c) { return [-D - 3, 0, d + 3].some(function (v) { return inside(landL, x + c[0], y + c[1] + v) || inside(landR, x + c[0], y + c[1] + v); }); })) return;
        loose.push([x, y + s / 2, s]);
        o.s += "M" + x + " " + (y + s + d) + "l" + s + " " + -s / 2 + "l" + T * .5 + " " + T * .25 + "l" + -s + " " + s / 2 + "z";
        o.t += "M" + x + " " + y + "l" + s + " " + s / 2 + "l" + -s + " " + s / 2 + "l" + -s + " " + -s / 2 + "z";
        o.l += "M" + (x - s) + " " + (y + s / 2) + "l" + s + " " + s / 2 + "v" + d + "l" + -s + " " + -s / 2 + "z"; o.r += "M" + (x + s) + " " + (y + s / 2) + "l" + -s + " " + s / 2 + "v" + d + "l" + s + " " + -s / 2 + "z";
      });
      return o;
    }
    function flecks(n, fill) { var d = ""; for (var i = 0; i < n; i++) { var s = T * (1 + Math.floor(rnd() * 3)), x = Math.round(rnd() * W / T) * T, y = Math.round(rnd() * H / T) * T; if (y < 0 || y + s > H) continue; d += "M" + x + " " + y + "l" + s + " " + s / 2 + "l" + -s + " " + s / 2 + "l" + -s + " " + -s / 2 + "z"; } return '<path fill="' + fill + '" d="' + d + '"/>'; }
    var P = function (d, f, x) { return '<path d="' + d + '" fill="' + f + '"' + (x || "") + "/>"; }, cL = cuts(landL), cR = cuts(landR), hL = chips(cl, 1, cr), hR = chips(cr, -1, cl), n = Math.round(W * H / 26000);
    svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.innerHTML = '<defs><clipPath id="cpL-' + id + '"><path d="' + top(landL) + '"/></clipPath><clipPath id="cpR-' + id + '"><path d="' + top(landR) + '"/></clipPath></defs>' +
      flecks(n, "rgba(255,255,255,.035)") + P(cL.s + cR.s + hL.s + hR.s, "rgba(5,30,48,.3)") +
      P(hL.l, "#A9C3D1") + P(hL.r, "#86A7B9") + P(hL.t, "#DCEBF3") + P(hR.l, co[0]) + P(hR.r, co[1]) + P(hR.t, co[2]) +
      P(cL.l, "#A9C3D1") + P(cL.r, "#86A7B9") + P(top(landL), "#DCEBF3") + P(cR.l, co[3]) + P(cR.r, co[4]) + P(top(landR), co[2]) +
      '<g clip-path="url(#cpL-' + id + ')">' + flecks(n, "rgba(28,106,154,.045)") + '</g><g clip-path="url(#cpR-' + id + ')">' + flecks(n, co[5]) + "</g>";
    strait.classList.add("on");
  }

  /* ---------- a crossing: lit tiles from one shore to the other ---------- */
  // lanes(w, h, small) → [{ y: 0…1, way: "xxxYYY" }] ; x runs right-down, Y right-up. Every lane spans the water.
  function Crossing(cv, o) {
    var runs = [], lanes = [], self = this, small = false, quiet = 0, beat = o.first || 1.2;
    this.plot = null;
    var plot = new ISO.Plot(cv, function (w, h) {
      small = innerWidth <= 760; var ls = o.lanes(small, innerWidth <= 1080), n = ls[0].way.split("").reduce(function (a, c) { return a + (c === "x" || c === "Y" ? 1 : -1); }, 0), inset = small ? 14 : 34, t = Math.min((w - inset * 2) / n * 4, (w - 4) / (n / 4 + .42)); inset = (w - n * t / 4) / 2;
      lanes = ls.map(function (l) {
        var u = [inset, h * l.y], pts = [], x = 0, y = 0, a = (u[0]) / (t / 2), b = u[1] / (t / 4); x = (a + b) / 2; y = (b - a) / 2;
        pts.push([x, y]);
        l.way.split("").forEach(function (c) { if (c === "x") x += .5; else if (c === "X") x -= .5; else if (c === "y") y += .5; else y -= .5; pts.push([x, y]); });
        return { p: pts, lit: pts.map(function () { return 0; }) };
      });
      cv._bands = lanes.map(function (l) { var s = l.p.map(function (q) { return (q[0] + q[1]) * t / 4; }); return [Math.min.apply(null, s), Math.max.apply(null, s)]; });
      return { t: t, ox: 0, oy: 0 };
    }, function (p, time, dt) {
      lanes.forEach(function (l) { l.p.forEach(function (q, i) { var g = l.lit[i] = Math.max(0, l.lit[i] - dt * 1.3); p.diamond(q[0] - .21, q[1] - .21, .42, .42, "rgba(127,178,208,.42)"); if (g > 0) p.diamond(q[0] - .21, q[1] - .21, .42, .42, "rgba(244,201,63," + g.toFixed(3) + ")"); }); });
      var arrived = [];
      runs = runs.filter(function (r) {
        r.t += dt / r.s; var l = lanes[r.lane], n = l.p.length - 1;
        while (r.t >= 1) { r.t -= 1; r.i++; if (r.i <= n) l.lit[r.dir > 0 ? r.i : n - r.i] = 1; if (r.i >= n) { arrived.push(r); return false; } }
        return true;
      });
      runs.sort(function (a, b) { return a.lane - b.lane; }).forEach(function (r) {
        if (!r.kind || !D_) return; var l = lanes[r.lane], n = l.p.length - 1, a = l.p[r.dir > 0 ? r.i : n - r.i], b = l.p[r.dir > 0 ? r.i + 1 : n - r.i - 1], k = r.t, e = r.i + k, s = Math.min(1, e / .7 + .02, (n - e) / .7 + .02);
        p.put(D_, r.kind, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, { z: Math.sin(k * Math.PI) * 14 * (small ? .6 : 1), k: (small ? 46 : 78) / 130 * D_.tile / p.t * s });
      });
      if (RED && o.still && D_) o.still.forEach(function (s, i) { if (!s || !lanes[i]) return; var q = lanes[i].p[Math.floor(lanes[i].p.length / 2)]; p.put(D_, s, q[0], q[1], { k: (small ? 46 : 78) / 130 * D_.tile / p.t }); });
      arrived.forEach(function (r) { if (r.done) r.done(); });
      quiet -= dt; beat -= dt;
      if (!RED && o.beat && beat <= 0) { beat = o.every || 4; if (quiet <= 0) o.beat(self); }
    });
    this.plot = plot;
    this.send = function (lane, dir, kind, done) {
      if (RED) { if (done) setTimeout(done, 0); return; }
      runs.push({ lane: lane, dir: dir, kind: kind, i: 0, t: 0, s: kind ? .2 : .055, done: done }); var l = lanes[lane]; if (l) l.lit[dir > 0 ? 0 : l.p.length - 1] = 1;
    };
    this.busy = function () { return runs.length; };
    this.hold = function (s) { quiet = s || 14; };
    waiting.push(function () { plot.repaint(); });
  }
  var D_ = null, waiting = [];
  ISO.load("../../assets/scene/desk.json?v=8").then(function (d) { D_ = d; waiting.forEach(function (f) { f(); }); seal(d); fleet(d); });
  var cross = function (scene, o) { var c = $(scene + " .wtr canvas"); return new Crossing(c, o); };
  var V = function (n) { return new Array(n / 2 + 1).join("x") + new Array(n / 2 + 1).join("Y"); }, A = function (n) { return new Array(n / 2 + 1).join("Y") + new Array(n / 2 + 1).join("x"); };

  /* ---------- the first water: things pass both ways ---------- */
  var KIN = ["p_page", "p_clip", "p_bubble", "p_photo"], turn = 0;
  cross(".s-a0", { lanes: function () { return [{ y: .52, way: V(6) }]; }, every: 2.6, still: ["p_photo"], beat: function (c) { c.send(0, turn % 2 ? -1 : 1, KIN[turn++ % 4]); } });

  /* ---------- a window on the phone, with its right-click menu ---------- */
  (function () {
    var S = $(".s-a1"), mw = $(".mw", S), ptr = $(".kptr", S), ty = $(".ty", S), inp = $("#winType"), b = $$("[data-a]", S), n = 0;
    var c = cross(".s-a1", { lanes: function (m) { return [{ y: m ? .5 : .4, way: V(m ? 4 : 8) }]; }, every: 3.2, beat: function () { press(b[n++ % 4]); } });
    // pressed on the phone, done on the Mac; the phone shows the Mac's window, so it changes there too
    function press(e) {
      var on = e.getAttribute("aria-pressed") !== "true"; e.setAttribute("aria-pressed", on);
      c.send(0, 1, "", function () {
        var q = $(".mk", mw).getBoundingClientRect(), R = $(".R", S).getBoundingClientRect(), k = .25 + .5 * (b.indexOf(e) / 3);
        ptr.style.transform = "translate(" + (q.left - R.left + q.width * k) + "px," + (q.top - R.top + q.height * .7) + "px)";
        later(function () { S.classList.toggle("do-" + e.dataset.a, e.getAttribute("aria-pressed") === "true"); }, 420);
      });
    }
    b.forEach(function (e) { e.addEventListener("click", function () { c.hold(); press(e); }); });
    inp.addEventListener("input", function () { c.hold(); var v = inp.value; c.send(0, 1, "", function () { ty.textContent = v; }); });
    inp.addEventListener("focus", function () { c.hold(40); });
    if (RED) { b[1].setAttribute("aria-pressed", "true"); S.classList.add("do-mark"); }
  })();

  /* ---------- apps and the Dock ---------- */
  (function () {
    var S = $(".s-a2"), n = 2, c = cross(".s-a2", { lanes: function (m) { return [{ y: m ? .42 : .5, way: A(4) }]; }, every: 3.6, beat: function () { var b = $$(".ar", S); flip(b[n++ % b.length]); } });
    function flip(b) {
      var on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on);
      c.send(0, 1, "", function () { var d = $('.kdk[data-app="' + b.dataset.app + '"]', S); if (!on) { d.classList.remove("on"); return; } d.classList.add("on"); if (RED) return; d.classList.add("khop"); later(function () { d.classList.remove("khop"); }, 230); later(function () { d.classList.add("khop"); }, 460); later(function () { d.classList.remove("khop"); }, 690); });
    }
    $$(".ar", S).forEach(function (b) { b.addEventListener("click", function () { c.hold(); flip(b); }); });
  })();

  /* ---------- the password: a touch on the phone fills it in on the Mac ---------- */
  (function () {
    var S = $(".s-a3"), sh = $(".sheet2", S), dl = $(".dlg2", S), busy = false;
    var c = cross(".s-a3", { lanes: function (m) { return m ? [{ y: .62, way: "YYYY" }] : [{ y: .74, way: "YYYYYY" }]; }, every: 8, first: 2.5, beat: function () { go(); } });
    function back() { sh.classList.remove("kdone", "kpr"); dl.classList.remove("kf", "ok2"); busy = false; }
    function go() {
      if (RED && sh.classList.contains("kdone")) { back(); return; } // nothing runs out by itself here: press again to start over
      if (busy) return; busy = true; sh.classList.add("kpr");
      later(function () {
        sh.classList.add("kdone");
        c.send(0, 1, "", function () { dl.classList.add("kf"); later(function () { dl.classList.add("ok2"); }, 850); if (!RED) later(function () { dl.classList.remove("kf", "ok2"); c.send(0, -1, "", back); }, 3200); });
      }, 520);
    }
    $("#passGo").addEventListener("click", function () { c.hold(); go(); });
  })();

  /* ---------- the watch: a finger on its touchpad moves the Mac's pointer ---------- */
  (function () {
    var S = $(".s-a4"), pad = $("#pad"), dot = $(".dotf", pad), dsk = $("#dsk"), ptr = $(".kptr", dsk), ic = $$(".ic", dsk), u = .2, v = .4, n = 0, down = false, sent = 0;
    var c = cross(".s-a4", { lanes: function (m) { return [{ y: m ? .5 : .56, way: V(m ? 4 : 6) }]; }, every: 3.4, beat: function () { var k = [1, 2, 0][n++ % 3]; glide(true); aim(k); later(function () { pick(); }, 850); } });
    function put() {
      u = Math.max(0, Math.min(1, u)); v = Math.max(0, Math.min(1, v)); var r = dot.offsetWidth / 2;
      dot.style.transform = "translate(" + (r + u * (pad.clientWidth - r * 2)) + "px," + (r + v * (pad.clientHeight - r * 2)) + "px)";
      ptr.style.transform = "translate(" + u * (dsk.clientWidth - 14) + "px," + v * (dsk.clientHeight - 20) + "px)";
      var t = performance.now(); if (t - sent > 420) { sent = t; c.send(0, 1, ""); }
    }
    function glide(on) { dot.classList.toggle("go", on); ptr.classList.toggle("go", on); }
    function aim(i) { var e = ic[i]; u = (e.offsetLeft + e.offsetWidth * .55) / (dsk.clientWidth - 14); v = (e.offsetTop + e.offsetHeight * .42) / (dsk.clientHeight - 20); put(); }
    function pick() { // whatever is under the pointer
      var x = u * (dsk.clientWidth - 14), y = v * (dsk.clientHeight - 20), h = ic.filter(function (e) { return x >= e.offsetLeft && x <= e.offsetLeft + e.offsetWidth && y >= e.offsetTop && y <= e.offsetTop + e.offsetHeight; })[0];
      if (h) ic.forEach(function (e) { e.classList.toggle("on", e === h); });
    }
    var from = null;
    function set(e) { var q = pad.getBoundingClientRect(); glide(false); u = (e.clientX - q.left) / q.width; v = (e.clientY - q.top) / q.height; put(); }
    pad.addEventListener("pointerdown", function (e) { c.hold(); down = true; from = [e.clientX, e.clientY]; if (pad.setPointerCapture) try { pad.setPointerCapture(e.pointerId); } catch (x) {} set(e); });
    pad.addEventListener("pointermove", function (e) { if (down) { c.hold(); set(e); } });
    pad.addEventListener("pointerup", function () { down = false; pick(); }); pad.addEventListener("pointercancel", function () { down = false; });
    pad.addEventListener("click", function () { c.hold(); pick(); });
    pad.addEventListener("keydown", function (e) { var d = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key]; if (!d) return; e.preventDefault(); c.hold(); glide(false); u += d[0]; v += d[1]; put(); });
    requestAnimationFrame(function () { aim(0); });
    new ResizeObserver(function () { put(); }).observe(dsk);
  })();

  /* ---------- mirroring: the pointer on the Mac is a finger on the phone ---------- */
  (function () {
    var S = $(".s-b1"), ph = $("#mirPhone"), mac = $("#mirMac"), ic = function (n) { return '<svg class="i" viewBox="0 0 24 24"><use href="#' + n + '"/></svg>'; };
    var A4 = [["pic", "pic", "Fotoğraf", "Photos", "cam"], ["cha", "msg", "Mesaj", "Messages", "cha"], ["mus", "mus", "Müzik", "Music", "mus"], ["set", "gear", "Ayarlar", "Settings", "set"]];
    var th = [1, 2, 3, 4, 3, 1, 2, 4, 1].map(function (i) { return '<svg viewBox="0 0 60 60"><use href="#ph' + i + '"/></svg>'; }).join("");
    function screen(live) {
      var tag = live ? "button" : "span";
      return '<svg class="wal" viewBox="0 0 150 314" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#1C6A9A" d="M0 0h150v314H0z"/><path fill="#124A6E" d="M0 96l36 18 18-9 42 21 18-9 36 18v179H0z"/><path fill="#0D3853" d="M0 96l36 18v10L0 106zM54 105l42 21v10l-42-21zM114 117l36 18v10l-36-18z"/><path fill="#22452F" d="M0 176l30-15 42 21 24-12 54 27v117H0z"/><path fill="#A9C867" d="M0 228l54-27 30 15 24-12 42 21v89H0z"/><path fill="#22593A" opacity=".35" d="M0 262l40-20 40 20-40 20z"/></svg>' +
        '<div class="khm"><div class="ck1"><b></b></div><div class="gr2">' + A4.map(function (a) { return "<" + tag + (live ? ' type="button"' : "") + ' data-o="' + a[0] + '"><span class="ap ' + a[4] + '">' + ic(a[1]) + "</span><small>" + L(a[2], a[3]) + "</small></" + tag + ">"; }).join("") + "</div></div>" +
        '<div class="app pic"><b class="h4">' + L("Fotoğraflar", "Photos") + '</b><div class="kg">' + th + '</div></div><div class="app cha"><b class="h4">Ayşe Yılmaz</b><div class="bb">' + L("Akşam 8 gibi orada mısın?", "Will you be there around 8?") + '</div><div class="bb km">' + L("Evet, yoldayım", "Yes, on my way") + '</div><div class="bb">' + L("Az kaldı, geliyorum", "Almost there") + '</div><div class="bb km">' + L("Kapıda kod var mı?", "Is there a door code?") + '</div><div class="bb">' + L("Kapı kodu: 4821#", "Door code: 4821#") + '</div><div class="wr">' + L("Mesaj", "Message") + "</div></div>" +
        '<div class="app mus"><div class="cv">' + ic("mus") + "</div><b>" + L("Gece Yolculuğu", "Night Journey") + '</b>Mavi Kuşlar</div><div class="app set"><b class="h4">' + L("Ayarlar", "Settings") + "</b><div>Wi-Fi</div><div>Bluetooth</div><div>" + L("Ekran", "Display") + "</div><div>" + L("Ses", "Sound") + "</div><div>" + L("Pil", "Battery") + '</div></div><i class="fing"></i>';
    }
    [ph, mac].forEach(function (s, i) { s.innerHTML = '<div class="msc">' + screen(i === 1) + "</div>"; var fit = function () { s.firstChild.style.setProperty("--k", s.clientWidth / 240); }; fit(); new ResizeObserver(fit).observe(s); });
    var f = [$(".fing", ph), $(".fing", mac)], both = [ph.firstChild, mac.firstChild], m0 = both[1], n = 0, seq = ["cha", "home", "pic", "rec", "mus", "home"];
    var c = cross(".s-b1", { lanes: function (m, s) { return [{ y: m ? .62 : s ? .62 : .76, way: A(4) }]; }, every: 2.6, beat: function () { var s = seq[n++ % seq.length]; touch($('[data-o="' + s + '"]', mac) || $('[data-nav="' + s + '"]', S)); act(s); } });
    // the finger, at the same share of the screen on both
    function at(fx, fy) { both.forEach(function (s, i) { f[i].style.transform = "translate(" + fx * 240 + "px," + fy * 502 + "px)"; f[i].classList.toggle("on", i === 0 || !matchMedia("(hover:hover)").matches); }); }
    function touch(el) { var M = mac.getBoundingClientRect(), r = el.getBoundingClientRect(), y = (r.top + r.height * .4 - M.top) / M.height; if (y < 1) at((r.left + r.width / 2 - M.left) / M.width, y); press(); }
    function press() { f.forEach(function (e) { e.classList.add("kdn"); }); later(function () { f.forEach(function (e) { e.classList.remove("kdn"); }); }, 200); }
    function act(k) {
      c.send(0, -1, "", function () {
        both.forEach(function (s) { if (k === "rec") { if (s.dataset.app) s.classList.toggle("rec"); } else if (k === "home" || k === "back") { if (s.classList.contains("rec") && k === "back") s.classList.remove("rec"); else { s.classList.remove("rec"); s.dataset.app = ""; } } else { s.classList.remove("rec"); s.dataset.app = k; } });
      });
    }
    mac.addEventListener("pointermove", function (e) { c.hold(); var M = mac.getBoundingClientRect(); at((e.clientX - M.left) / M.width, (e.clientY - M.top) / M.height); });
    mac.addEventListener("pointerdown", press);
    mac.addEventListener("click", function (e) { c.hold(); var b = e.target.closest("[data-o]"); if (b && !m0.dataset.app) act(b.dataset.o); else if (m0.classList.contains("rec")) both.forEach(function (s) { s.classList.remove("rec"); }); });
    $$("[data-nav]", S).forEach(function (b) { b.addEventListener("click", function () { c.hold(); act(b.dataset.nav); }); });
    if (RED) both.forEach(function (s) { s.dataset.app = "cha"; });
  })();

  /* ---------- notifications: only what you let through crosses ---------- */
  (function () {
    var S = $(".s-b2"), nc = $("#nc"), sent = $(".sent", S), n = 0, k = {}, ic = function (c, i) { return '<span class="ap ' + c + '"><svg class="i" viewBox="0 0 24 24"><use href="#' + i + '"/></svg></span>'; };
    var N = { cha: ["msg", "p_bubble", [["Ayşe Yılmaz", L("Akşam 8 gibi orada mısın?", "Will you be there around 8?")], ["Burak Demir", L("Toplantı 10:00'a alındı", "The meeting moved to 10:00")]]], tel: ["tel", "p_bubble", [["Burak Demir", L("Gelen arama", "Incoming call")]]], cal: ["cal", "p_page", [[L("Diş hekimi", "Dentist"), L("Yarın 14:30", "Tomorrow at 14:30")]]], eml: ["mail", "p_page", [[L("Kargo", "Delivery"), L("Paketin bugün geliyor", "Your parcel arrives today")]]] };
    var order = ["cha", "tel", "cal", "eml"];
    var c = cross(".s-b2", { lanes: function (m) { return m ? [{ y: .3, way: V(4) }, { y: .78, way: A(4) }] : [{ y: .4, way: A(8) }, { y: .84, way: A(8) }]; }, every: 3, first: 1, still: ["p_bubble"], beat: next });
    function next() {
      for (var i = 0; i < 4; i++) { var a = order[n++ % 4]; if ($('[data-f="' + a + '"]', S).getAttribute("aria-checked") === "true") { c.send(0, 1, N[a][1], put.bind(null, a)); return; } }
    }
    function put(a) {
      k[a] = (k[a] || 0) + 1; var m = N[a][2][(k[a] - 1) % N[a][2].length], b = document.createElement("div"); b.className = "bn"; b.innerHTML = ic(a, N[a][0]) + "<div><b>" + m[0] + "</b><span>" + m[1] + "</span></div>";
      if (a === "tel") { // a call can be answered from here
        var q = document.createElement("button"); q.type = "button"; q.className = "cbk"; q.setAttribute("data-label", "Burak Demir'i geri ara|Call Burak Demir back"); q.setAttribute("aria-label", q.getAttribute("data-label").split("|")[isTr() ? 0 : 1]);
        q.innerHTML = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><use href="#tel"/></svg>'; b.appendChild(q);
        q.addEventListener("click", function () { c.hold(6); c.send(1, -1, "p_bubble", function () { say(L("Burak Demir aranıyor", "Calling Burak Demir")); }); });
      }
      b.style.transform = "translateX(36px)"; b.style.opacity = 0; nc.insertBefore(b, nc.firstChild); void b.offsetWidth; lay();
    }
    function lay() { $$(".bn", nc).forEach(function (b, i) { b.style.transform = "translateY(" + i * 114 + "%)"; b.style.opacity = i > 2 ? 0 : 1; b.style.visibility = i > 2 ? "hidden" : ""; if (i > 3) b.remove(); }); }
    function say(h) { sent.hidden = false; sent.innerHTML = h; pop(sent); }
    ["cal", "tel", "cha"].forEach(put); n = 2;
    $$(".kfr", S).forEach(function (b) { b.addEventListener("click", function () { var v = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", v); if (v) { n = order.indexOf(b.dataset.f); next(); } }); });
    $("#rpl").addEventListener("submit", function (e) { e.preventDefault(); var i = $("input", this), v = i.value.trim(); if (!v) { i.focus(); return; } i.value = ""; c.hold(5); c.send(1, -1, "p_bubble", function () { say(""); sent.textContent = v; }); });
  })();
  function pop(e) { e.classList.remove("flash"); void e.offsetWidth; e.classList.add("flash"); }

  /* ---------- one path for everything that goes both ways ---------- */
  (function () {
    var S = $(".s-b3"), cb = [$("#cb0"), $("#cb1")], fo = $("#fold"), pv = $("#pvw"), url = $("#url"), files = 0, own = false, turn2 = 0, pics = 1;
    // three go over to the Mac, then two come back; the way is one tile wide, so nobody sets out against the others
    var acts = [function () { photo(1 + pics++ % 4); }, function () { copy(0); }, link, function () { file(files % 2); }, back], over = true;
    var c = new Crossing($(".wtr canvas", S), { lanes: function (m, s) { return [s ? { y: m ? .1 : .12, way: "xxxxxxxx" } : { y: .74, way: "YYYYXYYYYXYY" }]; }, every: 1.7, first: .5, still: ["p_photo"], beat: function (c) { var to = turn2 % 5 < 3; if (to !== over && c.busy()) return; over = to; acts[turn2++ % 5](); } });
    function text() { return innerWidth > 760 ? (isTr() ? "Kapı kodu: 4821#" : "Door code: 4821#") : isTr() ? "Kod: 4821#" : "Code: 4821#"; } // the two fields are narrow on a phone
    function copy(from) { var v = cb[from].value; if (!v) return; var to = 1 - from; if (!own) cb[to].value = ""; c.send(0, from ? -1 : 1, "p_clip", function () { if (document.activeElement !== cb[to]) cb[to].value = v; pop(cb[to].form); }); }
    function file(i) { c.send(0, -1, "p_page", function () { files++; fo.innerHTML = i ? L("bütçe.xlsx", "budget.xlsx") : L("rapor.pdf", "report.pdf"); pop(fo.closest(".fold")); }); }
    function photo(i) { c.send(0, 1, "p_photo", function () { $("use", pv).setAttribute("href", "#ph" + i); pop(pv); }); }
    function link() { c.send(0, 1, "p_page", function () { pop(url.closest(".brw")); }); }
    function back() { c.send(0, -1, "p_page", function () { pop($("#shr")); }); }
    function fill() { if (!own) cb.forEach(function (i) { i.value = text(); }); }
    fill(); document.addEventListener("langchange", fill); matchMedia("(max-width: 760px)").addEventListener("change", fill);
    $$(".cb", S).forEach(function (f, i) { f.addEventListener("submit", function (e) { e.preventDefault(); own = true; c.hold(); copy(i); }); ["input", "focus"].forEach(function (k) { $("input", f).addEventListener(k, function () { own = true; c.hold(30); }); }); });
    $$("[data-file]", S).forEach(function (b) { b.addEventListener("click", function () { c.hold(); file(+b.dataset.file); }); });
    $$("[data-p]", S).forEach(function (b) { b.addEventListener("click", function () { c.hold(); photo(b.dataset.p); }); });
    $("#shr").addEventListener("click", function () { c.hold(); link(); }); $("#toPhone").addEventListener("click", function () { c.hold(); back(); });
  })();

  /* ---------- the menu bar panel ---------- */
  (function () {
    var S = $(".s-b4"), SONG = [["Gece Yolculuğu", "Night Journey"], ["Sabah Işığı", "Morning Light"], ["Uçurtma", "Kite"]], i = 0, stopT = 0;
    var c = cross(".s-b4", { lanes: function (m) { return [{ y: m ? .4 : .05, way: V(m ? 4 : 8) }]; }, every: 5, beat: function () { song(1); } });
    function name() { $$(".song", S).forEach(function (e) { e.innerHTML = L(SONG[i][0], SONG[i][1]); }); }
    function song(d) { c.send(0, -1, "", function () { i = (i + d + 3) % 3; name(); pop($(".kcov", S)); }); }
    name();
    $$("[data-m]", S).forEach(function (b) { b.addEventListener("click", function () { c.hold(); var m = b.dataset.m; if (m === "play") c.send(0, -1, "", function () { S.classList.toggle("off"); }); else song(m === "next" ? 1 : -1); }); });
    function ring(on) { clearTimeout(stopT); S.classList.toggle("rings", on); if (on) stopT = setTimeout(function () { ring(false); }, 6000); }
    $("#find").addEventListener("click", function () { c.hold(); var on = !S.classList.contains("rings"); c.send(0, -1, "", function () { ring(on); }); });
    $(".stopb", S).addEventListener("click", function () { c.hold(); c.send(0, 1, ""); ring(false); });
  })();

  /* ---------- the Windows app: its own sidebar turns the pages, X sends it to the taskbar icon ---------- */
  (function () {
    var S = $(".s-w0"), app = $("#wxApp"), mir = $("#wxMir"), im = $$("img", app), ptr = $(".wx-ptr", app), tray = $("#wxTray"), idle = 0, n = 0, tipT = 0, ORDER = ["1", "2", "3", "0", "m"], ROW = { 0: 114, 2: 194, 1: 234, 3: 274, m: 314 };
    S.classList.add("mf");
    function mark(k) { $$("[data-w]", $("#wxBar")).forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.w === k); }); }
    function show(k) {
      if (k === "m") { S.classList.add("mf"); pop(mir); } else { S.classList.remove("mf", "shut"); im.forEach(function (e, i) { e.classList.toggle("on", String(i) === k); }); }
      mark(k);
    }
    function current() { return String(im.findIndex(function (e) { return e.classList.contains("on"); })); }
    function shut() {
      var a = app.getBoundingClientRect(), b = tray.getBoundingClientRect(); app.style.setProperty("--tx", b.left + b.width / 2 - a.left - a.width / 2 + "px"); app.style.setProperty("--ty", b.top + b.height / 2 - a.top - a.height / 2 + "px");
      S.classList.add("shut", "mf"); mark("m"); clearTimeout(tipT); setTimeout(function () { tray.classList.add("say"); pop($(".ap", tray)); }, RED ? 0 : 340); tipT = setTimeout(function () { tray.classList.remove("say"); }, 4200);
    }
    function rest() { idle = Date.now() + 25000; ptr.classList.remove("go"); }
    $("#wxBar").addEventListener("click", function (e) { var b = e.target.closest("[data-w]"); if (b) { rest(); show(b.dataset.w); } });
    $(".wx-side", app).addEventListener("click", function (e) { if (e.target.dataset.w) { rest(); show(e.target.dataset.w); } });
    $(".wx-x", app).addEventListener("click", function (e) { rest(); shut(); if (!e.detail) tray.focus(); }); // closed from the keyboard: go where the app went
    tray.addEventListener("click", function () { rest(); tray.classList.remove("say"); show(current()); });
    // until somebody takes over, the pointer goes through the sidebar by itself
    if (RED) return;
    var on = false; ST.onScreen(app, function (v) { on = v; });
    setInterval(function () {
      if (!on || Date.now() < idle || S.classList.contains("shut") || S.contains(document.activeElement)) return;
      var k = ORDER[n++ % ORDER.length], u = app.clientWidth / 1086; ptr.classList.add("go"); ptr.style.transform = "translate(" + 128 * u + "px," + ROW[k] * u + "px)";
      setTimeout(function () { if (Date.now() >= idle) show(k); }, 780);
    }, 4600);
  })();

  /* ---------- the phone and the watch on one shore, the PC on the other ---------- */
  (function () {
    var S = $(".s-w1"), sc = $("#wxSc"), ph = $(".wx-ph", S), to = $(".wx-to", S), sent = $(".sent", ph), inp = $("input", to), n = 0, m = 0, backT = 0, sentT = 0, ask = "";
    var MSG = [["Ayşe Yılmaz", L("Akşam 8 gibi orada mısın?", "Will you be there around 8?")], ["Burak Demir", L("Toplantı 10:00'a alındı", "The meeting moved to 10:00")]];
    var ASK = { prt: [L("Liste yazdırılsın mı?", "Print the list?"), L("Yazdır", "Print"), L("Vazgeç", "Cancel")], cls: [L("Değişiklikler kaydedilsin mi?", "Save the changes?"), L("Kaydet", "Save"), L("Kaydetme", "Don't save")] };
    var steps = [function () { key("web"); }, function () { item("prt"); }, function () { answer(); }, function () { key("lock"); }, function () { next(); }, function () { key("fol"); }, function () { item("cls"); }, function () { answer(); }, function () { key("app"); }, function () { key("slp"); }];
    var c = cross(".s-w1", { lanes: function () { return [{ y: .27, way: V(4) }, { y: .8, way: V(4) }]; }, every: 3.8, first: 1.5, beat: function () { if (!sc.dataset.st) steps[n++ % steps.length](); } });
    function hit(b) { b.classList.add("hit"); setTimeout(function () { b.classList.remove("hit"); }, 220); }
    function wake() { clearTimeout(backT); delete sc.dataset.st; }
    function open(k) { $$(".wx-ow", sc).forEach(function (e) { e.classList.toggle("on", e.dataset.k === k); }); }
    // the watch goes through the phone; one press, and the PC does it
    function key(k) {
      hit($('[data-k="' + k + '"]', $(".wx-wa", S)));
      c.send(1, 1, "", function () {
        var same = sc.dataset.st === k; wake(); if (k !== "lock" && k !== "slp" && k !== "off") { open(k); return; }
        if (same) return; sc.dataset.st = k; if (!RED) backT = setTimeout(wake, k === "lock" ? 3600 : 4600);
      });
    }
    // a menu entry picked on the phone; the dialog that opens on the PC joins the picture on the phone
    function item(k) {
      hit($('[data-m="' + k + '"]', S)); sent.hidden = true;
      c.send(0, 1, "", function () {
        wake(); if (k === "new") { open("new"); return; } open(""); ask = k;
        $$(".wx-dg", S).forEach(function (d) { $("b", d).innerHTML = ASK[k][0]; $(".y", d).innerHTML = ASK[k][1]; $(".n", d).innerHTML = ASK[k][2]; });
        sc.classList.add("dg"); c.send(0, -1, "", function () { ph.classList.add("dg"); });
      });
    }
    function answer() {
      if (!ph.classList.contains("dg")) return; ph.classList.remove("dg"); var closing = ask === "cls";
      c.send(0, 1, "", function () { sc.classList.remove("dg"); if (closing && !RED) { S.classList.add("gone"); setTimeout(function () { S.classList.remove("gone"); }, 1900); } });
    }
    function put() { var q = MSG[m % MSG.length]; $("b", to).innerHTML = q[0]; $(".wm2", to).innerHTML = q[1]; }
    function next() { // the phone passes the next message on
      to.classList.add("out"); later(function () { c.send(0, 1, "p_bubble", function () { m++; put(); to.classList.remove("out"); }); }, 420);
    }
    put(); if (RED) open("web");
    $(".fc", S).addEventListener("click", function (e) { var b = e.target.closest("[data-k]"); if (b) { c.hold(9); key(b.dataset.k); } });
    $(".wx-mn", S).addEventListener("click", function (e) { var b = e.target.closest("[data-m]"); if (b) { c.hold(12); item(b.dataset.m); if (!e.detail) later(function () { var y = $(".y", ph); if (ph.classList.contains("dg")) y.focus({ preventScroll: true }); }, 900); } });
    $(".wx-dg", ph).addEventListener("click", function (e) { if (!e.target.closest("button")) return; c.hold(9); answer(); if (!e.detail) $("[data-m]", S).focus({ preventScroll: true }); });
    inp.addEventListener("focus", function () { c.hold(40); }); inp.addEventListener("input", function () { c.hold(40); });
    $(".wx-re", to).addEventListener("submit", function (e) {
      e.preventDefault(); var v = inp.value.trim(); if (!v) { inp.focus(); return; } inp.value = ""; c.hold(8);
      c.send(0, -1, "p_bubble", function () { sent.hidden = false; sent.textContent = v; pop(sent); clearTimeout(sentT); sentT = setTimeout(function () { sent.hidden = true; }, 5200); });
      to.classList.add("out"); later(next, 2600);
    });
    function day() { $("#wxDate").textContent = new Date().toLocaleDateString(isTr() ? "tr-TR" : "en-GB", { weekday: "long", day: "numeric", month: "long" }); }
    day(); document.addEventListener("langchange", day);
  })();

  /* ---------- the real windows: press one to bring it forward, drag it with the mouse ---------- */
  (function () {
    var box = $("#pile"), im = $$("img", box), z = 5, front = $(".p-men", box);
    im.forEach(function (e, i) { e.style.zIndex = i; });
    var row = $(".pls", box), phone = function () { return innerWidth <= 760; };
    // a window that is brought forward slides to where all of it can be seen: inside the page and clear of the menu; the one before goes back
    function place(e, x, y) { e._x = x; e._y = y; e.style.transform = x || y ? "translate(" + x + "px," + y + "px)" : ""; }
    function raise(e, show) {
      if (front !== e && front._slid) { place(front, 0, 0); front._slid = false; }
      front = e; e.style.zIndex = ++z; mark(); if (show) reveal(e);
    }
    function reveal(e) {
      if (phone()) return; var W = box.clientWidth, m = $(".wm", box), x = e._x || 0, y = e._y || 0, right = e.offsetLeft + e.offsetWidth, to = Math.min(x, W - right);
      if (getComputedStyle(m).position === "absolute" && right + to > m.offsetLeft) y = Math.max(-e.offsetTop, Math.min(y, m.offsetTop - 14 - e.offsetTop - e.offsetHeight)); // never up over the heading
      if (to !== x || y !== (e._y || 0)) { place(e, to, y); e._slid = true; }
    }
    function mark() { var e = front; $$("[data-w]", box).forEach(function (b) { b.setAttribute("aria-pressed", e.classList.contains(b.dataset.w)); }); }
    raise($(".p-pan", box)); $(".p-men", box).style.zIndex = ++z;
    $(".wm", box).addEventListener("click", function (e) { var b = e.target.closest("[data-w]"); if (!b) return; var t = $("." + b.dataset.w, box); raise(t, true); if (phone()) row.scrollTo({ left: t.offsetLeft - row.offsetLeft - 20, behavior: RED ? "auto" : "smooth" }); });
    box.addEventListener("focusin", function (e) { if (im.indexOf(e.target) >= 0 && e.target.matches(":focus-visible")) raise(e.target, true); });
    addEventListener("resize", function () { im.forEach(function (e) { if (e._x || e._y) { place(e, 0, 0); e._slid = false; } }); reveal(front); });
    // on a phone the windows stand side by side; the menu ticks the one in view
    row.addEventListener("scroll", function () { if (!phone()) return; var c = row.scrollLeft + row.clientWidth / 2, best = im.slice().sort(function (a, b) { return Math.abs(a.offsetLeft - row.offsetLeft + a.offsetWidth / 2 - c) - Math.abs(b.offsetLeft - row.offsetLeft + b.offsetWidth / 2 - c); })[0]; if (best !== front) { front = best; mark(); } }, { passive: true });
    $(".wm", box).style.zIndex = 9999;
    var drag = null;
    box.addEventListener("dragstart", function (e) { e.preventDefault(); });
    box.addEventListener("pointerdown", function (e) { var t = e.target; if (im.indexOf(t) < 0 || e.pointerType !== "mouse" || e.button) return; drag = { e: t, x: e.clientX, y: e.clientY, ox: t._x || 0, oy: t._y || 0, was: front === t, moved: false }; raise(t); t.style.transition = "none"; });
    addEventListener("pointermove", function (e) { if (!drag) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true; if (!drag.moved) return; drag.e._slid = false; drag.e._x = drag.ox + dx; drag.e._y = drag.oy + dy; drag.e.style.transform = "translate(" + drag.e._x + "px," + drag.e._y + "px)"; });
    var skip = false;
    addEventListener("pointerup", function () { if (!drag) return; drag.e.style.transition = ""; skip = drag.moved || !drag.was; if (!drag.moved) reveal(drag.e); drag = null; });
    // site.js opens a picture large on click; here that is only for the window already in front
    box.addEventListener("click", function (e) { var t = e.target; if (im.indexOf(t) < 0 || phone()) return; if (skip || (front !== t)) { e.stopPropagation(); if (front !== t) raise(t, true); } skip = false; }, true);
  })();

  // reached with the Tab key, a phone in the row comes fully into view
  $(".strip").addEventListener("focusin", function (e) { if (e.target.matches("img:focus-visible")) e.target.closest("figure").scrollIntoView({ block: "nearest", inline: "center", behavior: RED ? "auto" : "smooth" }); });

  /* ---------- security: sealed on one shore, opened on the other ---------- */
  function keys() {
    var c = window.crypto && crypto.subtle; if (!c) return Promise.resolve(null);
    var E = { name: "ECDH", namedCurve: "P-256" };
    return Promise.all([c.generateKey(E, false, ["deriveKey"]), c.generateKey(E, false, ["deriveKey"])]).then(function (p) {
      return Promise.all([c.deriveKey({ name: "ECDH", public: p[1].publicKey }, p[0].privateKey, { name: "AES-GCM", length: 256 }, false, ["encrypt"]), c.deriveKey({ name: "ECDH", public: p[0].publicKey }, p[1].privateKey, { name: "AES-GCM", length: 256 }, false, ["decrypt"])]);
    }).catch(function () { return null; });
  }
  // a canvas that is painted once for each size and then left alone
  function Still(cv, layout, draw) {
    var p = Object.create(ISO.Plot.prototype); p.ctx = cv.getContext("2d");
    p.repaint = function () {
      var q = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); if (!q.width) return;
      p.w = q.width; p.h = q.height; p.d = d; cv.width = Math.round(q.width * d); cv.height = Math.round(q.height * d);
      var l = layout(p.w, p.h); p.t = l.t; p.ox = l.ox; p.oy = l.oy; p.ctx.setTransform(d, 0, 0, d, 0, 0); draw(p);
    };
    new ResizeObserver(p.repaint).observe(cv); p.repaint(); return p;
  }
  function seal(atlas) {
    var cv = $("#seal"), form = $("#cry"), inp = $("#cryIn"), mid = $("#cryMid"), out = $("#cryOut"), own = false, k = keys(), run = null, wait = .8, n = 0, G = null, plot;
    function text() { if (!own) inp.value = isTr() ? "Kapı kodu: 4821#" : "Door code: 4821#"; }
    text(); document.addEventListener("langchange", text); ["input", "focus"].forEach(function (e) { inp.addEventListener(e, function () { own = true; }); }); // from here on the example belongs to the visitor
    var way = []; for (var i = 0; i <= 6; i++) way.push([i * .5, 0]); for (i = 1; i <= 6; i++) way.push([3, -i * .5]);
    var N = way.length - 1, lit = way.map(function () { return 0; });
    var LL = [[-9, 6], [-9, 5], [-7, 5], [-7, 3.2], [-5.8, 3.2], [-5.8, 1.9], [-4.6, 1.9], [-4.6, .7], [-3.4, .7], [-3.4, -.5], [-2.3, -.5], [-2.3, -1.6], [-.1, -1.6], [-.1, -.8], [.75, -.8], [.75, .5], [.4, .5], [.4, 1.3], [-.4, 1.3], [-.4, 2], [-1.4, 2], [-1.4, 2.8], [-2.4, 2.8], [-2.4, 4], [-3.6, 4], [-3.6, 5], [-5, 5], [-5, 6.4], [-7, 6.4], [-7, 8]],
      LR = [[1.2, -5.2], [2.2, -5.2], [2.2, -6.4], [3.4, -6.4], [3.4, -7.4], [5, -7.4], [5, -9], [9, -9], [9, -7.4], [7.6, -7.4], [7.6, -6.2], [6.5, -6.2], [6.5, -4.8], [5.5, -4.8], [5.5, -3], [4.9, -3], [4.9, -1.8], [3.9, -1.8], [3.9, -1.1], [2.3, -1.1], [2.3, -1.9], [1.2, -1.9], [1.2, -5.2]];
    var SMOOTH = function (a) { a = Math.max(0, Math.min(1, a)); return a * a * (3 - 2 * a); };
    function land(p, pts, top, l, r) {
      var c = p.ctx, d = p.t * .16, q = pts.map(function (a) { return p.at(a[0], a[1]); });
      for (var pass = 0; pass < 2; pass++) q.forEach(function (b, i) {
        if (!i) return; var a = q[i - 1]; if (b[0] >= a[0]) return; var right = b[1] > a[1]; c.beginPath();
        if (!pass) { if (!right) return; c.moveTo(a[0], a[1] + d); c.lineTo(b[0], b[1] + d); c.lineTo(b[0] + p.t * .22, b[1] + d + p.t * .11); c.lineTo(a[0] + p.t * .22, a[1] + d + p.t * .11); c.fillStyle = "rgba(4,22,36,.35)"; }
        else { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(b[0], b[1] + d); c.lineTo(a[0], a[1] + d); c.fillStyle = right ? r : l; }
        c.fill();
      });
      c.beginPath(); q.forEach(function (a, i) { c[i ? "lineTo" : "moveTo"](a[0], a[1]); }); c.fillStyle = top; c.fill();
    }
    // a box around the parcel. w: how far its walls are up, lid: how far the lid is on
    function wall(p, x, y, z, a, b, h, fill) { var c = p.ctx, q = p.at(x + a[0], y + a[1]), s = p.at(x + b[0], y + b[1]); c.beginPath(); c.moveTo(q[0], q[1] - z); c.lineTo(s[0], s[1] - z); c.lineTo(s[0], s[1] - z - h); c.lineTo(q[0], q[1] - z - h); c.closePath(); c.fillStyle = fill; c.fill(); }
    function crate(p, x, y, z, w, lid, kind, size) {
      var h = p.t * .36 * w, r = .23, c = p.ctx;
      if (w > .02 && z >= 0) { var g = p.at(x, y); c.globalAlpha = .3; p.diamond(x - r + .1, y - r, r * 2 + .06, r * 2, "#041624"); c.globalAlpha = 1; }
      if (w > .02 && lid < 1) { wall(p, x, y, z, [-r, -r], [r, -r], h, "#8A661A"); wall(p, x, y, z, [-r, -r], [-r, r], h, "#A67C1E"); }
      if (size > .02 && lid < 1) p.put(atlas, kind, x, y, { z: z, k: .6 * size });
      if (w > .02) {
        wall(p, x, y, z, [-r, r], [r, r], h, "#D9AC2C"); wall(p, x, y, z, [r, -r], [r, r], h, "#A67C1E");
        if (lid > .02) {
          var o = (1 - lid) * .62; c.globalAlpha = Math.min(1, lid * 2); var u = p.at(x - r, y - r - o), v = p.at(x + r, y - r - o), s = p.at(x + r, y + r - o), t = p.at(x - r, y + r - o), zz = z + h;
          c.beginPath(); c.moveTo(u[0], u[1] - zz); c.lineTo(v[0], v[1] - zz); c.lineTo(s[0], s[1] - zz); c.lineTo(t[0], t[1] - zz); c.closePath(); c.fillStyle = "#F7D662"; c.fill(); c.globalAlpha = 1;
        }
        if (lid >= 1) { // the lock on its left face
          var m = p.at(x, y + r), e = p.t * .1; c.save(); c.translate(m[0], m[1] - z - h * .48); c.transform(1, .5, 0, 1, 0, 0); c.fillStyle = c.strokeStyle = "#17291F"; c.lineWidth = e * .26; c.fillRect(-e * .55, -e * .1, e * 1.1, e * .85); c.beginPath(); c.arc(0, -e * .1, e * .36, Math.PI, 0); c.stroke(); c.restore();
        }
      }
    }
    var KIND = ["p_clip", "p_bubble", "p_page", "p_photo"];
    function work(msg) { // really sealed with one key pair's secret and opened with the other's
      return k.then(function (K) {
        if (!K) return { code: "AES-256-GCM", plain: msg };
        var iv = crypto.getRandomValues(new Uint8Array(12));
        return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, K[0], new TextEncoder().encode(msg)).then(function (b) {
          return crypto.subtle.decrypt({ name: "AES-GCM", iv: iv }, K[1], b).then(function (t) { return { code: btoa(String.fromCharCode.apply(null, new Uint8Array(b))), plain: new TextDecoder().decode(t) }; });
        });
      });
    }
    // both results stand there from the start; the loop only replaces them, and from the moment the field is used it leaves them alone
    var last = null;
    function first() { if (own) return; work(inp.value).then(function (r) { if (own || last) return; mid.textContent = r.code; out.textContent = r.plain; }); }
    first(); document.addEventListener("langchange", function () { last = null; first(); });
    function tell(me, what) { me[what] = true; if (last !== me || !me.got || (me.auto && own)) return; if (what === "sealed") mid.textContent = me.got.code; else out.textContent = me.got.plain; }
    function start(auto) {
      var me = run = { t: 0, kind: KIND[n++ % 4], auto: auto, open: false, sealed: false }; if (auto && own) return;
      last = me; if (!auto) mid.textContent = out.textContent = "";
      work(inp.value || " ").then(function (r) { me.got = r; if (RED || me.sealed) tell(me, "sealed"); if (RED || me.open) tell(me, "open"); });
      // sent while the picture is out of sight, where it stands still: the answer does not wait for it
      if (!auto && !RED) { var q = cv.getBoundingClientRect(); setTimeout(function () { if (!me.sealed) tell(me, "sealed"); if (!me.open) tell(me, "open"); }, q.bottom > 40 && q.top < innerHeight - 40 ? 6500 : 300); }
    }
    // what stands still: the ground, both shores, the unlit tiles and the Mac
    Still($("#sealStill"), function (w, h) {
      var small = innerWidth <= 760, t = small ? w / 5.7 : Math.min(w / 6.6, 250); G = { t: t, ox: w / 2 - t * (small ? 1.62 : 1.72), oy: h - t * 1.42 };
      cv.style.left = G.ox - t * 1.36 + "px"; cv.style.top = G.oy - t * 1.05 + "px"; cv.style.width = t * 4.75 + "px"; cv.style.height = t * 2.1 + "px"; return G;
    }, function (p) {
      for (var x = -7; x < 12; x++) for (var y = -9; y < 9; y++) if (((x * 5 + y * 11) % 13 + 13) % 13 === 2 && p.at(x, y)[1] >= 0 && p.at(x + 1, y + 1)[1] <= p.h) p.diamond(x + .04, y + .04, .92, .92, "rgba(255,255,255,.03)");
      land(p, LL, "#DCEBF3", "#A9C3D1", "#86A7B9"); land(p, LR, "#1C6A9A", "#175A84", "#0F3D5C");
      way.forEach(function (q) { p.diamond(q[0] - .21, q[1] - .21, .42, .42, "rgba(127,178,208,.42)"); });
      p.put(atlas, "laptop", 3.1, -3.2, { k: 1 });
    });
    // what moves: a strip as large as the parcel's way, with the phone it starts from
    plot = new ISO.Plot(cv, function () { return { t: G.t, ox: G.t * 1.36, oy: G.t * 1.05 }; }, function (p, time, dt) {
      way.forEach(function (q, i) { var g = lit[i] = Math.max(0, lit[i] - dt * .9); if (g > 0 && i < N - 1) p.diamond(q[0] - .21, q[1] - .21, .42, .42, "rgba(244,201,63," + g.toFixed(3) + ")"); });
      wait -= dt; if (!RED && !run && wait <= 0) start(true);
      if (RED) crate(p, 2.5, 0, 0, 1, 1, "p_clip", 0);
      p.put(atlas, "phone", -.95, 0, { k: 1.12 });
      if (!run || RED) return;
      var T = run.t += dt, a = 0, S1 = 2.1, C = 3.1, i, f, pos, z = 0, w, lid, size;
      // onto the first tile, walls up, lid on; across; lid off, walls down, into the Mac
      if (T < S1) { f = SMOOTH(T / .7); pos = [-.75 + f * .75, 0]; z = Math.sin(f * Math.PI) * p.t * .2; size = f; w = SMOOTH((T - .8) / .5); lid = SMOOTH((T - 1.35) / .5); if (T > .6) lit[0] = 1; }
      else if (T < S1 + C) { a = (T - S1) / C * (N - 1); i = Math.floor(a); f = a - i; pos = [way[i][0] + (way[i + 1][0] - way[i][0]) * f, way[i][1] + (way[i + 1][1] - way[i][1]) * f]; z = Math.sin(f * Math.PI) * p.t * .09; w = lid = 1; size = 1; lit[i] = 1; if (!run.sealed) tell(run, "sealed"); }
      else { var U = T - S1 - C; pos = way[N - 1].slice(); lit[N - 1] = 1; lid = 1 - SMOOTH((U - .15) / .5); w = 1 - SMOOTH((U - .7) / .5); f = SMOOTH((U - 1.3) / .6); pos[1] -= f * .7; z = Math.sin(f * Math.PI) * p.t * .2; size = 1 - f * .96; if (U > .7 && !run.open) tell(run, "open"); if (U > 2) { run = null; wait = 2.6; return; } }
      crate(p, pos[0], pos[1], z, w, lid, run.kind, size);
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); own = true; [mid, out].forEach(function (x) { x.setAttribute("aria-live", "polite"); }); start(false); plot.repaint(); });
  }

  /* ---------- every device it runs on, in four groups on one strip of ground ----------
     Side by side the four canvases are four windows on the same path; on narrower screens each stands over its own words
     and shows the whole tiles of its part. The laptop and the iPhone are the owner's renders; the rest is drawn to stand next to them. */
  function fleet(atlas) {
    var H = 2.95, GR = { and: { off: 0, w: 2.7 }, mac: { off: 2.7, w: 3.1 }, win: { off: 5.8, w: 3 }, ios: { off: 8.8, w: 3.9 } }, box = $("#fleet"), pics = {}, still = {};
    // the path: tiles a quarter apart, lowest in front of the Mac's corner (number 16)
    var Y = function (i) { var k = ((i % 4) + 4) % 4; return 2.7 - .125 * Math.min(k, 4 - k); }, FIRST = 1, LAST = 49, STOP = { gw: 5, an: 8, mac: 16, win: 28, ip: 39, ph: 43, aw: 48 };
    var alone = function () { return innerWidth <= 1180; }, whole = function (x, A) { return !alone() || (x - .21 >= 0 && x + .21 <= A.w); };

    function rr(c, x, y, w, h, r) { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    function fill(c, col, x, y, w, h, r) { c.beginPath(); rr(c, x, y, w, h, r); c.fillStyle = col; c.fill(); }
    // lying on the ground at (X, Y), z above it: x runs right-down, y left-down, one unit is a tile
    function flat(p, X, Y0, z) { var d = p.d, t = p.t; p.ctx.setTransform(d * t / 2, d * t / 4, -d * t / 2, d * t / 4, d * X * t, d * (Y0 - z * .62) * t); }
    // standing on the ground with its lower left corner at (X, Y), leaning back a little, th behind its front
    function up(p, X, Y0, h, th) { var d = p.d, t = p.t; p.ctx.setTransform(d * t / 2, d * t / 4, -.13 * d * t, .655 * d * t, d * (X + .13 * h + th / 2) * t, d * (Y0 - .655 * h - th / 4) * t); }
    function shade(p, pts, blur, a) { // a soft shadow: the shape itself stays outside the canvas
      var c = p.ctx, d = p.d, t = p.t; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.shadowColor = "rgba(22,34,44," + a + ")"; c.shadowBlur = blur * t * d; c.shadowOffsetX = 9000; c.fillStyle = "#000";
      c.beginPath(); pts.forEach(function (q, i) { c[i ? "lineTo" : "moveTo"](q[0] * t * d - 9000, q[1] * t * d); }); c.fill(); c.restore();
    }
    // a screenshot made smaller in halves, so that it does not shimmer
    function mip(im, w) { var s = im, a = im.naturalWidth || im.width, b = im.naturalHeight || im.height; while (a / 2 > w) { var k = document.createElement("canvas"); k.width = a = Math.round(a / 2); k.height = b = Math.round(b / 2); k.getContext("2d").drawImage(s, 0, 0, a, b); s = k; } return s; }
    function glass(p, im, w, h, b, r, bg) { // bezel and picture, in the plane that is set
      var c = p.ctx; fill(c, "#0A0C10", 0, 0, w, h, r); if (!im) { fill(c, bg || "#DDE6EC", b, b, w - b * 2, h - b * 2, r - b); return; }
      c.save(); c.beginPath(); rr(c, b, b, w - b * 2, h - b * 2, Math.max(.01, r - b)); c.clip(); var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = Math.max((w - b * 2) / iw, (h - b * 2) / ih), s = mip(im, iw * k * p.t * p.d * .6);
      c.imageSmoothingQuality = "high"; c.drawImage(s, (w - iw * k) / 2, b, iw * k, ih * k); c.restore();
    }
    function rim(p, w, h, r, a) { var c = p.ctx, g = c.createLinearGradient(0, h, w, 0); g.addColorStop(0, a[0]); g.addColorStop(.5, a[1]); g.addColorStop(1, a[2]); fill(c, g, 0, 0, w, h, r); }

    function plain(p) { p.ctx.setTransform(p.d, 0, 0, p.d, 0, 0); }
    function standing(p, X, Y0, w, h, r, b, im, metal) {
      // its shadow runs back along the grid; a folded cover holds it up
      var q = [X + w / 2, Y0 + w / 4], s = h * .5; shade(p, [[X, Y0], q, [q[0] + s, q[1] - s / 2], [q[0] + s - .1, q[1] - s / 2 - .12], [X + s, Y0 - s / 2]], .06, .62);
      for (var i = 0; i <= 5; i++) { flat(p, X, Y0, i * .007); fill(p.ctx, i < 5 ? "#2B323B" : "#4A535F", w * .1, -h * .52, w * .9 - .05, h * .52, .06); }
      var n = Math.max(4, Math.round(.055 * p.t)); for (i = n; i > 0; i--) { up(p, X, Y0, h, .055 * i / n); rim(p, w, h, r, metal.side); }
      up(p, X, Y0, h, 0); rim(p, w, h, r, metal.rim); var c = p.ctx; c.translate(.012, .012); glass(p, im, w - .024, h - .024, b, r - .012);
    }
    function strap(p, X, Y0, w, len, dir, col, holes) { // from the case outwards, along the grid, narrower towards its end
      var c = p.ctx, a = w * .5, e = w * .36, y = dir * len;
      for (var i = 0; i < 4; i++) { flat(p, X, Y0, i * .012); c.beginPath(); c.moveTo(-a, 0); c.bezierCurveTo(-a, y * .3, -e, y * .35, -e, y * .55); c.lineTo(-e, y - dir * e); c.quadraticCurveTo(-e, y, 0, y); c.quadraticCurveTo(e, y, e, y - dir * e); c.lineTo(e, y * .55); c.bezierCurveTo(e, y * .35, a, y * .3, a, 0); c.closePath(); c.fillStyle = i < 3 ? col[0] : col[1]; c.fill(); }
      if (holes) for (i = 0; i < 5; i++) { c.beginPath(); c.arc(0, y * (.52 + i * .085), .022, 0, 7); c.fillStyle = col[0]; c.fill(); } else { fill(c, col[2], -e - .015, y - dir * .1 - .035, e * 2 + .03, .07, .02); }
    }
    function watch(p, X, Y0, w, h, r, metal, col, face) {
      var c = p.ctx, n = Math.max(6, Math.round(.13 * p.t)), g = function (a, b, u) { return [X + (a - b) / 2 + u, Y0 + (a + b) / 4 + (u ? .02 : 0)]; };
      shade(p, [g(-.05, -1.02, .05), g(.17, -1.02, .05), g(.17, 1.2, .05), g(-.05, 1.2, .05)], .035, .42);
      strap(p, X, Y0, w * .84, 1.02, -1, col, false); strap(p, X, Y0, w * .84, 1.2, 1, col, true);
      shade(p, [g(-w / 2, h / 2, 0), g(w / 2, h / 2, 0), g(w / 2, -h / 2, .16), g(-w / 2, -h / 2, .16)], .04, .5);
      for (var i = 0; i <= n; i++) { flat(p, X, Y0, .02 + .13 * i / n); c.translate(-w / 2, -h / 2); if (i > n * .35 && i < n * .8) { fill(c, i % 2 ? "#848C98" : "#59616D", w - .01, h * .2, .05, h * .24, .02); } rim(p, w, h, r, metal.side); }
      rim(p, w, h, r, metal.rim); c.translate(.016, .016); w -= .032; h -= .032; r -= .016; fill(c, "#07090C", 0, 0, w, h, r); face(c, w, h);
    }
    var STEEL = { side: ["#8E96A2", "#C3C9D1", "#5B636F"], rim: ["#F3F5F7", "#D4D9DF", "#AEB5BF"] }, DARK = { side: ["#474E59", "#6A727E", "#23282F"], rim: ["#8A929E", "#5F6773", "#4A515C"] };
    function tri(c, x, y, s, d) { c.beginPath(); c.moveTo(x - s * d * .5, y - s * .62); c.lineTo(x + s * d * .6, y); c.lineTo(x - s * d * .5, y + s * .62); c.closePath(); c.fill(); }
    var SCENE = {
      and: function (p) {
        standing(p, .3, 1.62, .83, 1.74, .11, .028, pics.and, DARK);
        watch(p, 1.72, 1.86, .52, .52, .26, DARK, ["#7E2119", "#A93226", "#D9DEE3"], function (c, w) { var m = w / 2; c.beginPath(); c.arc(m, m, w * .43, 0, 7); c.fillStyle = "#123E5C"; c.fill(); c.fillStyle = "#F4C93F"; c.beginPath(); c.arc(m, m, w * .2, 0, 7); c.fill(); c.fillStyle = "#17291F"; c.fillRect(m - w * .07, m - w * .085, w * .045, w * .17); c.fillRect(m + w * .025, m - w * .085, w * .045, w * .17); c.fillStyle = "#fff"; tri(c, m - w * .315, m, w * .09, -1); tri(c, m + w * .315, m, w * .09, 1); });
      },
      mac: function (p) { p.put(atlas, "laptop", 0, 0, { k: 1 }); },
      win: function (p) { // a screen on its foot, a keyboard and a mouse
        var c = p.ctx, X = .5, Y0 = 1.3, w = 2.14, h = 1.34, i, m = [X + w / 2, Y0 + w / 4]; shade(p, [[X + .2, Y0 + .3], [m[0], m[1] + .2], [m[0] + .62, m[1] - .11], [X + .82, Y0 - .01]], .07, .5);
        for (i = 0; i <= 5; i++) { flat(p, X + w * .25, Y0 + w * .125 + .2, i * .01); fill(c, i < 5 ? "#2B323B" : "#5F6773", -.4, -.3, .8, .5, .08); }
        up(p, X + w * .25 - .1, Y0 + w * .125 + .1, .4, .02); fill(c, "#3A414B", 0, 0, .2, .4, .02);
        for (i = 6; i > 0; i--) { up(p, X, Y0, h, .05 * i / 6); rim(p, w, h, .05, DARK.side); }
        up(p, X, Y0, h, 0); rim(p, w, h, .05, DARK.rim); c.translate(.012, .012); glass(p, pics.win, w - .024, h - .024, .03, .04, "#164F75");
        var K = [.62, 1.74]; shade(p, [K, [K[0] + .72, K[1] + .36], [K[0] + .5, K[1] + .5], [K[0] - .22, K[1] + .14]], .03, .5);
        for (i = 0; i <= 3; i++) { flat(p, K[0], K[1], i * .012); fill(c, i < 3 ? "#2B323B" : "#4A535F", 0, 0, 1.42, .48, .05); }
        for (var y = 0; y < 4; y++) for (var x = 0; x < 11; x++) { if (y === 3 && x > 2 && x < 8) { if (x === 3) fill(c, "#D9DEE3", .07 + 3 * .117, .05 + y * .098, .117 * 5 - .02, .078, .015); } else fill(c, "#D9DEE3", .07 + x * .117, .05 + y * .098, .097, .078, .015); }
        var M = [K[0] + .84, K[1] + .3]; shade(p, [[M[0], M[1]], [M[0] + .13, M[1] + .07], [M[0] + .02, M[1] + .13], [M[0] - .11, M[1] + .06]], .03, .5); for (i = 0; i <= 4; i++) { flat(p, M[0], M[1], i * .012); fill(c, i < 4 ? "#2B323B" : "#4A535F", 0, 0, .2, .3, .1); }
      },
      ios: function (p) {
        standing(p, .16, 1.6, 2.1, 1.515, .1, .045, pics.ios, DARK);
        watch(p, 3.14, 1.9, .44, .52, .14, STEEL, ["#1B3826", "#2B5A3D", "#D9DEE3"], function (c, w, h) { fill(c, "#0A6CDB", w * .1, h * .2, w * .8, h * .4, w * .16); c.fillStyle = "#fff"; tri(c, w * .5, h * .4, h * .13, 1); for (var i = 0; i < 3; i++) fill(c, "#343A43", w * (.1 + i * .28), h * .67, w * .24, h * .21, w * .08); });
        plain(p); p.put(atlas, "phone", p.fx, p.fy, { k: .94 });
      }
    };
    // parcels between the two computers and whatever is connected to them; a function of the time, so all four canvases agree
    var run = [], next = 0, n = 0, HOP = .23, KIND = ["p_bubble", "p_page", "p_clip", "p_photo"], WAY = [["an", "mac"], ["win", "ip"], ["gw", "win"], ["ph", "mac"], ["win", "an"], ["aw", "win"], ["mac", "ph"]];
    if (RED) run = [{ a: 12, b: 16, k: "p_photo" }, { a: 34, b: 28, k: "p_bubble" }];
    function trips(now) {
      if (RED) return; run = run.filter(function (r) { return now - r.t0 < Math.abs(r.b - r.a) * HOP; }); if (now < next) return;
      var w = WAY[n % WAY.length]; run.push({ a: STOP[w[0]], b: STOP[w[1]], t0: now, k: KIND[n++ % 4] }); next = now + 2.3;
    }
    $$(".grd", box).forEach(function (g) {
      var id = g.dataset.g, A = GR[id], cv = $$("canvas", g);
      still[id] = Still(cv[0], function (w, h) { var t = w / A.w; return id === "mac" ? { t: t, ox: 1.12 * t, oy: 1.85 * t } : { t: t, ox: 0, oy: 0 }; }, function (p) {
        var c = p.ctx, t = p.t, i, seed = 7 + A.off * 10 | 0; if (id === "ios") { var q = p.cell(1.98 * t, 2.2 * t); p.fx = q[0]; p.fy = q[1]; }
        for (i = FIRST; i <= LAST; i++) if (whole(i * .25 - A.off, A)) dia(c, (i * .25 - A.off) * t, Y(i) * t, t, "rgba(28,106,154,.17)");
        SCENE[id](p); plain(p);
      });
      new ISO.Plot(cv[1], function (w) { return { t: w / A.w, ox: 0, oy: 0 }; }, function (p) {
        var t = p.t, c = p.ctx, dy = p.h - H * t, now = performance.now() / 1000; trips(now);
        run.forEach(function (r) {
          var u = RED ? 0 : (now - r.t0) / HOP, i = Math.floor(u), f = u - i, n = Math.abs(r.b - r.a), s = r.b > r.a ? 1 : -1; if (u < 0 || i >= n) return;
          for (var k = i; k >= 0 && k > i - 5; k--) { var g = 1 - (u - k) * .24, x = (r.a + s * k) * .25 - A.off; if (g > 0 && x > -.3 && x < A.w + .3 && whole(x, A)) dia(c, x * t, Y(r.a + s * k) * t + dy, t, "rgba(244,186,40," + g.toFixed(3) + ")"); }
          var X = (r.a + s * (i + f)) * .25 - A.off, y0 = Y(r.a + s * i), y1 = Y(r.a + s * (i + 1)), z = RED ? 1 : Math.min(1, u / .8 + .05, (n - u) / .8 + .05); if (X < -.4 || X > A.w + .4) return; if (alone()) { z = Math.min(z, (X - .2) / .3, (A.w - .2 - X) / .3); if (z <= .02) return; }
          var q = p.cell(X * t, (y0 + (y1 - y0) * f) * t + dy); p.put(atlas, r.k, q[0], q[1], { z: Math.sin(f * Math.PI) * t * .1, k: .8 * z });
        });
      });
    });
    function dia(c, x, y, t, col) { var a = .21 * t, b = .105 * t; c.beginPath(); c.moveTo(x, y - b); c.lineTo(x + a, y); c.lineTo(x, y + b); c.lineTo(x - a, y); c.closePath(); c.fillStyle = col; c.fill(); }
    // the app's window on a desktop with a taskbar
    function desk(im) {
      var k = document.createElement("canvas"), c = k.getContext("2d"), hill = function (col, p) { c.fillStyle = col; c.beginPath(); c.moveTo(0, 900); p.forEach(function (y, i) { c.lineTo(i * 290, y); }); c.lineTo(1450, 900); c.fill(); }; k.width = 1450; k.height = 900;
      c.fillStyle = "#0F3D5C"; c.fillRect(0, 0, 1450, 900); hill("#1C6A9A", [330, 185, 330, 260, 115, 260]); hill("#5C9FC6", [560, 705, 560, 630, 485, 630]); hill("#DCEBF3", [780, 710, 855, 780, 640, 785]);
      c.drawImage(im, 170, 30, 1086, 773); c.fillStyle = "#1B2127"; c.fillRect(0, 838, 1450, 62); ["#7CC0F5", "#4fb0f5", "#F4C93F", "#0a7cff"].forEach(function (f, i) { c.fillStyle = f; c.fillRect(616 + i * 60, 852, 34, 34); }); return k;
    }
    // the screens show the owner's own pictures; they are fetched when the section comes near
    var io = new IntersectionObserver(function (es) {
      if (!es.some(function (e) { return e.isIntersecting; })) return; io.disconnect();
      [["and", "img/android-ana.webp"], ["ios", "img/mac-mesajlar.webp"], ["win", "img/win-pano.webp"]].forEach(function (a) { var im = new Image(); im.onload = function () { pics[a[0]] = a[0] === "win" ? desk(im) : im; still[a[0]].repaint(); }; im.src = a[1]; });
    }, { rootMargin: "900px" }); io.observe(box);
  }

  /* ---------- start ---------- */
  words(); clock(); setInterval(clock, 15000);
  document.addEventListener("langchange", words);
  var LAKE = ["#strait", "#windows"].map(function (q) { return { el: $(q), raf: 0, size: "" }; });
  function redraw(w) { cancelAnimationFrame(w.raf); w.raf = requestAnimationFrame(function () { var k = w.el.offsetWidth + "x" + w.el.offsetHeight; if (k !== w.size) { shores(w.el); w.size = w.el.offsetWidth + "x" + w.el.offsetHeight; } }); }
  LAKE.forEach(function (w) { new ResizeObserver(function () { redraw(w); }).observe(w.el); document.addEventListener("langchange", function () { w.size = ""; redraw(w); }); shores(w.el); });
  window.SynapsePage = { shores: function () { LAKE.forEach(function (w) { shores(w.el); }); } };
})();
