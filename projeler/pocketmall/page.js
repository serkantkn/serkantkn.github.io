/* PocketMall: the lot with shops to let, the lift, the turning map, the tenants' requests and the queue for the beta */
(function () {
  var $ = function (id) { return document.getElementById(id); }, BASE = "img/scene/", RED = ISO.REDUCED;
  var tr = function () { return document.documentElement.getAttribute("data-lang") !== "en"; };
  var L = ST.L, num = function (n) { return n.toLocaleString(tr() ? "tr-TR" : "en-US"); };

  /* ---------- the lot ---------- */
  var lot = $("lot"), name = $("name"), LEN = 14.7;
  function road(p) {
    p.diamond(-40, 8, 100, .95, "#55B7A7");
    p.diamond(-40, 8.95, 100, 4.75, "#4B4E56"); p.diamond(-40, 8.95, 100, .09, "#D8D2C6"); p.diamond(-40, 13.6, 100, .1, "#D8D2C6");
    p.diamond(-40, 11.42, 100, .07, "#F4C93F");
    for (var x = -40; x < 60; x += 1.6) p.diamond(x, 12.53, .8, .07, "#F4F0E6");
  }
  function paint(p) { // the name lies on the asphalt: the ground plane's own shear, sized to LEN cells
    name.style.fontSize = "100px"; name.style.transform = "none";
    var fs = 100 * LEN * p.t / name.offsetWidth, x0 = p.mode === "wide" ? -2.05 : 2.9, a = p.at(x0, 10.2 - fs / p.t * .53);
    name.style.fontSize = fs + "px"; name.style.transform = "matrix(.5,.25,-.5,.25," + (a[0] + p.dx) + "," + (a[1] + p.dy) + ")";
    if (p.mode === "wide") lot.style.setProperty("--py", Math.round(p.at(12, 8)[1] - 34) + "px");
    lot.classList.add("drawn");
  }
  MALL.scene($("mall"), BASE, {
    units: 3, depth: 8, crowd: 9, each: 6, start: ["bookstore", null, null], under: road, gate: [5, 7],
    road: [-14, 30],
    cars: [["car_taxi", 13.05, -6, 1.7], ["car_blue", 13.05, 6, 1.7], ["car_van", 13.05, 19, 1.7], ["car_red", 12.02, 2, -1.5], ["car_silver", 12.02, 14, -1.5], ["car_green", 12.02, 26, -1.5]],
    deco: [["fountain_0", 9.3, 6.4], ["mall_bench_2", 2.6, 6.45], ["planter_box_0", 1.5, 6.45], ["planter_box_0", 3.7, 6.45], ["indoor_tree_0", .55, 7.35], ["indoor_tree_0", 11.4, 7.35], ["plant_tall_0", 4.6, 7.7], ["plant_tall_0", 7.4, 7.7], ["trash_bin_0", 7.9, 6.4], ["street_lamp_2", 1, 8.62], ["street_lamp_2", 10.4, 8.62], ["park_tree_0", -1.7, 7.3], ["hedge_2", 2.9, 8.45], ["flower_bed_2", 8.9, 8.45]],
    layout: function (w) {
      if (w > 1080) { var t = Math.min(w / 13.85, 132), s = Math.max(0, (w - 13.85 * t) / 2); return { mode: "wide", t: t, ox: 7.27 * t + s, oy: 84 }; }
      var u = w / 10.5; return { mode: "small", t: u, ox: 4.25 * u, oy: u * .75 };
    }
  }).then(function (m) {
    var p = m.plot, cards = Array.prototype.slice.call(document.querySelectorAll(".card")), tip = $("tip"), at = 1, first = tip.innerHTML;
    function place() { p.dx = p.ctx.canvas.offsetLeft; p.dy = p.ctx.canvas.offsetTop; paint(p); }
    p.onresize = place; place();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    function sum() {
      $("rent").textContent = num(m.units.reduce(function (n, u) { return n + (u.type ? m.data.S[u.type].rent : 0); }, 0));
      cards.forEach(function (c) { c.querySelector("[data-rent]").textContent = num(m.data.S[c.dataset.type].rent); c.classList.toggle("sel", m.units[at].type === c.dataset.type); c.setAttribute("aria-pressed", m.units[at].type === c.dataset.type); });
      var empty = !m.units[at].type;
      tip.innerHTML = empty ? first : L("Başka bir dükkâna dokun ya da kiracıyı değiştir.", "Tap another unit or swap the tenant.");
    }
    function go(i) { at = i; m.select(i); sum(); }
    cards.forEach(function (c) {
      // the picture is a corner of the real shop
      var g = c.querySelector("canvas").getContext("2d"), A = m.data.A, k = { fashion: "clothing_rack_2", bookstore: "bookcase_2", cafe: "coffee_machine_2", grocery: "fridge_display_2", florist: "flower_stand_2", toys: "steel_shelves_2", arcade: "arcade_cabinet_1", electronics: "display_table_2" }[c.dataset.type];
      var f = A.f[k] || A.f[(m.data.S[c.dataset.type].p[0] || [])[0]], s = Math.min(112 / f[2], 94 / f[3], 1.3);
      g.drawImage(A.img, f[0], f[1], f[2], f[3], 60 - f[2] * s / 2, 97 - f[3] * s, f[2] * s, f[3] * s);
      c.addEventListener("click", function () {
        m.fill(at, c.dataset.type);
        var next = m.units.findIndex(function (u) { return !u.type; });
        sum(); if (next >= 0) setTimeout(function () { go(next); }, RED ? 0 : 900);
      });
    });
    var cv = p.ctx.canvas;
    cv.addEventListener("click", function (e) { var i = m.hit(e); if (i >= 0) go(i); });
    cv.addEventListener("pointermove", function (e) { cv.style.cursor = m.hit(e) >= 0 ? "pointer" : "default"; });
    document.addEventListener("langchange", sum);
    go(1);
  });

  /* ---------- the lift ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".lift [role=tab]")), panes = document.querySelector(".panes"), now = 3;
  function ride(i, focus) {
    if (i === now) return;
    panes.classList.toggle("down", i < now); // going up, the floor comes from above
    tabs.forEach(function (t, n) { t.setAttribute("aria-selected", n === i); t.tabIndex = n === i ? 0 : -1; $("f" + n).hidden = n !== i; });
    now = i; if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { ride(i); });
    t.addEventListener("keydown", function (e) {
      var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); ride((i + d + tabs.length) % tabs.length, true); }
    });
  });

  /* ---------- the turning map ---------- */
  var views = Array.prototype.slice.call(document.querySelectorAll("#view img")), v = 0;
  function turn(d) { views[v].classList.remove("on"); v = (v + d + 4) % 4; views[v].classList.add("on"); }
  $("cw").addEventListener("click", function () { turn(1); });
  $("ccw").addEventListener("click", function () { turn(-1); });

  /* ---------- requests, in the game's own words ---------- */
  var ASK = [
    ["Köşe Kahve", L("“İşler kötü gidiyor. Kirada üç ay indirim istiyoruz.”", "“Sales are down. We ask for three months of lower rent.”")],
    ["Papatya", L("“Yakınımızdaki boş dükkânı bizimle aynı türden birine vermeyin.”", "“Please do not let the vacant unit near us to another shop of our kind.”")],
    ["Atlas Moda", L("“Dükkânı yenilemek istiyoruz. Masrafa katkı verirseniz satışımız artar.”", "“We want to refit the shop. If you chip in, we will sell more.”")]
  ], ask = $("ask"), n = 0, q = function (s) { return ask.querySelector(s); };
  function show() { q(".who").textContent = ASK[n][0]; q(".what").innerHTML = ASK[n][1]; q(".yes").hidden = q(".no").hidden = false; q(".next").hidden = true; }
  function answer(yes) {
    var w = ASK[n][0];
    q(".what").innerHTML = yes ? L(w + " kararından memnun.", w + " is pleased with your decision.") : L(w + " hayal kırıklığına uğradı.", w + " is disappointed.");
    q(".yes").hidden = q(".no").hidden = true; q(".next").hidden = false; q(".next").focus({ preventScroll: true });
  }
  q(".yes").addEventListener("click", function () { answer(true); });
  q(".no").addEventListener("click", function () { answer(false); });
  q(".next").addEventListener("click", function () { n = (n + 1) % ASK.length; show(); q(".yes").focus({ preventScroll: true }); });
  show();

  /* ---------- the queue ---------- */
  ST.once($("queue"), function () {
    MALL.scene($("queue"), BASE, {
      units: 1, depth: 8, open: true, right: false, queue: 8, vacant: function () { return tr() ? "BETA YAKINDA" : "BETA SOON"; },
      deco: [["plant_tall_0", .8, 4.4], ["plant_tall_0", 3.2, 4.4], ["mall_bench_3", 3.3, 5.9], ["planter_box_0", 3.4, 7], ["indoor_tree_0", .55, 7.3]],
      layout: function (w, h) { var t = Math.min(w / 6.1, h / 3.75); return { mode: "one", t: t, ox: w * .5 + t, oy: h * .5 - t * 1.3 }; }
    });
  }, .01);
})();
