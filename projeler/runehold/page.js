/* Runehold: the hold that wakes, the gate, the road, the element arena, the character sheet, the armies, the nine maps.
   Every figure is a strip from the game: sprites.json gives each one its frame size (w, h), frame count (n), speed (fps),
   body height (b), and where the feet are: c from the left, f up from the bottom. Nothing is drawn larger than 1.1 of its file. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); }, all = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  var RED = ISO.REDUCED, L = ST.L, root = document.documentElement, main = document.querySelector("main"), PI = Math.PI;
  var tr = function () { return root.dataset.lang === "tr"; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var out = function (k) { return 1 - Math.pow(1 - k, 3); };
  function seeded(s) { s = (s * 7919 + 13) % 2147483647; return function () { s = s * 48271 % 2147483647; return s / 2147483647; }; }
  function off(w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  function mix(a, b, k) { return "rgb(" + a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); }).join(",") + ")"; }

  /* ---------- pictures and sprite strips ---------- */
  var pics = {}, table = null;
  function pic(u) { return pics[u] || (pics[u] = new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = "img/" + u; })); }
  function sheet() { return table || (table = fetch("img/sprites/sprites.json?v=2").then(function (r) { return r.json(); })); }
  function strip(s, a) { return sheet().then(function (J) { var m = J[s][a]; return pic("sprites/" + m.file + "?v=2").then(function (im) { return { im: im, m: m, s: s }; }); }); }
  function strips(list) { return Promise.all(list.map(function (e) { return strip(e[0], e[1]); })).then(function (A) { var o = {}; A.forEach(function (x, i) { o[list[i][0]] = x; }); return o; }); }
  // one frame with the feet on (x, y)
  function frame(c, S, i, x, y, k, a) {
    var m = S.m; if (a != null) { if (a <= 0) return; c.globalAlpha = a; }
    c.drawImage(S.im, (i % m.n) * m.w, 0, m.w, m.h, x - m.c * k, y - (m.h - m.f) * k, m.w * k, m.h * k); c.globalAlpha = 1;
  }
  function art(c, im, x, y, w, ax, ay, a) { var k = w / im.width; if (a != null) { if (a <= 0) return; c.globalAlpha = a; } c.drawImage(im, x - im.width * ax * k, y - im.height * ay * k, w, im.height * k); c.globalAlpha = 1; }

  // the temple asleep and awake are two renders cropped differently: laid over each other, the sleeping one is 1.5 % smaller and starts 10 and 9 px further in
  function temple(c, im, awake, x, y, w, a) { var q = w / 560, k = awake ? 1 : .985, d = awake ? 0 : q; if (a != null) { if (a <= 0) return; c.globalAlpha = a; } c.drawImage(im, x - .27 * w + 10 * d, y - 333.7 * q + 9 * d, im.width * q * k, im.height * q * k); c.globalAlpha = 1; }

  // light is baked once into small pictures and only stamped afterwards
  function glow(col) { var c = off(96, 96), g = c.getContext("2d"), r = g.createRadialGradient(48, 48, 0, 48, 48, 48); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.18, "rgba(" + col + ",.95)"); r.addColorStop(.45, "rgba(" + col + ",.35)"); r.addColorStop(1, "rgba(" + col + ",0)"); g.fillStyle = r; g.fillRect(0, 0, 96, 96); return c; }
  function pool(col) { var c = off(128, 64), g = c.getContext("2d"); g.scale(1, .5); var r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(" + col + ",.62)"); r.addColorStop(.5, "rgba(" + col + ",.2)"); r.addColorStop(1, "rgba(" + col + ",0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c; }
  var ORB = { fire: glow("255,150,60"), ice: glow("130,210,255"), holy: glow("255,220,140") }, POOL = { fire: pool("255,140,50"), ice: pool("120,200,245"), holy: pool("255,215,140") };
  function stamp(c, im, x, y, w, a) { c.globalAlpha = clamp(a, 0, 1); var h = w * im.height / im.width; c.drawImage(im, x - w / 2, y - h / 2, w, h); c.globalAlpha = 1; }
  // sparks and shards
  function Dust() { this.p = []; }
  Dust.prototype.burst = function (x, y, el, n, s) { for (var i = 0; i < n; i++) { var a = Math.random() * 2 * PI, v = (.3 + Math.random()) * s; this.p.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6 - s * .9, g: el === "ice" ? s * 3 : s * .6, t: 0, d: .5 + Math.random() * .6, r: 1.5 + Math.random() * 3, el: el }); } };
  Dust.prototype.rise = function (x, y, w, s) { this.p.push({ x: x + (Math.random() - .5) * w, y: y + (Math.random() - .5) * w * .3, vx: (Math.random() - .5) * 14, vy: -s * (.5 + Math.random()), g: 0, t: 0, d: 1.6 + Math.random() * 1.8, r: 1 + Math.random() * 2.2, el: "fire", w: Math.random() * 6 }); };
  Dust.prototype.draw = function (c, dt) {
    this.p = this.p.filter(function (q) { return (q.t += dt) < q.d; });
    this.p.forEach(function (q) { q.vy += q.g * dt; q.x += (q.vx + (q.w ? Math.sin(q.t * 2.4 + q.w) * 14 : 0)) * dt; q.y += q.vy * dt; c.globalAlpha = 1 - q.t / q.d; c.fillStyle = q.el === "ice" ? "#CDEFFF" : q.el === "holy" ? "#FFE7A8" : "#FFB45E"; c.fillRect(q.x, q.y, q.r, q.r); }); c.globalAlpha = 1;
  };

  // the runes on the game's obelisks, cut with straight strokes in a 10 × 16 box
  var RUNE = { R: "M2 16V0L8 4L2 8L8 16", U: "M2 16V0L8 5V16", N: "M5 0V16M1.5 6L8.5 10", E: "M1 16V0L5 5L9 0V16", H: "M1.5 0V16M8.5 0V16M1.5 6L8.5 10", O: "M1 16L8.5 6L5 1L1.5 6L9 16", L: "M3 16V0L8 5", D: "M1 0V16L9 0V16L1 0V16" };

  /* ---------- grain for the slabs and the panel, made here once ---------- */
  function texture(name, n, paint) { var c = off(n, n); paint(c.getContext("2d"), n); c.toBlob(function (b) { if (b) main.style.setProperty(name, "url(" + URL.createObjectURL(b) + ")"); }); return c; }
  var grain = texture("--grain", 260, function (g, n) {
    var r = seeded(4); for (var i = 0; i < 5200; i++) { g.fillStyle = r() < .5 ? "rgba(30,22,14," + r() * .16 + ")" : "rgba(255,248,235," + r() * .16 + ")"; g.fillRect(r() * n, r() * n, 1 + r() * 2, 1 + r() * 1.4); }
    g.strokeStyle = "rgba(40,30,20,.2)"; for (i = 0; i < 5; i++) { var x = r() * n, y = r() * n; g.beginPath(); g.moveTo(x, y); for (var k = 0; k < 4; k++) g.lineTo(x += r() * 26 - 8, y += r() * 18 - 4); g.stroke(); }
  });
  texture("--weave", 44, function (g) { g.strokeStyle = "rgba(255,240,220,.05)"; g.lineWidth = 1.4; g.beginPath(); [[22, 0], [0, 22], [44, 22], [22, 44]].forEach(function (p) { g.moveTo(p[0], p[1] - 14); g.lineTo(p[0] + 14, p[1]); g.lineTo(p[0], p[1] + 14); g.lineTo(p[0] - 14, p[1]); g.closePath(); }); g.stroke(); });

  /* ---------- figures standing in the page ---------- */
  var figs = [], figT = 0;
  function figure(el) {
    if (el._f) return; el._f = { on: false, i: -1 };
    strip(el.dataset.s, el.dataset.a).then(function (S) {
      var m = S.m, k = Math.min(1.1, +el.dataset.k), cv = off(m.w, m.h); cv.style.cssText = "width:" + m.w * k + "px;height:" + m.h * k + "px;left:" + -m.c * k + "px;top:" + -(m.h - m.f) * k + "px";
      el.appendChild(cv); var f = el._f; f.S = S; f.c = cv.getContext("2d"); f.o = Math.random() * 2; f.set = function (i) { if (i === f.i) return; f.i = i; f.c.clearRect(0, 0, m.w, m.h); f.c.drawImage(S.im, i * m.w, 0, m.w, m.h, 0, 0, m.w, m.h); };
      f.set(/attack|cast/.test(el.dataset.a) && RED ? 6 : 0); figs.push(f); ST.onScreen(el, function (on) { f.on = on; wakeFigs(); });
    });
  }
  function wakeFigs() { if (!figT && !RED && figs.some(function (f) { return f.on; })) figT = setInterval(function () {
    var t = performance.now() / 1000, any = false; figs.forEach(function (f) { if (!f.on) return; any = true; var m = f.S.m, n = m.n / m.fps, rest = m.n === 12 ? 1.1 : 0, u = (t + f.o) % (n + rest); f.set(u < n ? Math.min(m.n - 1, Math.floor(u * m.fps)) : 0); });
    if (!any) { clearInterval(figT); figT = 0; } }, 60); }

  /* ---------- the hold ---------- */
  var hold = $("hold");
  (function () {
    var SOLD = [["hero", "cast_se"], ["knight", "attack_se"], ["archer", "attack_se"], ["swordsman", "attack_se"], ["cleric", "attack_se"], ["healer", "attack_se"]];
    var BEAST = [["orc_warrior", "walk_sw"], ["fire_imp", "walk_sw"], ["ice_golem", "walk_sw"], ["cinder_cultist", "walk_sw"], ["frost_wolf", "walk_sw"], ["ash_ghoul", "walk_sw"], ["brute_warlord", "walk_sw"], ["hellhound", "walk_sw"]];
    var font = document.fonts ? Promise.race([document.fonts.load("800 100px Cinzel", "RUNEHOLD"), new Promise(function (r) { setTimeout(r, 2500); })]) : Promise.resolve();
    Promise.all([strips(SOLD.concat(BEAST)), pic("art/human_temple_dormant.webp?v=2"), pic("art/human_temple_active.webp?v=2"), pic("art/rune_obelisk_awake.webp?v=2"), font]).then(function (A) {
      var S = A[0], field = $("field"), ground = $("ground"), lit = $("lit"), awake = false, wave = 0, CX = 1.4, CY = 1.4, FAR = 15, D, litGround = null, litWall = null, walls, plot, ring = -1, painted = "", dust = new Dust(), shots = [], rings = [], marks = [];
      var TILE = ["#37322B", "#332E28", "#3B362F", "#302B25", "#352F29"].map(rgb), FIRE = rgb("#D2742E");
      var RSLAB = [[7, 2, "R"], [4, 6, "U"], [9, 4, "N"], [6, 5, "E"], [7, 8, "H"], [11, 6, "O"], [9, 9, "L"], [12, 3, "D"]];

      /* the ground and the two walls of letters, painted once per size, asleep and lit */
      function tiles(c, light) {
        var r = seeded(11), T = plot.t, dy = field.offsetTop, H = ground.clientHeight, W = ground.clientWidth, o = [plot.ox, plot.oy + dy];
        var n = Math.ceil(Math.max(W / T, H / T * 2)) + 4;
        for (var s = -n; s < 2 * n; s++) for (var y = -n; y <= n; y++) {
          var x = s - y, a = r(), b = r(), e = r(), sx = o[0] + (x - y) * T / 2, sy = o[1] + (x + y) * T / 4;
          if (sx < -T || sx > W + T || sy < -T || sy > H + T) continue;
          var d = Math.hypot(x + .5 - CX, y + .5 - CY), paved = d < 5.4 + a * 5.5, f = .7 * Math.exp(-d * d / 26);
          if (!paved && !light && b > .14) continue;
          var base = paved || b < .14 ? TILE[Math.floor(b * 4.99)] : TILE[1], g = paved ? T * .012 : 0;
          if (light) f *= .8 + e * .32;
          c.beginPath(); c.moveTo(sx, sy + g); c.lineTo(sx + T / 2 - g * 2, sy + T / 4); c.lineTo(sx, sy + T / 2 - g); c.lineTo(sx - T / 2 + g * 2, sy + T / 4); c.closePath();
          c.fillStyle = light ? mix(base, FIRE, f) : mix(base, [22, 22, 26], paved ? .12 : 0); c.fill();
          if (!paved) continue;
          c.lineWidth = 1.2; c.strokeStyle = light ? "rgba(255,206,150," + (.06 + f * .4) + ")" : "rgba(255,240,220,.07)"; c.beginPath(); c.moveTo(sx - T / 2 + g * 2, sy + T / 4); c.lineTo(sx, sy + g); c.lineTo(sx + T / 2 - g * 2, sy + T / 4); c.stroke();
          c.strokeStyle = "rgba(0,0,0,.34)"; c.lineWidth = Math.max(1.5, T * .022); c.beginPath(); c.moveTo(sx - T / 2 + g * 2, sy + T / 4); c.lineTo(sx, sy + T / 2 - g); c.lineTo(sx + T / 2 - g * 2, sy + T / 4); c.stroke();
          if (e < .16) { c.strokeStyle = "rgba(0,0,0,.3)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(sx - T * .2, sy + T * .2); c.lineTo(sx - T * .05, sy + T * .24); c.lineTo(sx + T * .04, sy + T * .2); c.lineTo(sx + T * .2, sy + T * .29); c.stroke(); }
        }
        RSLAB.forEach(function (q) { if (plot.mode !== "wide" && (q[0] + q[1]) * T / 4 + plot.oy > plot.h * .84) return; carve(c, q[2], o[0] + (q[0] - q[1]) * T / 2, o[1] + (q[0] + q[1]) * T / 4, light); });
      }
      function carve(c, ch, x, y, light) {
        var T = plot.t, p = new Path2D(RUNE[ch]), k = T * .034;
        c.save(); c.transform(.7071, .3536, -.7071, .3536, x, y + T * .02); c.translate(T * .7071 / 2 - 5 * k, T * .7071 / 2 - 8 * k); c.scale(k, k); c.lineCap = "square";
        c.lineWidth = 1.7; c.strokeStyle = light ? "#7A2E08" : "#1C1814"; c.stroke(p); c.lineWidth = light ? 1 : .5; c.strokeStyle = light ? "#FFC98A" : "rgba(255,240,220,.1)"; if (!light) c.translate(.7, .7); c.stroke(p); c.restore();
      }
      function wall(c, word, x, y, s, size, light) { // s: 1 runs down to the right, −1 up to the right; (x, y) is the foot of the first letter
        c.font = "800 " + size + "px Cinzel, serif"; var gap = size * .035, adv = Array.from(word).map(function (ch) { return c.measureText(ch).width + gap; }), len = adv.reduce(function (a, b) { return a + b; }, 0), dep = size * .15, ph = size * .13;
        var set = function (dx, dy) { c.setTransform(D * .7071, D * s * .35355, 0, D * .866, D * (x + dx), D * (y + dy)); };
        var ink = light ? { f0: "#FFE2B4", f1: "#A9713F", s0: "#8A4319", s1: "#3B261A", p: "#7E4C28", q: "#4A2F1D", t: "#B87339" } : { f0: "#A09585", f1: "#8D8273", s0: "#4F473D", s1: "#453E35", p: "#4A433A", q: "#38322B", t: "#5B5348" };
        var gr = function (a, b) { var g = c.createLinearGradient(s > 0 ? 0 : len, 0, s > 0 ? len : 0, 0); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
        // the plinth: a long block with one rune per letter
        var pad = size * .07, back = dep + pad, px = s * .7071 * back, py = -.35355 * back;
        set(px * .5 * 0, 0); c.fillStyle = "rgba(0,0,0,.28)"; c.beginPath(); c.moveTo(-pad, 0); c.lineTo(len + pad, 0); c.lineTo(len + pad + size * .5, -size * .06 * s); c.lineTo(size * .3, -size * .06 * s); c.closePath(); c.fill();
        c.fillStyle = gr(ink.p, ink.q); c.fillRect(-pad, -ph, len + pad * 2, ph);
        c.setTransform(D, 0, 0, D, D * x, D * y); var a0 = [-pad * .7071, -pad * s * .35355 - ph * .866], a1 = [(len + pad) * .7071, (len + pad) * s * .35355 - ph * .866];
        var g2 = c.createLinearGradient(s > 0 ? a0[0] : a1[0], 0, s > 0 ? a1[0] : a0[0], 0); g2.addColorStop(0, ink.t); g2.addColorStop(1, ink.q); c.fillStyle = g2;
        c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(a1[0], a1[1]); c.lineTo(a1[0] + px, a1[1] + py); c.lineTo(a0[0] + px, a0[1] + py); c.closePath(); c.fill();
        var end = s > 0 ? a1 : a0; c.fillStyle = light ? "#2E2019" : "#2A251F"; c.beginPath(); c.moveTo(end[0], end[1]); c.lineTo(end[0] + px, end[1] + py); c.lineTo(end[0] + px, end[1] + py + ph * .866); c.lineTo(end[0], end[1] + ph * .866); c.closePath(); c.fill();
        // letters: back to front, then the face
        var by = -ph, off0 = pad * .5, letters = function () { var u = 0; Array.from(word).forEach(function (ch, i) { c.fillText(ch, u + gap / 2, by); u += adv[i]; }); };
        for (var i = Math.round(dep); i >= 0; i--) { set(s * .7071 * (off0 + i), -.35355 * (off0 + i)); c.fillStyle = i ? gr(ink.s0, ink.s1) : gr(ink.f0, ink.f1); letters(); }
        // chips in the stone, only on the face
        c.globalCompositeOperation = "source-atop"; var r = seeded(word.charCodeAt(0)), u = 0;
        c.strokeStyle = "rgba(20,12,6,.3)"; c.lineWidth = 1.4; for (i = 0; i < 34; i++) { var qx = r() * len, qy = by - r() * size * .7; c.beginPath(); c.moveTo(qx, qy); c.lineTo(qx + r() * 14 - 4, qy + r() * 16); c.lineTo(qx + r() * 24 - 8, qy + 10 + r() * 20); c.stroke(); }
        c.fillStyle = c.createPattern(grain, "repeat"); c.globalAlpha = light ? .55 : .8; c.fillRect(-pad, -size, len + pad * 2, size); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
        set(0, 0); Array.from(word).forEach(function (ch, i) { var k = ph * .052; c.save(); c.translate(u + adv[i] / 2 - 5 * k, -ph * .92); c.scale(k, k); c.lineWidth = 2; c.strokeStyle = light ? "#FFC27A" : "#1F1A16"; c.stroke(new Path2D(RUNE[ch])); c.restore(); u += adv[i]; });
        c.setTransform(D, 0, 0, D, 0, 0); return len;
      }
      function wallsOn(c, light) {
        var T = plot.t, dy = field.offsetTop, foot = function (x, y) { return [plot.ox + (x - y) * T / 2, plot.oy + dy + (x + y) * T / 4]; }, span = 7.2 * T * .7071;
        c.font = "800 100px Cinzel, serif"; var wd = function (w) { return Array.from(w).reduce(function (a, ch) { return a + c.measureText(ch).width + 3.5; }, 0) / 100; }, size = span / Math.max(wd("RUNE"), wd("HOLD"));
        var a = foot(-1.25, 1.35 + wd("RUNE") * size / (T * .7071)), b = foot(1.35, -1.25); wall(c, "RUNE", a[0], a[1], -1, size, light); wall(c, "HOLD", b[0], b[1], 1, size, light);
      }
      function sized(cv) { cv.width = Math.round(ground.clientWidth * D); cv.height = Math.round(ground.clientHeight * D); var c = cv.getContext("2d"); c.setTransform(D, 0, 0, D, 0, 0); return c; }
      function still(c, light, a) { var T = plot.t, dy = field.offsetTop, wide = plot.mode === "wide", ob = plot.at(wide ? 11.3 : 4.5, wide ? 1.6 : -.7); art(c, A[3], ob[0], ob[1] + dy, T * 1.5, .19, .9, a); temple(c, A[light ? 2 : 1], light, plot.ox, plot.oy + dy, T * 4.42, a); }
      function repaint() {
        var key = ground.clientWidth + "/" + ground.clientHeight + "/" + devicePixelRatio; if (key === painted || !ground.clientWidth) return; painted = key;
        D = Math.min(1.5, devicePixelRatio || 1); walls = plot.mode === "wide";
        var c = sized(ground), w; tiles(c, false); still(c, awake); if (walls) { w = off(1, 1); wallsOn(sized(w), false); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(w, 0, 0); w.width = w.height = 0; }
        if (awake) { gather(); wave = FAR; spread(FAR); }
        hold.style.setProperty("--ry", (field.offsetTop + plot.oy - plot.t * 1.92) + "px"); hold.style.setProperty("--rx", (plot.ox + plot.t * 1.12) + "px"); hold.classList.add("drawn");
      }
      /* The light spreads from the temple door over the grid, one ring of tiles after another. The lit pictures exist only while it
         travels, and #lit is touched once per ring, not once per frame. */
      function gather() { litGround = off(1, 1); tiles(sized(litGround), true); litWall = off(1, 1); if (walls) wallsOn(sized(litWall), true); sized(lit); ring = -1; }
      function let_go() { [litGround, litWall].forEach(function (c) { if (c) c.width = c.height = 0; }); litGround = litWall = null; }
      function spread(r) {
        var step = r >= FAR ? 99 : r < 2 ? Math.floor(r * 5) / 5 : Math.floor(r); if (step === ring || !litGround) return; ring = step;
        var c = lit.getContext("2d"), T = plot.t, dy = field.offsetTop, W = lit.width, H = lit.height; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
        var n = Math.floor(r) + .5, q = function (x, y) { return [(plot.ox + (x - y) * T / 2) * D, (plot.oy + dy + (x + y) * T / 4) * D]; }, k = [q(CX + .1 - n, CY + .1 - n), q(CX + .1 + n, CY + .1 - n), q(CX + .1 + n, CY + .1 + n), q(CX + .1 - n, CY + .1 + n)];
        c.save(); if (r < FAR) { c.beginPath(); k.forEach(function (p, i) { c[i ? "lineTo" : "moveTo"](p[0], p[1]); }); c.clip(); } c.drawImage(litGround, 0, 0); c.restore();
        c.setTransform(D, 0, 0, D, 0, 0); still(c, true, clamp(r / 2, 0, 1)); c.setTransform(1, 0, 0, 1, 0, 0);
        if (walls) for (var i = 0, m = 48, w = W / m; i < m; i++) { var d = Math.abs((i + .5) * w / D - plot.ox) / (T / 2) - 1.4; c.globalAlpha = r >= FAR ? 1 : clamp((r - d) * .8, 0, 1); if (c.globalAlpha) c.drawImage(litWall, Math.floor(i * w), 0, Math.ceil(w), H, Math.floor(i * w), 0, Math.ceil(w), H); } c.globalAlpha = 1;
        if (r >= FAR) { let_go(); under(true); }
      }
      // #lit flickers a little, so the temple underneath has to be the same one
      function under(on) { var T = plot.t, y = plot.oy + field.offsetTop, c = ground.getContext("2d"), x = plot.ox - T * 1.24; c.setTransform(D, 0, 0, D, 0, 0); c.save(); c.beginPath(); c.rect(x, 0, T * 2.48, y + T * .62); c.clip(); c.clearRect(x, 0, T * 2.48, y + T * .62); tiles(c, false); temple(c, A[on ? 2 : 1], on, plot.ox, y, T * 4.42); c.restore(); }

      /* who stands where; +x is the way the soldiers face, the beasts come down the lanes */
      var men = [
        { s: "hero", x: 2.7, y: 1.5, kind: "bolt", reach: 9, pw: 34, cd: .9, home: 1 }, { s: "knight", x: 3.7, y: 2.9, kind: "cut", reach: 2.3, pw: 30, cd: .5, home: 1 }, { s: "archer", x: 2.1, y: 3.3, kind: "arrow", reach: 8, pw: 15, cd: .8, home: 1 },
        { s: "swordsman", x: 3.5, y: 4.4, kind: "cut", reach: 2.3, pw: 24, cd: .5 }, { s: "cleric", x: 1.3, y: 5.1, kind: "holy", reach: 8, pw: 18, cd: 1.3 }, { s: "archer", x: 3, y: 6.1, kind: "arrow", reach: 8, pw: 15, cd: .9 }, { s: "healer", x: .3, y: 3, kind: "none", reach: 9, pw: 0, cd: 2.2 }];
      men.forEach(function (m, i) { m.t = -1; m.wait = .4 + i * .35; m.in = m.home ? 1 : 0; });
      var LANE = [5.1, 6.4, 7.7, 5.7, 7, 8.4, 6], foes = LANE.map(function (x, i) { var b = BEAST[(i * 3) % 8][0]; return born({ lane: i }, b, -i * 1.1); }), nextB = 7;
      function born(f, s, y) { f.s = s; f.el = /golem|wolf/.test(s) ? "ice" : "fire"; f.hp = f.max = /golem|brute/.test(s) ? 120 : /orc/.test(s) ? 90 : 60; f.x = innerWidth > 760 ? LANE[f.lane] : 4.7 + (LANE[f.lane] - 5.1) * .5; f.y = y; f.t = Math.random(); f.out = 0; f.sp = /wolf|hound/.test(s) ? .72 : .48; f.hit = 0; f.seen = false; return f; }
      function hurt(f, n, el) { if (f.out || f.y < 0) return; f.hp -= n * (el === "ice" || el === "fire" ? (el === f.el ? .75 : 1.5) : 1); f.hit = .16; var p = plot.at(f.x, f.y), T = plot.t; dust.burst(p[0], p[1] - T * .5, el || "fire", el ? 10 : 4, T * .8); if (f.hp <= 0) { f.out = .001; dust.burst(p[0], p[1] - T * .4, f.el, 22, T * 1.1); } }
      function aim(m) { var b = null; foes.forEach(function (f) { if (f.out || f.y < .5) return; var d = Math.hypot(f.x - m.x, f.y - m.y); if (d < m.reach && (!b || f.y > b.y)) b = f; }); return b; }
      function strike(m, f) {
        if (!f || m.kind === "none") return; var T = plot.t, a = plot.at(m.x + .5, m.y); a = [a[0], a[1] - T * .62];
        if (m.kind === "cut") { hurt(f, m.pw); return; }
        shots.push({ a: a, f: f, t: 0, d: m.kind === "arrow" ? .26 : .42, kind: m.kind, el: m.kind === "bolt" ? (f.el === "ice" ? "fire" : "ice") : m.kind === "holy" ? "holy" : null, pw: m.pw });
      }
      var act = function (n) { return awake ? n : Math.min(n, 3); };

      plot = new ISO.Plot(field, function (w, h) {
        if (innerWidth > 760) { var v = Math.max(700, h - 250), T = Math.min(w / 11.2, (v - 70) / 6.6, 139); return { mode: "wide", t: T, ox: w / 2, oy: 84 + T * 2.5 + Math.max(0, v - 70 - T * 6.6) * .4 }; }
        var t = w / 5.6; return { mode: "small", t: t, ox: w * .44, oy: t * 2.7 + 24 };
      }, function (p, time, dt) {
        var c = p.ctx, T = p.t, k = T * .0076; if (!plot) return;
        if (awake && wave < FAR) { wave = Math.min(FAR, wave + dt * 8.5); spread(wave); }
        if (wave > 0 && wave < FAR && awake) { // the edge of the light lifts the slabs it passes
          var r = Math.floor(wave) + 1, ph = wave % 1; for (var i = -r; i <= r; i++) [[i, -r], [i, r], [-r, i], [r, i]].forEach(function (e) { var x = Math.round(CX + e[0] - .4), y = Math.round(CY + e[1] - .4), q = p.at(x, y), up = Math.sin(ph * PI) * T * .1; if (q[0] < -T || q[0] > p.w + T || q[1] > p.h || q[1] < 0) return; c.globalAlpha = .75 * (1 - ph * .5) * clamp(1.2 - r / 13, 0, 1); c.fillStyle = "#F2A154"; c.beginPath(); c.moveTo(q[0], q[1] - up); c.lineTo(q[0] + T / 2, q[1] + T / 4 - up); c.lineTo(q[0], q[1] + T / 2 - up); c.lineTo(q[0] - T / 2, q[1] + T / 4 - up); c.closePath(); c.fill(); }); c.globalAlpha = 1;
        }
        marks = marks.filter(function (m) { m.t += dt; var q = 1 - m.t / .5; if (q <= 0) return false; c.globalAlpha = q; c.strokeStyle = "#FFD79A"; c.lineWidth = 2.5; var s = .5 + m.t; c.beginPath(); c.moveTo(m.x, m.y - T / 4 * s); c.lineTo(m.x + T / 2 * s, m.y); c.lineTo(m.x, m.y + T / 4 * s); c.lineTo(m.x - T / 2 * s, m.y); c.closePath(); c.stroke(); c.globalAlpha = 1; return true; });

        // beasts
        var n = act(foes.length), list = [];
        foes.forEach(function (f, i) {
          if (f.out) { f.out += dt; if (f.out > .55) born(f, BEAST[nextB++ % 8][0], -.4 - Math.random() * 1.6); }
          else if (i < n || f.y > 0) { f.y += dt * f.sp; f.t += dt; if (f.hit > 0) f.hit -= dt; if (f.y > 5.2) hurt(f, 500, f.el === "ice" ? "fire" : "ice"); }
          if (f.y > -.35 && !f.seen) { f.seen = true; if (!RED) rings.push({ x: f.x, y: f.y + .2, t: 0, el: f.el }); }
          list.push({ d: f.x + f.y, f: f });
        });
        men.forEach(function (m) {
          m.in = clamp(m.in + (m.home || awake && wave > Math.hypot(m.x - CX, m.y - CY) + 1 ? dt * 2.5 : -dt * 2), 0, 1);
          if (m.t < 0) { m.wait -= dt; if (m.wait <= 0 && m.in === 1 && aim(m)) { m.t = 0; m.done = false; } }
          else { m.t += dt; var i = Math.floor(m.t * S[m.s].m.fps * .8); if (i >= 7 && !m.done) { m.done = true; strike(m, m.goal && !m.goal.out ? m.goal : aim(m)); m.goal = null; } if (i >= 12) { m.t = -1; m.wait = m.cd * (.5 + Math.random()); } }
          list.push({ d: m.x + m.y, m: m });
        });
        rings = rings.filter(function (g) { g.t += dt; var q = 1 - g.t / .9; if (q <= 0) return false; var e = p.at(g.x, g.y); stamp(c, POOL[g.el], e[0], e[1], T * 2.2, q); return true; });
        shots.forEach(function (s) { if (!s.el || s.t > 1) return; var b = p.at(s.f.x, s.f.y), g = Math.min(1, s.t); stamp(c, POOL[s.el], s.a[0] + (b[0] - s.a[0]) * g, s.a[1] + T * .62 + (b[1] - s.a[1] - T * .62) * g, T * 2, .8); });
        list.sort(function (a, b) { return a.d - b.d; }).forEach(function (e) {
          if (e.m) { var m = e.m, q = p.at(m.x, m.y); frame(c, S[m.s], m.t < 0 ? 0 : Math.min(11, Math.floor(m.t * S[m.s].m.fps * .8)), q[0], q[1], k, m.in); return; }
          var f = e.f; q = p.at(f.x, f.y); var a = f.out ? 1 - f.out / .5 : clamp((f.y + .35) * 2, 0, 1); if (a <= 0) return;
          frame(c, S[f.s], Math.floor(f.t * S[f.s].m.fps * .75), q[0] + (f.hit > 0 ? 4 : 0), q[1], k, a);
          if (!f.out && f.hp < f.max) { var bw = T * .42, by = q[1] - S[f.s].m.b * k - 14; c.fillStyle = "#120E0B"; c.fillRect(q[0] - bw / 2 - 1, by - 1, bw + 2, 6); c.fillStyle = "#C93A26"; c.fillRect(q[0] - bw / 2, by, bw * Math.max(0, f.hp / f.max), 4); }
        });
        shots = shots.filter(function (s) {
          s.t += dt / s.d; var b = p.at(s.f.x, s.f.y), g = Math.min(1, s.t), x = s.a[0] + (b[0] - s.a[0]) * g, y = s.a[1] + (b[1] - T * .5 - s.a[1]) * g - (s.el ? 0 : Math.sin(g * PI) * T * .12);
          if (s.t >= 1) { hurt(s.f, s.pw, s.el); return false; }
          if (s.el) { stamp(c, ORB[s.el], x, y, T * .5, 1); } else { var v = Math.atan2(b[1] - T * .5 - s.a[1], b[0] - s.a[0]); c.strokeStyle = "#D9CBB2"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - Math.cos(v) * T * .22, y - Math.sin(v) * T * .22); c.stroke(); }
          return true;
        });
        if (awake && wave > 2 && !RED && dust.p.length < 90) { if (Math.random() < .55) dust.rise(p.ox + T * .1, p.oy + T * .1, T * 1.5, T * .34); if (Math.random() < .25) dust.rise(Math.random() * p.w, p.oy + T * (1 + Math.random() * 3.6), T, T * .24); }
        dust.draw(c, dt);
      });
      var later = 0; new ResizeObserver(function () { clearTimeout(later); later = setTimeout(repaint, 120); }).observe(hold); repaint();

      var btn = $("rouse");
      function rouse(v) {
        awake = v; if (v) gather(); else { let_go(); under(false); }
        hold.classList.toggle("awake", v); btn.innerHTML = v ? L("Tapınağı uyut", "Let the temple sleep") : L("Tapınağı uyandır", "Wake the temple");
        if (v) { wave = RED ? FAR : .01; spread(wave); if (RED) men.forEach(function (m) { m.in = 1; }); } else setTimeout(function () { if (!awake) { wave = 0; lit.width = lit.height = 0; } }, 950);
        if (RED) plot.repaint();
      }
      btn.addEventListener("click", function () { rouse(!awake); });
      field.addEventListener("click", function (e) {
        var b = field.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, T = plot.t;
        if (Math.abs(x - plot.ox) < T && y > plot.oy - T * 2.7 && y < plot.oy + T * .5) { rouse(!awake); return; }
        marks.push({ x: x, y: y, t: 0 }); var best = null, bd = 1e9; foes.forEach(function (f) { if (f.out || f.y < 0) return; var q = plot.at(f.x, f.y), d = Math.hypot(q[0] - x, q[1] - T * .4 - y); if (d < bd) { bd = d; best = f; } });
        if (best) { men[0].t = 5 / S.hero.m.fps; men[0].done = false; men[0].goal = best; }
      });
      if (RED) { foes.forEach(function (f, i) { f.y = [2.2, 1, 2.6, 4, 4.6, .6, -3][i]; f.seen = true; }); men.forEach(function (m, i) { m.t = (i % 2 ? 5 : 2) / 12; m.done = true; }); rouse(true); }
      else { // if nobody touches it, the temple wakes by itself after a while
        var idle = 0, shown = false; ST.onScreen(hold, function (on) { shown = on; }); var iv = setInterval(function () { if (awake || ++idle > 12) { clearInterval(iv); if (!awake) rouse(true); } else if (!shown || scrollY > innerHeight * .6) idle--; }, 1000);
      }
    });
  })();

  /* ---------- the gate ---------- */
  (function () {
    var box = $("portal"), r = seeded(23), shade = ["#5A5146", "#534A40", "#60574B", "#4E463C"];
    function block(x, y, w, h, i) { var a = r() * 5, b = r() * 5, d = "M" + (x + a) + " " + y + "L" + (x + w - b) + " " + (y + r() * 3) + "L" + (x + w - r() * 4) + " " + (y + h) + "L" + (x + r() * 4) + " " + (y + h) + "z"; return '<path d="' + d + '" fill="' + shade[i % 4] + '"/><path d="M' + (x + a) + " " + (y + 1) + "H" + (x + w - b) + '" stroke="#83786A" stroke-width="3"/><path d="M' + x + " " + (y + h - 1) + "h" + w + '" stroke="#1A1613" stroke-width="5"/>' + chips(x, y, w, h); }
    function chips(x, y, w, h) { var s = "", n = 3 + Math.floor(w * h / 3600); while (n--) { var a = x + 6 + r() * (w - 30), b = y + 8 + r() * (h - 26), k = 3 + r() * 9; s += '<path d="M' + a + " " + b + "l" + k * 1.6 + " " + k * .3 + "l" + -k * .4 + " " + k * .7 + "l" + -k * 1.3 + " " + -k * .2 + 'z" fill="' + (r() < .6 ? "rgba(0,0,0,.2)" : "rgba(255,240,215,.1)") + '"/>'; } if (r() < .7) { a = x + w * (.2 + r() * .5); s += '<path d="M' + a + " " + (y + 2) + "l7 " + h * .22 + "l-9 " + h * .2 + "l5 " + h * .16 + '" fill="none" stroke="rgba(0,0,0,.34)" stroke-width="1.6"/>'; } return s; }
    function svg(cls, w, h, s) { box.insertAdjacentHTML("beforeend", '<svg class="' + cls + '" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="none" aria-hidden="true">' + s + "</svg>"); }
    ["pl", "pr"].forEach(function (cls, side) { var s = "", y = 0, i = side; while (y < 668) { var h = Math.min(70 + r() * 70, 668 - y); if (668 - y - h < 50) h = 668 - y; var o = r() * 14 - 7; s += block(6 + o, y, 122, h, i++); y += h; } svg(cls, 134, 668, s); });
    var top = '<path d="M70 26L112 0H1288L1330 26z" fill="#7C7163"/>', x = 40, i = 0; [356, 312, 312, 340].forEach(function (w) { top += block(x, 26, w, 122, i++); x += w; });
    var cut = function (cls) { return '<g class="' + cls + '" fill="none" stroke-width="1.5">' + Array.from("RUNEHOLD").map(function (ch, i) { return '<path transform="translate(' + (322 + i * 104) + ' 52) scale(4.4)" d="' + RUNE[ch] + '"/>'; }).join("") + "</g>"; };
    svg("li", 1400, 150, top + cut("carve") + cut("burn"));
    svg("stp", 1400, 128, '<path d="M150 0H1250L1282 26H118z" fill="#6B6154"/><path d="M118 26H1282V46H118z" fill="#3E372F"/><path d="M118 46H1282L1318 76H82z" fill="#5F564A"/><path d="M82 76H1318V98H82z" fill="#352F28"/><path d="M82 98H1318L1350 128H50z" fill="#544B40"/>');
    var dark = function (d, f) { return '<path d="' + d + '" fill="' + f + '"/>'; };
    svg("in", 1100, 619, dark("M0 0H30V619H0z", "#2C2620") + dark("M1070 0H1100V619H1070z", "#231E19") + dark("M0 0H1100L1070 26H30z", "#15110E") + [90, 210, 318, 440, 540].map(function (y) { return dark("M0 " + y + "H30v5H0z", "#17130F") + dark("M1070 " + (y + 38) + "H1100v5H1070z", "#120F0C"); }).join(""));
    var film = $("film"), tv = $("trailer"); $("playb").addEventListener("click", function () { film.classList.add("playing"); box.classList.add("open"); tv.controls = true; var go = tv.play(); if (go) go.catch(function () {}); tv.focus(); });
    // it speaks: once it has left the screen it stops, and only the visitor starts it again
    new IntersectionObserver(function (es) { if (!es[es.length - 1].isIntersecting && !tv.paused && document.fullscreenElement !== tv && document.pictureInPictureElement !== tv) tv.pause(); }).observe(film);
  })();

  /* ---------- the road through the four stops: it comes in from the side and follows the grid from one to the next ---------- */
  function road() {
    var sec = document.querySelector(".way"), b = sec.getBoundingClientRect(), W = b.width, H = b.height, small = innerWidth <= 760, half = small ? 22 : 44, r = seeded(9), legs = [];
    var S = all(".st .spot", sec).map(function (s, i) { var q = s.getBoundingClientRect(); return { x: q.left - b.left, y: q.top - b.top, w: q.width, h: q.height, i: i }; });
    if (small) S.forEach(function (s) { // on a phone it only crosses behind each scene, so that no text lies on it
      var down = s.i % 2, end = s.y + s.h - half - 16, y0 = end - (W + 80) / 2 + 20; legs.push(down ? [[-40, y0], [W + 40, end + 20], "x"] : [[W + 40, y0], [-40, end + 20], "y"]); });
    else {
      var pts = S.map(function (s) { return [s.x + s.w * [.47, .42, .5, .5][s.i], s.y + s.h * [.72, .74, .6, .66][s.i]]; }), p0 = pts[0], x0 = p0[1] - (W - p0[0]) / 2 > 166 ? W + 90 : p0[0] + 2 * (p0[1] - 158); legs.push([[x0, p0[1] - (x0 - p0[0]) / 2], p0, "y"]); pts.push([W * .5, H + 60]);
      for (var i = 0; i < pts.length - 1; i++) { var A = pts[i], B = pts[i + 1], dx = B[0] - A[0], dy = B[1] - A[1], p = dy / 2 + dx / 4, q = dy / 2 - dx / 4; // p tiles down-right, q tiles down-left (in px of height)
        var c = [.5, .5, .5, .5][i], seq = [["x", p * c], ["y", q], ["x", p * (1 - c)]], at = A.slice(); seq.forEach(function (s) { if (Math.abs(s[1]) < 1) return; var to = [at[0] + (s[0] === "x" ? 2 : -2) * s[1], at[1] + s[1]]; legs.push([at, to, s[0]]); at = to; }); }
    }
    function band(h, grow, fill) { return legs.map(function (l) { var a = l[0], e = l[1], x = l[2] === "x"; if (e[1] < a[1]) { var z = a; a = e; e = z; } var u = x ? [2, 1] : [-2, 1], v = x ? [-2, 1] : [2, 1], g = h + grow, P = function (o, i, j) { return (o[0] + u[0] * i / 2 + v[0] * j / 2) + " " + (o[1] + u[1] * i / 2 + v[1] * j / 2); }; return '<path d="M' + P(a, -g, -h) + "L" + P(e, g, -h) + "L" + P(e, g, h) + "L" + P(a, -g, h) + 'z" fill="' + fill + '"/>'; }).join(""); }
    var s = band(half + 7, 0, "#343F1E") + band(half, 0, "#7A6343") + band(half * .62, 0, "#6A5438") + band(half * .42, 0, "#7A6343"); // verge, earth, two ruts
    legs.forEach(function (l) { var n = Math.floor(Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]) / 74); for (var j = 0; j < n; j++) { var k = (j + r()) / n, w = 9 + r() * 13, x = l[0][0] + (l[1][0] - l[0][0]) * k + (r() - .5) * half * 1.7, y = l[0][1] + (l[1][1] - l[0][1]) * k + (r() - .5) * half * .7; s += '<path d="M' + x + " " + (y - w / 2) + "l" + w + " " + w / 2 + "l" + -w + " " + w / 2 + "l" + -w + " " + -w / 2 + 'z" fill="' + (r() < .5 ? "#5C4A31" : "#8E7755") + '"/>'; } });
    // where a text stands, the road is overgrown: moss tiles lie over it
    var V = small ? 44 : 64, MOSS = ["#45522A", "#48562C", "#424F28"]; all(".intro > *, .txt > *", sec).forEach(function (e) {
      var q = e.getBoundingClientRect(), x0 = q.left - b.left - 12, x1 = q.right - b.left + 12, y0 = q.top - b.top - 8, y1 = q.bottom - b.top + 8; if (!q.width) return;
      for (var j = Math.floor(y0 / V * 4) - 2; j <= y1 / V * 4 + 2; j++) for (var i = Math.floor(x0 / V) - 1; i <= x1 / V + 1; i++) { var cx = i * V + (j & 1 ? V / 2 : 0), cy = j * V / 4, dx = Math.max(x0 - cx, cx - x1, 0), dy = Math.max(y0 - cy, cy - y1, 0) * 2, d = (dx + dy) / (V / 2);
        if (d > 1 && (d > 2.4 || r() > .34)) continue; if (!legs.some(function (l) { var s = l[2] === "x" ? -.5 : .5, lo = Math.min(l[0][1], l[1][1]) - half - V / 2, hi = Math.max(l[0][1], l[1][1]) + half + V / 2; return cy > lo && cy < hi && Math.abs(cy + s * cx - l[0][1] - s * l[0][0]) < half + 7 + V / 2; })) continue;
        s += '<path d="M' + cx + " " + (cy - V / 4 - .4) + "L" + (cx + V / 2 + .8) + " " + cy + "L" + cx + " " + (cy + V / 4 + .4) + "L" + (cx - V / 2 - .8) + " " + cy + 'z" fill="' + MOSS[Math.floor(r() * 3)] + '"/>'; } });
    // on a very wide screen the road would run into the cut above: there it starts on the grass, overgrown as well
    if (!small && x0 < W + 90) for (var e = legs[0][0], n = -2; n <= 2; n++) for (var m = -2; m <= 1; m++) if (r() < [1, .85, .4, .15][m + 2]) s += '<path d="M' + (e[0] + (n - m) * V / 2) + " " + (e[1] + (n + m) * V / 4 - V / 4 - .4) + "l" + (V / 2 + .8) + " " + (V / 4 + .4) + "l" + (-V / 2 - .8) + " " + (V / 4 + .4) + "l" + (-V / 2 - .8) + " " + (-V / 4 - .4) + 'z" fill="' + MOSS[Math.floor(r() * 3)] + '"/>';
    var el = $("road"); el.setAttribute("width", W); el.setAttribute("height", H); el.setAttribute("viewBox", "0 0 " + W + " " + H); el.innerHTML = s;
  }
  var roadT = 0; new ResizeObserver(function () { clearTimeout(roadT); roadT = setTimeout(road, 80); }).observe(document.querySelector(".way"));

  function lateScene(el, fn) { ST.once(el, fn, .01); }

  /* stop 1: one hero, one enemy after another */
  lateScene($("fight"), function () {
    strips([["hero", "attack_se"], ["fire_imp", "walk_sw"], ["orc_warrior", "walk_sw"], ["hellhound", "walk_sw"]]).then(function (S) {
      var kinds = ["fire_imp", "orc_warrior", "hellhound"], n = 1, dust = new Dust(), f = { s: "fire_imp", y: -2.6, t: 0, out: 0, hp: 2 }, hero = { t: RED ? .45 : -1 }, mark = 0;
      if (RED) f.y = .5;
      new ISO.Plot($("fight"), function (w, h) { var t = Math.min(w / 4.6, h / 3, 110); return { t: t, ox: w * .47, oy: h * .72 }; }, function (p, time, dt) {
        var c = p.ctx, T = p.t, k = T * .0098, m = S.hero.m;
        if (f.out) { f.out += dt; if (f.out > .9) { f = { s: kinds[n++ % 3], y: -2.8, t: 0, out: 0, hp: 2 }; } } else { if (f.y < .35) f.y += dt * (f.s === "hellhound" ? 1.05 : .75); f.t += dt; }
        if (hero.t < 0) { if (!f.out && f.y > .1) { hero.t = 0; hero.done = false; } } else { hero.t += dt; var i = Math.floor(hero.t * m.fps * .85); if (i >= 7 && !hero.done && !RED) { hero.done = true; if (!f.out) { var q = p.at(1.15, f.y); f.hp--; dust.burst(q[0], q[1] - T * .5, "fire", 9, T); if (f.hp <= 0) { f.out = .001; dust.burst(q[0], q[1] - T * .4, "fire", 24, T * 1.2); } } } if (i >= 14 && !RED) hero.t = -1; }
        if (!f.out) { q = p.at(1.15, f.y); mark = (mark + dt) % 1.2; c.strokeStyle = "rgba(224,72,44,.9)"; c.lineWidth = 2.5; var s = .62 + Math.sin(mark / 1.2 * 2 * PI) * .04; c.beginPath(); c.moveTo(q[0], q[1] - T / 4 * s); c.lineTo(q[0] + T / 2 * s, q[1]); c.lineTo(q[0], q[1] + T / 4 * s); c.lineTo(q[0] - T / 2 * s, q[1]); c.closePath(); if (f.y > -2) c.stroke(); }
        var a = p.at(1.15, f.y), h = p.at(-.35, .1), fk = k;
        frame(c, S[f.s], Math.floor(f.t * S[f.s].m.fps * .8), a[0], a[1], fk, f.out ? 1 - f.out / .45 : clamp((f.y + 2.7) * 1.5, 0, 1));
        frame(c, S.hero, hero.t < 0 ? 0 : Math.min(11, Math.floor(hero.t * m.fps * .85)), h[0], h[1], k); dust.draw(c, dt);
      });
    });
  });

  /* stop 2: the shrine and its three guardians */
  var ts = $("tstate"), wake = $("wake"), shrine = $("shrine"), shrineOn = false, shrineBusy = false, rouseShrine = function () { shrineOn = !shrineOn; tstate(); };
  function tstate() {
    ts.innerHTML = shrineOn ? "<b>" + L("Tapınak uyandı", "The temple is awake") + "</b>" + L("Artık yeniden doğma noktan. Dokun: işçi ve asker sıraya koy.", "It's your respawn point now. Tap it to queue workers and soldiers.")
      : "<b>" + L("Tapınak uyuyor", "The temple sleeps") + "</b>" + L("Çevresinde 3 koruyucu var; hepsi ölmeden uyanmaz.", "Three guardians stand around it; it won't wake until they all fall.");
    wake.innerHTML = shrineOn ? L("Baştan", "Reset") : L("Koruyucuları yen", "Defeat the guardians"); shrine.classList.toggle("on", shrineOn);
  }
  tstate(); wake.addEventListener("click", function () { if (!shrineBusy) rouseShrine(); }); shrine.addEventListener("click", function () { if (!shrineBusy) rouseShrine(); });
  lateScene(shrine, function () {
    Promise.all([strips([["hero", "cast_se"], ["fire_imp", "idle_sw"], ["orc_warrior", "idle_sw"], ["fire_salamander", "idle_sw"]]), pic("art/human_temple_dormant.webp?v=2"), pic("art/human_temple_active.webp?v=2")]).then(function (A) {
      var S = A[0], dust = new Dust(), lit = shrineOn ? 1 : 0, hero = -1, shots = [], G = [{ s: "orc_warrior", x: 3.2, y: .6 }, { s: "fire_imp", x: 2.9, y: 2.6 }, { s: "fire_salamander", x: 2.5, y: 4.1 }], r = seeded(3), slabs = [];
      G.forEach(function (g) { g.dead = shrineOn; g.out = shrineOn ? 1 : 0; }); for (var i = -3; i < 6; i++) for (var j = -3; j < 6; j++) { var d = Math.hypot(i - 1, j - 1); if (d < 2.4 + r() * 2.2) slabs.push([i, j, ["#5B5646", "#565040", "#615B4B", "#524C3D"][Math.floor(r() * 4)], d]); }
      var plot = new ISO.Plot(shrine.querySelector("canvas"), function (w, h) { var t = Math.min(w / 6.6, h / 5.15, 134); return { t: t, ox: w * .42, oy: t * 2.72 + (h - t * 5.15) / 2 }; }, function (p, time, dt) {
        var c = p.ctx, T = p.t, k = T * .0082, want = shrineOn && !shrineBusy ? 1 : 0; lit = RED ? want : lit + clamp(want - lit, -dt * 1.6, dt * .75);
        slabs.forEach(function (s) { var z = p.at(s[0], s[1]); if (z[0] - T / 2 < 0 || z[0] + T / 2 > p.w || z[1] < 0 || z[1] + T / 2 > p.h) return; var f = clamp(lit * 7 - s[3], 0, 1) * (.72 * Math.exp(-s[3] * s[3] / 9)); p.diamond(s[0] + .03, s[1] + .03, .94, .94, f > .01 ? mix(rgb(s[2]), [222, 126, 52], f) : s[2]); });
        temple(c, A[1], false, p.ox, p.oy, T * 4.5, (1 - lit) * 3); temple(c, A[2], true, p.ox, p.oy, T * 4.5, lit * 1.5);
        var q = p.at(-.4, 3.4); frame(c, S.hero, hero < 0 ? 0 : Math.min(11, Math.floor(hero * 16)), q[0], q[1], k); if (hero >= 0) { hero += dt; if (hero > .8) hero = -1; }
        G.forEach(function (g) { var e = p.at(g.x, g.y); if (g.dead && g.out < 1) g.out = Math.min(1, g.out + dt * 2.4); if (!g.dead && g.out > 0) g.out = Math.max(0, g.out - dt * 2); frame(c, S[g.s], Math.floor(time * S[g.s].m.fps), e[0], e[1], k, 1 - g.out); });
        shots = shots.filter(function (s) { s.t += dt / .36; if (s.t < 0) return true; var a = p.at(.1, 3.4), b = p.at(s.g.x, s.g.y), g = Math.min(1, s.t), x = a[0] + (b[0] - a[0]) * g, y = a[1] - T * .7 + (b[1] - a[1] + T * .3) * g; stamp(c, POOL.ice, x, y + T * .6, T * 1.8, .7); stamp(c, ORB.ice, x, y, T * .55, 1); if (s.t >= 1) { s.g.dead = true; dust.burst(b[0], b[1] - T * .4, "ice", 20, T); return false; } return true; });
        if (lit > .5 && !RED && dust.p.length < 40 && Math.random() < .4) dust.rise(p.ox + T * .1, p.oy, T * 1.4, T * .3); dust.draw(c, dt);
      });
      rouseShrine = function () {
        if (shrineOn) { shrineOn = false; G.forEach(function (g) { g.dead = false; if (RED) g.out = 0; }); tstate(); plot.repaint(); return; }
        if (RED) { shrineOn = true; G.forEach(function (g) { g.dead = true; g.out = 1; }); tstate(); plot.repaint(); return; }
        shrineBusy = true; shrineOn = true; wake.disabled = true; G.forEach(function (g, i) { shots.push({ g: g, t: -.9 - i * 1.9 }); setTimeout(function () { hero = 0; }, i * 680); });
        setTimeout(function () { shrineBusy = false; wake.disabled = false; tstate(); }, 2300);
      };
    });
  });

  /* stop 3: a village on its own piece of map, put together tile by tile. It only draws while tiles are in the air. */
  lateScene($("village"), function () {
    var V = [["human_village", "İnsan köyü", "Human village", 640, 335], ["07_orc_village", "Ork köyü", "Orc village", 640, 345], ["08_elf_village", "Elf köyü", "Elf village", 640, 345], ["09_dwarf_village", "Cüce köyü", "Dwarf village", 650, 330]];
    pic("shots/human_village.webp").then(function (im) {
      var cur = 0, old = null, t = 9, N = 8, HW = 452, UP = 90, DOWN = 40, cv = $("village"), c = cv.getContext("2d"), b = document.createElement("button"), T = 0, d = 0, ox = 0, oy = 0, raf = 0, last = 0, size0 = "";
      b.type = "button"; b.className = "ui"; cv.closest(".st").querySelector(".txt").appendChild(b);
      function name() { var n = V[(cur + 1) % 4]; b.innerHTML = L(n[1] + "nü göster", "Show the " + n[2].toLowerCase()); }
      function next() { cur = (cur + 1) % 4; name(); var want = cur; pic("shots/" + V[cur][0] + ".webp").then(function (n) { if (want !== cur) return; old = im; im = n; go(); }); }
      name(); b.addEventListener("click", next); cv.style.cursor = "pointer"; cv.addEventListener("click", next);
      function at(x, y) { return [ox + (x - y) * T / 2, oy + (x + y) * T / 4]; }
      function poly(p, f) { c.fillStyle = f; c.beginPath(); p.forEach(function (q, i) { c[i ? "lineTo" : "moveTo"](q[0], q[1]); }); c.closePath(); c.fill(); }
      function tile(o, i, j, lift, a) { var q = at(i, j), s = HW / N, sx = o[3] + (i - j) * s, sy = o[4] - HW / 2 + (i + j) * s / 2; c.save(); c.globalAlpha = a; c.beginPath(); c.moveTo(q[0], q[1] - lift - .6); c.lineTo(q[0] + T / 2 + .8, q[1] + T / 4 - lift); c.lineTo(q[0], q[1] + T / 2 - lift + .6); c.lineTo(q[0] - T / 2 - .8, q[1] + T / 4 - lift); c.closePath(); c.clip(); c.drawImage(im, sx - s, sy, s * 2, s, q[0] - T / 2 - 1, q[1] - lift - 1, T + 2, T / 2 + 2); c.restore(); }
      function whole(im2, o) { var O = at(0, 0), E = at(N, 0), B = at(N, N), A = at(0, N); c.save(); c.beginPath(); c.moveTo(O[0], O[1]); c.lineTo(E[0], E[1]); c.lineTo(B[0], B[1]); c.lineTo(A[0], A[1]); c.closePath(); c.clip(); c.drawImage(im2, o[3] - HW, o[4] - HW / 2, HW * 2, HW, A[0], O[1], E[0] - A[0], B[1] - O[1]); c.restore(); }
      function paint() {
        c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(d, 0, 0, d, 0, 0);
        var h = T * .5, O = at(0, 0), A = at(0, N), B = at(N, N), E = at(N, 0), dn = function (p, y, x) { return [p[0] + (x || 0), p[1] + y]; };
        poly([dn(A, h, 24), dn(B, h + 12, 24), dn(E, h, 24), E, A], "rgba(0,0,0,.25)"); poly([A, B, dn(B, h), dn(A, h)], "#5E4329"); poly([B, E, dn(E, h), dn(B, h)], "#442F1C"); poly([O, E, B, A], "#6C5030");
        if (t > 2.4) { whole(im, V[cur]); return; } if (old) whole(old, V[(cur + 3) % 4]);
        for (var s = 0; s < 2 * N - 1; s++) for (var i = 0; i < N; i++) { var j = s - i; if (j < 0 || j >= N) continue; var wait = Math.hypot(i - 3.5, j - 3.5) * .24 + ((i * 7 + j * 3) % 5) * .05, k = clamp((t - wait) / .55, 0, 1); if (k > 0) tile(V[cur], i, j, (1 - out(k)) * Math.min(T, UP), Math.min(1, k * 2)); }
      }
      function tick(now) { raf = 0; t += last ? Math.min(.05, (now - last) / 1000) : 0; last = now; paint(); if (t <= 2.4) raf = requestAnimationFrame(tick); }
      function go() { if (RED) { paint(); return; } t = 0; last = 0; if (!raf) raf = requestAnimationFrame(tick); }
      function fit() { var w = cv.clientWidth, h = cv.clientHeight, key = w + "/" + h; if (!w || key === size0) return; size0 = key; d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(w * d); cv.height = Math.round(h * d); h -= UP + DOWN; T = Math.min(w / N, h / (N / 2 + .5), 122); ox = w / 2; oy = UP + (h - T * (N / 2 + .5)) / 2; if (!raf) paint(); }
      new ResizeObserver(fit).observe(cv); fit(); go();
    });
  });

  /* stop 4: two groups that strike in turn, in front of the smithy */
  lateScene($("ranks"), function () {
    Promise.all([strips([["hero", "attack_se"], ["swordsman", "attack_se"], ["archer", "attack_se"], ["knight", "attack_se"], ["healer", "attack_se"]]), pic("art/human_blacksmith.webp?v=2")]).then(function (A) {
      var S = A[0], M = [["hero", 3.1, .9, 0]], arrows = [], turn = -1; [-1.5, 0, 1.5, 3].forEach(function (y, i) { M.push([i % 3 ? "swordsman" : "knight", 1.7, y + .4, 0]); M.push(["archer", 0, y + .6, 1]); }); M.push(["healer", -1.4, 1.6, 1]);
      M.sort(function (a, b) { return a[1] + a[2] - b[1] - b[2]; });
      new ISO.Plot($("ranks"), function (w, h) { var t = Math.min(w / 6.9, h / 4.95, 140); return { t: t, ox: w * .47, oy: h * .7 }; }, function (p, time, dt) {
        var c = p.ctx, T = p.t, k = T * .0076, sm = p.at(-3.1, -1.1); art(c, A[1], sm[0], sm[1], T * 3.5, .36, .82);
        var cyc = time % 5.2, g = cyc < 2.6 ? 0 : 1, u = cyc % 2.6, n = Math.floor(time / 5.2);
        if (g === 1 && u > .62 && turn !== n && !RED) { turn = n; M.forEach(function (m) { if (m[0] === "archer") arrows.push({ x: m[1] + .3, y: m[2], t: 0 }); }); }
        M.forEach(function (m, i) { var q = p.at(m[1], m[2]), f = S[m[0]].m, v = u - (i % 4) * .06, j = m[3] === g && v > 0 ? Math.floor(v * f.fps * .8) : 0; frame(c, S[m[0]], RED ? (i % 3) * 3 : j > 11 ? 0 : j, q[0], q[1], k); });
        arrows = arrows.filter(function (a) { a.t += dt; var x = a.x + a.t * 11, q = p.at(x, a.y), z = T * .55 + Math.sin(Math.min(1, a.t / .7) * PI) * T * .5; c.globalAlpha = clamp(3 - a.t * 4.2, 0, 1); c.strokeStyle = "#E6D9C0"; c.lineWidth = 2; c.beginPath(); c.moveTo(q[0], q[1] - z); c.lineTo(q[0] - T * .22, q[1] - z - T * .1); c.stroke(); c.globalAlpha = 1; return a.t < .75; });
      });
    });
  });

  /* ---------- the elements: the ground takes the colour of the spell and of its target ---------- */
  var SPELLS = [
    { id: "fire_bolt", tr: "Ateş Oku", en: "Fire Bolt", el: "fire", dmg: 18, mana: 8 },
    { id: "fireball", tr: "Ateş Topu", en: "Fireball", el: "fire", dmg: 30, mana: 22 },
    { id: "ice_shard", tr: "Buz Kıymığı", en: "Ice Shard", el: "ice", dmg: 14, mana: 8 },
    { id: "frost_ring", tr: "Ayaz Halkası", en: "Frost Ring", el: "ice", dmg: 20, mana: 25 }];
  var FOES = [
    { id: "fire_imp", tr: "Ateş İblisi", en: "Fire Imp", el: "fire", hp: 45, k: 1.08 },
    { id: "hellhound", tr: "Cehennem Tazısı", en: "Hellhound", el: "fire", hp: 55, k: 1.4 },
    { id: "frost_wolf", tr: "Ayaz Kurdu", en: "Frost Wolf", el: "ice", hp: 40, k: 1.35 },
    { id: "ice_golem", tr: "Buz Golemi", en: "Ice Golem", el: "ice", hp: 160, k: 1 }];
  var cur = { s: SPELLS[0], f: FOES[3] }, onPick = null, onCast = null;
  function mult() { return cur.s.el === cur.f.el ? .75 : 1.5; }
  function fmt(n) { var s = (Math.round(n * 100) / 100).toString(); return tr() ? s.replace(".", ",") : s; }
  function sync() {
    all("#spells button").forEach(function (b, i) { b.classList.toggle("sel", SPELLS[i] === cur.s); b.setAttribute("aria-pressed", SPELLS[i] === cur.s); });
    all("#foes button").forEach(function (b, i) { b.classList.toggle("sel", FOES[i] === cur.f); b.setAttribute("aria-pressed", FOES[i] === cur.f); });
    var m = mult(), box = $("calc"); box.className = "calc " + (m > 1 ? "high" : "low");
    box.innerHTML = fmt(cur.s.dmg * m) + "<small>" + (tr() ? "taban hasar " : "base damage ") + cur.s.dmg + " × " + fmt(m) + ", " + cur.s.mana + " mana<br>" + (tr() ? (m > 1 ? "karşıt element, güçlü" : "aynı element, zayıf") : (m > 1 ? "opposite element, strong" : "same element, weak")) + "</small>";
    $("cast").classList.toggle("ice", cur.s.el === "ice"); if (onPick) onPick();
  }
  SPELLS.forEach(function (s) { var b = document.createElement("button"); b.type = "button"; b.style.setProperty("--ec", s.el === "fire" ? "#F08A3A" : "#5FC0E6"); b.innerHTML = '<i><img src="img/art/tome_' + s.id + '.webp?v=2" alt="" width="133" height="160"><em>' + s.mana + '</em></i><span class="sr"> mana, </span>' + L(s.tr, s.en); b.onclick = function () { cur.s = s; sync(); }; $("spells").appendChild(b); });
  for (var vi = 0; vi < 6; vi++) $("spells").insertAdjacentHTML("beforeend", '<span class="void" aria-hidden="true"></span>');
  FOES.forEach(function (f) { var b = document.createElement("button"); b.type = "button"; b.className = "ui"; b.style.setProperty("--ec", f.el === "fire" ? "#F08A3A" : "#5FC0E6"); b.innerHTML = L(f.tr, f.en) + "<small>" + f.hp + " " + L("can", "health") + "</small>"; b.onclick = function () { cur.f = f; sync(); }; $("foes").appendChild(b); });
  $("cast").onclick = function () { if (onCast) onCast(); };
  sync(); document.addEventListener("langchange", sync);
  lateScene($("arena"), function () {
    strips([["hero", "cast_se"], ["fire_imp", "idle_sw"], ["hellhound", "idle_sw"], ["frost_wolf", "idle_sw"], ["ice_golem", "idle_sw"]]).then(function (S) {
      var COL = { fire: ["#8A3A16", "#98451D", "#7B3211", "#A54E22"].map(rgb), ice: ["#2B6A8C", "#33789C", "#265F7E", "#3D86AB"].map(rgb) }, r = seeded(6), cells = [], cv = $("arena"), now = 0, hero = -1, shots = [], pops = [], ring = null, dust = new Dust(), base = off(1, 1), dirty = true, big = null;
      for (var s = -13; s < 14; s++) for (var x = -9; x < 10; x++) { var y = s - x; if (Math.abs(y) > 9) continue; var d = Math.hypot(x * .92, y) + r() * 1.7; cells.push({ x: x, y: y, d: d, z: r(), v: Math.floor(r() * 4), side: x < 0 ? 0 : 1, el: x < 0 ? cur.s.el : cur.f.el, to: null, at: 0 }); }
      var W = FOES.map(function (f, i) { return { f: f, y: [-3.5, -1.35, .8, 2.95][i], x: 2.5, hp: f.hp, out: 0, hit: 0 }; });
      function paint(side, el, cx, cy) { cells.forEach(function (c) { if (c.side !== side) return; if (RED) { c.el = el; c.to = null; return; } if ((c.to || c.el) !== el) { c.to = el; c.at = now + Math.hypot(c.x - cx, c.y - cy) * .055; } }); dirty = true; }
      function outside(p, q) { var T = p.t; return (p.mode === "w" ? q[0] < T / 2 || q[0] + T / 2 > p.w : q[0] < -T || q[0] > p.w + T) || q[1] < 2 || q[1] + T / 2 > p.h - 2; }
      function ground(p) { var g = new Path2D(), T = p.t; cells.forEach(function (e) { var q = p.at(e.x, e.y); if (e.d > limit || outside(p, q)) return; g.moveTo(q[0], q[1]); g.lineTo(q[0] + T / 2, q[1] + T / 4); g.lineTo(q[0], q[1] + T / 2); g.lineTo(q[0] - T / 2, q[1] + T / 4); g.closePath(); }); return g; }
      function dia(c, p, x, y, up, fill) { var T = p.t, q = p.at(x, y), g = T * .015; if (outside(p, q)) return; if (up > .5) { c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.moveTo(q[0] - T / 2, q[1] + T / 4 - up); c.lineTo(q[0], q[1] + T / 2 - up); c.lineTo(q[0] + T / 2, q[1] + T / 4 - up); c.lineTo(q[0] + T / 2, q[1] + T / 4); c.lineTo(q[0], q[1] + T / 2); c.lineTo(q[0] - T / 2, q[1] + T / 4); c.closePath(); c.fill(); }
        c.fillStyle = fill; c.beginPath(); c.moveTo(q[0], q[1] + g - up); c.lineTo(q[0] + T / 2 - 2 * g, q[1] + T / 4 - up); c.lineTo(q[0], q[1] + T / 2 - g - up); c.lineTo(q[0] - T / 2 + 2 * g, q[1] + T / 4 - up); c.closePath(); c.fill(); }
      var gr = rgb("#17384C"), limit = 7;
      function field(c, p) { var busy = false; cells.forEach(function (e) { if (e.d > limit) return; var k = e.to ? (now - e.at) / .34 : 0, el = e.el, up = 0; if (e.to) { if (k >= 1) { e.el = el = e.to; e.to = null; } else { busy = true; if (k > .5) el = e.to; if (k > 0) up = Math.sin(k * PI) * p.t * .15; } } dia(c, p, e.x, e.y, up, mix(COL[el][e.v], gr, clamp((e.d - limit + 2.4) / 3.4, 0, .75))); }); return busy; }
      var plot = new ISO.Plot(cv, function (w, h) { var small = w <= 760, t = small ? w / 6.3 : Math.min(w / 9, h / 5.7, 97); limit = small ? 5.4 : 7; return { t: t, ox: w * (small ? .42 : .48), oy: h * (small ? .42 : .45), mode: small ? "s" : "w" }; }, function (p, time, dt) {
        var c = p.ctx, T = p.t, k = T * .0082; now = time; if (!plot) return;
        if (dirty) { if (field(c, p) === false) { base = off(cv.width, cv.height); var b = base.getContext("2d"); b.setTransform(p.d, 0, 0, p.d, 0, 0); field(b, p); dirty = false; } } else { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(base, 0, 0); c.setTransform(p.d, 0, 0, p.d, 0, 0); }
        if (ring) { ring.t += dt / .7; var h = p.at(-2.9, .3); if (ring.t >= 1) ring = null; else { c.save(); c.clip(ring.on || (ring.on = ground(p))); c.translate(h[0], h[1]); c.scale(1, .5); c.globalAlpha = 1 - ring.t; c.lineWidth = T * .22; c.strokeStyle = "#BDEBFF"; c.beginPath(); c.arc(0, 0, out(ring.t) * T * 4.4, 0, 2 * PI); c.stroke(); c.lineWidth = T * .5; c.globalAlpha *= .35; c.stroke(); c.restore(); } }
        W.forEach(function (w) { var sel = w.f === cur.f, tx = sel ? 1.35 : 2.6; w.x += RED ? tx - w.x : (tx - w.x) * Math.min(1, dt * 6); if (w.out) { w.out += dt; if (w.out > 1.3) { w.out = 0; w.hp = w.f.hp; } } if (w.hit > 0) w.hit -= dt;
          var q = p.at(w.x, w.y); if (sel) stamp(c, POOL[w.f.el], q[0], q[1], T * 2.3, .95); });
        shots.forEach(function (s) { s.t += dt / .4; var a = p.at(-2.5, .2), b = p.at(s.w.x, s.w.y), g = clamp(s.t, 0, 1); s.p = [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g, a[1] - T * .75 + (b[1] - a[1] + T * .3) * g]; stamp(c, POOL[s.el], s.p[0], s.p[1], T * 2.4 * s.k, .9); });
        var hp = p.at(-2.9, .3), L2 = [{ d: -2.2, h: 1 }].concat(W.map(function (w) { return { d: w.x + w.y, w: w }; })).sort(function (a, b) { return a.d - b.d; });
        if (hero >= 0) { hero += dt; if (hero * 16 >= 12) hero = -1; }
        L2.forEach(function (e) { if (e.h) { frame(c, S.hero, hero < 0 ? 0 : Math.floor(hero * 16), hp[0], hp[1], k * 1.12); return; }
          var w = e.w, q = p.at(w.x, w.y), Z = S[w.f.id], sel = w.f === cur.f, a = w.out ? clamp(w.out < .6 ? 1 - w.out / .4 : (w.out - .9) * 3, 0, 1) : 1, kk = k * w.f.k, i = Math.floor(time * Z.m.fps * .9) + w.f.hp, jx = w.hit > 0 ? Math.sin(w.hit * 60) * 5 : 0;
          frame(c, Z, i, q[0] + jx, q[1], kk, a); if (w.hit > .12 && a === 1) { c.globalCompositeOperation = "lighter"; frame(c, Z, i, q[0] + jx, q[1], kk, .7); c.globalCompositeOperation = "source-over"; }
          if (sel && !w.out) { var bw = T * .8, by = q[1] - Z.m.b * kk - 18; c.fillStyle = "#0F0C0A"; c.fillRect(q[0] - bw / 2 - 2, by - 2, bw + 4, 11); c.fillStyle = w.hp > w.f.hp * .35 ? "#4FA85B" : "#C93A26"; c.fillRect(q[0] - bw / 2, by, bw * w.hp / w.f.hp, 7); } });
        shots = shots.filter(function (s) { if (s.t < 0) return true; stamp(c, ORB[s.el], s.p[0], s.p[2], T * .62 * s.k, 1); if (s.t >= 1) { land(s.w, s.dmg, s.el); return false; } return true; });
        dust.draw(c, dt);
        pops = pops.filter(function (o) { o.t += dt; var g = o.t / 1.15; if (g >= 1) return false; c.globalAlpha = g < .7 ? 1 : (1 - g) / .3; c.font = "800 " + Math.round(T * (.34 + Math.sin(Math.min(1, g * 4) * PI) * .1)) + "px Cinzel, serif"; c.textAlign = "center"; c.lineWidth = 5; c.strokeStyle = "#120D0A"; c.fillStyle = o.c; c.strokeText(o.s, o.x, o.y - g * T * .5); c.fillText(o.s, o.x, o.y - g * T * .5); c.globalAlpha = 1; return true; });
      });
      function land(w, dmg, el) { var q = plot.at(w.x, w.y), T = plot.t; w.hit = .3; w.hp -= dmg; dust.burst(q[0], q[1] - T * .5, el, 22, T * 1.1); pops.push({ s: "-" + fmt(dmg), x: q[0], y: q[1] - T * 1.45, t: 0, c: dmg > cur.s.dmg ? "#FFC65A" : "#D8CCBA" }); if (w.hp <= 0) { w.hp = 0; w.out = .001; dust.burst(q[0], q[1] - T * .4, w.f.el, 30, T * 1.3); } }
      onCast = function () { var w = W[FOES.indexOf(cur.f)], dmg = cur.s.dmg * mult(), el = cur.s.el; if (w.out) return; if (RED) { w.hp = w.hp - dmg <= 0 ? w.f.hp : w.hp - dmg; plot.repaint(); return; } if (hero >= 0 || shots.length || ring) return; hero = 0; if (cur.s.id === "frost_ring") setTimeout(function () { ring = { t: 0 }; setTimeout(function () { land(w, dmg, el); }, 420); }, 380); else shots.push({ w: w, t: -1, dmg: dmg, el: el, k: cur.s.id === "fireball" ? 1.75 : 1 }); };
      var last = [cur.s.el, cur.f];
      onPick = function () { if (last[0] !== cur.s.el) { paint(0, cur.s.el, -2.9, .3); last[0] = cur.s.el; } if (last[1] !== cur.f) { var w = W[FOES.indexOf(cur.f)]; paint(1, cur.f.el, w.x, w.y); last[1] = cur.f; } if (RED) plot.repaint(); };
      function plates() { dirty = true; var B = all("#foes button"), wide = plot.mode === "w", o = cv.offsetTop; W.forEach(function (w, i) { var q = plot.at(2.6, w.y); B[i].style.left = wide ? q[0] + plot.t * .42 + "px" : ""; B[i].style.top = wide ? o + q[1] + plot.t * .24 + "px" : ""; }); }
      plot.onresize = plates; plates(); onPick();
      cv.addEventListener("click", function (e) { var b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, best = null, bd = plot.t * .8; W.forEach(function (w) { var q = plot.at(w.x, w.y), d = Math.hypot(q[0] - x, q[1] - plot.t * .5 - y); if (d < bd) { bd = d; best = w; } }); if (!best) return; if (cur.f === best.f) onCast(); else { cur.f = best.f; sync(); } });
    });
  });

  /* ---------- the character sheet ---------- */
  var ATTR = [
    ["str", "Güç", "Strength", "Puan başına +2 yakın dövüş hasarı", "+2 melee damage per point"],
    ["agi", "Çeviklik", "Agility", "+%5 saldırı hızı, daha hızlı yürüyüş", "+5% attack speed, faster walking"],
    ["int", "Zekâ", "Intelligence", "+12 mana, +%6 büyü gücü", "+12 mana, +6% spell power"],
    ["con", "Dayanıklılık", "Constitution", "+15 can, daha hızlı iyileşme", "+15 health, faster regeneration"],
    ["lea", "Liderlik", "Leadership", "Askerlere +%5 can ve hasar", "+5% soldier health and damage"]];
  var pts = { str: 0, agi: 0, int: 0, con: 0, lea: 0 }, LEFT = 5, MAX = 5, at = $("attrs");
  ATTR.forEach(function (a) {
    var row = document.createElement("div"); row.className = "attr"; row.dataset.k = a[0];
    row.innerHTML = "<div><b>" + L(a[1], a[2]) + "</b><small>" + L(a[3], a[4]) + '</small></div><div class="pm"><button type="button" class="ui" data-d="-1">−</button><output>0</output><button type="button" class="ui" data-d="1">+</button></div><div class="pips" aria-hidden="true">' + "<i></i>".repeat(MAX) + "</div>";
    all("button", row).forEach(function (b) { b.onclick = function () { var d = +b.dataset.d; if (d > 0 && (LEFT === 0 || pts[a[0]] >= MAX)) return; if (d < 0 && pts[a[0]] === 0) return; pts[a[0]] += d; LEFT -= d; draw(); }; });
    at.appendChild(row);
  });
  function draw() {
    all(".attr", at).forEach(function (r, i) {
      var v = pts[r.dataset.k], n = ATTR[i][tr() ? 1 : 2]; all(".pips i", r).forEach(function (p, i) { p.classList.toggle("on", i < v); }); r.querySelector("output").textContent = v;
      var up = r.querySelector('[data-d="1"]'), dn = r.querySelector('[data-d="-1"]'); up.disabled = LEFT === 0 || v >= MAX; dn.disabled = v === 0; up.setAttribute("aria-label", n + " +1"); dn.setAttribute("aria-label", n + " −1");
    });
    $("left").textContent = LEFT;
  }
  draw(); document.addEventListener("langchange", draw);
  all(".seg button").forEach(function (b) { b.onclick = function () { all(".seg button").forEach(function (x) { x.classList.toggle("sel", x === b); x.setAttribute("aria-pressed", x === b); }); $("pm").classList.toggle("off", b.dataset.g !== "m"); $("pf").classList.toggle("off", b.dataset.g !== "f"); }; });

  /* ---------- the four races ---------- */
  var RACES = {
    human: { c: "#F2C35B", tr: "İnsan", en: "Human", d: ["Taş ve ahşap yapılar. Dengeli piyade ve okçu; ateşe dayanıklı.", "Stone and timber buildings. Balanced infantry and archers; resistant to fire."], ch: ["Bölüm I ve VI. İlk rün taşın envanterde gelir.", "Chapters I and VI. Your first rune stone is already in your bag."],
      u: [["swordsman", "Kılıççı", "Swordsman", 80, 9, 1], ["archer", "Okçu", "Archer", 50, 7, 2], ["healer", "Merhamet Rahibesi", "Sister of Mercy", 55, 0, 2, 16], ["knight", "Şövalye", "Knight", 170, 14, 3], ["cleric", "Savaş Rahibi", "Battle Cleric", 60, 5, 4, 14]] },
    orc: { c: "#9BE15D", tr: "Ork", en: "Orc", d: ["Deri, kemik ve kaba ahşaptan yapılar. Ucuz, hızlı birlikler; buza dayanıklı.", "Buildings of hide, bone and rough timber. Cheap, fast troops; resistant to ice."], ch: ["Bölüm II ve VII.", "Chapters II and VII."],
      u: [["orc_spearman", "Ork Mızrakçı", "Orc Spearman", 65, 9, 1], ["orc_fire_mage", "Ork Ateş Büyücüsü", "Orc Fire Mage", 40, 9, 2], ["orc_brute", "Dev Vurucu", "Brute", 200, 20, 3], ["orc_shaman", "Şaman", "Shaman", 65, 6, 4, 12]] },
    elf: { c: "#7FE0C8", tr: "Elf", en: "Elf", d: ["Ağaçlarla bütünleşik, zarif yapılar. Uzun menzilli okçular ve buz büyücüleri; ateşe dayanıklı.", "Graceful buildings woven into the trees. Long-range archers and ice mages; resistant to fire."], ch: ["Bölüm IV.", "Chapter IV."],
      u: [["elf_archer", "Elf Okçu", "Elf Archer", 45, 8, 1], ["elf_ice_mage", "Buz Büyücüsü", "Ice Mage", 40, 10, 2], ["elf_blade_dancer", "Kılıç Dansçısı", "Blade Dancer", 95, 8, 3], ["elf_mender", "Koru Şifacısı", "Grove Mender", 45, 0, 3, 15], ["elf_druid", "Druid", "Druid", 110, 13, 4, 9]] },
    dwarf: { c: "#FFB36B", tr: "Cüce", en: "Dwarf", d: ["Kayaya ve dağa oyulmuş sağlam yapılar. Ağır zırhlı muhafızlar ve baltacılar; buza dayanıklı.", "Sturdy buildings carved into rock and mountain. Heavily armoured guards and axemen; resistant to ice."], ch: ["Bölüm V ve VIII.", "Chapters V and VIII."],
      u: [["dwarf_guard", "Cüce Muhafız", "Dwarf Guard", 150, 8, 1], ["dwarf_axeman", "Cüce Baltacı", "Dwarf Axeman", 100, 16, 2], ["dwarf_crossbowman", "Arbaletçi", "Crossbowman", 85, 13, 3], ["dwarf_rune_priest", "Rün Rahibi", "Rune Priest", 70, 11, 4]] } };
  var host = $("raceViews");
  Object.keys(RACES).forEach(function (k, idx) {
    var r = RACES[k], v = document.createElement("div"), sc = innerWidth <= 760 ? .82 : 1.05; v.className = "race" + (idx ? "" : " on"); v.dataset.r = k; v.style.setProperty("--rc", r.c); v.style.setProperty("--n", r.u.length);
    var bar = function (a, b, n, w, c) { return '<div class="stat">' + L(a, b).replace(/<span/g, "<span") + '<i style="--v:' + Math.min(100, w) + ";--sc:" + c + '"></i><b>' + n + "</b></div>"; };
    v.innerHTML = '<div class="rinfo"><h3>' + L(r.tr, r.en) + "</h3><p>" + L(r.d[0], r.d[1]) + '</p><p class="chn">' + L(r.ch[0], r.ch[1]) + '</p></div><div class="units">' + r.u.map(function (u, i) {
      return '<div class="unit" style="--i:' + i + '"><div class="pad"><i class="fig" data-s="' + u[0] + '" data-a="attack_se" data-k="' + sc + '" aria-hidden="true"></i></div><h4>' + L(u[1], u[2]) + '</h4><p class="lv">' + L("Rün seviyesi ", "Rune level ") + u[5] + "</p>" + bar("Can", "Health", u[3], u[3] / 2, "#C4402B") + (u[4] ? bar("Hasar", "Damage", u[4], u[4] * 5, "#D9A441") : "") + (u[6] ? bar("Şifa", "Heal", u[6], u[6] * 5, "#5BAF67") : "") + "</div>";
    }).join("") + "</div>"; host.appendChild(v);
  });
  function armyFigs() { all(".race.on .fig", host).forEach(figure); }
  all("#races button").forEach(function (b) { b.onclick = function () { all("#races button").forEach(function (x) { x.classList.toggle("sel", x === b); x.setAttribute("aria-pressed", x === b); }); all(".race", host).forEach(function (x) { x.classList.toggle("on", x.dataset.r === b.dataset.r); }); armyFigs(); }; });
  ST.once(host, armyFigs, .01);

  /* ---------- the nine maps ----------
     tear():  a picture torn out of the ground along its tiles; data-torn says which sides ("r", "b", or all four)
     under(): lands that fill a whole section start below the cut of the section above
     tiles(): the ground of the chapter's element, laid tile by tile where the text stands */
  var FACE = { "g-fire": ["#63472B", "#47311C"], "g-ember": ["#542816", "#371809"], "g-ice": ["#7F9FB0", "#587587"], "g-earth": ["#9A7340", "#74552B"], "g-stone": ["#5B5951", "#403E38"], mud: ["#51483A", "#3A3328"], flat: ["#4B1D0A", "#391506"] };
  var SHADE = { "g-fire": ["#6B2F14", "#74361A", "#612910", "#7A3B1C"], "g-ember": ["#3E1B10", "#48210F", "#371809", "#4C2411"], "g-ice": ["#234B62", "#2A556E", "#1E4358", "#305D77"], "g-earth": ["#6B4F2C", "#735631", "#634826", "#775A35"], "g-stone": ["#3D3A33", "#454139", "#37342E", "#4A463D"] };
  function kind(el) { return (el.closest("[class*='g-']").className.match(/g-\w+/) || [])[0]; }
  function tear(box, target, face, torn) {
    var W = box.clientWidth, H = box.clientHeight, r = seeded(+box.dataset.seed), small = innerWidth <= 760, few = innerWidth < 1100 ? 2 : 3, NX = Math.max(5, Math.round(W / (small || torn === "r" && few < 3 ? 32 : 47))), u = W / NX, v = u / 2, NY = Math.floor(H / v), P = [], i = 0, j, j0, d, run, h = small ? 26 : 46;
    var old = box.querySelector(":scope > svg.cut"); if (old) old.remove(); if (!W || !H) return;
    var step = function (di, dj) { P.push([i, j, di, dj]); i += di; j += dj; }, go = function (i2, j2) { P.push([i, j, 0, 0]); i = i2; j = j2; };
    if (torn) {
      j = 0; if (torn === "r") { go(NX - 1, 0); d = 1; while (j < NY + 2) { run = 1 + Math.floor(r() * 2.6); while (run-- && j < NY + 2 && i + d <= NX && i + d >= NX - few) step(d, 1); d = -d; } go(0, j); go(0, 0); }
      else { go(NX, 0); go(NX, NY - 2); d = 1; while (i > 0) { run = 1 + Math.floor(r() * 3); while (run-- && i > 0 && j + d <= NY && j + d >= NY - 4) step(-1, d); d = -d; } go(0, 0); }
    } else {
      j = j0 = 1 + 2 * Math.floor(r() * 2);
      d = -1; while (i < NX) { run = 1 + Math.floor(r() * 3); while (run-- && i < NX && j + d >= 0 && j + d <= 5) step(1, d); d = -d; }
      d = -1; while (j < NY - 3) { run = 1 + Math.floor(r() * 2.4); while (run-- && j < NY - 3 && i + d <= NX && i + d >= NX - 3) step(d, 1); d = -d; }
      d = 1; while (i > 2) { run = 1 + Math.floor(r() * 3); while (run-- && i > 2 && j + d <= NY && j + d >= NY - 6) step(-1, d); d = -d; }
      d = -1; while (j - j0 > i) { run = 1 + Math.floor(r() * 2.4); while (run-- && j - j0 > i && i + d >= 0 && i + d <= 3) step(d, -1); d = -d; }
      while (i > 0) step(-1, -1);
    }
    var pt = P.map(function (p) { return [(p[0] * u).toFixed(1), (p[1] * v).toFixed(1)]; }), l = "", d2 = "";
    P.forEach(function (p, n) { if (p[2] >= 0) return; var a = pt[n], b = pt[(n + 1) % pt.length], s = "M" + a + "L" + b + "v" + h + "L" + a[0] + " " + (+a[1] + h) + "z"; if (p[3] < 0) l += s; else d2 += s; });
    target.style.clipPath = "polygon(" + pt.map(function (p) { return p[0] + "px " + p[1] + "px"; }).join(",") + ")";
    box.insertAdjacentHTML("afterbegin", '<svg class="cut" width="' + W + '" height="' + H + '" aria-hidden="true"><path d="M' + pt.join("L") + 'z" transform="translate(' + (small ? "16 34" : "30 62") + ')" fill="rgba(0,0,0,.24)"/><path d="' + l + '" fill="' + face[0] + '"/><path d="' + d2 + '" fill="' + face[1] + '"/></svg>');
  }
  function under(sec) {
    var box = sec.querySelector(".terr"), line = sec.querySelector(".edge .e-g"); if (!line) return;
    var n = line.getAttribute("d").split(/[VH]/)[0].match(/-?[\d.]+/g).map(Number), p = []; for (var i = 0; i < n.length; i += 2) p.push(n[i] + "px " + n[i + 1] + "px");
    box.style.clipPath = "polygon(" + p.join(",") + "," + n[n.length - 2] + "px 100%," + n[0] + "px 100%)";
  }
  function faces(sec, stops, one) {
    var svg = sec.querySelector(".edge svg"), W = 2700, last = 0, X = svg.querySelector(".e-g").getAttribute("d").split(/[VH]/)[0].match(/-?[\d.]+/g).map(Number).filter(function (v, i) { return i % 2 === 0; });
    stops.forEach(function (s) { if (s[0] < W && !s[3]) s[0] = X.reduce(function (a, b) { return Math.abs(b - s[0]) < Math.abs(a - s[0]) ? b : a; }); }); // colours change at a corner of the cut
    if (one) stops = stops.slice(-1); all("defs", svg).forEach(function (e) { e.remove(); });
    svg.insertAdjacentHTML("afterbegin", "<defs>" + [1, 2].map(function (n) { last = 0; return '<linearGradient id="' + sec.classList[2] + n + '" gradientUnits="userSpaceOnUse" x1="0" x2="' + W + '" y1="0" y2="0">' + stops.map(function (s) { var a = last; last = Math.min(1, s[0] / W); return '<stop offset="' + a + '" stop-color="' + s[n] + '"/><stop offset="' + last + '" stop-color="' + s[n] + '"/>'; }).join("") + "</linearGradient>"; }).join("") + "</defs>");
    svg.querySelector(".e-l").style.fill = "url(#" + sec.classList[2] + "1)"; svg.querySelector(".e-r").style.fill = "url(#" + sec.classList[2] + "2)";
  }
  // where a torn slab with its own cut face really ends along the cut below it. If that is almost at a corner of the cut, the slab is made to end there
  function ends(slab, fill, sec) {
    var line = sec.querySelector(".edge .e-g"), S = line.ownerSVGElement.getBoundingClientRect(), n = line.getAttribute("d").split(/[VH]/)[0].match(/-?[\d.]+/g).map(Number);
    function end() {
      var b = slab.getBoundingClientRect(), c = document.createElement("canvas").getContext("2d"), P = new Path2D(), q = fill.style.clipPath.match(/-?[\d.]+/g).map(Number), i, d, x, y; for (i = 0; i < q.length; i += 2) P.lineTo(q[i], q[i + 1]);
      for (x = Math.floor(b.right - S.left); x > b.right - S.left - 240; x--) { for (i = 2; n[i] < x; i += 2); y = n[i - 1] + (n[i + 1] - n[i - 1]) * (x - n[i - 2]) / (n[i] - n[i - 2]) + S.top - b.top - 1; for (d = 0; d <= 46; d += 2) if (c.isPointInPath(P, x + S.left - b.left, y - d)) return x + 1; }
      return b.right - S.left;
    }
    var x = end(), k = n.filter(function (v, i) { return i % 2 === 0; }).reduce(function (a, b) { return Math.abs(b - x) < Math.abs(a - x) ? b : a; });
    if (Math.abs(k - x) < 14) { slab.style.width = slab.offsetWidth + k - x + "px"; tear(slab, fill, FACE.flat, "r"); x = end(); if (Math.abs(k - x) < 4) x = k; }
    return x;
  }
  // o: strength 0…1, side "l"/"r" if the tiles run on to that edge of the screen, from: x where the picture itself begins there
  function tiles(land, txt, o) {
    var old = land.querySelector(":scope > svg.lay"); if (old) old.remove();
    var L0 = land.getBoundingClientRect(), t = txt.getBoundingClientRect(), W = L0.width, H = L0.height, T = innerWidth <= 760 ? 64 : 94, r = seeded(o.seed || 5), col = SHADE[kind(txt)], A = {}, x0 = t.left - L0.left, x1 = t.right - L0.left, y0 = t.top - L0.top, y1 = t.bottom - L0.top, m = o.pad == null ? T * .3 : o.pad;
    for (var s = -2; s <= Math.ceil(H / T * 4) + 1; s++) for (var k = -1; k <= Math.ceil(W / T) + 1; k++) {
      var cx = k * T + (s % 2 ? T / 2 : 0), cy = s * T / 4, n = r(), c = Math.floor(r() * 4), dx = Math.max(/l|all/.test(o.side) ? -1e9 : x0 - cx, /r|all/.test(o.side) ? -1e9 : cx - x1, 0), dy = Math.max(o.top ? -1e9 : y0 - cy, o.bottom ? -1e9 : cy - y1, 0) * 1.7;
      var a = 1 - (Math.hypot(dx, dy) - m - n * T * .5) / (T * (o.soft || 1.7));
      if (o.from != null) a = Math.max(a, 1 - ((o.side === "l" ? cx - o.from : o.from - cx) - T * .7 - n * T * .4) / (T * 1.4));
      if (o.fade != null) a = Math.max(a, 1 - ((o.top ? cy - o.fade : o.fade - cy) * 1.7 - T * .5 - n * T * .4) / (T * 1.4));
      a = a >= 1 ? 1 : a > .72 ? .8 : a > .45 ? .55 : a > .15 ? .28 : 0; if (!a) continue;
      var g = a === 1 ? -.4 : .8, key = c + "|" + a; A[key] = (A[key] || "") + "M" + cx + " " + (cy - T / 4 + g).toFixed(1) + "L" + (cx + T / 2 - g * 2).toFixed(1) + " " + cy + "L" + cx + " " + (cy + T / 4 - g).toFixed(1) + "L" + (cx - T / 2 + g * 2).toFixed(1) + " " + cy + "z";
    }
    land.insertAdjacentHTML("beforeend", '<svg class="lay" width="' + W + '" height="' + H + '" aria-hidden="true">' + Object.keys(A).map(function (k) { var q = k.split("|"); return '<path d="' + A[k] + '" fill="' + col[q[0]] + '" opacity="' + (q[1] * o.k).toFixed(2) + '"/>'; }).join("") + "</svg>");
  }
  // A land is built from rows of its own picture, top to bottom: [from, to] or, mirrored, [to, from]. Where a chapter's text needs room,
  // a stretch of empty ground is repeated mirrored, which shows no seam. k: px per source px, x: source px at the left edge.
  function place(pics, k, x, rows) {
    var im = pics.querySelector("img"), y = 0, best = 0; pics.textContent = "";
    rows.forEach(function (r) { best = Math.max(best, r[1] - r[0]); });
    rows.forEach(function (r) { var flip = r[1] < r[0], a = Math.min(r[0], r[1]), h = Math.abs(r[1] - r[0]) * k, d = document.createElement("div"), e = r[1] - r[0] === best ? im : im.cloneNode(); if (e !== im) e.alt = ""; d.style.cssText = "top:" + y + "px;height:" + (h + 1) + "px" + (flip ? ";transform:scaleY(-1)" : ""); e.style.cssText = "width:" + 760 * k + "px;height:" + 954 * k + "px;left:" + -x * k + "px;top:" + -a * k + "px"; d.appendChild(e); pics.appendChild(d); y += h; });
  }
  var LAND = { // per layout: scale, x, rows
    c6: { w: [1, 0, [[0, 954]]], m: [1.08, 0, [[225, 954]]], s: [.72, 40, [[150, 954]]] },
    c7: { w: [.9, 60, [[90, 0], [0, 330], [330, 200], [200, 790]]], m: [1.08, 0, [[20, 0], [0, 790]]], s: [.8, 100, [[15, 780], [780, 600], [600, 700]]] },
    c8: { w: [.8, 0, [[190, 128], [128, 190], [190, 128], [128, 190], [190, 128], [128, 190], [190, 128], [128, 190], [190, 128], [128, 954]]], m: [1.02, 0, [[60, 954]]], s: [.62, 0, [[70, 190], [190, 0], [0, 954]]] } };
  var figsIn = function (sec, spots) { all(".over .fig", sec).forEach(function (f, i) { var p = spots[i]; f.style.display = p ? "" : "none"; if (p) { f.style.left = p[0] + "px"; f.style.top = p[1] + "px"; } }); };
  function chapters() {
    var W = innerWidth, mode = W > 1000 ? "w" : W > 760 ? "m" : "s", at = function (el, x, y, box) { var a = el.getBoundingClientRect(), b = box.getBoundingClientRect(); return [a.left - b.left + a.width * x, a.top - b.top + a.height * y]; };
    all(".ch .map").forEach(function (box) { tear(box, box.querySelector("img"), FACE[kind(box)]); });
    all(".full").forEach(function (sec) {
      under(sec); var land = sec.querySelector(".land"), im = land.querySelector("img"), txt = sec.querySelector(".txt"), left = sec.classList.contains("c3"), L0 = land.getBoundingClientRect(), I = im.getBoundingClientRect();
      if (mode === "w") tiles(land, txt, { k: 1, side: left ? "l" : "r", from: left ? I.left - L0.left : I.right - L0.left });
      else if (left) tiles(land, txt, { k: .95, side: "all", top: true, fade: I.top - L0.top }); else tiles(land, txt, { k: .95, side: "all", bottom: true, fade: I.bottom - L0.top });
    });
    // chapters IV and V: burnt ground breaks off over frozen ground
    var duo = document.querySelector(".duo"), slab = duo.querySelector(".slabf"), c5 = duo.querySelector(".c5"), T0 = duo.querySelector(".terr").getBoundingClientRect(); under(duo);
    var c = c5.getBoundingClientRect(); if (mode !== "s") { slab.style.width = c.left - T0.left - (W < 1100 ? 8 : 24) + "px"; slab.style.height = "100%"; } else { slab.style.width = "100%"; slab.style.height = c.top - T0.top + 44 + "px"; }
    var fill = slab.querySelector("i") || slab.appendChild(document.createElement("i")); tear(slab, fill, FACE.flat, mode === "s" ? "b" : "r");
    var m4 = duo.querySelector(".c4 .map"), m5 = duo.querySelector(".c5 .map"), z = W / 1440; figsIn(duo, [at(m4, .97, .7, duo), at(m4, .8, .97, duo), mode === "w" ? at(m5, .13, .75, duo) : mode === "m" ? at(m5, .28, .78, duo) : at(m5, .16, .77, duo), at(m5, .2, 1, duo)]);
    // chapters VI to VIII: three armies on one long piece of ground
    var trio = document.querySelector(".trio"); under(trio);
    ["c6", "c7", "c8"].forEach(function (n, i) {
      var a = trio.querySelector("." + n), land = a.querySelector(".land"), pics = land.querySelector(".pics") || wrapPics(land), q = LAND[n][mode], k = q[0], lw = land.clientWidth, x = q[1], side = mode === "m" && i === 2 ? "r" : "l", gap; k = Math.min(1.1, Math.max(k, lw / (760 - (mode === "s" ? x : 0)))); gap = lw - 760 * k; if (gap <= 0) x = Math.min(x, 760 - lw / k); if (gap > 0 && side === "l") x = -gap / k; // never enlarged beyond 1.1: what is left over is tiles
      place(pics, k, x, q[2]); tiles(pics, a.querySelector(".txt"), { seed: 5 + i * 4, k: [.84, .74, .84][i] + (mode === "s" ? .1 : 0), side: mode === "s" ? "all" : gap > 0 ? side : i ? "" : "l", from: gap > 0 ? (side === "l" ? gap : lw - gap) : null, pad: 8, soft: mode === "w" ? .9 : null });
      if (i < 2) tear(land, pics, FACE[i ? "mud" : "g-fire"], mode === "w" ? "r" : "b");
    });
    // the cut below a section of several grounds has their colours
    var X = function (sel, d) { return trio.querySelector(sel).getBoundingClientRect().right + d; }, wide = mode === "w";
    faces(trio, [[mode === "s" ? 0 : ends(slab, fill, trio), "#4B1D0A", "#391506", 1], [1e4, "#16303F", "#0F2430"]], mode === "s");
    faces(document.querySelector(".c9"), [[X(".c6", 30), "#5D4F43", "#463A30"], [X(".c7", 30), "#443D31", "#332D24"], [1e4, "#85633A", "#66492A"]], !wide);
  }
  function wrapPics(land) { var p = document.createElement("div"); p.className = "pics"; land.insertBefore(p, land.firstChild); p.appendChild(land.querySelector("img")); return p; }
  chapters(); var chT = 0, chW = "";
  new ResizeObserver(function () { clearTimeout(chT); chT = setTimeout(function () { var k = innerWidth + "/" + all(".ch").map(function (e) { return e.offsetHeight; }).join(); if (k !== chW) { chW = k; chapters(); } }, 100); }).observe(main);
  all(".ch .fig").forEach(function (f) { if (innerWidth <= 760) f.dataset.k = +f.dataset.k * .66; else if (innerWidth < 1200) f.dataset.k = +f.dataset.k * .84; ST.once(f.closest(".ch"), function () { figure(f); }, .01); });

  /* the ones you will meet, on their way down to the first map */
  lateScene($("parade"), function () {
    var B = [["fire_imp", .62], ["frost_wolf", .9], ["orc_warrior", .6], ["hellhound", .95], ["ice_golem", .4], ["cinder_cultist", .52], ["fire_salamander", .5], ["ash_ghoul", .56], ["brute_warlord", .5], ["rebel_mage", .5], ["drowned_dwarf", .55], ["elf_raider", .62], ["demon_prince", .5]];
    strips(B.map(function (b) { return [b[0], "walk_sw"]; })).then(function (S) {
      var mob = null, LEN = 1;
      new ISO.Plot($("parade"), function (w, h) { var t = clamp(w / 12, 66, 118); return { t: t, ox: 0, oy: 0 }; }, function (p, time, dt) {
        var c = p.ctx, T = p.t, k = T * .0078, n = Math.ceil(p.w / T / 1.9) + 2, H = p.h - T * 1.05; if (!mob || mob.w !== p.w) { mob = []; mob.w = p.w; var r = seeded(5); for (var i = 0; i < n * 2; i++) mob.push({ n: i, b: B[(i * 4) % B.length], lane: Math.floor(i / 2) * 1.9 + r() * .5, o: ((i % 2) / 2 + Math.floor(i / 2) * .29 + r() * .14) % 1 }); }
        mob.map(function (m) { if (RED) m.u = .12 + m.o * .73; else { m.u = (m.u == null ? m.o : m.u) + dt * m.b[1] * T * .25 / H; if (m.u >= 1) { m.u -= 1; if (mob.length < B.length) { m.n += mob.length; m.b = B[(m.n * 4) % B.length]; } } } // too few places on a phone: whoever has left comes back as the next kind
          var y = m.u * H; return { m: m, x: m.lane * T + (H - y) * 2 - T * .4 - H, y: y + T * 1.25 }; }).sort(function (a, b) { return a.y - b.y; }).forEach(function (e) {
          var Z = S[e.m.b[0]]; if (e.x < -T * 2 || e.x > p.w + T) return; frame(c, Z, Math.floor((time + e.m.o * 9) * Math.min(24, Z.m.fps * .8)), e.x, e.y, k, RED ? 1 : clamp(Math.min((e.y - T * 1.25) / (T * .4), (p.h + T * .2 - e.y) / (T * .4)), 0, 1)); });
      });
    });
  });

  /* ---------- twelve frames of one swing ---------- */
  lateScene($("strip"), function () {
    strip("knight", "attack_se").then(function (S) {
      var box = $("strip"), cv = box.querySelector("canvas"), big = $("reelfig"), inp = $("frame"), m = S.m, i = 0, hold2 = 0, on = false, t = 0, D = Math.min(2, devicePixelRatio || 1);
      function fit(c) { var r = c.getBoundingClientRect(); c.width = r.width * D; c.height = r.height * D; }
      function paint() {
        var c = cv.getContext("2d"), W = cv.width / D, H = cv.height / D, cell = Math.max(W / 12, 74), x0 = W >= cell * 12 ? 0 : clamp(W / 2 - (i + .5) * cell, W - cell * 12, 0), k = Math.min(H * .72 / m.b, cell / 118, 1.1); c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H);
        for (var n = 0; n < 12; n++) { var x = x0 + n * cell, y = H * .78; c.save(); c.beginPath(); c.rect(x, 6, cell - 2, H); c.clip(); if (n === i) { c.fillStyle = "#6B4425"; c.fillRect(x, 6, cell, H); } frame(c, S, n, x + cell * .42, y, k, n === i ? 1 : .5); c.restore(); c.fillStyle = "#15110E"; c.fillRect(x + cell - 2, 6, 2, H); }
        c = big.getContext("2d"); W = big.width / D; H = big.height / D; c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H); var K = Math.min(H / 210, 1.1); frame(c, S, i, W * .45, H - 52 * K, K);
        inp.value = i; inp.setAttribute("aria-valuetext", (i + 1) + " / 12");
      }
      function size() { fit(cv); fit(big); paint(); } size(); addEventListener("resize", size);
      inp.addEventListener("input", function () { i = +inp.value; hold2 = performance.now() + 2600; paint(); });
      box.addEventListener("pointermove", function (e) { if (e.pointerType !== "mouse") return; var r = box.getBoundingClientRect(), n = clamp(Math.floor((e.clientX - r.left) / r.width * 12), 0, 11); hold2 = performance.now() + 900; if (n !== i) { i = n; paint(); } });
      ST.onScreen(box, function (v) { on = v; if (on && !t && !RED) t = setInterval(function () { if (performance.now() < hold2) return; i = (i + 1) % 12; paint(); }, 125); if (!on && t) { clearInterval(t); t = 0; } });
    });
  });

  /* ---------- the controls, on a phone you can use: tap, drag a box around soldiers, two fingers ---------- */
  (function () {
    var box = $("phone"), scr = box.firstElementChild, world = scr.querySelector(".world"), btns = all("#ges button"), z = 1, px = 0, py = 0, job = 0, seen = false, mine = false, step = 0;
    var MEN = [[362, 298], [336, 388], [358, 370], [328, 442], [278, 458], [346, 502], [370, 560], [372, 618], [405, 412], [398, 470], [438, 470], [510, 532], [498, 625], [508, 295]];
    var HUD = [[8, 5, 418, 37], [1060, 4, 214, 34], [8, 515, 245, 107], [8, 629, 254, 83], [377, 651, 524, 61], [1049, 590, 223, 122]];
    var hud = document.createElement("canvas"); hud.className = "hud"; hud.width = 1280; hud.height = 720;
    lateScene(box, function () { pic("shots/human_village.webp").then(function (im) { var c = hud.getContext("2d"); HUD.forEach(function (r) { c.drawImage(im, r[0], r[1], r[2], r[3], r[0], r[1], r[2], r[3]); }); }); });
    scr.insertAdjacentHTML("beforeend", '<div class="marks"><b class="ring"></b><b class="lasso"></b></div><b class="tip"></b><b class="tip"></b>'); scr.insertBefore(hud, scr.querySelector(".marks").nextSibling);
    var marks = scr.querySelector(".marks"), ring = marks.querySelector(".ring"), sel = marks.querySelector(".lasso"), tip = all(".tip", scr), men = MEN.map(function (m) { var e = document.createElement("i"); e.style.left = m[0] / 12.8 + "%"; e.style.top = m[1] / 7.2 + "%"; marks.appendChild(e); return e; });
    var W = function () { return scr.clientWidth; }, H = function () { return scr.clientHeight; };
    function view() { z = clamp(z, 1, 2); px = clamp(px, W() * (1 - z), 0); py = clamp(py, H() * (1 - z), 0); world.style.transform = marks.style.transform = "translate(" + px + "px," + py + "px) scale(" + z + ")"; }
    function tap(x, y) { ring.style.left = (x - px) / z + "px"; ring.style.top = (y - py) / z + "px"; ring.classList.remove("on"); void ring.offsetWidth; ring.classList.add("on"); }
    function frameSel(a, b) { var x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(a[0] - b[0]), h = Math.abs(a[1] - b[1]); sel.style.cssText = "opacity:1;left:" + (x - px) / z + "px;top:" + (y - py) / z + "px;width:" + w / z + "px;height:" + h / z + "px"; MEN.forEach(function (m, i) { var mx = m[0] / 1280 * W() * z + px, my = m[1] / 720 * H() * z + py; men[i].classList.toggle("on", mx > x && mx < x + w && my > y && my < y + h); }); }
    function hold(i, x, y, on) { tip[i].style.transform = "translate(" + x + "px," + y + "px)"; tip[i].classList.toggle("on", on); }
    function calm() { cancelAnimationFrame(job); job = 0; tip.forEach(function (t) { t.classList.remove("on"); }); sel.style.opacity = 0; }
    // one gesture shown by a finger; q runs from 0 to 1
    var SHOW = [
      [1500, function (q) { var x = W() * .56, y = H() * .74; hold(0, x, y, q > .15 && q < .5); if (q > .3 && !this.hit) { this.hit = 1; tap(x, y); } }],
      [2600, function (q) { var e = clamp((q - .15) / .5, 0, 1), k = e * e * (3 - 2 * e), a = [W() * .185, H() * .34], b = [W() * (.185 + .19 * k), H() * (.34 + .55 * k)]; hold(0, b[0], b[1], q > .05 && q < .75); if (q > .15 && q < .9) frameSel(a, b); if (q >= .9) sel.style.opacity = 0; }],
      [3600, function (q) { var e = q < .5 ? clamp((q - .08) / .34, 0, 1) : 1 - clamp((q - .58) / .34, 0, 1), k = e * e * (3 - 2 * e), cx = W() * .42, cy = H() * .5, d = W() * (.05 + .1 * k); hold(0, cx - d, cy + d * .5, q > .04 && q < .96); hold(1, cx + d, cy - d * .5, q > .04 && q < .96); z = 1 + k * .75; px = -cx * (z - 1); py = -cy * (z - 1); view(); }]];
    function show(i, then) { calm(); men.forEach(function (m) { m.classList.remove("on"); }); z = 1; px = py = 0; view(); btns.forEach(function (b, n) { b.classList.toggle("sel", n === i); }); var t0 = performance.now(), s = { hit: 0 }; (function run() { var q = Math.min(1, (performance.now() - t0) / SHOW[i][0]); SHOW[i][1].call(s, q); if (q < 1) job = requestAnimationFrame(run); else { job = 0; calm(); if (then) then(); } })(); }
    function still(i) { calm(); men.forEach(function (m) { m.classList.remove("on"); }); z = 1; px = py = 0; view(); btns.forEach(function (b, n) { b.classList.toggle("sel", n === i); }); if (i === 0) { ring.style.left = W() * .56 + "px"; ring.style.top = H() * .74 + "px"; ring.classList.add("on"); } else ring.classList.remove("on"); if (i === 1) frameSel([W() * .185, H() * .34], [W() * .375, H() * .89]); if (i === 2) { z = 1.75; px = -W() * .42 * .75; py = -H() * .5 * .75; view(); } }
    var tour = 0; function next() { clearTimeout(tour); if (!seen || mine || job) return; show(step++ % 3, function () { tour = setTimeout(next, 900); }); }
    btns.forEach(function (b, i) { b.addEventListener("click", function () { mine = true; clearTimeout(tour); if (RED) still(i); else show(i); }); });
    if (RED) requestAnimationFrame(function () { still(1); }); else ST.onScreen(box, function (v) { seen = v; if (v) next(); else { clearTimeout(tour); if (job) { calm(); } } });
    // the visitor's own fingers
    var P = new Map(), a = null, base = null;
    function pos(e) { var r = scr.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    scr.addEventListener("pointerdown", function (e) { mine = true; clearTimeout(tour); calm(); btns.forEach(function (b) { b.classList.remove("sel"); }); P.set(e.pointerId, pos(e)); if (e.pointerType === "mouse") try { scr.setPointerCapture(e.pointerId); } catch (x) {} a = P.size === 1 ? { p: pos(e), far: false } : null; if (P.size === 2) { var q = Array.from(P.values()); base = { d: Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]), m: [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2], z: z, x: px, y: py }; sel.style.opacity = 0; } });
    scr.addEventListener("pointermove", function (e) {
      if (!P.has(e.pointerId)) return; var p = pos(e); P.set(e.pointerId, p);
      if (P.size === 2 && base) { var q = Array.from(P.values()), m = [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2]; z = clamp(base.z * Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) / base.d, 1, 2); px = m[0] - (base.m[0] - base.x) / base.z * z; py = m[1] - (base.m[1] - base.y) / base.z * z; view(); return; }
      if (a && (a.far || Math.hypot(p[0] - a.p[0], p[1] - a.p[1]) > 8)) { a.far = true; frameSel(a.p, p); } });
    // a leaning drag draws the box, an upright swipe still scrolls the page
    var t0 = null, own = 0;
    scr.addEventListener("touchstart", function (e) { var t = e.touches[0]; t0 = [t.clientX, t.clientY]; own = e.touches.length > 1 ? 1 : 0; }, { passive: true });
    scr.addEventListener("touchmove", function (e) {
      if (!own) { var t = e.touches[0], dx = Math.abs(t.clientX - t0[0]), dy = Math.abs(t.clientY - t0[1]); if (dx + dy < 4) return; own = dx > dy * .45 ? 1 : -1; }
      if (own > 0 && e.cancelable) e.preventDefault(); }, { passive: false });
    function up(e) { if (!P.has(e.pointerId)) return; P.delete(e.pointerId); if (a && !a.far && e.type === "pointerup") { men.forEach(function (m) { m.classList.remove("on"); }); tap(a.p[0], a.p[1]); } sel.style.opacity = 0; a = null; base = null; }
    scr.addEventListener("pointerup", up); scr.addEventListener("pointercancel", up); scr.addEventListener("lostpointercapture", up);
  })();

  /* ---------- labels that live in attributes ---------- */
  var LAB = all("[data-en]"); LAB.forEach(function (e) { e._a = e.hasAttribute("alt") ? "alt" : "aria-label"; e._tr = e.getAttribute(e._a); });
  function labels() { LAB.forEach(function (e) { e.setAttribute(e._a, tr() ? e._tr : e.dataset.en); }); } labels(); document.addEventListener("langchange", labels);
})();
