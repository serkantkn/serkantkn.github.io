/* PocketMall's scenes: a slice of a mall drawn with the game's own sprites, shop layouts and shoppers.
   MALL.scene(canvas, { units, depth, layout, cars, queue, look }) → { fill(i, type), pick(i), units, plot }
   Cells are the game's: shops of 4 × 4 cells along the back (y 0–4), the corridor in front of them. */
(function () {
  var BRAND = { fashion: "ATLAS MODA", bookstore: "KİTAP KURDU", cafe: "KÖŞE KAHVE", grocery: "BEREKET MARKET", florist: "PAPATYA", toys: "UÇURTMA", arcade: "NEON JETON", electronics: "VOLT STORE", sports: "PARKUR SPOR", pets: "PATİ DÜNYASI" };
  var FLOOR = { wood: "t_floor_wood", stone: "t_floor_stone_check", white: "t_floor_white_tile", arcade: "t_floor_arcade" };
  var DIR = { ne: 0, se: 1, sw: 2, nw: 3 }, RED = ISO.REDUCED, V = "?v=9", got = null;
  var tr = function () { return document.documentElement.getAttribute("data-lang") !== "en"; };
  var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  var out = function (k) { return 1 - Math.pow(1 - k, 3); };

  function load(base) {
    var font = document.fonts && document.fonts.load ? document.fonts.load("800 20px Unbounded", "Kİ").catch(function () {}) : null;
    return got || (got = Promise.all([ISO.load(base + "mall.json" + V), ISO.load(base + "shoppers.json" + V), fetch(base + "shops.json" + V).then(function (r) { return r.json(); }), font])
      .then(function (a) { return { A: a[0], P: a[1], S: a[2] }; }));
  }

  /* one shopper: walks a list of points, always along the grid */
  function Shopper(who, x, y, plan) { this.n = who; this.x = x; this.y = y; this.d = "sw"; this.go = []; this.wait = Math.random() * 2; this.far = Math.random(); this.plan = plan; }
  Shopper.prototype.step = function (dt) {
    if (this.wait > 0) { this.wait -= dt; return; }
    if (!this.go.length) { this.go = this.plan(this) || []; if (!this.go.length) { this.wait = 1; return; } }
    var g = this.go[0], dx = g[0] - this.x, dy = g[1] - this.y, m = .52 * dt;
    if (Math.abs(dx) > .001) { this.d = dx > 0 ? "se" : "nw"; this.x += Math.abs(dx) <= m ? dx : Math.sign(dx) * m; this.far += m; }
    else if (Math.abs(dy) > .001) { this.d = dy > 0 ? "sw" : "ne"; this.y += Math.abs(dy) <= m ? dy : Math.sign(dy) * m; this.far += m; }
    else { this.go.shift(); this.wait = g[2] || 0; }
  };

  function scene(canvas, base, o) {
    return load(base).then(function (D) {
      var A = D.A, P = D.P, S = D.S, U = [], folk = [], cars = [], sel = -1, W = o.units * 4, H = o.depth || 8, drawn = 0;
      for (var i = 0; i < o.units; i++) U.push({ x: i * 4, type: null, t: 9, props: [] });
      var doors = U.map(function (u) { return u.x + 2; }), lanes = [4.65, 5.05, 5.4, H - .55], gate = o.gate || [W / 2 - .5, W / 2 + .5];

      function stroll(a) {
        var open = U.filter(function (u) { return u.type; }), at = a.y < 4, r = Math.random();
        if (at) return [[a.home, a.y], [a.home, pick(lanes.slice(0, 3))]];
        var lane = pick(lanes), way = [];
        var cross = function (y) { if ((a.y > 6) !== (y > 6)) way.push([gate[0] + Math.random() * (gate[1] - gate[0]), a.y]); };
        if (open.length && r < .55) {
          a.home = pick(open).x + 2 + (Math.random() - .5) * .5;
          var y = pick(lanes.slice(0, 3)); cross(y);
          if (way.length) way.push([way[0][0], y]);
          way.push([a.home, a.y > 6 ? y : a.y], [a.home, 3.62], [a.home + (Math.random() - .5) * 2, 3.62, 2 + Math.random() * 5]);
          return way;
        }
        cross(lane); if (way.length) way.push([way[0][0], lane]);
        way.push([.6 + Math.random() * (W - 1.2), way.length ? lane : a.y, Math.random() < .4 ? 1 + Math.random() * 3 : 0]);
        return way;
      }
      function crowd() {
        if (o.queue) return;
        var n = (o.crowd || 8) + U.filter(function (u) { return u.type; }).length * (o.each || 5);
        while (folk.length < n) folk.push(new Shopper(folk.length % P.who.length, drawn ? gate[0] + Math.random() * (gate[1] - gate[0]) : .6 + Math.random() * (W - 1.2), drawn ? H + .3 : pick(lanes), stroll));
      }
      if (o.queue) for (i = 0; i < o.queue; i++) { var q = new Shopper((i * 5 + 1) % P.who.length, doors[0] + (i % 7 === 3 ? .1 : 0), 4.45 + i * .46, function () { return null; }); q.d = "ne"; q.wait = 1e9; folk.push(q); }
      if (o.cars) o.cars.forEach(function (c) { cars.push({ k: c[0], y: c[1], x: c[2], v: c[3] || 0 }); });

      function fill(i, type) {
        var u = U[i]; u.type = type; u.t = RED || !drawn ? 9 : 0;
        u.props = type ? S[type].p.map(function (p) { return { k: p[0], x: u.x + p[1], y: p[2], d: p[1] + p[2] }; }).sort(function (a, b) { return a.d - b.d; }) : [];
        crowd(); if (plot) { bake = ""; plot.repaint(); }
      }

      /* floors and low walls stay as they are between two changes, so they are drawn once */
      var bake = "", under = document.createElement("canvas");
      function floor(p) {
        var key = [p.w, p.h, p.d, U.map(function (u) { return u.type; })].join();
        if (key !== bake) {
          bake = key; under.width = Math.round(p.w * p.d); under.height = Math.round(p.h * p.d);
          var real = p.ctx; p.ctx = under.getContext("2d"); p.ctx.setTransform(p.d, 0, 0, p.d, 0, 0);
          if (o.under) o.under(p, W, H);
          // the slab the mall stands on
          side(p, 0, H, W, H, .2, "#8F8779"); side(p, W, 0, W, H, .2, "#736C60");
          for (var x = 0; x < W; x++) for (var y = 0; y < H; y++) {
            var u = y < 4 ? U[x >> 2] : null, v = (x * 7 + y * 5) % 4;
            p.put(A, u && u.type ? FLOOR[S[u.type].floor] : u ? "t_floor_white_tile" : "t_floor_marble" + (v ? "_v" + v : ""), x + .5, y + .5);
          }
          p.ctx = real;
        }
        p.ctx.drawImage(under, 0, 0, p.w, p.h);
      }
      function side(p, x0, y0, x1, y1, h, c) {
        var a = p.at(x0, y0), b = p.at(x1, y1), g = p.ctx; h *= p.t;
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(b[0], b[1] + h); g.lineTo(a[0], a[1] + h); g.closePath(); g.fillStyle = c; g.fill();
      }
      var HW = .17;
      function wall(p, w) { // [x, y, length, along x?]
        var x = w[0], y = w[1], l = w[2], k = .07, g = p.ctx, h = HW * p.t, x1 = w[3] ? x + l : x + k, y1 = w[3] ? y + k : y + l; if (w[3]) y -= k; else x -= k;
        side2(x, y1, x1, y1, "#A39D92"); side2(x1, y, x1, y1, "#857F75");
        g.save(); g.translate(0, -h); p.diamond(x, y, x1 - x, y1 - y, "#C9C3B7"); g.restore();
        function side2(ax, ay, bx, by, c) { var a = p.at(ax, ay), b = p.at(bx, by); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(b[0], b[1] - h); g.lineTo(a[0], a[1] - h); g.closePath(); g.fillStyle = c; g.fill(); }
      }
      var walls = [];
      for (var x = 0; x < W; x++) walls.push([x, 0, 1, 1]);
      for (var y = 0; y < H; y++) { walls.push([0, y, 1, 0]); if (y < 4) for (i = 1; i < o.units; i++) walls.push([i * 4, y, 1, 0]); if (o.right !== false || y < 4) walls.push([W, y, 1, 0]); }
      U.forEach(function (u) { walls.push([u.x, 4, .6, 1], [u.x + .6, 4, .6, 1], [u.x + 2.8, 4, .6, 1], [u.x + 3.4, 4, .6, 1]); });
      if (!o.open) for (x = 0; x < W; x++) if (x + 1 <= gate[0] || x >= gate[1]) walls.push([x, H, 1, 1]);
      walls = [].concat.apply([], walls.map(function (w) { var n = Math.round(w[2] / .2), l = w[2] / n, a = []; for (var k = 0; k < n; k++) a.push([w[3] ? w[0] + k * l : w[0], w[3] ? w[1] : w[1] + k * l, l, w[3]]); return a; }))
        .map(function (w) { return { d: w[0] + w[1] + w[2] / 2, w: w, b: w[3] ? (w[1] >= H ? 202 : w[1] ? 99 : -1) : w[0] >= W && w[1] >= 4 ? 201 : w[1] >= 4 ? 99 : w[0] / 2 }; });
      /* What stands where, back to front: each wall and shop is a block of its own, so nothing in one can cut into the next.
         walls between shops 0, 2, 4…, what is inside them 1, 3, 5…, storefronts 99, the corridor 200, outer walls 201 and 202, the street 203 */
      function block(x, y) { return x < 0 ? -2 : y >= H ? 203 : y >= 4 ? 200 : Math.floor(x / 4) * 2 + 1; }

      /* the board over a doorway, sheared along the storefront like in the game */
      function sign(p, u, i) {
        var a = p.at(doors[i] - 1.42, 4), t = p.t, g = p.ctx, w = 2.84 * t / 2, h = .27 * t, type = u.type, text = type ? BRAND[type] : o.vacant ? o.vacant(i) : tr() ? "KİRALIK" : "TO LET", drop = Math.min(1, u.t / .5);
        g.save(); g.globalAlpha = drop; g.transform(1, .5, 0, 1, a[0], a[1] - .66 * t - (1 - out(drop)) * t * .5);
        g.fillStyle = type ? "#" + S[type].color : "#FFFDF7"; g.fillRect(0, 0, w, h);
        g.fillStyle = "rgba(0,0,0,.22)"; g.fillRect(0, h, w, Math.max(1, t * .022));
        if (!type) { g.strokeStyle = "#C8141E"; g.lineWidth = Math.max(1, t * .022); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth); }
        var fs = h * .56; g.font = "800 " + fs + "px Unbounded, Arial, sans-serif"; var m = g.measureText(text).width, max = w * .9;
        if (m > max) { fs *= max / m; g.font = "800 " + fs + "px Unbounded, Arial, sans-serif"; }
        g.fillStyle = type ? "#fff" : "#C8141E"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(text, w / 2, h / 2 + fs * .36); g.restore();
      }
      function body(p, a) {
        var d = DIR[a.d], stand = a.wait > 0 || !a.go.length, w = P.who[a.n], c, r;
        if (stand) { c = 24 + d; r = a.n; } else { c = (d % 2) * 12 + Math.floor(a.far / w[1] * 12) % 12; r = a.n * 2 + (d >> 1); }
        var q = p.at(a.x, a.y), k = p.t / P.tile * 1.06;
        p.ctx.fillStyle = "rgba(40,30,20,.16)"; p.ctx.beginPath(); p.ctx.ellipse(q[0] + p.t * .06, q[1], p.t * .1, p.t * .04, 0, 0, 7); p.ctx.fill();
        p.ctx.drawImage(P.img, c * P.w, r * P.h, P.w, P.h, q[0] - P.ax * k, q[1] - P.ay * k, P.w * k, P.h * k);
      }
      var deco = (o.deco || []).map(function (e) { return { k: e[0], x: e[1], y: e[2], d: e[1] + e[2], b: block(e[1], e[2]) }; });

      var plot = new ISO.Plot(canvas, o.layout, function (p, time, dt) {
        if (!U) return;
        floor(p);
        if (sel >= 0) {
          var u = U[sel], g = p.ctx, a = p.at(u.x + .12, .12), b = p.at(u.x + 3.88, .12), c = p.at(u.x + 3.88, 3.88), e = p.at(u.x + .12, 3.88);
          g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(e[0], e[1]); g.closePath();
          g.fillStyle = "rgba(244,201,63," + (u.type ? .12 : .34) + ")"; g.fill(); g.lineWidth = Math.max(2, p.t * .035); g.strokeStyle = "#F4B400"; g.stroke();
        }
        var list = walls.concat(deco);
        folk.forEach(function (f) { f.step(dt); f.d2 = f.x + f.y; f.b = block(f.x, f.y); list.push(f); });
        cars.forEach(function (c) { if (c.v) { c.x += c.v * dt; var e = o.road || [-16, 30]; if (c.v > 0 && c.x > e[1]) { c.x = e[0]; } if (c.v < 0 && c.x < e[0]) { c.x = e[1]; } } c.d = c.x + c.y; c.b = 203; list.push(c); });
        U.forEach(function (u, i) {
          u.t += dt; list.push({ d: doors[i] + 4.03, sign: i, b: 100 });
          u.props.forEach(function (q, n) { var k = u.t > 8 ? 1 : (u.t - n * .55 / u.props.length) / .34; if (k > 0) list.push({ b: i * 2 + 1, d: u.x + q.d, k: q.k, x: q.x, y: q.y, z: k < 1 ? (1 - out(k)) * p.t * 1.1 : 0, a: k < 1 ? Math.min(1, k * 2) : null }); });
        });
        list.sort(function (a, b) { return a.b - b.b || (a.plan ? a.d2 : a.d) - (b.plan ? b.d2 : b.d); });
        list.forEach(function (e) {
          if (e.w) wall(p, e.w); else if (e.plan) body(p, e); else if (e.sign != null) sign(p, U[e.sign], e.sign);
          else if (e.v != null) p.put(A, e.k + (e.v < 0 ? "_3" : "_1"), e.x, e.y); else p.put(A, e.k, e.x, e.y, e.z || e.a != null ? { z: e.z, a: e.a } : null);
        });
        drawn = 1;
      });
      var api = { units: U, plot: plot, data: D, fill: fill, select: function (i) { sel = i; plot.repaint(); },
        hit: function (e) { var r = canvas.getBoundingClientRect(), c = plot.cell(e.clientX - r.left, e.clientY - r.top); return c[1] > -.6 && c[1] < 4.3 && c[0] > 0 && c[0] < W ? Math.floor(c[0] / 4) : -1; } };
      drawn = 0; (o.start || []).forEach(function (t, i) { if (t) fill(i, t); }); crowd(); drawn = 1;
      plot.repaint(); bake = "";
      document.addEventListener("langchange", function () { plot.repaint(); });
      return api;
    });
  }
  window.MALL = { scene: scene, load: load, BRAND: BRAND };
})();
