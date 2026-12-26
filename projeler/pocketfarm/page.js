/* PocketFarm: the playable farm, the scenes on the ground, the market stall, the road through the levels. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); }, RED = ISO.REDUCED, SH = "../../assets/scene/", MY = "img/scene/", V = "?v=8";
  var isTr = function () { return document.documentElement.getAttribute("data-lang") !== "en"; };
  var ease = function (k) { return 1 - Math.pow(1 - k, 3); };
  var back = function (k) { var c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var step = function (a, b, v) { var k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  var byDepth = function (a, b) { return a.d - b.d; };
  function seeded(s) { return function () { s = (s * 48271) % 2147483647; return s / 2147483647; }; }
  function pic(src) { var i = new Image(); i.src = MY + src + ".webp"; return i; }
  function sheet(w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  /* a soft round light, drawn once and stamped wherever it is needed */
  function glow(r, stops) {
    var c = sheet(r * 2, r * 2), x = c.getContext("2d"), g = x.createRadialGradient(r, r, 0, r, r, r);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2); return c;
  }
  /* a picture on the same grid that stands still: drawn once, and again only when its size, the language or the type changes */
  function Still(cv, layout, draw) {
    var p = Object.create(ISO.Plot.prototype); p.ctx = cv.getContext("2d");
    p.resize = function () {
      var w = cv.offsetWidth, h = cv.offsetHeight, d = Math.min(2, devicePixelRatio || 1), l; if (!w || !h) return;
      l = layout(w, h); p.w = w; p.h = h; p.d = d; p.t = l.t; p.ox = l.ox; p.oy = l.oy; p.mode = l.mode;
      cv.width = Math.round(w * d); cv.height = Math.round(h * d); p.ctx.setTransform(d, 0, 0, d, 0, 0); draw(p); if (p.after) p.after(p);
    };
    new ResizeObserver(p.resize).observe(cv); p.resize(); return p;
  }
  /* a small moving picture over a still one: the same grid, only as large as what moves in it, and with its own on-screen check */
  function Live(host, still, frame) {
    var cv = document.createElement("canvas"), box = [0, 0, 1, 1], plot; host.appendChild(cv);
    plot = new ISO.Plot(cv, function () { return { mode: still.mode, t: still.t, ox: still.ox - box[0], oy: still.oy - box[1] }; }, frame);
    plot.fit = function (l, t, r, b) { box = [Math.floor(l), Math.floor(t)]; cv.style.left = box[0] + "px"; cv.style.top = box[1] + "px"; cv.style.width = Math.ceil(r - box[0]) + "px"; cv.style.height = Math.ceil(b - box[1]) + "px"; plot.resize(); };
    return plot;
  }
  /* the solid part of one sprite, without its shadow */
  var solids = {};
  function solid(atlas, key) {
    var id = atlas.src + key, f = atlas.f[key], i; if (solids[id] || !f) return solids[id];
    var c = sheet(f[2], f[3]), x = c.getContext("2d", { willReadFrequently: true }), d; x.drawImage(atlas.img, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]); d = x.getImageData(0, 0, c.width, c.height);
    for (i = 3; i < d.data.length; i += 4) d.data[i] = clamp((d.data[i] - 170) * 4, 0, 255); x.putImageData(d, 0, 0);
    return (solids[id] = { tile: atlas.tile, img: c, data: d.data, w: c.width, h: c.height, f: (function (o) { o[key] = [0, 0, c.width, c.height, f[4], f[5]]; return o; })({}) });
  }
  /* is the point sx, sy on the sprite that stands on x, y? */
  function onSprite(p, atlas, key, x, y, k, sx, sy) {
    var f = atlas.f[key], q, u, v, m; if (!f) return false; k *= p.t / atlas.tile; q = p.at(x, y); u = Math.round((sx - q[0]) / k + f[4]); v = Math.round((sy - q[1]) / k + f[5]);
    if (u < 0 || v < 0 || u >= f[2] || v >= f[3]) return false; m = solid(atlas, key);
    return [[0, 0], [-4, 0], [4, 0], [0, -4], [0, 4]].some(function (o) { var a = u + o[0], b = v + o[1]; return a >= 0 && b >= 0 && a < m.w && b < m.h && m.data[(b * m.w + a) * 4 + 3] > 200; });
  }
  var crew = ISO.load(MY + "crew.json" + V), things = ISO.load(SH + "things.json" + V), scenery = ISO.load(MY + "scenery.json" + V);
  var STAGE = ["s0", "s1", "s2_v1", "s3"];
  var CROP = { wheat: ["Buğday", "Wheat"], carrot: ["Havuç", "Carrot"], corn: ["Mısır", "Corn"], sunflower: ["Ayçiçeği", "Sunflower"], strawberry: ["Çilek", "Strawberry"], tomato: ["Domates", "Tomato"], pumpkin: ["Balkabağı", "Pumpkin"], cabbage: ["Lahana", "Cabbage"] };

  /* grass: a few strokes and flowers, always in the same places */
  function grass(p, list) {
    var c = p.ctx, u = p.t / 64; c.lineWidth = 1.6 * u; c.lineCap = "round";
    list.forEach(function (f) {
      var q = p.at(f[0], f[1]), h = 6 * f[3] * u;
      if (f[2]) { c.fillStyle = f[2]; for (var i = 0; i < 4; i++) { c.beginPath(); c.arc(q[0] + [-2, 2, 0, 0][i] * u, q[1] + [0, 0, -1.4, 1.4][i] * u, 1.5 * u, 0, 7); c.fill(); } c.fillStyle = "#D98A1E"; c.beginPath(); c.arc(q[0], q[1], 1.1 * u, 0, 7); c.fill(); return; }
      c.strokeStyle = f[4] || "#8BAE4E"; c.beginPath();
      c.moveTo(q[0], q[1]); c.lineTo(q[0] - 3 * u, q[1] - h * .8); c.moveTo(q[0] + 1.5 * u, q[1]); c.lineTo(q[0] + 1 * u, q[1] - h); c.moveTo(q[0] + 3 * u, q[1]); c.lineTo(q[0] + 6 * u, q[1] - h * .7); c.stroke();
    });
  }
  /* sandy ground with the grey stones of the game's paths */
  function path(p, x, y, w, d, rnd) {
    var c = p.ctx; p.diamond(x - .1, y - .1, w + .2, d + .2, "#97B656"); p.diamond(x, y, w, d, "#DCC691");
    c.fillStyle = "#B9AC92";
    for (var i = 0; i < w * d * 2.6; i++) { var q = p.at(x + .16 + rnd() * (w - .32), y + .16 + rnd() * (d - .32)), r = p.t * (.05 + rnd() * .05); c.beginPath(); c.ellipse(q[0], q[1], r * 1.5, r * .8, 0, 0, 7); c.fill(); }
  }
  /* the game's bubble: a white disc with a brown rim and a picture in it */
  function bubble(p, im, x, y, z, r, a) {
    var q = p.at(x, y), c = p.ctx, cy = q[1] - z; if (!im.complete || !im.naturalWidth) return;
    if (a != null) c.globalAlpha = a;
    c.beginPath(); c.moveTo(q[0] - r * .3, cy + r * .8); c.lineTo(q[0], cy + r * 1.45); c.lineTo(q[0] + r * .3, cy + r * .8); c.fillStyle = "#6B4326"; c.fill();
    c.beginPath(); c.arc(q[0], cy, r, 0, 7); c.fillStyle = "#FFFAEC"; c.fill(); c.lineWidth = Math.max(1.5, r * .13); c.strokeStyle = "#6B4326"; c.stroke();
    var k = r * 1.35 / Math.max(im.naturalWidth, im.naturalHeight); c.drawImage(im, q[0] - im.naturalWidth * k / 2, cy - im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k);
    if (a != null) c.globalAlpha = 1;
  }
  function stamp(c, im, x, y, w, h, a) { c.globalAlpha = a; c.drawImage(im, x - w / 2, y - h / 2, w, h); c.globalAlpha = 1; }

  /* ---------- the farm you can play ---------- */
  Promise.all([crew, things]).then(function (A) {
    var F = A[0], O = A[1], Y = F, cv = $("farm"), soil = $("soil"), play = cv.parentNode, name = play.querySelector(".name"), say = play.querySelector(".say"), bar = play.querySelector(".bar"), tag = $("tag"), store = $("store"), hour = $("hour");
    var ICON = { till: pic("ui_till"), plant: pic("ui_plant"), water: pic("ui_water"), harvest: pic("ui_harvest") }, HEART = pic("ui_heart");
    var tool = "harvest", seed = "wheat", beds = [], props = [], hens = [], ducks = [], lamps = [], flies = [], pops = [], bits = [], hearts = [], dog, cat, kid, crow, man, panes = [], mode = "", hot = null, cur = null, down = false, last = null, now = 0;
    var ground = null, dark = null, plate = null, lit = 0, key = "", dirty = true, farmX = 0, farmY = 0, pond = null, got = {}, told = {}, shown = "", said = 0;
    var LAMP = glow(64, [[0, "rgba(255,246,205,1)"], [.16, "rgba(255,220,130,.85)"], [.45, "rgba(255,196,92,.28)"], [1, "rgba(255,190,80,0)"]]), POOL = glow(128, [[0, "rgba(255,186,92,.55)"], [.4, "rgba(255,170,74,.26)"], [.75, "rgba(255,160,64,.07)"], [1, "rgba(255,150,60,0)"]]),
      SPARK = glow(24, [[0, "rgba(255,255,235,1)"], [.3, "rgba(255,238,140,.85)"], [1, "rgba(255,226,90,0)"]]), FLY = glow(20, [[0, "rgba(250,255,190,1)"], [.25, "rgba(222,250,120,.8)"], [1, "rgba(200,240,90,0)"]]), SHADE = glow(160, [[0, "rgba(30,60,20,.17)"], [.6, "rgba(30,60,20,.12)"], [1, "rgba(30,60,20,0)"]]);

    /* one tile of a field: rested (1) or worn out (0) soil, maybe a crop in one of four stages */
    function bed(x0, y0, w, h, crop, fn) {
      for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) {
        var s = fn ? fn(i, j) : 3, c = { x: x0 + i, y: y0 + j, d: x0 + i + y0 + j, plot: crop, crop: null, v: 0, rested: 1, wet: false, t: Math.random() * 9, mine: -99 };
        if (s === "worn") c.rested = 0; else if (s !== "bare") { c.crop = crop; c.v = s; c.wet = s > 0; } beds.push(c);
      }
    }
    var P = function (k, x, y, s, o) { props.push(Object.assign({ k: k, x: x, y: y, s: s, d: x + y }, o || {})); };
    function hen(x, y, b) {
      hens.push(new ISO.Walker({ x: x, y: y, speed: .8, walk: "animal_chicken_walk", rest: pick(["animal_chicken_eat", "animal_chicken_idle", "animal_chicken_eat"]), wait: Math.random() * 4, dir: pick(["se", "sw", "ne", "nw"]),
        next: function (a) { var n = (Math.random() - .5) * 3, al = Math.random() < .5, X = a.x + (al ? n : 0), Z = a.y + (al ? 0 : n); return X > b[0] && X < b[2] && Z > b[1] && Z < b[3] ? [X, Z] : null; } }));
    }
    function lamp(x, y) { lamps.push([x, y]); P("world_lamp", x, y, 1.35); }

    function build(m) {
      if (m === mode) return; mode = m; panes = m === "wide" ? [[1.7, 1.7, -.52, .24], [1.7, 1.7, .55, .72]] : [[1.3, 1.5, -.46, .21], [1.3, 1.5, .48, .63]]; beds = []; props = []; hens = []; ducks = []; lamps = []; pops = []; bits = []; hearts = []; hot = cur = null;
      if (m === "wide") {
        farmX = 15; farmY = 11;
        bed(5, 1, 5, 4, "wheat", function (i, j) { return i === 4 && j > 1 ? 2 : 3; });
        bed(5, 6, 5, 4, "carrot", function (i, j) { return j === 3 ? (i < 2 ? "worn" : "bare") : j === 2 ? (i < 3 ? 1 : 0) : 3; });
        bed(11, 4, 3, 6, "sunflower", function (i, j) { return j > 3 ? (j === 4 ? 2 : 1) : 3; });
        P("barn", 1.7, 1.7, 2.5, { a: ["Ahır", "Stable"], r: 1.5 }); P("mill", 12.4, 1.2, 1.55, { spin: true, a: ["Yem değirmeni", "Feed mill"], r: 1.6 }); P("object_coop", 1, 7, 1.75, { a: ["Kümes", "Chicken coop"], r: .9 });
        P("object_well", 8.4, 11.8, 1.35, { a: ["Kuyu", "Well"], r: .7 }); P("object_scarecrow", 10.1, 1.5, 1.2, { a: ["Korkuluk", "Scarecrow"], r: .5 });
        P("object_hay_bales", 2.4, 4.1, 1.2); P("object_tree", -1.6, 4.4, 1.6); P("object_apple_tree_fruit", 8.4, -1.8, 1.45); P("object_tree", 17, 3.2, 1.7); P("object_apple_tree_fruit", 16.6, 8, 1.45); P("object_apple_tree_fruit", 13.6, 12.6, 1.4); P("object_flowers", 6.4, 12.4, 1.2); P("object_tractor", 11.2, 13, 1.35, { a: ["Traktör", "Tractor"], r: 1 });
        P("object_beehive", 16.8, -.4, 1.3, { a: ["Kovan", "Hive"], r: .8 }); P("world_mailbox", 2.6, 11.6, 1.3);
        lamp(4.7, 11.5); lamp(10.3, .1); lamp(3.6, 5.4); lamp(14, 11.2);
        [[1.6, 8.6], [2.4, 9.4], [.4, 9.2], [2.2, 7.4]].forEach(function (h) { hen(h[0], h[1], [-.2, 6, 2.8, 9.9]); });
        dog = new ISO.Walker({ x: 3.9, y: 8, speed: 1.7, walk: "animal_dog_walk", rest: "animal_dog_idle", dir: "sw", pause: [2, 7], next: function (a) { return [3.9, pick([1, 5, 9, 13].filter(function (v) { return v !== Math.round(a.y); }))]; } });
        cat = { x: 3.3, y: 3.1 };
        kid = { x: 4.1, y: 17, from: 17, to: 5.2, wait: 3 };
      } else {
        farmX = 9; farmY = 10;
        bed(4, 1, 4, 3, "wheat", function (i, j) { return i === 3 && j ? 2 : 3; });
        bed(4, 5, 4, 4, "carrot", function (i, j) { return j === 3 ? (i < 2 ? "worn" : "bare") : j === 2 ? 1 : 3; });
        P("barn", 1.3, 1.5, 2.2, { a: ["Ahır", "Stable"], r: 1.4 }); P("mill", 8, -2.6, 1.35, { spin: true, a: ["Yem değirmeni", "Feed mill"], r: 1.4 }); P("object_coop", .6, 6.4, 1.5, { a: ["Kümes", "Chicken coop"], r: .9 }); P("object_hay_bales", 1.8, 4, 1.1); P("object_tree", -2, 1.6, 1.4); P("object_apple_tree_fruit", 10.6, 2.6, 1.35); P("object_flowers", 6.4, 11, 1.1); P("object_scarecrow", 8.3, 4.2, 1.1, { a: ["Korkuluk", "Scarecrow"], r: .5 }); P("object_well", 9.6, 8.6, 1.2, { a: ["Kuyu", "Well"], r: .7 });
        lamp(3.7, 10.6); lamp(3.1, 4.4); lamp(8.4, .4);
        [[1.2, 8], [1.8, 7.2], [.4, 8.4]].forEach(function (h) { hen(h[0], h[1], [-.2, 5.6, 2.1, 9]); });
        dog = new ISO.Walker({ x: 3, y: 7, speed: 1.6, walk: "animal_dog_walk", rest: "animal_dog_idle", dir: "sw", pause: [2, 7], next: function (a) { return [3, pick([1.6, 5, 9, 12].filter(function (v) { return v !== Math.round(a.y); }))]; } });
        cat = { x: 2.9, y: 3 }; kid = { x: 3.2, y: 16, from: 16, to: 5, wait: 4 };
      }
      man = { x: 7.4, y: 5, dir: "sw", t: 0, job: null, busy: 0, idle: 1.2 }; crow = { t: -6 };
      beds.sort(byDepth); key = "";
    }
    var bedAt = function (x, y) { return beds.find(function (c) { return c.x === x && c.y === y; }); };

    /* --- what never changes is drawn once --- */
    function layers(p) {
      var barH = bar.lastElementChild.offsetHeight, k = [p.mode, p.w, p.h, p.d, Math.round(p.oy), barH, name.offsetTop, name.offsetHeight, say.offsetTop + say.offsetHeight, fontOk].join();
      if (k !== key) {
        key = k; dirty = true; pond = null; var real = p.ctx, rnd = seeded(77);
        ground = sheet(p.w * p.d, p.h * p.d); p.ctx = ground.getContext("2d"); p.ctx.setTransform(p.d, 0, 0, p.d, 0, 0); paintGround(p, rnd, p.h - barH); p.ctx = real; paintDark(p);
        ducks = [0, 1, 2, 3].map(function (i) { return { k: i ? "bird_duckling_swim" : "bird_duck_brown_swim", lag: i ? p.t * (.2 + i * .5) : 0, t: i * 2 }; }).concat([{ k: "bird_duck_white_swim", lag: pond.len * .52, t: 1 }]);
        flies = []; for (var i = 0; i < (p.mode === "wide" ? 22 : 13); i++) flies.push({ x: p.w * (p.mode === "wide" ? .3 + rnd() * .7 : rnd()), y: p.h * .25 + rnd() * p.h * .6, a: rnd() * 7, b: rnd() * 7, s: .4 + rnd() * .6 });
      }
      if (dirty) {
        dirty = false; if (soil.width !== ground.width || soil.height !== ground.height) { soil.width = ground.width; soil.height = ground.height; }
        var c = p.ctx, x = soil.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, soil.width, soil.height); x.drawImage(ground, 0, 0);
        p.ctx = x; x.setTransform(p.d, 0, 0, p.d, 0, 0);
        beds.forEach(function (b) {
          if (b.rested) { p.put(O, "soil", b.x, b.y, { k: 1.01 }); if (b.wet) p.diamond(b.x - .47, b.y - .47, .94, .94, "rgba(36,14,4,.36)"); return; }
          p.diamond(b.x - .5, b.y - .5, 1, 1, "#C39A62"); x.fillStyle = "#A67F4B"; for (var i = 0; i < 6; i++) { var q = p.at(b.x - .34 + (i * 37 % 70) / 100, b.y - .34 + (i * 53 % 70) / 100); x.fillRect(q[0], q[1], p.t * .06, p.t * .026); }
        });
        p.ctx = c;
      }
    }
    function paintGround(p, rnd, H) {
      var c = p.ctx, i, x, y, tufts = [], W = p.mode === "wide", gx = W ? 3.4 : 2.5, box = name.getBoundingClientRect(), me = cv.getBoundingClientRect(), nb = box.bottom - me.top, sb = say.getBoundingClientRect();
      p.diamond(-.5, -.5, farmX, farmY, "#BBD878"); for (i = 0; i < farmX; i += 2) p.diamond(i - .5, -.5, 1, farmY, "#B5D370");
      for (i = 0; i < (W ? 230 : 110); i++) { x = -14 + rnd() * 44; y = -14 + rnd() * 44; var q = p.at(x, y); if (q[1] < nb + 8 || (q[0] < sb.right - me.left + 20 && q[1] < sb.bottom - me.top + 12) || (x > -1.4 && x < farmX && y > -1.4 && y < farmY && rnd() < .5)) continue; tufts.push([x, y, rnd() < .22 ? pick(["#FFFDF2", "#F4C93F", "#FFFDF2"]) : "", .7 + rnd() * .7]); }
      grass(p, tufts);
      if (W) { path(p, gx, -.4, 1.1, 18, rnd); path(p, 4.5, 5 - .5, 5.9, 1, rnd); path(p, 9.6, .6, .8, 9.8, rnd); p.diamond(-.36, 5.6, 3.5, 4.7, "#DDC88F"); }
      else { path(p, gx, -.4, 1, 18, rnd); path(p, 3.5, 3.5, 5, 1, rnd); p.diamond(-.36, 5.1, 2.7, 4.3, "#DDC88F"); }
      water(p, H, W);
      // fences: back edges and the hen yard, all of them behind or beside whatever moves
      var post = function (a, b) { p.put(Y, "world_fence_post", a, b); }, fx = function (a, b) { p.put(Y, "world_fence_x", a, b); }, fy = function (a, b) { p.put(Y, "world_fence_y", a, b); };
      for (i = 0; i < farmX; i++) { fx(i, -1); post(i, -1); }
      for (i = 0; i < farmY; i++) { fy(-1, i); post(-1, i); } post(farmX, -1);
      fence(p, "yard");
      return post;
    }
    function fence(p, which) {
      var i, fx = function (a, b) { p.put(Y, "world_fence_x", a, b); p.put(Y, "world_fence_post", a, b); }, fy = function (a, b) { p.put(Y, "world_fence_y", a, b); p.put(Y, "world_fence_post", a, b); }, W = p.mode === "wide", x1 = W ? 3 : 2, y0 = W ? 5 : 4, y1 = W ? 10 : 9;
      if (which === "yard") for (i = 0; i < x1; i++) fx(i, y0);
    }
    function water(p, H, W) {
      var c = p.ctx, w = p.w, q = clamp((H - say.offsetTop - say.offsetHeight - 14) / 182, .4, 1), s = W ? [[0, H - 142 * q], [w * .13, H - 168 * q], [w * .25, H - 108 * q], [w * .35, H - 88 * q], [w * .4, H - 56 * q], [w * .415, H + 20]] : [[0, H - 118], [w * .16, H - 132], [w * .3, H - 80], [w * .44, H - 74], [w * .54, H - 30], [w * .56, H + 20]];
      var shape = function (o) { c.beginPath(); c.moveTo(-60, H + 60); c.lineTo(-60, s[0][1] - o); c.lineTo(s[0][0], s[0][1] - o); c.bezierCurveTo(s[1][0], s[1][1] - o, s[1][0] + o, s[2][1] - o, s[2][0] + o * .6, s[2][1] - o); c.bezierCurveTo(s[3][0], s[3][1] - o, s[4][0] + o, s[4][1] - o * .4, s[5][0] + o, s[5][1]); c.lineTo(s[5][0], H + 60); c.closePath(); };
      shape(p.t * .2); c.fillStyle = "#E2CF9C"; c.fill(); shape(0); c.fillStyle = "#3F8FB0"; c.fill(); c.save(); c.clip(); c.lineWidth = p.t * .07; c.strokeStyle = "#5AA8C6"; shape(-p.t * .1); c.stroke();
      c.lineWidth = 2; c.lineCap = "round"; c.strokeStyle = "rgba(224,244,250,.55)"; var r = seeded(9); for (var i = 0; i < (W ? 26 : 10); i++) { var x = r() * w * .4, y = H - r() * (W ? 140 * q : 100); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 9, y - 4, x + 18, y); c.stroke(); }
      [[.06, .5], [.2, .3], [.3, .16]].forEach(function (l) { var x = l[0] * w, y = H - l[1] * (W ? 160 * q : 110), a = p.t * .16; c.fillStyle = "#5E9A3E"; c.beginPath(); c.moveTo(x, y); c.ellipse(x, y, a, a * .5, 0, .5, 6.1); c.fill(); }); c.restore();
      // the ducks swim an oval; its length is measured, so that they keep their distance everywhere on it
      pond = { x: W ? w * .145 : w * .2, y: H - (W ? Math.max(30, 58 * q) : 38), rx: W ? w * .108 : w * .13, ry: W ? Math.max(12, 28 * q) : 16, at: [[0, 0]], len: 0 };
      for (i = 1; i <= 90; i++) { var a = i / 45 * Math.PI, b = (i - 1) / 45 * Math.PI; pond.len += Math.hypot((Math.cos(a) - Math.cos(b)) * pond.rx, (Math.sin(a) - Math.sin(b)) * pond.ry); pond.at.push([pond.len, a]); }
    }
    /* night: one sheet of dark blue with holes where the lamps shine */
    function paintDark(p) {
      var s = .5; dark = sheet(p.w * s, p.h * s); plate = null; var c = dark.getContext("2d"), hole = glow(128, [[0, "rgba(0,0,0,.8)"], [.3, "rgba(0,0,0,.56)"], [.65, "rgba(0,0,0,.2)"], [1, "rgba(0,0,0,0)"]]);
      c.fillStyle = "rgba(11,21,54,.7)"; c.fillRect(0, 0, dark.width, dark.height); c.globalCompositeOperation = "destination-out"; c.scale(s, s);
      lamps.forEach(function (l) { var q = p.at(l[0], l[1]), r = p.t * 3; c.drawImage(hole, q[0] - r, q[1] - r * .55, r * 2, r * 1.1); r = p.t * .8; c.drawImage(hole, q[0] - r, q[1] - p.t * .82 - r, r * 2, r * 2); });
      if (p.mode !== "wide") return; // on narrow screens the name stands above the canvas and simply changes its colour
      // elsewhere the barn overlaps it: the letters are painted once in cream, in full resolution, without whatever stands in front of them, and laid over the dark
      var st = getComputedStyle(name), me = cv.getBoundingClientRect(), nb = name.getBoundingClientRect(), node = name.firstChild, r = document.createRange(), X = Math.floor(nb.left - me.left) - 8, T = Math.max(0, Math.floor(nb.top - me.top) - 8), m = sheet((nb.width + 16) * p.d, (nb.height + 16) * p.d), x = m.getContext("2d");
      x.setTransform(p.d, 0, 0, p.d, -X * p.d, -T * p.d); x.fillStyle = "#FFF4DA"; x.font = st.fontWeight + " " + st.fontSize + " " + st.fontFamily; x.textBaseline = "alphabetic"; var up = x.measureText("P").fontBoundingBoxAscent || parseFloat(st.fontSize);
      Array.prototype.forEach.call(node.data, function (ch, i) { r.setStart(node, i); r.setEnd(node, i + 1); var b = r.getClientRects()[0]; if (b) x.fillText(ch, b.left - me.left, b.top - me.top + up); });
      x.globalCompositeOperation = "destination-out"; var real = p.ctx; p.ctx = x; props.forEach(function (o) { if (o.y + o.x < 14) p.put(O, o.spin ? "object_feed_mill_spin_00" : o.k, o.x, o.y, { k: o.s }); }); p.ctx = real;
      plate = { img: m, x: X, y: T, w: m.width / p.d, h: m.height / p.d };
    }

    /* --- the light of the hour --- */
    var follow = true, mins = 720, night = null, warm = 0;
    function lightOf(m) {
      var n = 1 - step(300, 400, m) + step(1120, 1210, m), w = Math.max(0, 1 - Math.abs(m - 395) / 85) + Math.max(0, 1 - Math.abs(m - 1105) / 95);
      n = clamp(n, 0, 1); if (n > .3 && n < .66) n = n < .48 ? .3 : .66; // never rest where neither dark nor light letters read well
      return [n, clamp(w, 0, 1)];
    }
    function clock(set) {
      var d = new Date(); if (follow) { mins = d.getHours() * 60 + d.getMinutes(); if (set !== false) hour.value = mins; }
      var h = Math.floor(mins / 60), t = String(h).padStart(2, "0") + ":" + String(mins % 60).padStart(2, "0"); $("clock").textContent = t; hour.setAttribute("aria-valuetext", t);
    }
    function light(dt) {
      var g = lightOf(mins), first = night === null; if (night === null || RED) { night = g[0]; warm = g[1]; } else { var k = Math.min(1, dt * 7); night += (g[0] - night) * k; warm += (g[1] - warm) * k; if (Math.abs(g[0] - night) < .004) night = g[0]; }
      var isDark = night > .48; lit = RED || first || Math.abs((isDark ? 1 : 0) - lit) < .01 ? (isDark ? 1 : 0) : lit + ((isDark ? 1 : 0) - lit) * Math.min(1, dt * 7); if (isDark !== light.on) { light.on = isDark; play.classList.toggle("dark", isDark); }
    }
    clock(); setInterval(function () { if (follow) { clock(); plot.repaint(); } }, 20000);
    hour.addEventListener("input", function () { follow = false; mins = +hour.value; clock(false); plot.repaint(); });
    $("now").addEventListener("click", function () { follow = true; clock(); plot.repaint(); });

    /* --- working a tile --- */
    function tell(x, y, a, b) {
      if (!a) { tag.hidden = true; return; } said++;
      var q = plot.at(x, y), i = isTr() ? 0 : 1; tag.hidden = false; tag.firstChild.textContent = a[i]; tag.lastChild.textContent = b ? b[i] : "";
      var w = tag.offsetWidth, h = tag.offsetHeight, top = q[1] - plot.t * .75 - h - 12; if (plot.mode === "wide" && q[0] < 40 + w) q[0] = 40 + w;
      tag.style.transform = "translate(" + Math.round(clamp(q[0] - w / 2, 8, plot.w - w - 8)) + "px," + Math.round(Math.max(6, top)) + "px)"; tell.until = now + 3.4; clearTimeout(tell.tm); if (RED) tell.tm = setTimeout(function () { if (!cur) tag.hidden = true; else if (said || shown !== stateOf(cur)) { status(); said = 0; } }, 4200);
    }
    /* with the keyboard the tag stays at the chosen tile and says what is in it */
    var stateOf = function (c) { return [c.x, c.y, c.crop, c.crop ? c.v === 3 ? 3 : c.wet : c.rested, isTr()].join(); };
    function status() { shown = stateOf(cur); look(cur, [99, 99], true); }
    function nudge(k) { play.querySelectorAll(".tool").forEach(function (b) { b.classList.toggle("next", b.dataset.tool === k); }); }
    function once(id, c, a, b, next) { if (told[id]) return; told[id] = 1; tell(c.x, c.y, a, b); nudge(next); }
    function burst(c, col, n, up) { for (var i = 0; i < n; i++) bits.push({ x: c.x + (Math.random() - .5) * .7, y: c.y + (Math.random() - .5) * .7, vx: (Math.random() - .5) * 60, vy: -(30 + Math.random() * 70) * up, z: up < 0 ? plot.t * .75 : 4, t: 0, c: col }); }
    function work(c, k, mine, first) {
      if (mine) c.mine = now;
      if (k === "till") {
        if (c.crop) { if (first) tell(c.x, c.y, ["Burada ekin var", "Something grows here"]); return false; }
        if (c.rested) { if (first) tell(c.x, c.y, ["Bu toprak zaten sürülü", "Already tilled"], ["şimdi tohum ek", "now plant a seed"]); return false; }
        c.rested = 1; c.wet = false; dirty = true; burst(c, "#7A4E2D", 7, 1); if (mine) once("till", c, ["Toprak hazır", "The soil is ready"], ["Ek aletiyle tohum ek", "plant a seed with Plant"], "plant");
      } else if (k === "plant") {
        if (c.crop) { if (first) tell(c.x, c.y, CROP[c.crop], ["burada zaten ekili", "is already growing here"]); return false; }
        if (!c.rested) { if (first) tell(c.x, c.y, ["Yorgun toprak", "Worn-out soil"], ["önce sür, bedava", "till it first, it's free"]); return false; }
        c.crop = mine ? seed : c.plot; c.v = 0; c.t = 0; burst(c, "#E2C27A", 5, 1); if (mine) once("plant", c, [CROP[seed][0] + " ekildi", CROP[seed][1] + " planted"], ["su verirsen hemen büyür", "water it and it grows at once"], "water");
      } else if (k === "water") {
        if (!c.rested || (c.wet && !(c.crop && c.v < 3 && !c.wet))) { if (first) tell(c.x, c.y, c.rested ? ["Toprak zaten ıslak", "The soil is already wet"] : ["Yorgun toprak", "Worn-out soil"], c.rested ? null : ["önce sür, bedava", "till it first, it's free"]); return false; }
        c.wet = true; c.t = Math.min(c.t, .2); dirty = true; burst(c, "#BFE6F4", 9, -1); if (mine) nudge("");
      } else if (k === "harvest") {
        if (!c.crop) { if (first) tell(c.x, c.y, c.rested ? ["Sürülmüş toprak", "Tilled soil"] : ["Yorgun toprak", "Worn-out soil"], c.rested ? ["tohum bekliyor", "waiting for seeds"] : ["yeniden sürmek bedava", "tilling it again is free"]); return false; }
        if (c.v < 3) { if (first) tell(c.x, c.y, CROP[c.crop], ["henüz olgun değil", "isn't ripe yet"]); return false; }
        pops.push({ crop: c.crop, x: c.x, y: c.y, t: 0, mine: mine }); got[c.crop] = got[c.crop] || 0; c.plot = c.crop; c.crop = null; c.wet = false; c.rested = 0; c.t = 0; dirty = true;
        if (mine) once("harvest", c, ["Toprak yoruldu", "The soil is worn out"], ["Sür aletiyle yeniden sür, bedava", "till it again with Till, it's free"], "till");
      }
      if (RED) { if (k === "water" && c.crop) { c.v = 3; c.wet = true; } if (k === "harvest") { pops.pop(); bank(c.plot, mine); } bits = []; }
      return true;
    }
    function bank(crop, mine) {
      got[crop] = (got[crop] || 0) + 1; if (mine) play.classList.add("has"); var box = store.lastElementChild, el = box.querySelector('[data-k="' + crop + '"]');
      if (!el) { el = document.createElement("span"); el.dataset.k = crop; el.innerHTML = '<img src="' + MY + "item_" + crop + '.webp" alt=""><b></b>'; box.prepend(el); while (box.children.length > 3) box.lastElementChild.remove(); }
      el.lastElementChild.textContent = got[crop]; el.classList.remove("hop"); void el.offsetWidth; el.classList.add("hop");
    }
    var frameOf = function (o) { var n = (o.goal ? o.walk : o.rest) + "_" + o.dir, a = F.a[n], i = Math.floor(o.t * a[1]) % a[0]; return n + "_0" + i; };
    function look(c, q, keys) {
      if (!keys) { // whatever is drawn under the pointer, front ones first
        var z = near.p, all = hens.concat([dog], props.filter(function (o) { return o.a; })).sort(byDepth).reverse(), hit = all.find(function (o) { return o.step ? onSprite(plot, F, frameOf(o), o.x, o.y, 1.35, z[0], z[1]) : onSprite(plot, O, o.spin ? "object_feed_mill_spin_00" : o.k, o.x, o.y, o.s, z[0], z[1]); });
        if (hit && (!c || hit.d >= c.d)) { if (hit.step) { hearts.push({ x: hit.x, y: hit.y, t: RED ? .5 : 0 }); tag.hidden = true; if (RED) setTimeout(function () { hearts = []; plot.repaint(); }, 1200); } else tell(hit.x, hit.y - hit.r, hit.a, hit.b); return; }
      }
      if (c) {
        if (!c.crop) return tell(c.x, c.y, c.rested ? ["Sürülmüş toprak", "Tilled soil"] : ["Yorgun toprak", "Worn-out soil"], c.rested ? ["tohum bekliyor", "waiting for seeds"] : ["yeniden sürmek bedava", "tilling it again is free"]);
        return tell(c.x, c.y, CROP[c.crop], c.v === 3 ? ["olgun, biçilebilir", "ripe, ready to harvest"] : c.wet ? ["büyüyor", "growing"] : ["susuz", "thirsty"]);
      }
      var o = props.find(function (o) { return o.a && Math.abs(o.x - q[0]) < o.r && Math.abs(o.y - q[1]) < o.r; });
      if (o) tell(o.x, o.y - o.r, o.a, o.b); else tag.hidden = true;
    }

    /* --- the farmer looks after whatever nobody has touched for a while --- */
    function need(c) { return c.crop ? (c.v === 3 ? (c.t > 7 ? "harvest" : "") : c.wet ? "" : "water") : c.rested ? "plant" : "till"; }
    function farmer(dt) {
      man.t += dt;
      if (man.busy > 0) { man.busy -= dt; if (man.busy <= 0) { var k = need(man.job); if (k && now - man.job.mine > 9) work(man.job, k, false); man.job = null; man.idle = .5 + Math.random() * 1.6; } return; }
      if (!man.job) {
        if ((man.idle -= dt) > 0) return; var best = null, bd = 99;
        beds.forEach(function (c) { if (!need(c) || now - c.mine < 9) return; var d = Math.abs(c.x - man.x) + Math.abs(c.y - man.y) + Math.random() * 4 + (need(c) === "harvest" ? 2 : 0); if (d < bd) { bd = d; best = c; } });
        man.job = best; man.idle = 1; if (!best) return;
      }
      var dx = man.job.x + .05 - man.x, dy = man.job.y + .6 - man.y, m = 1.5 * dt; man.go = true;
      if (Math.abs(dy) > .02 && (man.axis !== "x" || Math.abs(dx) < .02)) { man.axis = "y"; man.dir = dy > 0 ? "sw" : "ne"; man.y += Math.abs(dy) <= m ? dy : Math.sign(dy) * m; }
      else if (Math.abs(dx) > .02) { man.axis = "x"; man.dir = dx > 0 ? "se" : "nw"; man.x += Math.abs(dx) <= m ? dx : Math.sign(dx) * m; }
      else { man.axis = ""; man.go = false; man.busy = 1; man.dir = "se"; }
    }

    /* --- a frame --- */
    var fontOk = 0, crops = { k: 1.2 };
    var stack = matchMedia("(max-width: 900px), (max-width: 1080px) and (orientation: portrait)");
    var plot = new ISO.Plot(cv, function (w, h) {
      var H = h - bar.lastElementChild.offsetHeight, top = name.offsetTop + name.offsetHeight;
      if (!stack.matches) { var t = clamp(Math.min(w / 19.2, (H - top * .8) / 7.1), 48, 90); return { mode: "wide", t: t, ox: Math.min(w * .645, w / 2 + 210 + t), oy: Math.max(top * .92, H - t * 7.35) }; }
      var u = clamp(w / 7.2, 52, 88), s = say.offsetTop + say.offsetHeight; return { mode: "small", t: u, ox: w * .5 + u * .3, oy: Math.max(s + u * 1.5, H - u * 6.6) };
    }, function (p, time, dt) {
      now = time; build(p.mode); layers(p); light(dt);
      var c = p.ctx, list = [], i;
      if (!RED && night < .6) { var sx = (time * 26) % (p.w + 900) - 450; stamp(c, SHADE, sx, p.h * .42, 620, 300, 1 - night); stamp(c, SHADE, sx - 330, p.h * .5, 460, 220, 1 - night); }
      var h = hot || cur; if (h) { p.diamond(h.x - .5, h.y - .5, 1, 1, "rgba(255,250,214,.42)"); }
      beds.forEach(function (b) {
        b.t += dt; if (!b.crop) return;
        if (b.v < 3 && b.t > (b.wet ? 1.15 : 11)) { b.v++; b.t = 0; }
        list.push(b);
      });
      props.forEach(function (o) { list.push(o); }); hens.forEach(function (a) { a.step(dt); a.d = a.x + a.y; list.push(a); });
      if (!RED) { farmer(dt); dog.step(dt); boy(dt); } dog.d = dog.x + dog.y; list.push(dog); man.d = man.x + man.y; man.man = true; list.push(man); kid.d = kid.x + kid.y; kid.kid = true; list.push(kid); cat.d = cat.x + cat.y; cat.cat = true; list.push(cat);
      if (p.mode === "wide") list.push({ d: 12.95, rail: 1 }, { d: 16.4, rail: 2 }, { d: 21, rail: 3 }); else list.push({ d: 10.9, rail: 1 }, { d: 14, rail: 2 });
      list.sort(byDepth);
      var gust = (time * 9) % 70 - 12;
      list.forEach(function (o) {
        if (o.plot) {
          var k = Math.min(1, o.t / .3), lean = o.v ? Math.sin(time * 1.7 + o.d * .55) * .014 + .13 * Math.exp(-Math.pow((o.d - gust) / 3.6, 2)) : 0, dx = o.x - man.x, dy = o.y - man.y, r = Math.sqrt(dx * dx + dy * dy); if (r < 1) lean += (dx - dy >= 0 ? -.2 : .2) * (1 - r);
          p.put(F, "crop_" + o.crop + "_" + STAGE[o.v], o.x, o.y, { k: 1.2, lean: lean, sy: k < 1 && !RED ? .6 + .4 * back(k) : 1 });
          if (o.v === 3 && (o.x * 2 + o.y) % 5 === 0) { var q = p.at(o.x, o.y), a = .32 + .3 * Math.sin(time * 2.2 + o.x * 1.7 + o.y * 2.9); if (a > .12) stamp(c, SPARK, q[0], q[1] - p.t * .5, p.t * .28, p.t * .28, a); }
        } else if (o.rail) rails(p, o.rail);
        else if (o.man) { p.anim(F, "villager_farmer_" + (o.go && o.job && o.busy <= 0 ? "walk_" : "idle_") + o.dir, o.x, o.y, o.t, { k: 1.4 }); if (o.busy > 0) { var nd = need(o.job); if (nd) bubble(p, ICON[nd], o.x, o.y, p.t * 1.42 + Math.abs(Math.sin(o.t * 9)) * 4, p.t * .22); } }
        else if (o.kid) p.anim(Y, "villager_kid_walk_" + (o.to < o.from ? (o.back ? "sw" : "ne") : "ne"), o.x, o.y, o.wait > 0 ? 0 : o.t, { k: 1.25 });
        else if (o.cat) p.anim(Y, "animal_cat_sleep_se", o.x, o.y, time, { k: 1.35 });
        else if (o.step) p.anim(F, (o.goal ? o.walk : o.rest) + "_" + o.dir, o.x, o.y, o.t, { k: 1.35 });
        else p.put(O, o.spin ? "object_feed_mill_spin_0" + Math.floor(time * 8 % 8) : o.k, o.x, o.y, { k: o.s });
      });
      swim(p, time); hearts = hearts.filter(function (q) { return (q.t += dt) < 1.1; });
      hearts.forEach(function (q) { var z = p.at(q.x, q.y), k = q.t / 1.1, s = p.t * .3 * Math.min(1, k * 5); if (HEART.naturalWidth) stamp(c, HEART, z[0], z[1] - p.t * (.8 + k * .6), s, s * .88, 1 - k * k); });
      bits = bits.filter(function (b) { b.t += dt; b.vy += 320 * dt; b.z -= b.vy * dt; b.dx = (b.dx || 0) + b.vx * dt; return b.t < .8 && b.z > 0; });
      bits.forEach(function (b) { var q = p.at(b.x, b.y); c.fillStyle = b.c; c.beginPath(); c.arc(q[0] + (b.dx || 0), q[1] - b.z, p.t * .035, 0, 7); c.fill(); });
      flyCrow(p, dt);
      // light on top
      if (warm > .01) { c.fillStyle = "rgba(255,132,52," + (.23 * warm).toFixed(3) + ")"; c.fillRect(0, 0, p.w, p.h); }
      if (night > .01) {
        c.globalAlpha = night; c.drawImage(dark, 0, 0, p.w, p.h); c.globalAlpha = 1;
        if (plate && lit > 0) { c.globalAlpha = lit * .95; c.drawImage(plate.img, plate.x, plate.y, plate.w, plate.h); c.globalAlpha = 1; }
        lamps.forEach(function (l, i) { var q = p.at(l[0], l[1]), f = night * (.92 + .08 * Math.sin(time * 5 + i * 2)); stamp(c, POOL, q[0], q[1], p.t * 5, p.t * 2.7, f * .8); stamp(c, LAMP, q[0], q[1] - p.t * .82, p.t * 1.1, p.t * 1.1, f); });
        panes.forEach(function (w) { var q = p.at(w[0], w[1]); stamp(c, LAMP, q[0] + w[2] * p.t, q[1] - w[3] * p.t, p.t * .62, p.t * .62, night * .8); });
        flies.forEach(function (f) { var a = Math.sin(time * 1.3 * f.s + f.b); if (a <= .1 && !RED) return; stamp(c, FLY, f.x + Math.sin(time * .5 * f.s + f.a) * 60, f.y + Math.cos(time * .7 * f.s + f.b) * 26, 17, 17, (RED ? .8 : a) * night); });
      }
      if (h) edge(p, h, h === cur); // over the plants, or a ripe field would hide it
      pops = pops.filter(function (q) { q.t += dt / 1.15; if (q.t >= 1) bank(q.crop, q.mine); return q.t < 1; });
      pops.forEach(function (q) {
        var a = p.at(q.x, q.y), el = store.offsetWidth ? store : play.querySelector('[data-tool="harvest"]'), r = el.getBoundingClientRect(), me = cv.getBoundingClientRect(), k = q.t, up = Math.min(1, k / .38), fall = clamp((k - .38) / .62, 0, 1), tx = r.left - me.left + 40, ty = p.h - bar.lastElementChild.offsetHeight + 24;
        var x = a[0] + (tx - a[0]) * fall * fall, y = a[1] - p.t * 1.3 * ease(up); y += (ty - y) * fall * fall * fall; var f = F.f["item_" + q.crop], s = p.t * .62 / Math.max(f[2], f[3]) * (1 - fall * .3); c.drawImage(F.img, f[0], f[1], f[2], f[3], x - f[2] * s / 2, y - f[3] * s / 2, f[2] * s, f[3] * s);
      });
      if (!RED && tell.until && now > tell.until) { if (!cur) tag.hidden = true; else if (tag.hidden || shown !== stateOf(cur) || said) { status(); said = 0; tell.until = now + .4; } }
    });
    function edge(p, h, keys) { // the tile you are on: cream line, dark rim
      var c = p.ctx, i = .5 - .02, a = p.at(h.x - i, h.y - i), b = p.at(h.x + i, h.y - i), e = p.at(h.x + i, h.y + i), g = p.at(h.x - i, h.y + i), w = keys ? 3.4 : 2;
      c.lineJoin = "round"; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(e[0], e[1]); c.lineTo(g[0], g[1]); c.closePath(); c.lineWidth = w + (keys ? 4 : 2); c.strokeStyle = keys ? "#2B1606" : "rgba(43,22,6,.55)"; c.stroke(); c.lineWidth = w; c.strokeStyle = "#FFF6D6"; c.stroke();
    }
    function rails(p, n) { // the near fences: the hen yard, then the front of the farm on either side of the gate
      var W = p.mode === "wide", x1 = W ? 3 : 2, y0 = W ? 5 : 4, y1 = W ? 10 : 9, i, X = function (a, b) { p.put(Y, "world_fence_x", a, b); p.put(Y, "world_fence_post", a, b); }, Z = function (a, b) { p.put(Y, "world_fence_y", a, b); p.put(Y, "world_fence_post", a, b); };
      if (n === 1) { for (i = y0 + 1; i <= y1; i++) Z(x1, i); }
      else if (n === 2) { for (i = 0; i <= x1; i++) if (i < x1) X(i, farmY - 1); p.put(Y, "world_fence_post", x1, farmY - 1); }
      else for (i = 5; i < farmX; i++) X(i, farmY - 1);
    }
    function boy(dt) {
      if (kid.wait > 0) { kid.wait -= dt; return; } kid.t = (kid.t || 0) + dt; var to = kid.back ? kid.from : kid.to, d = to - kid.y, m = 1.25 * dt;
      if (Math.abs(d) <= m) { kid.y = to; kid.back = !kid.back; kid.wait = kid.back ? 2.5 : 9; } else kid.y += Math.sign(d) * m;
    }
    function swim(p, time) { // they start on the long side nearest to you
      if (!pond) return; var L = pond.len; ducks.forEach(function (d) {
        var v = ((L * .36 + time * p.t * .3 - d.lag) % L + L) % L, i = 1; while (pond.at[i][0] < v) i++; var m = pond.at[i - 1], n = pond.at[i], a = m[1] + (n[1] - m[1]) * (v - m[0]) / (n[0] - m[0]);
        var g = p.cell(pond.x + Math.cos(a) * pond.rx, pond.y + Math.sin(a) * pond.ry), dx = -Math.sin(a), dy = Math.cos(a);
        p.anim(Y, d.k + "_" + (dx > 0 ? (dy > 0 ? "se" : "ne") : dy > 0 ? "sw" : "nw"), g[0], g[1], time + d.t, { k: 1.5 });
      });
    }
    function flyCrow(p, dt) {
      if (RED) return; crow.t += dt; if (crow.t < 0) return; var k = crow.t / 9; if (k > 1) { crow.t = -8 - Math.random() * 10; return; }
      var g = p.cell(p.w * (1.08 - k * 1.2), p.h * (.3 + .12 * Math.sin(k * 5))); p.anim(Y, "bird_crow_fly_fly_sw", g[0], g[1], crow.t, { k: 1.3 });
    }

    /* --- hands, fingers, keys --- */
    var ready = { till: function (c) { return !c.crop && !c.rested; }, plant: function (c) { return !c.crop && c.rested; }, water: function (c) { return c.rested && !c.wet && !(c.crop && c.v > 2); } };
    var over = function (c, x, y) { return (c.crop && c.v && onSprite(plot, F, "crop_" + c.crop + "_" + STAGE[c.v], c.x, c.y, 1.2, x, y)) || onSprite(plot, F, "crop_" + c.plot + "_" + STAGE[3], c.x, c.y, 1.2, x, y); };
    /* for the tools that work the soil: the tile under the pointer, or a harvested one that still answers where its plant stood, so the next step works on the same spot */
    function soilAt(x, y) {
      var z = plot.cell(x, y), t = bedAt(Math.round(z[0]), Math.round(z[1])), can = ready[tool], find = function (ok) { for (var i = beds.length - 1; i >= 0; i--) if (ok(beds[i]) && over(beds[i], x, y)) return beds[i]; return null; };
      if (t && can(t)) return t; if (down) return last && over(last, x, y) ? last : t && !t.crop ? t : null; // while you drag, a press stays with its tile
      return find(can) || (t && !t.crop ? t : find(function (c) { return !c.crop; }));
    }
    function near(e) { // the plant that is drawn under the pointer, front ones first; if there is none, the tile
      var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = null, bd = .86, i, c; near.p = [x, y]; near.q = plot.cell(x, y); if (ready[tool] && (c = soilAt(x, y))) return c;
      for (i = beds.length - 1; i >= 0; i--) { c = beds[i]; if (c.crop && c.v && onSprite(plot, F, "crop_" + c.crop + "_" + STAGE[c.v], c.x, c.y, 1.2, x, y)) return c; }
      [0, .22].forEach(function (up) { if (best) return; var z = plot.cell(x, y + plot.t * up); beds.forEach(function (c) { var d = Math.max(Math.abs(c.x - z[0]), Math.abs(c.y - z[1])); if (d < bd) { bd = d; best = c; } }); }); return best;
    }
    function use(c, first) { if (tool === "look") { if (first) look(c, near.q); } else if (c) work(c, tool, true, first); else if (first) look(null, near.q); if (RED) plot.repaint(); }
    cv.addEventListener("pointerdown", function (e) { if (e.button) return; var c = near(e); down = true; last = c; cur = null; if (e.pointerType !== "touch") use(c, true); });
    cv.addEventListener("pointermove", function (e) {
      var c = near(e); hot = e.pointerType === "touch" ? null : c;
      if (down && c && c !== last) { if (e.pointerType === "touch" && last && !use.on) { use(last, false); use.on = true; } last = c; use(c, false); if (e.pointerType === "touch") use.on = true; }
      if (RED) plot.repaint();
    });
    cv.addEventListener("click", function (e) { if (use.on) { use.on = false; return; } if (e.pointerType === "touch" || (e.pointerType === "" && matchMedia("(pointer: coarse)").matches)) use(near(e), true); });
    ["pointerup", "pointercancel"].forEach(function (n) { addEventListener(n, function () { down = false; if (use.on) setTimeout(function () { use.on = false; }, 60); }); });
    cv.addEventListener("pointerleave", function () { hot = null; });
    cv.addEventListener("keydown", function (e) {
      var m = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
      if (m) { e.preventDefault(); if (!cur) cur = beds[0]; else for (var i = 1; i < 6; i++) { var n = bedAt(cur.x + m[0] * i, cur.y + m[1] * i); if (n) { cur = n; break; } } hot = null; status(); said = 0; }
      else if ((e.key === "Enter" || e.key === " ") && cur) { e.preventDefault(); said = 0; if (tool !== "look") work(cur, tool, true, true); if (!said) status(); } else return;
      plot.repaint();
    });
    cv.addEventListener("blur", function () { if (cur) tag.hidden = true; cur = null; plot.repaint(); });
    function choose(k) {
      tool = k; play.querySelectorAll(".tool").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.tool === k); if (b.dataset.tool === k) b.classList.remove("next"); });
      $("seeds").hidden = k !== "plant"; cv.style.cursor = "url(" + MY + "cur_" + k + ".png) " + { look: "8 8", till: "34 8", plant: "20 34", water: "38 14", harvest: "20 30" }[k] + ", pointer"; tag.hidden = true;
    }
    $("tools").addEventListener("click", function (e) { var b = e.target.closest(".tool"); if (b) choose(b.dataset.tool); });
    $("seeds").addEventListener("click", function (e) { var b = e.target.closest("[data-seed]"); if (!b) return; seed = b.dataset.seed; this.querySelectorAll("[data-seed]").forEach(function (o) { o.setAttribute("aria-pressed", o === b); }); });
    choose("harvest"); document.addEventListener("langchange", function () { tag.hidden = true; setTimeout(plot.resize, 30); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fontOk = 1; plot.resize(); });
  });

  /* three balls of cotton, shaded like the game's own cloud */
  var CLOUD = (function () {
    var c = sheet(420, 220), x = c.getContext("2d");
    [[110, 128, 74], [208, 98, 96], [310, 132, 78], [162, 150, 62], [258, 154, 62]].forEach(function (b) { var g = x.createRadialGradient(b[0] - b[2] * .3, b[1] - b[2] * .45, b[2] * .1, b[0], b[1], b[2]); g.addColorStop(0, "#FFFFFF"); g.addColorStop(.55, "#EEF3EF"); g.addColorStop(1, "#C3D0CF"); x.fillStyle = g; x.beginPath(); x.arc(b[0], b[1], b[2], 0, 7); x.fill(); });
    return c;
  })();

  /* ---------- rain over a field of wheat: every pass of the cloud takes the plants one stage further ----------
     The canvas is nine tiles wide and as high as the cloud needs at the far end of the field, so nothing is ever cut at its edge. */
  var N = 12, fieldOf = function (w) { var t = w / 9; return { mode: "one", t: t, ox: t * 1.35, oy: t * 4.95 }; };
  Promise.all([scenery, things]).then(function (A) {
    var Y = A[0], O = A[1], row = [], drops = [], fly = [], puffs = [], cx = N - .6, i, SHADE = glow(120, [[0, "rgba(35,60,25,.3)"], [.55, "rgba(35,60,25,.2)"], [1, "rgba(35,60,25,0)"]]), END = 1.4;
    for (i = 0; i < N; i++) row.push({ s: [3, 3, 3, 2, 1, 0, -1, -2, 3, 3, 3, 3][i], wet: i > 2 && i < 6, t: 2 + i, was: false });
    var plot = new ISO.Plot($("rows"), fieldOf, function (p, time, dt) {
      var c = p.ctx, j, k, q, r;
      for (i = 0; i < 2; i++) p.diamond(-.62, -N + .4, 2.24, N + .22, i ? "#A9C867" : "#97B656");
      cx -= dt * .62; if (cx < END) cx = N - .6; if (RED) cx = 3.4; var show = RED ? 1 : Math.min(1, (N - .6 - cx) * 1.6, (cx - END) * 1.6); // it gathers over the far end and thins out before the sprinkler
      for (i = N - 1; i >= 0; i--) {
        r = row[i]; r.t += dt;
        for (j = 0; j < 2; j++) {
          if (r.s === -2) { p.diamond(j - .5, -i - .5, 1, 1, "#C39A62"); c.fillStyle = "#A67F4B"; for (k = 0; k < 6; k++) { q = p.at(j - .34 + (k * 37 % 70) / 100, -i - .34 + (k * 53 % 70) / 100); c.fillRect(q[0], q[1], p.t * .06, p.t * .026); } }
          else { p.put(O, "soil", j, -i, { k: 1.01 }); if (r.wet) p.diamond(j - .47, -i - .47, .94, .94, "rgba(36,14,4,.36)"); }
        }
        if (r.s === -2 && r.t > 2.2) { r.s = -1; r.t = 0; for (j = 0; j < 12; j++) puffs.push({ i: i, j: j % 2, x: (Math.random() - .5) * p.t * .7, y: 0, vx: (Math.random() - .5) * 60, vy: -60 - Math.random() * 70, t: 0 }); }
        else if (r.s === -1 && r.t > 1.8) { r.s = 0; r.t = 0; }
        var under = show > .3 && Math.abs(i - cx) < .7; if (under && !r.was) { r.was = true; r.wet = true; if (r.s >= 0 && r.s < 3) { r.s++; r.t = 0; } } else if (!under) { if (r.was) r.dry = 3.4; r.was = false; } if (r.dry > 0 && (r.dry -= dt) <= 0) r.wet = false;
        if (i > 1 && r.s === 3 && r.t > 6 && !under && cx < i - 2 && Math.random() < dt * .35) { r.s = -2; r.t = 0; fly.push({ i: i, t: 0 }); }
      }
      var sh = p.at(.5, -cx); stamp(c, SHADE, sh[0], sh[1], p.t * 2.6, p.t * 1.3, show);
      for (i = N - 1; i >= 0; i--) { r = row[i]; if (r.s >= 0) for (j = 0; j < 2; j++) { k = Math.min(1, r.t / .32); p.put(Y, "crop_wheat_" + STAGE[r.s], j, -i, { k: 1.22, lean: r.s ? Math.sin(time * 1.8 + i + j) * .02 + (Math.abs(i - cx) < 1 ? Math.sin(time * 9 + i + j) * .035 : 0) : 0, sy: k < 1 && !RED ? .55 + .45 * back(k) : 1 }); } }
      p.put(Y, "object_sprinkler", -1.2, -.9, { k: 1.25 });
      // the sprinkler keeps the first tiles wet
      if (!RED) for (i = 0; i < 4; i++) { var s0 = p.at(-1.2, -.9), a = time * 3 + i * 1.57, z = (time * 1.4 + i * .27) % 1, R = p.t * (.34 + .5 * z); c.fillStyle = "rgba(214,240,250,.9)"; c.beginPath(); c.arc(s0[0] + Math.cos(a) * R, s0[1] - p.t * .625 + Math.sin(a) * R * .45 + z * p.t * .34, p.t * .022, 0, 7); c.fill(); }
      var X = sh[0], top = sh[1] - p.t * 1.62; if (!RED && show > .5) for (i = 0; i < 2; i++) drops.push({ x: X + (Math.random() - .5) * p.t * 1.7, y: top + p.t * .3, t: 0 });
      drops = drops.filter(function (d) { d.y += p.t * 5.4 * dt; return d.y < sh[1] + p.t * .25; });
      c.strokeStyle = "rgba(235,248,252,.95)"; c.lineWidth = Math.max(1.5, p.t * .016); c.lineCap = "round"; c.beginPath(); (RED ? [0, 1, 2, 3, 4, 5, 6, 7].map(function (n) { return { x: X + (n - 3.5) * p.t * .2, y: top + p.t * (.6 + (n * 7 % 5) * .22) }; }) : drops).forEach(function (d) { c.moveTo(d.x, d.y); c.lineTo(d.x - p.t * .02, d.y + p.t * .13); }); c.stroke();
      stamp(c, CLOUD, X + Math.sin(time * .8) * 4, top, p.t * 2.2, p.t * 1.15, show);
      puffs = puffs.filter(function (b) { b.t += dt; b.vy += 300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; return b.t < .5; }); c.fillStyle = "#7A4E2D"; puffs.forEach(function (b) { var q = p.at(b.j, -b.i); c.beginPath(); c.arc(q[0] + b.x, q[1] + b.y, p.t * .03, 0, 7); c.fill(); });
      fly = fly.filter(function (f) { return (f.t += dt / 1.3) < 1; }); fly.forEach(function (f) { p.put(Y, "item_wheat", .5, -f.i, { z: p.t * (.3 + 1.1 * ease(f.t)), k: 1.3, a: f.t > .7 ? (1 - f.t) / .3 : 1 }); });
    });
    if (RED) plot.repaint();
  });

  /* ---------- the ground under the whole stretch: one path from the field past the animals and the bakery into the village ----------
     It is drawn as SVG, once per size, from where the scenes really stand; a leg always runs two across for one down. */
  var villageOf = function (w, h) {
    if (innerWidth > 900) { var t = w / 9.66; return { mode: "wide", t: t, ox: t * 3.62, oy: t * 2.62 }; }
    var u = Math.min(w / 5.25, 150); return { mode: "small", t: u, ox: w * .5 - u * .15, oy: h - u * 2.55 };
  }, LANE = { wide: 8.25, small: 5.1 };
  (function () {
    var svg = $("ground"), life = svg.parentNode, crop = $("rows"), herd = $("herd"), vil = $("village"), was = "";
    function lay() {
      var W = life.offsetWidth, H = life.offsetHeight, wide = innerWidth > 900, me = life.getBoundingClientRect(), k = [W, H, document.documentElement.lang].join(), o = [], rnd = seeded(41), i; if (!W || k === was) return; was = k;
      var box = function (el) { var r = el.getBoundingClientRect(); return { l: r.left - me.left, t: r.top - me.top, r: r.right - me.left, b: r.bottom - me.top, w: r.width, h: r.height }; };
      var on = function (b, g) { return function (x, y) { return [b.l + g.ox + (x - y) * g.t / 2, b.t + g.oy + (x + y) * g.t / 4]; }; };
      var fb = box(crop), F = on(fb, fieldOf(fb.w)), pb = box(herd), vb = box(vil), vg = villageOf(vb.w, vb.h), V = on(vb, vg), wd = clamp(fb.w / 9 * .5, 30, 54);
      var pen = { top: [pb.l + pb.w * .4849, pb.t + pb.h * .2059], left: [pb.l + pb.w * .0352, pb.t + pb.h * .5741], half: pb.w * .4497 }; // the corners of the fence in its picture
      var legs = [], f = F(2.42, 0), dn = function (p, x) { return [x, p[1] + (x - p[0]) / 2]; }, up = function (p, x) { return [x, p[1] - (x - p[0]) / 2]; }; // down to the right, up to the right
      var gate = V(wide ? 3.3 : 2.6, .4); // it ends under the paving
      if (wide) {
        var g2 = [pen.top[0], pen.top[1] - wd * 1.12], x1 = (f[0] + g2[0]) / 2 + (f[1] - g2[1]), p1 = up(f, x1);
        legs.push([up(f, W + 60), p1, dn(p1, W + 60)]); legs.push([up(gate, W + 60), gate]);
      } else {
        legs.push([up(f, W + 60), up(f, -60)]);
        var low = [pen.top[0], pen.top[1] + pen.half + wd * 1.15]; legs.push([dn(low, -60), low, up(low, W + 60)]);
        legs.push([up(gate, W + 60), gate]);
      }
      var bad = Array.prototype.map.call(life.querySelectorAll(".open, .txt"), box).map(function (b) { return [b.l - 18, b.t - 10, b.r + 14, b.b + 14]; }); bad.push([pb.l, pb.t, pb.r, pb.b]);
      var free = function (x, y) { return !bad.some(function (b) { return x > b[0] && x < b[2] && y > b[1] && y < b[3]; }) && !legs.some(function (l) { for (var i = 1; i < l.length; i++) { var a = l[i - 1], b = l[i], m = (x - a[0]) / (b[0] - a[0]); if (m > -.05 && m < 1.05 && Math.abs(a[1] + m * (b[1] - a[1]) - y) < wd * .9) return true; } return false; }); };
      // tufts and flowers, thinner than in the hero
      var tuft = "", fl = ["", ""], n = Math.min(320, Math.round(W * H / 11000));
      for (i = 0; i < n; i++) {
        var x = rnd() * W, y = rnd() * H, kind = rnd(), h = 5 + rnd() * 4; if (!free(x, y)) continue; x = x.toFixed(1) * 1; y = y.toFixed(1) * 1;
        if (kind < .16) fl[kind < .1 ? 0 : 1] += [[-2.4, 0], [2.4, 0], [0, -1.8], [0, 1.8]].map(function (d) { return "M" + (x + d[0] - 1.7).toFixed(1) + " " + (y + d[1]).toFixed(1) + "a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0"; }).join("");
        else tuft += "M" + x + " " + y + "l-3.4 " + (-h * .8).toFixed(1) + "M" + (x + 1.8) + " " + y + "l-.6 " + (-h).toFixed(1) + "M" + (x + 3.6) + " " + y + "l3.4 " + (-h * .7).toFixed(1);
      }
      o.push('<path d="' + tuft + '" fill="none" stroke="#8BAE4E" stroke-width="1.8" stroke-linecap="round"/><path d="' + fl[0] + '" fill="#FFFDF2"/><path d="' + fl[1] + '" fill="#F4C93F"/>');
      // the path, sandy with the grey stones of the game
      var D = function (l) { return "M" + l.map(function (q) { return q[0].toFixed(1) + " " + q[1].toFixed(1); }).join("L"); };
      legs.forEach(function (l) { o.push('<path d="' + D(l) + '" fill="none" stroke="#97B656" stroke-width="' + (wd + 9) + '" stroke-miterlimit="6"/>'); });
      legs.forEach(function (l) { o.push('<path d="' + D(l) + '" fill="none" stroke="#DCC691" stroke-width="' + wd + '" stroke-miterlimit="6"/>'); });
      var st = "";
      legs.forEach(function (l) { for (var i = 1; i < l.length; i++) { var a = l[i - 1], b = l[i], m = Math.round(Math.abs(b[0] - a[0]) / 15); for (var j = 0; j < m; j++) { var k = (j + rnd()) / m, r = wd * (.07 + rnd() * .07), x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k + (rnd() - .5) * wd * .74; if (x > -20 && x < W + 20) st += "M" + (x - r * 1.5).toFixed(1) + " " + y.toFixed(1) + "a" + (r * 1.5).toFixed(1) + " " + (r * .8).toFixed(1) + " 0 1 0 " + (r * 3).toFixed(1) + " 0a" + (r * 1.5).toFixed(1) + " " + (r * .8).toFixed(1) + " 0 1 0 " + (-r * 3).toFixed(1) + " 0"; } } });
      o.push('<path d="' + st + '" fill="#B9AC92"/>');
      // the road the truck drives on
      var rx = LANE[vg.mode] + .9, c0 = V(rx, 0), lane = "M" + up(c0, W + 200).join(" ") + "L" + up(c0, c0[0] - 2400).join(" "), rw = vg.t * .805; // 1.8 tiles across
      [["#97B656", rw + 10, 0], ["#D8BE8A", rw, 0], ["#CBAF79", rw * .12, -.27], ["#CBAF79", rw * .12, .27]].forEach(function (r) { o.push('<path d="' + lane + '" transform="translate(0 ' + (r[2] * rw * 1.118).toFixed(1) + ')" fill="none" stroke="' + r[0] + '" stroke-width="' + r[1].toFixed(1) + '"/>'); });
      svg.setAttribute("width", W); svg.setAttribute("height", H); svg.innerHTML = o.join("");
    }
    new ResizeObserver(lay).observe(life); document.addEventListener("langchange", function () { requestAnimationFrame(lay); }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { was = ""; lay(); }); lay();
  })();

  /* ---------- the animals: they graze by themselves, and like to be petted ---------- */
  (function () {
    var herd = $("herd"), all = Array.prototype.slice.call(herd.querySelectorAll(".beast")), seen = false;
    herd.addEventListener("click", function (e) { var b = e.target.closest(".beast"); if (!b) return; b.classList.remove("pet"); void b.offsetWidth; b.classList.add("pet"); });
    ST.onScreen(herd, function (v) { seen = v; });
    if (!RED) setInterval(function () { if (seen) pick(all).classList.toggle("eat"); }, 900);
  })();

  /* ---------- a loaf comes out of the bakery and lands on the table ---------- */
  (function () {
    var oven = $("oven"), loaf = oven.querySelector('.f[src*="item_bread"]'), seen = false; if (!loaf || RED) return;
    function bake() {
      var o = oven.getBoundingClientRect(), b = loaf.getBoundingClientRect(), dx = o.left + o.width * .56 - b.left - b.width / 2, dy = o.top + o.height * .66 - b.top - b.height / 2; if (loaf.getAnimations && loaf.getAnimations().length) return;
      loaf.animate([{ transform: "translate(" + dx + "px," + dy + "px) scale(.2)", opacity: 0 }, { transform: "translate(" + dx * .9 + "px," + (dy - 30) + "px) scale(.6)", opacity: 1, offset: .16 }, { transform: "translate(" + dx * .4 + "px," + (dy - 90) + "px) scale(1)", offset: .55, easing: "ease-in" }, { transform: "none", offset: .88 }, { transform: "scale(1.1,.84)", offset: .93 }, { transform: "none" }], { duration: 1300, easing: "ease-out" });
    }
    ST.onScreen(oven, function (v) { seen = v; }); setInterval(function () { if (seen && !document.hidden) bake(); }, 6500); oven.addEventListener("click", bake);
  })();

  /* ---------- the village square ----------
     Buildings and paving are drawn once. Everybody who moves has a small canvas of his own above them;
     what stands in front of him is cut out of it, so the still picture shows through. */
  ST.once($("village"), function () {
    Promise.all([things, ISO.load(MY + "village.json" + V)]).then(function (A) {
      var O = A[0], G = A[1], host = $("village"), still = [], folk = [], cv = document.createElement("canvas"), layers = [], mode = "", road, IC = { bread: pic("item_bread"), honey: pic("item_honey") };
      host.appendChild(cv);
      function build(m) {
        mode = m; still = []; var W = m === "wide", P = function (k, x, y, s, a) { still.push({ k: k, x: x, y: y, s: s || 1, d: x + y, atlas: a || G }); };
        if (W) { P("village_house_b", .9, -4.4, 1.05); P("village_clock_tower", 4.9, -1.6, 1.12); P("village_house_a", 6.3, -3.4, 1.05); P("village_plane_tree", .1, 1.5, 1); P("village_tea_kiosk", 5.3, .8, 1.05); P("village_fountain", 2.2, 3.2, 1); P("village_bench", 4.5, 2.7, .9); P("world_story_board", -1, 4.6, 1.25); P("world_shop_stand", 7.3, 1.7, 1.1); P("world_lamp", 1, 5.1, 1.2, O); P("world_lamp", 7.4, -.9, 1.2, O); P("object_flowers", 5.6, 3.5, 1, O); P("world_crate", 7.5, 3.1, 1); }
        else { P("village_house_b", .6, -2.7, .95); P("village_clock_tower", 3.15, -1.5, 1); P("village_plane_tree", -.4, 1.4, .86); P("village_tea_kiosk", 3.6, .7, .95); P("village_fountain", 1.7, 2.5, .9); P("world_story_board", .1, 3.4, 1.1); P("world_lamp", 3.2, 3.4, 1.1, O); }
        still.sort(byDepth);
        folk = (W ? [["granny", -.4, 5.6, 3.2, "bread"], ["kid", 3.3, 4.6, -2.6, ""], ["baker", 6.5, 5.2, 1.3, "honey"]] : [["granny", 1, 4.2, 3.2, "bread"], ["kid", 2.6, 3.3, -1.7, ""]])
          .map(function (f, i) { return { who: f[0], x: f[1], y: f[2], a: f[2], b: f[3], wants: f[4], dir: "ne", wait: 1 + i * 1.7, t: 0, go: false, to: "b" }; });
        folk.push({ truck: true, x: LANE[m] + .9, y: -9, a: -9, b: 17 });
        layers.forEach(function (l) { l.canvas.remove(); }); layers = folk.map(function (f) { var l = Live(host, ground, function (p, time, dt) { step(p, f, dt); }); l.canvas = host.lastElementChild; l.who = f; return l; });
      }
      function step(p, f, dt) {
        if (f.truck) {
          if (RED) f.y = p.mode === "wide" ? 2.4 : .6; else if (f.wait > 0) f.wait -= dt; else { f.y += dt * 2.7; if (f.y > f.b) { f.y = f.a; f.wait = 2; } }
          f.d = f.x + f.y; p.put(O, "world_truck", f.x, f.y, { k: 1.15 }); front(p, f); return;
        }
        f.t += dt; f.d = f.x + f.y;
        if (!RED) {
          if (f.wait > 0) { f.wait -= dt; f.go = false; if (f.wait <= 0) f.to = f.to === "a" ? "b" : "a"; }
          else { var g = f[f.to], dy = g - f.y, m = 1.05 * dt; f.go = true; f.dir = dy > 0 ? "sw" : "ne"; if (Math.abs(dy) <= m) { f.y = g; f.wait = 2.5 + Math.random() * 4; f.go = false; } else f.y += Math.sign(dy) * m; }
        }
        p.anim(G, "villager_" + f.who + (f.go ? "_walk_" + f.dir : "_idle_" + (f.dir === "sw" ? "sw" : "se")), f.x, f.y, f.t, { k: 1.05 }); front(p, f);
        if (f.wants && !f.go) bubble(p, IC[f.wants], f.x, f.y, p.t * 1.12, p.t * .16, RED ? 1 : clamp(Math.min(f.wait, 1) * 2, 0, 1));
      }
      function front(p, f) { p.ctx.globalCompositeOperation = "destination-out"; still.forEach(function (o) { if (o.d > f.d && Math.abs(o.x - f.x) < 4 && Math.abs(o.y - f.y) < 4) p.put(solid(o.atlas, o.k), o.k, o.x, o.y, { k: o.s }); }); p.ctx.globalCompositeOperation = "source-over"; }
      var ground = Still(cv, villageOf, function (p) {
        if (p.mode !== mode) { mode = p.mode; build.next = true; }
        var W = p.mode === "wide", rnd = seeded(31), x0 = -1.5, y0 = W ? -.5 : -.2, w = W ? 8 : 4.5, d = W ? 6 : 4.5, s = .5, i, j;
        p.diamond(x0 - .1, y0 - .1, w + .2, d + .2, "#97B656"); p.diamond(x0, y0, w, d, "#CFC6B2"); // the square, paved
        for (i = 0; i < w / s; i++) for (j = 0; j < d / s; j++) if (rnd() < .5) p.diamond(x0 + i * s + .02, y0 + j * s + .02, s - .04, s - .04, ["#C4BAA5", "#D8D0BE", "#BFB5A0"][Math.floor(rnd() * 3)]);
        if (still.length && !build.next) still.forEach(function (o) { p.put(o.atlas, o.k, o.x, o.y, { k: o.s }); });
      });
      function fit() {
        if (build.next || !layers.length) { build.next = false; build(ground.mode); ground.resize(); return; }
        layers.forEach(function (l) { var f = l.who, t = ground.t, a, b;
          if (f.truck) { var W = host.offsetWidth + (innerWidth > 900 ? Math.max(0, innerWidth - host.getBoundingClientRect().right) : 0), H = host.offsetHeight + (innerWidth > 900 ? t * .9 : 0), right = ground.at(f.x, 0), k = right[1] - (W - right[0]) / 2 - t * 1.2, le = right[0] - (H - right[1]) * 2 - t * 1.6; f.a = -(W - right[0]) / (t / 2) - 2.2; f.b = (H - right[1]) / (t / 4) + 3; l.fit(Math.max(0, le), k, W, H); return; }
          a = ground.at(f.x, Math.min(f.a, f.b)); b = ground.at(f.x, Math.max(f.a, f.b)); l.fit(b[0] - t * .72, a[1] - t * 1.6, a[0] + t * .72, b[1] + t * .4); });
      }
      ground.after = fit; fit();
    });
  }, .01);

  /* ---------- four pieces of the farm in four kinds of weather ----------
     Each has a still canvas (ground, soil, buildings, its sign) and a moving one of the same size above it. */
  ST.once($("weather"), function () {
    Promise.all([scenery, things, crew]).then(function (A) {
      var Y = A[0], O = A[1], F = A[2], host = $("weather"), sun = pic("ui_sun"), rings = [];
      var GROUND = { sun: ["#A9C867", "#8E5D36", "#6B4326"], cloud: ["#9DBB5F", "#84562F", "#633D21"], rain: ["#7FA84F", "#6E4526", "#51311A"], snow: ["#F1F6F3", "#A9BCC0", "#8399A0"] };
      var SAY = { sun: ["Açık", "Clear"], cloud: ["Bulutlu", "Cloudy"], rain: ["Yağmurlu", "Rainy"], snow: ["Karlı", "Snowy"] };
      var SUNF = [[3.6, .7], [3.6, 1.6], [3.6, 2.5]], CAB = [0, 1, 2, 3, 4, 5].map(function (i) { return [.95 + (i % 3) * .95, 1.25 + Math.floor(i / 3)]; });
      var ISLES = { // where the middle is (part of the width, part of the height or tiles from the top), how large, where the sign stands on the front left edge
        wide: { sun: [.74, .235, 4.4], cloud: [.475, .4, 3.4], rain: [.8, .535, 3.2], snow: [.29, .755, 4.4] },
        small: { sun: [.52, 3.1, 3.7], cloud: [.36, 6, 3], rain: [.66, 9.25, 3], snow: [.46, 12.6, 3.8] } };
      var isles = ["sun", "cloud", "rain", "snow"].map(function (k) {
        var el = document.createElement("div"), a = document.createElement("canvas"); el.appendChild(a); host.appendChild(el); el.className = "isle";
        var o = { k: k, el: el, fx: [], s: 4, t: 90 }, view = function (w, h) { return { mode: o.mode, t: o.t, ox: w / 2, oy: o.up - o.s * o.t / 4 }; }, i, n = { rain: 46, snow: 40 }[k] || 0;
        for (i = 0; i < n; i++) o.fx.push([Math.random(), Math.random(), Math.random(), .7 + Math.random() * .6]);
        place(o); o.still = Still(a, view, function (p) { block(p, o); behind(p, o); });
        o.live = new ISO.Plot(el.appendChild(document.createElement("canvas")), view, function (p, time, dt) { moving(p, o, time, dt); }); return o;
      });
      function place(o) {
        var W = host.offsetWidth, H = host.offsetHeight, wide = innerWidth > 900, m = wide ? "wide" : "small", q = ISLES[m][o.k], t = wide ? clamp(W / 13.4, 80, 116) : Math.min(W / 4.5, 118), s = q[2], hw = Math.ceil(t * (s / 2 + .95)), up = Math.ceil(t * (o.k === "snow" ? s / 4 + 2.95 : 3)), dn = Math.ceil(t * (s / 4 + .85)), x = W * q[0], y = wide ? H * q[1] : $("away").getBoundingClientRect().top - host.getBoundingClientRect().top - t * (14.75 - q[1]);
        o.mode = m; o.s = s; o.t = t; o.up = up; o.el.style.cssText = "left:" + Math.round(x - hw) + "px;top:" + Math.round(y - up) + "px;width:" + hw * 2 + "px;height:" + (up + dn) + "px";
      }
      function sign(p, o) { // a wooden tag on a post, like the plots for sale in the game
        var c = p.ctx, s = clamp(p.t * .17, 14, 19), t = SAY[o.k][isTr() ? 0 : 1], q = p.at(o.s * { sun: .3, cloud: .2, rain: .12, snow: .2 }[o.k], o.s - .04); c.font = "800 " + s + "px 'Baloo 2', sans-serif"; var w = c.measureText(t).width + s * 1.3, h = s * 1.7, y = q[1] - h - s * 1;
        c.fillStyle = "#5E3719"; c.fillRect(q[0] - s * .2, y + h - 2, s * .4, s * 1.1); c.fillStyle = "#A66C3D"; c.strokeStyle = "#5E3719"; c.lineWidth = 2.5; c.beginPath(); if (c.roundRect) c.roundRect(q[0] - w / 2, y, w, h, 6); else c.rect(q[0] - w / 2, y, w, h); c.fill(); c.stroke();
        c.fillStyle = "#FFF4DA"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(t, q[0], y + h * .56);
      }
      function block(p, o) {
        var c = p.ctx, g = GROUND[o.k], th = p.t * .5, s = o.s, l = p.at(0, s), b = p.at(s, s), r = p.at(s, 0);
        c.fillStyle = "rgba(9,40,56,.3)"; c.beginPath(); c.moveTo(l[0], l[1] + th); c.lineTo(b[0], b[1] + th); c.lineTo(r[0], r[1] + th); c.lineTo(r[0] + p.t * .45, r[1] + th + p.t * .22); c.lineTo(b[0] + p.t * .45, b[1] + th + p.t * .22); c.closePath(); c.fill();
        var face = function (a, z, from, col) { c.fillStyle = col; c.beginPath(); c.moveTo(a[0], a[1] + from); c.lineTo(z[0], z[1] + from); c.lineTo(z[0], z[1] + th); c.lineTo(a[0], a[1] + th); c.fill(); };
        face(l, b, 0, g[1]); face(b, r, 0, g[2]); if (o.k === "snow") { face(l, b, th * .42, "#8E5D36"); face(b, r, th * .42, "#6B4326"); }
        p.diamond(0, 0, s, s, g[0]);
        var rnd = seeded(o.k.length * 991 + 7), list = []; for (var i = 0; i < 14; i++) list.push([.2 + rnd() * (s - .4), .2 + rnd() * (s - .4), "", .6 + rnd() * .5, o.k === "snow" ? "#CBD8D6" : o.k === "rain" ? "#5F8A3B" : "#86A848"]); grass(p, list);
      }
      function behind(p, o) { // stands still
        if (o.k === "sun") { SUNF.forEach(function (q) { p.put(O, "soil", q[0], q[1], { k: 1 }); }); p.put(O, "object_flowers", 2.2, 3.7, { k: 1 }); }
        else if (o.k === "cloud") for (var i = 0; i < 3; i++) p.put(O, "soil", 2.6, .7 + i, { k: 1 });
        else if (o.k === "rain") { p.put(O, "object_well", .55, .5, { k: 1.05 }); CAB.forEach(function (q) { p.put(O, "soil", q[0], q[1], { k: 1 }); p.diamond(q[0] - .47, q[1] - .47, .94, .94, "rgba(30,12,4,.36)"); }); }
        else { p.put(O, "object_pine", 1.7, .6, { k: 1.3 }); p.put(O, "object_pine", .7, 1.8, { k: 1.5 }); p.put(Y, "village_house_a", 2.75, 1.7, { k: .98 }); p.put(Y, "object_snowman", 2.5, 3.55, { k: 1.25 }); p.put(O, "world_lamp", 3.8, 3.2, { k: 1.2 }); }
      }
      function moving(p, o, time, dt) {
        var c = p.ctx, s = o.s, mid = p.at(s / 2, s / 2), i, sway = Math.sin(time * 1.5) * .03 + Math.sin(time * 2.7) * .018;
        if (o.k === "sun") {
          if (sun.complete && sun.naturalWidth) { c.save(); c.translate(mid[0] + p.t * (p.mode === "wide" ? 2.05 : 1.45), mid[1] - p.t * 2.1); c.rotate(time * .12); c.drawImage(sun, -p.t * .5, -p.t * .47, p.t, p.t * .94); c.restore(); }
          p.put(O, "object_feed_mill_spin_0" + Math.floor(time * 8 % 8), 1.5, 1.5, { k: 1.35 }); SUNF.forEach(function (q) { p.put(Y, "crop_sunflower_s3", q[0], q[1], { k: 1.25, lean: sway * .5 }); });
        } else if (o.k === "cloud") {
          p.put(O, "object_tree", .9, .8, { k: 1.5, lean: -sway * 2.4 - .05 }); for (i = 0; i < 3; i++) p.put(Y, "crop_wheat_s3", 2.6, .7 + i, { k: 1.25, lean: .1 + sway * 2 + Math.sin(time * 3 + i) * .03 }); p.put(O, "object_scarecrow", 1.4, 2.3, { k: 1.2 });
          stamp(c, CLOUD, mid[0] - p.t * .9 + Math.sin(time * .35) * p.t * .5, mid[1] - p.t * 1.75, p.t * 1.7, p.t * .9, 1); stamp(c, CLOUD, mid[0] + p.t * 1 + Math.sin(time * .27 + 2) * p.t * .4, mid[1] - p.t * 1.32, p.t * 1.25, p.t * .66, 1);
          var a = time * .8, g = p.cell(mid[0] + (Math.cos(a) * 1.25 - .15) * p.t, mid[1] - p.t * 1.55 + Math.sin(a) * p.t * .62), dx = -Math.sin(a), dy = Math.cos(a); p.anim(Y, "bird_crow_fly_fly_" + (dx > 0 ? dy > 0 ? "se" : "ne" : dy > 0 ? "sw" : "nw"), g[0], g[1], time, { k: 1.25 });
        } else if (o.k === "rain") {
          CAB.forEach(function (q, i) { p.put(Y, "crop_cabbage_s3", q[0], q[1], { k: 1.2, lean: Math.sin(time * 7 + i) * .02 }); });
          if (!RED && Math.random() < dt * 16) rings.push({ x: Math.random(), y: Math.random(), t: 0 }); rings = rings.filter(function (r) { return (r.t += dt / .55) < 1; }); c.strokeStyle = "rgba(225,244,250,.8)"; c.lineWidth = 1.4;
          rings.forEach(function (r) { var q = p.at(r.x * s, r.y * s), R = p.t * .13 * r.t; c.globalAlpha = 1 - r.t; c.beginPath(); c.ellipse(q[0], q[1], R, R * .5, 0, 0, 7); c.stroke(); }); c.globalAlpha = 1;
          var high = p.mode === "wide" ? 2 : 1.75; c.strokeStyle = "rgba(214,238,247,.85)"; c.lineWidth = Math.max(1.4, p.t * .018); c.lineCap = "round"; c.beginPath(); o.fx.forEach(function (d) { var q = p.at(d[0] * s, d[1] * s), z = (q[1] - mid[1] + p.t * high) * (1 - (d[2] + time * 1.5 * d[3]) % 1); c.moveTo(q[0], q[1] - z); c.lineTo(q[0] + p.t * .02, q[1] - z - p.t * .14); }); c.stroke();
          stamp(c, CLOUD, mid[0] - p.t * .5, mid[1] - p.t * high, p.t * 2, p.t * 1.05, 1); stamp(c, CLOUD, mid[0] + p.t * .7, mid[1] - p.t * (high - .15), p.t * 1.55, p.t * .82, 1);
        } else {
          p.put(Y, "object_tree_winter", 1.15, 3.1, { k: 1.4, lean: sway * .7 });
          c.fillStyle = "#fff"; o.fx.forEach(function (d) { var q = p.at(d[0] * s, d[1] * s), f = (d[2] + time * .2 * d[3]) % 1, z = p.t * 2.7 * (1 - f); c.globalAlpha = Math.min(1, (1 - f) * 5, f * 6); c.beginPath(); c.arc(q[0] + Math.sin(time * d[3] + d[2] * 9) * p.t * .14, q[1] - z, p.t * .028 * d[3], 0, 7); c.fill(); }); c.globalAlpha = 1;
        }
        sign(p, o); // nearest to you, so in front of everything
      }
      function redo() { isles.forEach(function (o) { place(o); o.still.resize(); o.live.resize(); }); }
      new ResizeObserver(redo).observe(host); sun.onload = function () { isles[0].live.repaint(); };
      document.addEventListener("langchange", function () { requestAnimationFrame(redo); }); if (document.fonts && document.fonts.load) document.fonts.load("800 20px 'Baloo 2'").then(redo);
    });
  }, .01);

  /* ---------- the gift that waits for you ---------- */
  (function () {
    var g = $("gift"), coins = g.querySelectorAll(".c");
    g.addEventListener("click", function () {
      g.classList.remove("go"); void g.offsetWidth; g.classList.add("go");
      coins.forEach(function (c, i) { var x = (i - 2) * 46 + Math.random() * 14, up = 96 + (i % 2) * 34; c.animate([{ transform: "translate(0,0) scale(.4)", opacity: 0 }, { transform: "translate(" + x * .6 + "px," + -up + "px) scale(1)", opacity: 1, offset: .4, easing: "ease-in" }, { transform: "translate(" + x + "px,44px) scale(1)", opacity: 1, offset: .85 }, { transform: "translate(" + x + "px,40px) scale(1)", opacity: 0 }], { duration: RED ? 1 : 1150 + i * 50, easing: "ease-out" }); });
    });
  })();

  /* ---------- the stall: what you pick is loaded on the truck, six pieces to a load ----------
     The truck stands on the road beside the sign. When you scroll down along the shelves it comes along, smaller, in front of them. */
  (function () {
    var belt = $("belt"), truck = $("truck"), track = $("track"), dock = truck.parentNode, sec = track.closest(".plot"), bed = truck.querySelector(".bed"), SLOT = [[61, 23], [73, 29], [53, 32], [65, 38], [47, 41], [57, 47]], load = [], busy = false, air = 0, lane = sec.querySelector(".lane"), over;
    /* on its way in and out the truck disappears under the edge of the ground above, along the zigzag */
    function clip() {
      var p = sec.querySelector(".edge .e-g"), m, r = track.getBoundingClientRect(), s = sec.getBoundingClientRect(), dx = s.left - r.left, dy = s.top - r.top + 20, o = []; if (!p) return;
      (p.getAttribute("d").split("V")[0].match(/-?[\d.]+ -?[\d.]+/g) || []).forEach(function (q) { m = q.split(" "); if (+m[0] < s.width + 80) o.push((+m[0] + dx).toFixed(1) + "px " + (+m[1] + dy).toFixed(1) + "px"); });
      o.push((s.width + 80 + dx) + "px 5000px", (dx - 80) + "px 5000px"); track.style.clipPath = "polygon(" + o.join(",") + ")";
      // the road runs under the truck and goes on below the edge as well
      var x = r.left - s.left + r.width * .516, y = r.top - s.top + truck.offsetHeight * .52, w = r.width * .405, mk = lane.parentNode, d = "M" + (x + 3000) + " " + (y - 1500) + "L" + (x - 3000) + " " + (y + 1500);
      var g = [["#DDB02C", 1, 0], ["#D8BE8A", .92, 0], ["#C9AD76", .11, -.215], ["#C9AD76", .11, .215]].map(function (l) { return '<path d="' + d + '" transform="translate(0 ' + (l[2] * w * 1.118).toFixed(1) + ')" fill="none" stroke="' + l[0] + '" stroke-width="' + (l[1] * w).toFixed(1) + '"/>'; }).join("");
      lane.innerHTML = '<svg width="100%" height="100%"><g transform="translate(' + -(mk.offsetLeft + lane.offsetLeft) + " " + -mk.offsetTop + ')">' + g + "</g></svg>";
      if (!over) { over = document.createElementNS("http://www.w3.org/2000/svg", "g"); over.setAttribute("clip-path", "url(#under)"); p.after(over); }
      over.innerHTML = '<clipPath id="under"><path d="' + p.getAttribute("d") + '"/></clipPath>' + g;
    }
    function place() { var sg = sec.querySelector(".sign"); if (RED) track.style.transition = "none"; track.style.top = innerWidth <= 900 ? sg.offsetTop + sg.offsetHeight + (innerWidth <= 700 ? 14 : 20) + "px" : ""; clip(); } // on narrow screens the road passes between the sign and the stall
    new ResizeObserver(place).observe(sec); document.addEventListener("langchange", function () { requestAnimationFrame(place); });
    function stuck() { var on = dock.getBoundingClientRect().top - track.getBoundingClientRect().top > 24; if (on !== stuck.on) { stuck.on = on; track.classList.toggle("near", on); } }
    var seen = false; ST.onScreen(sec, function (v) { seen = v; if (v) stuck(); }); addEventListener("scroll", function () { if (seen) stuck(); }, { passive: true }); stuck();
    /* further down the shelves the truck only pulls up when something is picked, so it never hides what you are reading */
    var rest = 0, stay = function () { track.classList.add("call"); clearTimeout(rest); rest = setTimeout(function () { if (air || busy) stay(); else track.classList.remove("call"); }, 3200); };
    belt.addEventListener("click", function (e) {
      var b = e.target.closest(".good"); if (!b || busy || load.indexOf(b) >= 0) return;
      var n = load.length, far = stuck.on && !track.classList.contains("call"); load.push(b); air++; if (load.length === SLOT.length) busy = true;
      stay(); if (far && !RED) { called = performance.now() + 420; } var wait = RED ? 0 : Math.max(0, called - performance.now()); if (wait) setTimeout(function () { send(b, n); }, wait); else send(b, n);
    });
    var called = 0;
    function send(b, n) {
      var im = b.querySelector("img"), s = SLOT[n], c = im.cloneNode(); c.className = ""; c.removeAttribute("loading"); c.style.cssText = "left:" + s[0] + "%;top:" + s[1] + "%;z-index:" + Math.round(s[1]); bed.appendChild(c); b.classList.add("out");
      var q = truck.getBoundingClientRect().width / truck.offsetWidth, a = im.getBoundingClientRect(), z = c.getBoundingClientRect(), dx = (a.left + a.width / 2 - z.left - z.width / 2) / q, dy = (a.top + a.height / 2 - z.top - z.height / 2) / q, k = Math.max(a.height / z.height, .5);
      if (RED) { air--; if (busy) leave(); return; }
      track.classList.add("load");
      c.animate([{ transform: "translate(" + dx + "px," + dy + "px) scale(" + k + ")" }, { transform: "translate(" + dx * .45 + "px," + (Math.min(dy * .75, 0) - 60) + "px) scale(" + (1 + k) / 2 + ")", offset: .5, easing: "ease-in" }, { transform: "none" }], { duration: 720, easing: "ease-out" })
        .onfinish = function () { if (!--air) track.classList.remove("load"); truck.animate([{ transform: "none" }, { transform: "translateY(5px)" }, { transform: "none" }], { duration: 200 }); if (busy && !air) setTimeout(leave, 420); };
    }
    function clear() { bed.textContent = ""; load.forEach(function (b) { b.classList.remove("out"); }); load = []; busy = false; track.classList.remove("call"); }
    function leave() {
      if (RED) { setTimeout(clear, 900); return; }
      var r = truck.getBoundingClientRect(), q = r.width / truck.offsetWidth, off = (r.right + 80) / q, inn = (innerWidth - r.left + 80) / q;
      truck.animate([{ transform: "none" }, { transform: "translate(" + -off + "px," + off / 2 + "px)" }], { duration: 2600, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" }).onfinish = function () {
        this.cancel(); clear(); truck.animate([{ transform: "translate(" + inn + "px," + -inn / 2 + "px)" }, { transform: "none" }], { duration: 2400, easing: "cubic-bezier(.2,.5,.4,1)" });
      };
    }
  })();

  /* ---------- the road through the levels, walked by the farmer and his dog ---------- */
  (function () {
    var way = $("way"), stops = Array.prototype.slice.call(way.querySelectorAll(".stop")), cv = $("walker"), NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), road = [], len = 0, end = 0, lim = [-1e4, 1e5], s = 0, want = 0, marks = [], F = null, raf = 0, last = 0, still = 0, clockT = 0, on = false, c = cv.getContext("2d"), off = [0, 0], U = 1;
    svg.setAttribute("class", "road"); svg.setAttribute("aria-hidden", "true"); way.parentNode.insertBefore(svg, way);
    function lay() {
      var W = way.offsetWidth, H = way.offsetHeight, small = matchMedia("(max-width: 900px)").matches, pts = [], w = small ? 27 : 56; if (!W) return;
      if (small) { // on a phone it crosses the whole width; every stop sits in the bend on the other side
        var ys = stops.map(function (l) { return l.offsetTop + l.offsetHeight / 2; }), x = W / 2 + (ys[1] - ys[0]), first = ys[0]; pts.push([x + 400, first - 200]); lim = [-1e4, 1e5];
        ys.forEach(function (y, i) { if (i) x += (i % 2 ? -2 : 2) * (y - ys[i - 1]); pts.push([x, y]); });
        var z = pts[pts.length - 1], b4 = pts[pts.length - 2], on1 = z[0] > b4[0] ? 1 : -1; pts.push([z[0] + on1 * 360, z[1] + 180]); // straight on and out beside the last sign, never back across its text
      } else {
        // the signs stand at the bends; between two rows the road runs exactly two across for one down, like everything on the ground
        var pin = stops.map(function (l) { var b = l.querySelector(".post"); return l.offsetTop + b.offsetTop + b.offsetHeight * .55; }), X = stops[0].offsetLeft + stops[0].offsetWidth - 23, far = W - X + 500;
        pts.push([X + far, pin[0] - far / 2]); pin.forEach(function (y, i) { if (i) X += (i % 2 ? 2 : -2) * (y - pin[i - 1]); pts.push([X, y]); });
        lim = [stops[0].offsetLeft + stops[0].offsetWidth + 48, stops[1].offsetLeft - 48]; // they cut the corner, so nobody ever walks across a sign
        var out = H + 190 - pin[pin.length - 1]; pts.push([X + out * 2 * (stops.length % 2 ? 1 : -1), pin[pin.length - 1] + out]);
      }
      road = pts; len = 0; marks = []; pts.forEach(function (q, i) { if (i) len += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]); q[2] = len; }); end = small ? pts[pts.length - 2][2] - 8 : len - 200;
      var D = function (o) { return "M" + pts.map(function (q) { return q[0].toFixed(1) + " " + (q[1] + o).toFixed(1); }).join("L"); }, line = function (o, col, wd) { return '<path d="' + D(o) + '" fill="none" stroke="' + col + '" stroke-width="' + wd + '" stroke-linejoin="miter" stroke-miterlimit="6"/>'; };
      svg.setAttribute("width", W); svg.setAttribute("height", H); svg.innerHTML = line(0, "#93B451", w + 9) + line(0, "#D8BE8A", w) + line(-w * .25, "#C9AD76", w * .11) + line(w * .25, "#C9AD76", w * .11);
      marks = stops.map(function (l) { var y = l.offsetTop + (small ? l.offsetHeight * .4 : l.querySelector(".post").offsetTop + 10); for (var i = 1; i < pts.length; i++) if (pts[i][1] >= y) { var k = (y - pts[i - 1][1]) / Math.max(1, pts[i][1] - pts[i - 1][1]); return pts[i - 1][2] + k * (pts[i][2] - pts[i - 1][2]); } return len; });
      U = small ? innerWidth <= 700 ? .54 : .62 : 1; var d = Math.min(2, devicePixelRatio || 1); cv.width = 240 * d; cv.height = 200 * d; cv.style.width = "240px"; cv.style.height = "200px"; c.setTransform(d, 0, 0, d, 0, 0);
      off = [way.offsetLeft, way.offsetTop]; svg.style.left = off[0] + "px"; svg.style.top = off[1] + "px"; aim(); if (RED) s = (road[1][2] + road[2][2]) / 2; else if (s === 0) s = Math.min(want, marks[0] || 0); draw();
    }
    function at(v) { v = clamp(v, 0, len); for (var i = 1; i < road.length; i++) if (road[i][2] >= v) { var a = road[i - 1], b = road[i], k = (v - a[2]) / Math.max(1, b[2] - a[2]); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, b[0] > a[0]]; } var z = road[road.length - 1]; return [z[0], z[1], true]; }
    function clear(v) { var q = at(v); if (v > road[1][2] - 79 && v < road[road.length - 2][2] + 79) q[0] = clamp(q[0], lim[0], lim[1]); return q; } // beside a sign, never on it
    function aim() { // where the road crosses the middle of the window
      var y = innerHeight * .56 - way.getBoundingClientRect().top, i; if (!road.length) return; if (y <= road[0][1]) { want = 0; return; }
      for (i = 1; i < road.length; i++) if (road[i][1] >= y) { var a = road[i - 1], k = (y - a[1]) / Math.max(1, road[i][1] - a[1]); want = Math.min(end, a[2] + k * (road[i][2] - a[2])); return; } want = end;
    }
    function put(key, x, y, k) { var f = F.f[key]; if (f) c.drawImage(F.img, f[0], f[1], f[2], f[3], x - f[4] * k, y - f[5] * k, f[2] * k, f[3] * k); }
    function draw() {
      if (!F || !road.length) return; var a = clear(s), b = clear(s - 74 * U), up = want < s - 2, walking = Math.abs(want - s) > 3 && !RED; if (up) b = clear(s + 74 * U);
      cv.style.transform = "translate(" + (off[0] + a[0] - 120).toFixed(1) + "px," + (off[1] + a[1] - 130).toFixed(1) + "px)"; c.clearRect(0, 0, 240, 200);
      var dir = function (q) { return up ? (q[2] ? "nw" : "ne") : q[2] ? "se" : "sw"; }, n = function (nm, q) { var name = nm + "_" + (walking ? dir(q) : nm.indexOf("dog") > 0 ? dir(q) : q[2] ? "se" : "sw"), m = F.a[name]; if (!m) return nm; var i = Math.floor(clockT * m[1]) % m[0]; return name + "_" + (i < 10 ? "0" + i : i); };
      var man = function () { put(n("villager_farmer_" + (walking ? "walk" : "idle"), a), 120, 130, .78 * U + .05); }, dog = function () { put(n("animal_dog_" + (walking ? "walk" : "idle"), b), 120 + b[0] - a[0], 130 + b[1] - a[1], .72 * U + .05); };
      if (b[1] < a[1]) { dog(); man(); } else { man(); dog(); }
      stops.forEach(function (l, i) { var open = RED || s >= marks[i] - 30; if (open !== l.classList.contains("on")) l.classList.toggle("on", open); });
    }
    function tick(t) {
      raf = 0; var dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t; clockT += dt; if (Math.abs(want - s) > 1500) s = want - Math.sign(want - s) * 700; var gap = want - s, v = Math.max(130 * U, Math.min(900, Math.abs(gap) * 1.5)) * dt; s += Math.abs(gap) <= v ? gap : Math.sign(gap) * v; draw();
      if (on && !document.hidden) raf = requestAnimationFrame(tick);
    }
    function go() { if (!raf && on && !RED) { last = 0; raf = requestAnimationFrame(tick); } }
    addEventListener("scroll", function () { if (on) { if (!RED) { aim(); go(); } } }, { passive: true });
    ST.onScreen(way, function (v) { on = v; if (v) { aim(); go(); } });
    crew.then(function (f) { F = f; lay(); go(); }); new ResizeObserver(lay).observe(way);
    if (RED) stops.forEach(function (l) { l.classList.add("on"); });
  })();
})();
