/* 2:1 dimetric canvas scenes, on the same grid the games are drawn on.
   screenX = (x − y) · T/2, screenY = (x + y) · T/4; +x runs right-down, +y runs left-down. */
(function () {
  var REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* atlas json: { tile, size:[w,h], f:{ key:[x,y,w,h,ax,ay] }, a:{ name:[frames,fps] } } */
  function load(url) {
    return fetch(url).then(function (r) { return r.json(); }).then(function (j) {
      return new Promise(function (ok, no) {
        var im = new Image();
        im.onload = function () { j.img = im; ok(j); };
        im.onerror = no;
        im.src = new URL(j.src, new URL(url, location.href)).href;
      });
    });
  }

  /* A canvas that knows the grid. layout(w, h) → { t, ox, oy }; frame(plot, time, dt) draws. It only runs while on screen. */
  function Plot(canvas, layout, frame) {
    var ctx = canvas.getContext("2d"), self = this, raf = 0, last = 0, seen = false;
    this.ctx = ctx; this.time = 0;
    this.resize = function () {
      var r = canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
      if (!r.width) return;
      self.w = r.width; self.h = r.height; self.d = d;
      canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d);
      var l = layout(r.width, r.height); self.t = l.t; self.ox = l.ox; self.oy = l.oy; self.mode = l.mode;
      if (self.onresize) self.onresize(self);
      paint(0);
    };
    function paint(dt) {
      ctx.setTransform(self.d, 0, 0, self.d, 0, 0);
      ctx.clearRect(0, 0, self.w, self.h);
      frame(self, self.time, dt);
    }
    function tick(now) {
      raf = 0;
      var dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
      self.time += dt; paint(dt);
      if (seen && !document.hidden) raf = requestAnimationFrame(tick);
    }
    function wake() { if (!raf && seen && !document.hidden && !REDUCED) { last = 0; raf = requestAnimationFrame(tick); } }
    new ResizeObserver(function () { self.resize(); }).observe(canvas);
    new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; wake(); }, { rootMargin: "80px" }).observe(canvas);
    document.addEventListener("visibilitychange", wake);
    this.repaint = function () { if (!raf) paint(0); };
    this.resize();
  }
  Plot.prototype.at = function (x, y) { return [this.ox + (x - y) * this.t / 2, this.oy + (x + y) * this.t / 4]; };
  Plot.prototype.cell = function (sx, sy) {
    var a = (sx - this.ox) / (this.t / 2), b = (sy - this.oy) / (this.t / 4);
    return [(a + b) / 2, (b - a) / 2];
  };
  /* o: z (px up), a (alpha), k (scale), lean (shear), sy (vertical squash) */
  Plot.prototype.put = function (atlas, key, x, y, o) {
    var f = atlas.f[key]; if (!f) return;
    var p = this.at(x, y), k = this.t / atlas.tile * (o && o.k || 1), c = this.ctx;
    var px = p[0], py = p[1] - (o && o.z || 0);
    if (px + f[2] * k < -40 || px - f[2] * k > this.w + 40 || py + f[3] * k < -40 || py - f[3] * k > this.h + 40) return;
    var plain = !o || (!o.lean && !o.sy);
    if (o && o.a != null) c.globalAlpha = o.a;
    if (plain) c.drawImage(atlas.img, f[0], f[1], f[2], f[3], px - f[4] * k, py - f[5] * k, f[2] * k, f[3] * k);
    else {
      c.save(); c.translate(px, py); c.transform(1, 0, -(o.lean || 0), o.sy || 1, 0, 0);
      c.drawImage(atlas.img, f[0], f[1], f[2], f[3], -f[4] * k, -f[5] * k, f[2] * k, f[3] * k); c.restore();
    }
    if (o && o.a != null) c.globalAlpha = 1;
  };
  Plot.prototype.anim = function (atlas, name, x, y, time, o) {
    var a = atlas.a[name]; if (!a) return;
    var i = Math.floor(time * a[1]) % a[0];
    this.put(atlas, name + "_" + (i < 10 ? "0" + i : i), x, y, o);
  };
  Plot.prototype.diamond = function (x, y, w, d, fill) {
    var a = this.at(x, y), b = this.at(x + w, y), e = this.at(x + w, y + d), g = this.at(x, y + d), c = this.ctx;
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(e[0], e[1]); c.lineTo(g[0], g[1]); c.closePath();
    c.fillStyle = fill; c.fill();
  };

  /* Something that walks from cell to cell. next(actor) → [x, y] or null to stand for a while. */
  function Walker(o) {
    this.x = o.x; this.y = o.y; this.speed = o.speed; this.next = o.next; this.walk = o.walk; this.rest = o.rest;
    this.dir = o.dir || "se"; this.wait = o.wait || 0; this.goal = null; this.t = Math.random() * 3; this.pause = o.pause || [1, 4];
  }
  Walker.prototype.step = function (dt) {
    this.t += dt;
    if (this.wait > 0) { this.wait -= dt; return; }
    if (!this.goal) { this.goal = this.next(this); if (!this.goal) { this.wait = 1; return; } }
    var dx = this.goal[0] - this.x, dy = this.goal[1] - this.y, m = this.speed * dt;
    if (Math.abs(dx) > .001) { this.dir = dx > 0 ? "se" : "nw"; this.x += Math.abs(dx) <= m ? dx : Math.sign(dx) * m; }
    else if (Math.abs(dy) > .001) { this.dir = dy > 0 ? "sw" : "ne"; this.y += Math.abs(dy) <= m ? dy : Math.sign(dy) * m; }
    else { this.goal = null; this.wait = this.pause[0] + Math.random() * (this.pause[1] - this.pause[0]); }
  };
  Walker.prototype.draw = function (plot, atlas) {
    plot.anim(atlas, (this.goal ? this.walk : this.rest) + "_" + this.dir, this.x, this.y, this.t);
  };

  window.ISO = { load: load, Plot: Plot, Walker: Walker, REDUCED: REDUCED };
})();
