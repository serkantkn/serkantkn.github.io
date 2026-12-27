/* The home page's scenes: the planted name, the farmyard, the desk, the tile floor, the temple, the barn on its turntable. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, S = "assets/scene/", V = "?v=8", RED = ISO.REDUCED;
  var ease = function (k) { return 1 - Math.pow(1 - k, 3); };
  var back = function (k) { var c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
  var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  var farm = ISO.load(S + "farm.json" + V), things = ISO.load(S + "things.json" + V);
  var byDepth = function (a, b) { return a.d - b.d; };

  /* ---------- the name, planted ---------- */
  Promise.all([farm, things]).then(function (A) {
    var F = A[0], O = A[1], cv = $("field");
    var GLYPH = { S: ["0111", "1000", "0110", "0001", "1110"], E: ["1111", "1000", "1110", "1000", "1111"], R: ["1110", "1001", "1110", "1010", "1001"],
      K: ["1001", "1010", "1100", "1010", "1001"], A: ["0110", "1001", "1111", "1001", "1001"], N: ["1001", "1101", "1011", "1001", "1001"],
      T: ["111", "010", "010", "010", "010"], "İ": ["1", "1", "1", "1", "1"] };
    var STAGE = ["s0", "s1", "s2_v1", "s3"], CROPS = ["carrot", "sunflower", "strawberry", "corn", "pumpkin", "tomato", "cabbage", "wheat"];
    var cells = [], actors = [], props = [], pops = [], tufts = [], road = null, mode = "", ptr = null, down = false;

    function plant(word, x0, y0) {
      var c = x0;
      Array.from(word).forEach(function (ch) {
        var g = GLYPH[ch], w = g[0].length;
        g.forEach(function (row, y) { for (var x = 0; x < w; x++) if (row[x] === "1") add(c + x, y0 + y, "wheat"); });
        if (ch === "İ") add(c, y0 - 2, "sunflower"); // the dot on the İ
        c += w + 1;
      });
    }
    function add(x, y, crop) { cells.push({ x: x, y: y, d: x + y, crop: crop, n: 0, v: RED ? 3 : -1, at: .3 + (x + y * 1.4) * .034 + Math.random() * .12, t: RED ? 1 : 0, sp: .34 + Math.random() * .1 }); }
    var free = function (x, y) { return !cells.some(function (c) { return Math.abs(c.x - x) < 1.1 && Math.abs(c.y - y) < 1.1; }); };
    function wander(x0, y0, x1, y1) {
      return function (a) {
        for (var i = 0; i < 12; i++) {
          var along = Math.random() < .5, n = Math.round((Math.random() - .5) * 7), x = a.x + (along ? n : 0), y = a.y + (along ? 0 : n);
          if (!n || x < x0 || x > x1 || y < y0 || y > y1) continue;
          var ok = true;
          for (var s = 0; s <= Math.abs(n); s++) if (!free(a.x + (along ? Math.sign(n) * s : 0), a.y + (along ? 0 : Math.sign(n) * s))) ok = false;
          if (ok) return [x, y];
        }
        return null;
      };
    }

    function build(m) {
      if (m === mode) return; mode = m;
      cells = []; actors = []; props = []; tufts = []; road = null;
      var P = function (k, x, y, s, o) { props.push({ k: k, x: x, y: y, s: s, d: x + y, o: o || {} }); };
      var hen = function (x, y, b) { actors.push(new ISO.Walker({ x: x, y: y, speed: .9, walk: "animal_chicken_walk", rest: Math.random() < .5 ? "animal_chicken_eat" : "animal_chicken_idle", next: wander.apply(null, b), wait: Math.random() * 4, dir: pick(["se", "sw", "ne", "nw"]) })); };
      if (m === "wide") {
        plant("SERKAN", 0, 0); plant("TİKEN", 0, 8);
        road = { x: 32.2, w: 2.6 };
        P("barn", 18, -7.2, 3); P("mill", 10.6, -8.6, 2, { spin: true }); P("object_coop", 22.6, -3.1, 2.1);
        P("object_tree", 13.8, -10.4, 1.7); P("object_apple_tree_fruit", 22, -9.4, 1.6); P("object_tree", 28.6, -10, 1.8); P("object_apple_tree_fruit", 5.4, -7.6, 1.5);
        P("object_well", 13.8, -4.6, 1.5); P("object_hay_bales", 17.6, -4.2, 1.5); P("object_tractor", 25, 8.4, 1.55);
        P("object_scarecrow", 7.6, 6.4, 1.35); P("world_mailbox", 31, 2.2, 1.5); P("world_lamp", 31.2, 8.4, 1.6); P("world_lamp", 31.2, -4.6, 1.6);
        P("object_beehive", -4.4, 3.6, 1.6); P("object_apple_tree_fruit", -6, 8.4, 1.5); P("object_tree", -5.4, 13.8, 1.5); P("object_flowers", 25.6, 14, 1.4);
        actors.push(new ISO.Walker({ x: 9, y: 6.5, speed: 1.15, walk: "villager_farmer_walk", rest: "villager_farmer_idle", pause: [1.5, 3.5], next: function (a) { return a.x < 15 ? [23.5, 6.5] : [9.4, 6.5]; } }));
        actors.push(new ISO.Walker({ x: 21, y: -3, speed: 1.9, walk: "animal_dog_walk", rest: "animal_dog_idle", next: wander(2, -4, 29, -2), dir: "sw" }));
        hen(24, -3, [18, -4, 29, -2]); hen(27, -2.4, [20, -4, 29, -2]); hen(23, 11, [22, 9.6, 29, 15]); hen(26, 12, [22, 9.6, 29, 15]); hen(-3, 10, [-6, 5, -2, 12]);
        props.push({ truck: true, d: 0 });
      } else {
        plant("SER", 0, 0); plant("KAN", 0, 7);
        P("barn", 9.6, -5.6, 2.5); P("mill", 4.2, -6.2, 1.7, { spin: true }); P("object_tree", 13.6, -4.8, 1.5); P("object_apple_tree_fruit", -4.6, 1.6, 1.4); P("object_hay_bales", 15.8, 8.6, 1.3); P("object_well", -3.4, 8.8, 1.3);
        actors.push(new ISO.Walker({ x: 2, y: 5.5, speed: 1.1, walk: "villager_farmer_walk", rest: "villager_farmer_idle", pause: [1.5, 3], next: function (a) { return a.x < 6 ? [13, 5.5] : [1, 5.5]; } }));
        hen(16, 4, [15, 2, 18, 7]); hen(3, -2, [1, -3, 11, -2]);
      }
      var a = m === "wide" ? [-16, 40, -18, 26] : [-9, 22, -10, 18];
      for (var i = 0; i < (m === "wide" ? 210 : 70); i++) {
        var x = a[0] + Math.random() * (a[1] - a[0]), y = a[2] + Math.random() * (a[3] - a[2]);
        if (!free(x, y) || (road && x > road.x - .5 && x < road.x + road.w + .4)) continue;
        tufts.push([x, y, Math.random() < .2 ? pick(["#FFFDF2", "#F4C93F", "#FFFDF2"]) : "", .7 + Math.random() * .7]);
      }
      cells.sort(byDepth);
    }

    var truck = { y: -24, stop: 0 };
    // grass, road and soil never change, so they are drawn once and kept
    var floorPic = null, floorKey = "";
    function ground(p) {
      var key = [p.mode, p.w, p.h, p.d].join();
      if (key !== floorKey) {
        floorKey = key; floorPic = document.createElement("canvas"); floorPic.width = Math.round(p.w * p.d); floorPic.height = Math.round(p.h * p.d);
        var real = p.ctx; p.ctx = floorPic.getContext("2d"); p.ctx.setTransform(p.d, 0, 0, p.d, 0, 0);
        paintGround(p); cells.forEach(function (c) { p.put(O, "soil", c.x, c.y); }); p.ctx = real;
      }
      p.ctx.drawImage(floorPic, 0, 0, p.w, p.h);
    }
    function paintGround(p) {
      var c = p.ctx, u = p.t / 64;
      c.lineWidth = 1.6 * u; c.lineCap = "round";
      tufts.forEach(function (f) {
        var q = p.at(f[0], f[1]), h = 6 * f[3] * u;
        if (f[2]) { c.fillStyle = f[2]; for (var i = 0; i < 4; i++) { c.beginPath(); c.arc(q[0] + [-2, 2, 0, 0][i] * u, q[1] + [0, 0, -1.4, 1.4][i] * u, 1.5 * u, 0, 7); c.fill(); } c.fillStyle = "#D98A1E"; c.beginPath(); c.arc(q[0], q[1], 1.1 * u, 0, 7); c.fill(); return; }
        c.strokeStyle = "#8BAE4E"; c.beginPath();
        c.moveTo(q[0], q[1]); c.lineTo(q[0] - 3 * u, q[1] - h * .8); c.moveTo(q[0] + 1.5 * u, q[1]); c.lineTo(q[0] + 1 * u, q[1] - h); c.moveTo(q[0] + 3 * u, q[1]); c.lineTo(q[0] + 6 * u, q[1] - h * .7); c.stroke();
      });
      if (!road) return;
      p.diamond(road.x - .22, -40, road.w + .44, 120, "#97B656");
      p.diamond(road.x, -40, road.w, 120, "#D8BE8A");
      p.diamond(road.x + .5, -40, .36, 120, "#CBAF79"); p.diamond(road.x + road.w - .86, -40, .36, 120, "#CBAF79");
    }

    var plot = new ISO.Plot(cv, function (w, h) {
      if (w > 1080) { var t = Math.min(w * .92 / 21, 96), side = Math.max(0, (w - 21 * t) / 2); return { mode: "wide", t: t, ox: 6.5 * t + Math.min(side, w * .05), oy: 78 + t * 1.75 }; }
      var u = Math.min(w * .93 / 13, 74); return { mode: "small", t: u, ox: (w - 13 * u) / 2 + 6 * u, oy: u * 2.7 };
    }, function (p, time, dt) {
      build(p.mode); ground(p);
      var list = [], gust = (time * 11) % 110 - 14;
      cells.forEach(function (c) {
        if (time > c.at && c.v < 3) { c.t += dt; if (c.v < 0) { c.v = 0; c.t = 0; } else if (c.t > c.sp) { c.v++; c.t = 0; } }
        else c.t += dt;
        if (c.v >= 0) list.push(c);
      });
      props.forEach(function (o) {
        if (o.truck) { truck.y += dt * 2.6; if (truck.y > 30) truck.y = -34; o.x = road.x + road.w / 2; o.y = truck.y; o.d = o.x + o.y; }
        list.push(o);
      });
      actors.forEach(function (a) { a.step(dt); a.d = a.x + a.y; list.push(a); });
      list.sort(byDepth);
      list.forEach(function (o) {
        if (o.crop) {
          var k = Math.min(1, o.t / .32), lean = Math.sin(time * 1.7 + o.d * .55) * .014 + .16 * Math.exp(-Math.pow((o.d - gust) / 3.6, 2));
          if (ptr) { var dx = o.x - ptr[0], dy = o.y - ptr[1], r = Math.sqrt(dx * dx + dy * dy); if (r < 1.9) lean += (dx - dy >= 0 ? -.3 : .3) * (1 - r / 1.9); }
          p.put(F, "crop_" + o.crop + "_" + STAGE[o.v], o.x, o.y, { k: 1.22, lean: o.v ? lean : 0, sy: k < 1 ? .55 + .45 * back(k) : 1 });
        } else if (o.step) walker(p, o);
        else if (o.truck) p.put(O, "world_truck", o.x, o.y, { k: 1.7 });
        else if (o.k === "mill") p.put(O, "object_feed_mill_spin_0" + Math.floor(time * 9 % mill), o.x, o.y, { k: o.s });
        else p.put(O, o.k, o.x, o.y, { k: o.s });
      });
      pops = pops.filter(function (q) { return (q.t += dt) < 1.1; });
      pops.forEach(function (q) { var k = q.t / 1.1; p.put(F, "item_" + q.crop, q.x, q.y, { z: p.t * (.3 + 1.25 * ease(k)), k: 1.15, a: k > .65 ? (1 - k) / .35 : 1 }); });
    });
    var mill = O.a.object_feed_mill_spin ? O.a.object_feed_mill_spin[0] : 1;
    function walker(p, o) { p.anim(F, (o.goal ? o.walk : o.rest) + "_" + o.dir, o.x, o.y, o.t, { k: 1.45 }); }

    function harvest(c) {
      if (!c || c.v < 3) return;
      pops.push({ crop: c.crop, x: c.x, y: c.y, t: 0 });
      c.crop = CROPS[c.n++ % CROPS.length]; c.v = -1; c.at = plot.time + .5; c.t = 0; c.sp = .7 + Math.random() * .3;
      if (RED) { c.v = 3; c.t = 1; pops = []; plot.repaint(); }
    }
    function near(e) {
      var r = cv.getBoundingClientRect(), q = plot.cell(e.clientX - r.left, e.clientY - r.top + plot.t * .16), best = null, bd = .8;
      ptr = q;
      cells.forEach(function (c) { var d = Math.max(Math.abs(c.x - q[0]), Math.abs(c.y - q[1])); if (d < bd) { bd = d; best = c; } });
      return best;
    }
    cv.addEventListener("pointermove", function (e) { if (e.pointerType === "touch") return; var c = near(e); cv.style.cursor = c && c.v === 3 ? "pointer" : ""; if (down) harvest(c); });
    cv.addEventListener("pointerdown", function (e) { if (e.pointerType === "touch") return; down = true; harvest(near(e)); });
    addEventListener("pointerup", function () { down = false; });
    cv.addEventListener("pointerleave", function () { ptr = null; });
    cv.addEventListener("click", function (e) { if (e.pointerType === "touch" || !matchMedia("(pointer: fine)").matches) { harvest(near(e)); ptr = null; } });
  });

  /* ---------- the yard in front of the PocketFarm window ---------- */
  Promise.all([farm, things]).then(function (A) {
    var F = A[0], O = A[1], who = null;
    new ISO.Plot($("yard"), function (w, h) { var t = w > 760 ? Math.max(62, Math.min(96, w / 17)) : 46; return { mode: w > 760 ? "wide" : "small", t: t, ox: w * .5, oy: h * .5 }; }, function (p, time, dt) {
      if (!who || who.mode !== p.mode) {
        var W = p.w / p.t, cow = function (sx, sy, dir) { var c = p.cell(p.w * sx, p.h * sy); return { x: c[0], y: c[1], k: "animal_cow", dir: dir, t: Math.random() * 9 }; };
        var it = function (k, sx, sy, s) { var c = p.cell(p.w * sx, p.h * sy); return { x: c[0], y: c[1], img: k, s: s }; };
        who = p.mode === "wide"
          ? [it("object_hay_bales", .41, .78, 2.1), it("object_coop", .9, .74, 2.9), cow(.52, .74, "sw"), cow(.66, .86, "se"), it("object_pumpkins", .8, .9, 1.7), it("object_tree", .05, .8, 2.3), it("object_apple_tree_fruit", .17, .9, 2), it("object_flowers", .29, .86, 1.7)]
          : [it("object_hay_bales", .2, .74, 1.9), cow(.48, .7, "sw"), it("object_coop", .82, .72, 2.4)];
        who.mode = p.mode;
        (p.mode === "wide" ? [[.74, .84], [.83, .82], [.35, .9]] : [[.66, .86], [.34, .9]]).forEach(function (h) {
          var c = p.cell(p.w * h[0], p.h * h[1]);
          who.push(new ISO.Walker({ x: c[0], y: c[1], speed: .8, walk: "animal_chicken_walk", rest: pick(["animal_chicken_eat", "animal_chicken_idle"]), dir: pick(["sw", "se"]), wait: Math.random() * 3,
            next: function (a) { var n = (Math.random() - .5) * 2.4, al = Math.random() < .5, x = a.x + (al ? n : 0), y = a.y + (al ? 0 : n), q = p.at(x, y); return q[0] > 20 && q[0] < p.w - 20 && q[1] > p.h * .72 && q[1] < p.h * .97 ? [x, y] : null; } }));
        });
      }
      who.forEach(function (o) { if (o.step) o.step(dt); else o.t += dt; o.d = o.x + o.y; });
      who.slice().sort(byDepth).forEach(function (o) {
        if (o.img) p.put(O, o.img, o.x, o.y, { k: o.s });
        else if (o.step) p.anim(F, (o.goal ? o.walk : o.rest) + "_" + o.dir, o.x, o.y, o.t, { k: 1.7 });
        else p.anim(F, o.k + "_" + (Math.floor(o.t / 5) % 2 ? "idle" : "eat") + "_" + o.dir, o.x, o.y, o.t, { k: 1.7 });
      });
    });
  });

  /* ---------- two shops of PocketMall ---------- */
  ST.once($("arcade"), function () {
    MALL.scene($("arcade"), "projeler/pocketmall/img/scene/", {
      units: 2, depth: 7, crowd: 6, each: 5, start: ["florist", "bookstore"], gate: [3.5, 4.5],
      under: function (p) {
        p.diamond(2.9, 7.75, 5.1, 1.7, "#4B4E56"); // a small car park at the door
        for (var x = 0; x < 6; x++) p.diamond(3.02 + x * .96, 7.95, .06, 1.3, "#F4F0E6");
      },
      deco: [["mall_bench_2", 2, 6], ["planter_box_0", 1, 6], ["planter_box_0", 3, 6], ["indoor_tree_0", 7.4, 6.3], ["plant_tall_0", 5.2, 6.7], ["trash_bin_0", 5.8, 5.9], ["street_lamp_2", 1.2, 7.4], ["hedge_2", 2, 7.5], ["car_taxi_0", 3.53, 8.65], ["car_red_2", 4.5, 8.65], ["car_blue_0", 6.42, 8.65], ["car_van_2", 7.38, 8.65]],
      layout: function (w, h) {
        if (w > 1080) { var t = Math.min(w / 12.7, 150); return { mode: "wide", t: t, ox: w * .5 + t * 2.05 + Math.min(0, w - 1400) * .02, oy: Math.max(h * .17, t * .95) }; }
        var u = w / 8.1; return { mode: "small", t: u, ox: 3.75 * u, oy: u * .8 };
      }
    }).then(function (m) {
      var cv = $("arcade"), T = ["florist", "bookstore", "arcade", "fashion", "cafe", "toys", "grocery", "electronics"], n = 1;
      cv.addEventListener("click", function (e) { var i = m.hit(e); if (i >= 0) { do n++; while (m.units.some(function (u) { return u.type === T[n % T.length]; })); m.fill(i, T[n % T.length]); } });
      cv.addEventListener("pointermove", function (e) { cv.style.cursor = m.hit(e) >= 0 ? "pointer" : ""; });
    });
  }, .01);

  /* ---------- the desk: parcels hop along tiles between the phone and the Mac ---------- */
  ISO.load(S + "desk.json" + V).then(function (D) {
    var KINDS = ["p_clip", "p_photo", "p_bubble", "p_page"], run = [], n = 0, wait = .6, lit = {};
    // the way from the phone to the Mac and back, tile by tile
    var way = []; for (var i = 0; i <= 3; i++) way.push([1.25 + i * .5, 3.7]); for (i = 1; i <= 4; i++) way.push([2.75, 3.7 - i * .5]);
    new ISO.Plot($("desk"), function (w, h) {
      if (w > 1080) { var t = Math.min(w / 8, 240); return { mode: "wide", t: t, ox: Math.max(0, (w - 1500) / 2) + t * 2.42, oy: h * .46 }; }
      var u = w / 5.4; return { mode: "small", t: u, ox: w * .5, oy: u * 1.25 };
    }, function (p, time, dt) {
      var c = p.ctx;
      for (var x = -5; x < 14; x++) for (var y = -5; y < 12; y++) if (((x * 7 + y * 13) % 11 + 11) % 11 === 3) p.diamond(x + .04, y + .04, .92, .92, "rgba(255,255,255,.035)");
      way.forEach(function (q, i) { var g = lit[i] = Math.max(0, (lit[i] || 0) - dt * 1.4); p.diamond(q[0] - .21, q[1] - .21, .42, .42, "rgba(255,255,255,.16)"); if (g > 0) p.diamond(q[0] - .21, q[1] - .21, .42, .42, "rgba(244,201,63," + (.95 * g).toFixed(3) + ")"); });
      p.put(D, "laptop", 2.7, .5);
      wait -= dt;
      if (!RED && wait <= 0) { run.push({ k: KINDS[n % 4], to: n % 2 ? -1 : 1, i: n % 2 ? way.length - 1 : 0, t: 0 }); n++; wait = 2.1; }
      run = run.filter(function (r) {
        r.t += dt / .26;
        if (r.t >= 1) { r.t -= 1; r.i += r.to; lit[r.i] = 1; }
        return r.i + r.to >= 0 && r.i + r.to < way.length;
      });
      run.forEach(function (r) {
        var a = way[r.i], b = way[r.i + r.to], k = r.t, end = r.to > 0 ? r.i + k : way.length - 1 - r.i + k, s = Math.min(1, end / .8, (way.length - 1 - end) / .8);
        p.put(D, r.k, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, { z: Math.sin(k * Math.PI) * p.t * .2, k: .82 * Math.max(.02, s) });
      });
      if (RED) { p.put(D, "p_clip", 2.25, 3.7, { k: .82 }); p.put(D, "p_photo", 2.75, 2.7, { k: .82 }); }
      p.put(D, "phone", .3, 3.7);
    });
  });

  /* ---------- the tile floor ---------- */
  var floor = $("floor");
  if (floor) {
    var clock = function () {
      var d = new Date(), l = document.documentElement.dataset.lang === "tr" ? "tr-TR" : "en-US", q = function (s) { return floor.querySelector(s); };
      q("[data-clock]").textContent = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
      q("[data-date]").textContent = d.toLocaleDateString(l, { weekday: "long", day: "numeric", month: "long" }).toLocaleLowerCase(l);
      q("[data-wday]").textContent = d.toLocaleDateString(l, { weekday: "long" }).toLocaleLowerCase(l);
      q("[data-day]").textContent = d.getDate();
    };
    clock(); setInterval(clock, 10000); document.addEventListener("langchange", clock);
    var lts = Array.prototype.slice.call(floor.querySelectorAll(".lt")), live = lts.filter(function (t) { return t.querySelector(".b"); }), seen = false, at = 0;
    ST.onScreen(floor, function (v) { seen = v; });
    if (!RED) {
      setInterval(function () { if (seen) live[(at = (at + 4) % live.length)].classList.toggle("flip"); }, 1500);
      lts.forEach(function (t) { t.style.transition = "none"; t.style.opacity = 0; t.style.transform = "translate(calc(var(--u) * -2.4), calc(var(--u) * -2.4))"; });
      ST.once(floor, function () {
        lts.forEach(function (t) {
          var x = +t.style.getPropertyValue("--x"), y = +t.style.getPropertyValue("--y"), d = (x + y) * 70;
          t.style.transition = "transform .55s cubic-bezier(.3,1.25,.5,1) " + d + "ms, opacity .12s linear " + d + "ms";
          t.style.opacity = ""; t.style.transform = "";
          setTimeout(function () { t.style.transition = ""; }, d + 700);
        });
      }, .15);
    }
    floor.addEventListener("pointerover", function (e) { var t = e.target.closest(".lt"); lts.forEach(function (o) { o.classList.toggle("up", o === t); }); });
    floor.addEventListener("pointerleave", function () { lts.forEach(function (o) { o.classList.remove("up"); }); });
    floor.addEventListener("click", function (e) { var t = e.target.closest(".lt"); if (t) t.classList.toggle("flip"); });
  }

  /* ---------- the temple ---------- */
  var RH = "projeler/runehold/img/";
  function pic(u) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = u; }); }
  ST.once($("temple"), function () {
    fetch(RH + "sprites/sprites.json?v=2").then(function (r) { return r.json(); }).then(function (J) {
      var foes = ["orc_warrior", "fire_imp", "ice_golem", "cinder_cultist", "frost_wolf", "rebel_mage", "brute_warlord", "ash_ghoul"], need = ["art/human_temple_dormant.webp", "art/human_temple_active.webp", "art/rune_obelisk.webp", "art/rune_obelisk_awake.webp", "art/frost_obelisk.webp", "sprites/" + J.hero.cast_se.file, "sprites/" + J.knight.attack_se.file, "sprites/" + J.archer.attack_se.file]
        .concat(foes.map(function (f) { return "sprites/" + J[f].walk_sw.file; }));
      Promise.all(need.map(function (f) { return pic(RH + f); })).then(function (I) {
        var cv = $("temple"), glow = 0, want = 0, embers = [], stones = [], shots = [], line = foes.map(function (f, i) { return { m: J[f].walk_sw, im: I[8 + i], y: 3.6 - i * 2.4, x: 9.2 + (i % 2) * .7, hit: 0, t: i, ice: /golem|wolf/.test(f), aim: false }; });
        for (var i = 0; i < 26; i++) stones.push([Math.floor(Math.random() * 22) - 5, Math.floor(Math.random() * 20) - 6, Math.random() < .5 ? "#3E3831" : "#2F2A25"]);
        var strip = function (p, im, m, x, y, t, k) { var q = p.at(x, y), i = Math.floor(t * m.fps) % m.n; k *= p.t / 100; p.ctx.drawImage(im, i * m.w, 0, m.w, m.h, q[0] - m.c * k, q[1] - m.b * k, m.w * k, m.h * k); };
        var still = function (p, im, x, y, w, ax, ay, a) { var q = p.at(x, y), k = w * p.t / im.width; if (a != null) p.ctx.globalAlpha = a; p.ctx.drawImage(im, q[0] - im.width * ax * k, q[1] - im.height * ay * k, im.width * k, im.height * k); p.ctx.globalAlpha = 1; };
        var plot = new ISO.Plot(cv, function (w, h) {
          if (w > 1080) { var t = Math.min(w / 11.6, 150); return { mode: "wide", t: t, ox: w * .57, oy: Math.max(h * .13, t * 1.02 + 10) }; } /* the roof needs its room */
          var u = w / 7; return { mode: "small", t: u, ox: w * .34, oy: u * 1.2 };
        }, function (p, time, dt) {
          var c = p.ctx; glow += (want - glow) * Math.min(1, dt * 2.2); if (RED) glow = want;
          stones.forEach(function (s) { p.diamond(s[0] + .03, s[1] + .03, .94, .94, s[2]); });
          var q = p.at(5, 3), R = p.t * 4.2;
          if (glow > .01) { c.save(); c.translate(q[0], q[1]); c.scale(1, .5); var g = c.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, "rgba(240,140,60," + .5 * glow + ")"); g.addColorStop(1, "rgba(240,140,60,0)"); c.fillStyle = g; c.fillRect(-R, -R, 2 * R, 2 * R); c.restore(); }
          still(p, I[4], 11.4, 7.2, 1.5, .42, .86);
          still(p, I[0], 5, 3, 4.7, .27, .84); if (glow > .01) still(p, I[1], 5, 3, 4.7, .27, .83, glow);
          still(p, I[glow > .5 ? 3 : 2], 6.6, -1.6, 1.5, .38, .84);
          line.forEach(function (f) {
            if (f.hit > 0) { f.hit -= dt * 1.6; if (f.hit <= 0) { f.y = -13; f.aim = false; } } else { f.y += dt * .62; f.t += dt; }
            if (!f.aim && f.y > 5.6 && !RED) { f.aim = true; shots.push({ f: f, t: 0, c: f.ice ? "255,150,60" : "150,215,255" }); }
            c.globalAlpha = f.hit > 0 ? Math.max(0, f.hit) : 1; strip(p, f.im, f.m, f.x, f.y, f.t, 1); c.globalAlpha = 1;
          });
          strip(p, I[5], J.hero.cast_se, 6.4, 5.2, time * .8, 1); strip(p, I[6], J.knight.attack_se, 6.2, 7.2, time * .7, 1); strip(p, I[7], J.archer.attack_se, 4.2, 7.2, time * .75, 1);
          shots = shots.filter(function (s) {
            s.t += dt / .42; var a = p.at(6.7, 5.2), b = p.at(s.f.x, s.f.y), k = Math.min(1, s.t), big = s.t > 1 ? 1 + (s.t - 1) * 3 : .5, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k - p.t * .36, r = p.t * .3 * big, g = c.createRadialGradient(x, y, 0, x, y, r);
            if (s.t > 1 && !s.done) { s.done = true; s.f.hit = 1; }
            var o = s.t > 1 ? Math.max(0, 1 - (s.t - 1) * 1.6) : 1; g.addColorStop(0, "rgba(255,255,255," + o + ")"); g.addColorStop(.3, "rgba(" + s.c + "," + .9 * o + ")"); g.addColorStop(1, "rgba(" + s.c + ",0)");
            c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); return o > 0;
          });
          if (glow > .2 && !RED && embers.length < 60) embers.push({ x: q[0] + (Math.random() - .5) * p.t * 3, y: q[1] + (Math.random() - .3) * p.t, t: 0, s: 1 + Math.random() * 2.4, v: 26 + Math.random() * 40, w: Math.random() * 6 });
          embers = embers.filter(function (e) { return (e.t += dt) < 3; });
          c.fillStyle = "#FFB45E"; embers.forEach(function (e) { c.globalAlpha = (1 - e.t / 3) * .9; c.fillRect(e.x + Math.sin(e.t * 2 + e.w) * 9, e.y - e.t * e.v, e.s, e.s); }); c.globalAlpha = 1;
        });
        cv.addEventListener("click", function () { want = want ? 0 : 1; if (RED) plot.repaint(); });
        ST.once(cv, function () { setTimeout(function () { want = 1; if (RED) plot.repaint(); }, RED ? 0 : 1400); }, .5);
      });
    });
  }, .01);

  /* ---------- the turntable ---------- */
  var turn = $("turn"), wipe = $("wipe");
  ST.once(turn, function () {
    Promise.all([ISO.load(S + "barn.json" + V), ISO.load(S + "barn-wire.json" + V)]).then(function (B) {
      var cv = turn.querySelector("canvas"), c = cv.getContext("2d"), a = 0, v = RED ? 0 : 14, held = false, px = 0, last = 0, raf = 0, on = false;
      function draw() {
        var r = turn.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width * d), H = Math.round(r.height * d);
        if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
        c.clearRect(0, 0, W, H);
        var i = ((Math.round(a) % 36) + 36) % 36, n = (i < 10 ? "0" : "") + i, cut = W * wipe.value / 100, k = W / 760 * (486.4 / B[0].tile);
        [[B[1], "turn_wire_" + n, 0, cut], [B[0], "turn_fin_" + n, cut, W]].forEach(function (s) {
          var f = s[0].f[s[1]]; if (!f || s[3] - s[2] < 1) return;
          c.save(); c.beginPath(); c.rect(s[2], 0, s[3] - s[2], H); c.clip();
          c.drawImage(s[0].img, f[0], f[1], f[2], f[3], 380 / 760 * W - f[4] * k, 380 / 760 * W - f[5] * k, f[2] * k, f[3] * k); c.restore();
        });
        c.fillStyle = "#F4C93F"; if (cut > 2 && cut < W - 2) c.fillRect(cut - d, H * .06, 2 * d, H * .82);
      }
      function tick(t) {
        raf = 0; var dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t;
        if (!held) { a += v * dt; v += ((RED ? 0 : 3.2) * Math.sign(v || 1) - v) * Math.min(1, dt * 1.6); }
        draw(); if (on && (!RED || held || Math.abs(v) > .1)) raf = requestAnimationFrame(tick);
      }
      function go() { if (!raf && on) { last = 0; raf = requestAnimationFrame(tick); } }
      turn.addEventListener("pointerdown", function (e) { held = true; px = e.clientX; v = 0; turn.setPointerCapture(e.pointerId); go(); });
      turn.addEventListener("pointermove", function (e) { if (!held) return; var m = (e.clientX - px) * .11; px = e.clientX; a += m; v = m * 40; });
      ["pointerup", "pointercancel"].forEach(function (n) { turn.addEventListener(n, function () { held = false; v = Math.max(-26, Math.min(26, v)); go(); }); });
      wipe.addEventListener("input", draw); addEventListener("resize", draw);
      ST.onScreen(turn, function (s) { on = s; go(); });
      on = true; draw(); go();
    });
  }, .01);

  /* ---------- Yuva: a tap moves the house on to the next part of the day ---------- */
  (function () {
    var box = $("house"), pics = box.querySelectorAll("img"), at = box.querySelector(".at"), h = 0;
    var TIME = [["07", "48"], ["16", "00"], ["19", "21"], ["23", "00"]];
    function load(i) { var p = pics[i]; if (p.dataset.src) { p.src = p.dataset.src; delete p.dataset.src; } return p; }
    function say() { at.textContent = TIME[h].join(document.documentElement.getAttribute("data-lang") === "en" ? ":" : "."); }
    box.addEventListener("click", function () {
      h = (h + 1) % 4; say();
      var p = load(h), want = h, show = function () { if (want === h) pics.forEach(function (q, i) { q.classList.toggle("on", i === h); }); };
      if (p.decode) p.decode().then(show, show); else show();
      load((h + 1) % 4);
    });
    document.addEventListener("langchange", say); say();
    ST.once(box, function () { load(1); });
  })();
})();
