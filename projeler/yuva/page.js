/* Yuva: the hours of the day, the menemen, the house going up and the town's places. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); }, root = document.documentElement;
  var all = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var RED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var en = function () { return root.getAttribute("data-lang") === "en"; };

  /* ---------- a day at home ----------
     Four pictures of the same moment of the camera at four hours. The slider blends them, the ground and the clock;
     letting go settles on the nearest hour. The lens shows the chosen person, taken from the same picture. */
  var MIN = [468, 960, 1161, 1380], SKY = [[247, 169, 139], [169, 211, 232], [232, 121, 95], [30, 38, 82]];
  var INK = ["#2F2540", "#F4EFFF"], PIC = [2440, 1660];
  // where each head is in the picture, and what they are doing
  var DO = {
    elif: [[516, 1010, "Elif yoga yapıyor.", "Elif is doing yoga."], [1406, 850, "Elif resim yapıyor.", "Elif is painting."], [1385, 960, "Elif ile Nermin satranç oynuyor.", "Elif and Nermin are playing chess."], [815, 1130, "Elif teleskopla yıldızlara bakıyor.", "Elif is looking at the stars."]],
    can: [[1525, 1130, "Can kahvaltıya menemen yapıyor.", "Can is making menemen for breakfast."], [1183, 1330, "Can mangalın başında.", "Can is at the barbecue."], [1623, 850, "Can piyano çalıyor.", "Can is playing the piano."], [1080, 775, "Can bilgisayar başında.", "Can is at the computer."]],
    defne: [[880, 850, "Defne oyuncaklarıyla oynuyor.", "Defne is playing with her toys."], [303, 850, "Defne trambolinde zıplıyor.", "Defne is on the trampoline."], [1015, 1050, "Defne televizyon izliyor.", "Defne is watching TV."], [755, 780, "Defne uyuyor.", "Defne is asleep."]],
    nermin: [[1105, 1290, "Nermin sebzelerine bakıyor.", "Nermin is tending the vegetables."], [640, 1120, "Nermin bahçe salıncağında dinleniyor.", "Nermin is resting on the garden swing."], [1405, 950, "Nermin ile Elif satranç oynuyor.", "Nermin and Elif are playing chess."], [1290, 1050, "Nermin sallanan sandalyede.", "Nermin is in the rocking chair."]]
  };
  var scene = $("scene"), lens = $("lens"), big = lens.querySelector("img"), hour = $("hour"), pics = all("#scene > img");
  var who = "can", t = 0, goal = 0, meta = document.querySelector('meta[name="theme-color"]'), run = 0;

  function load(i) { var p = pics[i]; if (p.dataset.src) { p.srcset = p.dataset.srcset; p.src = p.dataset.src; delete p.dataset.src; } }
  function clock(m) { m = Math.round(m); var h = Math.floor(m / 60), q = m % 60; return (h < 10 ? "0" : "") + h + (en() ? ":" : ".") + (q < 10 ? "0" : "") + q; }
  function paint() {
    var i = Math.min(2, Math.floor(t)), k = t - i, a = SKY[i], b = SKY[i + 1];
    var c = "rgb(" + a.map(function (v, n) { return Math.round(v + (b[n] - v) * k); }).join(",") + ")";
    root.style.setProperty("--day", c);
    root.style.setProperty("--day-ink", INK[t > 2.22 ? 1 : 0]);
    if (meta) meta.content = c;
    if (k > 0) load(i + 1);
    if (k < 1) load(i);
    pics.forEach(function (p, n) { p.style.opacity = n === i ? 1 : n === i + 1 ? k : 0; });
    $("time").textContent = clock(MIN[i] + (MIN[i + 1] - MIN[i]) * k);
    hour.value = t;
  }
  function say(h) { hour.setAttribute("aria-valuetext", clock(MIN[h])); }
  function look() {
    var h = Math.round(t), d = DO[who][h], w = scene.clientWidth, f = w / PIC[0], z = Math.min(3, Math.max(1.9, 1.05 / f)), pw = lens.offsetWidth, ph = lens.offsetHeight;
    var x = d[0] * f, y = d[1] * f, s = "img/day-" + h + ".webp", edge = scene.getBoundingClientRect().left;
    // the lens sits on the person, but never past the edge of the screen
    var lx = Math.max(8 - edge, Math.min(innerWidth - edge - pw - 8, x - pw / 2)), ly = y - ph * .6;
    if (big.getAttribute("src") !== s) big.src = s;
    big.style.width = w * z + "px";
    big.style.transform = "translate(" + ((pw - 14) / 2 - x * z) + "px," + ((ph - 14) * .6 - y * z) + "px)";
    lens.style.transform = "translate(" + lx + "px," + ly + "px)";
    var line = '<span lang="tr">' + d[2] + '</span><span lang="en">' + d[3] + "</span>";
    if ($("doing").innerHTML !== line) $("doing").innerHTML = line;
    say(h);
    all(".faces button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.who === who); });
  }
  function settle(to) {
    cancelAnimationFrame(run); to = goal = Math.max(0, Math.min(3, to)); say(to);
    var from = t, t0 = 0, len = RED ? 0 : 220 + Math.abs(to - from) * 480;
    lens.classList.add("off");
    (function step(now) {
      if (!t0) t0 = now || performance.now();
      var k = len ? Math.min(1, Math.max(0, (now || t0) - t0) / len) : 1;
      t = from + (to - from) * (1 - Math.pow(1 - k, 2)); paint();
      if (k < 1) run = requestAnimationFrame(step); else { look(); lens.classList.remove("off"); }
    })();
  }
  hour.addEventListener("input", function () { cancelAnimationFrame(run); t = +hour.value; goal = Math.round(t); say(goal); lens.classList.add("off"); paint(); });
  hour.addEventListener("change", function () { settle(Math.round(t)); });
  hour.addEventListener("keydown", function (e) {
    var h = goal, go = { ArrowRight: h + 1, ArrowUp: h + 1, PageUp: h + 1, ArrowLeft: h - 1, ArrowDown: h - 1, PageDown: h - 1, Home: 0, End: 3 }[e.key];
    if (go !== undefined) { e.preventDefault(); settle(go); }
  });
  all(".faces button").forEach(function (b) { b.addEventListener("click", function () { who = b.dataset.who; look(); }); });
  // it opens at the visitor's own part of the day, chosen beside the pictures in index.html
  t = goal = +scene.dataset.h;
  lens.style.transition = "none"; paint(); look(); lens.offsetWidth; lens.style.transition = "";
  addEventListener("resize", look);
  document.addEventListener("langchange", function () { paint(); look(); });
  addEventListener("load", function () { setTimeout(function () { for (var i = 0; i < 4; i++) load(i); }, 1200); });

  /* ---------- menemen ---------- */
  var clip = $("clip"), steps = all("#steps button"), stop = $("stop"), n = 1, held = RED, seen = false, timer = 0;
  function show() {
    var live = seen && !held, s = "img/cook-" + n + (live ? "" : "-still") + ".webp";
    if (clip.getAttribute("src") !== s) clip.src = s;
    clip.alt = steps[n - 1].querySelector('span [lang="' + (en() ? "en" : "tr") + '"]').textContent;
    stop.classList.toggle("held", held);
    steps.forEach(function (b, i) { if (i === n - 1) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
    clearTimeout(timer);
    if (live) { new Image().src = "img/cook-" + (n % steps.length + 1) + ".webp"; timer = setTimeout(function () { n = n % steps.length + 1; show(); }, 6500); }
  }
  steps.forEach(function (b) { b.addEventListener("click", function () { n = +b.dataset.n; show(); }); });
  stop.addEventListener("click", function () { held = !held; show(); });
  document.addEventListener("langchange", show);
  if ("IntersectionObserver" in window) ST.onScreen($("menemen"), function (on) { seen = on; show(); }); else { seen = true; show(); }

  /* ---------- the house going up ---------- */
  var lots = all("#lots img"), texts = all("p", $("stages").content), at = 3;
  function stage() {
    lots.forEach(function (p, i) { p.classList.toggle("on", i === at); });
    $("stage").innerHTML = texts[at].innerHTML;
    [["undo", at === 0], ["redo", at === lots.length - 1]].forEach(function (b) { if (b[1]) $(b[0]).setAttribute("aria-disabled", "true"); else $(b[0]).removeAttribute("aria-disabled"); });
    var night = at === lots.length - 1;
    root.style.setProperty("--lot", night ? "#28336B" : "#BFDDE6");
    root.style.setProperty("--lot-ink", night ? "#fff" : "#2F2540");
  }
  $("undo").addEventListener("click", function () { if (at > 0) { at--; stage(); } });
  $("redo").addEventListener("click", function () { if (at < lots.length - 1) { at++; stage(); } });
  at = 0; stage();

  /* ---------- the town ---------- */
  var pins = all(".pin"), cards = all(".pc"), pane = $("pane"), map = pane.querySelector(".pic img");
  function name() { map.alt = map.dataset[en() ? "en" : "tr"]; }
  name(); document.addEventListener("langchange", name);
  function visit(id) {
    pins.forEach(function (p) { p.setAttribute("aria-pressed", p.dataset.p === id); });
    cards.forEach(function (c) {
      var on = c.dataset.p === id, im = c.querySelector("img"); c.hidden = !on;
      if (on && im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; }
    });
  }
  pins.forEach(function (p) { p.addEventListener("click", function () { visit(p.dataset.p); }); });
  ST.once(pane, function () { if (pane.scrollWidth > pane.clientWidth + 4) pane.scrollLeft = pane.scrollWidth * .52 - pane.clientWidth / 2; }, .05);
})();
