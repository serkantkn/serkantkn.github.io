/* Zeta: the accent that floods the page, the live start screen with its three layouts, the hub wall and the devices.
   One transition runs through all of it, Zeta's own: the turnstile. */
(function () {
  "use strict";
  var root = document.documentElement, OS_STILL = matchMedia("(prefers-reduced-motion: reduce)").matches, moving = !OS_STILL;
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  var tr = function () { return root.dataset.lang !== "en"; };
  var lively = function () { return moving && !root.classList.contains("paper-mode"); };
  // every(ms, el, fn): fn keeps running while el is on screen and the page may move
  function every(ms, el, fn) { var on = false; ST.onScreen(el, function (v) { on = v; }); setInterval(function () { if (on && lively()) fn(); }, ms); }

  // alt texts and labels follow the language
  all("[data-en]").forEach(function (e) { e.dataset.tr = e.getAttribute("alt") || e.getAttribute("aria-label") || ""; });
  function words() { all("[data-en]").forEach(function (e) { e.setAttribute(e.tagName === "IMG" ? "alt" : "aria-label", tr() ? e.dataset.tr : e.dataset.en); }); }
  words(); document.addEventListener("langchange", words);

  /* ---------- the accent ---------- */
  var COLORS = [["mavi", "blue", "#2194f0"], ["camgöbeği", "cyan", "#00bad2"], ["kobalt", "cobalt", "#004fec"], ["yeşil", "green", "#4bad4f"], ["lime", "lime", "#cbda38"], ["sarı", "yellow", "#fce83a"], ["kehribar", "amber", "#eda10a"],
    ["turuncu", "orange", "#fc6c00"], ["kırmızı", "red", "#e23834"], ["kızıl", "crimson", "#da143b"], ["kahverengi", "brown", "#81592c"], ["magenta", "magenta", "#d61b5f"], ["pembe", "pink", "#e61e8e"], ["mor", "purple", "#9a27ae"]];
  var KEY = "zeta-accent-v2", hero = document.querySelector(".hero"), sw = $("swatches"), cur = "#004fec";
  try { cur = localStorage.getItem(KEY) || cur; } catch (e) {}
  if (!/^#[0-9a-f]{6}$/i.test(cur)) cur = "#004fec";

  function lin(h) { return [1, 3, 5].map(function (i) { var c = parseInt(h.substr(i, 2), 16) / 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }); }
  function lum(l) { return .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; }
  // the same hue, dark enough for white text at this contrast; left alone if it already is
  function tone(hex, contrast) {
    var l = lin(hex), y = lum(l), goal = 1.05 / contrast - .05, k = y > goal ? goal / y : 1;
    return "#" + l.map(function (v) { v *= k; v = v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055; return ("0" + Math.round(v * 255).toString(16)).slice(-2); }).join("");
  }
  function tones(c) {
    var bright = 1.05 / (lum(lin(c)) + .05) < 3; // yellow, lime, amber… keep their light, and carry dark ink
    return { "--c": c, "--zt": bright ? c : tone(c, 4.6), "--zi": bright ? tone(c, 15) : "#fff", "--zg": tone(c, bright ? 5.4 : 8.6), "--zd": tone(c, bright ? 9 : 13.5), "--za": tone(c, 4.7) };
  }
  function paint(c) {
    cur = c; var t = tones(c);
    for (var k in t) root.style.setProperty(k, t[k]);
    document.querySelector('meta[name="theme-color"]').content = root.classList.contains("paper-mode") ? "#fbfbf9" : t["--zg"];
    all("button", sw).forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.c === c ? "true" : "false"); });
  }
  // the new ground spreads as a square from the swatch that was touched
  function flood(c, from) {
    if (c === cur) return;
    try { localStorage.setItem(KEY, c); } catch (e) {}
    if (!lively() || !from) { paint(c); return; }
    var old = getComputedStyle(root).getPropertyValue("--zg"), h = hero.getBoundingClientRect(), r = from.getBoundingClientRect(), i = document.createElement("i");
    var x = r.left + r.width / 2 - h.left, y = r.top + r.height / 2 - h.top, far = Math.max(x, h.width - x, y, h.height - y) / 40 + .1;
    all(".flood", hero).forEach(function (f) { f.remove(); });
    hero.style.setProperty("--g", old); paint(c);
    i.className = "flood"; i.style.cssText = "left:" + x + "px;top:" + y + "px;background:var(--zg)"; hero.appendChild(i);
    i.animate([{ transform: "scale(0)" }, { transform: "scale(" + far + ")" }], { duration: 520, easing: "cubic-bezier(.3,.6,.2,1)" }).onfinish = function () { if (!i.isConnected) return; hero.style.removeProperty("--g"); i.remove(); };
    i.style.transform = "scale(" + far + ")";
  }
  COLORS.forEach(function (x) {
    var b = document.createElement("button"); b.type = "button"; b.dataset.c = x[2]; b.dataset.tilt = ""; b.style.setProperty("--s", x[2]);
    var name = function () { b.title = tr() ? x[0] : x[1]; b.setAttribute("aria-label", b.title); }; name(); document.addEventListener("langchange", name);
    b.addEventListener("click", function () { flood(x[2], b); });
    sw.appendChild(b);
  });
  var own = document.createElement("label"); own.className = "own"; own.dataset.tilt = ""; own.innerHTML = ST.L("özel renk", "custom colour") + '<input type="color">';
  own.firstElementChild.nextElementSibling.nextElementSibling.addEventListener("change", function () { flood(this.value, own); });
  sw.appendChild(own); own.querySelector("input").value = cur;
  paint(cur);

  /* ---------- the turnstile ----------
     Everything on a screen swings round that screen's left edge, one after another. way: 1 in, -1 out; last leaves last. */
  function turnstile(els, way, last) {
    els = els.filter(function (e) { return e.offsetWidth; });
    if (!lively() || !els.length || !els[0].animate) return Promise.resolve();
    var step = way > 0 ? Math.min(34, 420 / els.length) : Math.min(22, 260 / els.length), dur = way > 0 ? 520 : 260;
    return Promise.all(els.map(function (e, i) {
      var away = { transform: "rotateY(" + (way > 0 ? -86 : 78) + "deg)", opacity: 0 }, here = { transform: "rotateY(0deg)", opacity: 1 };
      e.style.transformOrigin = -e.offsetLeft + "px 50%";
      return e.animate(way > 0 ? [away, { opacity: 1, offset: .25 }, here] : [here, { opacity: 1, offset: .8 }, away], { duration: dur, delay: (e === last ? els.length + 4 : i) * step, easing: way > 0 ? "cubic-bezier(.1,.9,.2,1)" : "cubic-bezier(.6,0,.9,.5)", fill: way > 0 ? "backwards" : "both" }).finished
        .then(function (a) { if (way > 0) e.style.transformOrigin = ""; return a; }, function () {});
    }));
  }
  function settle(els) { els.forEach(function (e) { e.getAnimations && e.getAnimations().forEach(function (a) { if (a.effect && a.effect.getComputedTiming().fill === "both") a.cancel(); }); e.style.transformOrigin = ""; }); }

  /* ---------- pressing: a tile tilts towards the finger ---------- */
  document.addEventListener("pointerdown", function (e) {
    var t = e.target.closest && e.target.closest("[data-tilt]"); if (!t || !lively()) return;
    var r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5, m = r.width > 260 ? 12 : 20;
    t.style.transform = "perspective(800px) rotateX(" + (-y * m).toFixed(1) + "deg) rotateY(" + (x * m).toFixed(1) + "deg) scale(.965)";
    function up() { t.style.transform = ""; removeEventListener("pointerup", up); removeEventListener("pointercancel", up); }
    addEventListener("pointerup", up); addEventListener("pointercancel", up);
  });

  /* ---------- live tiles ---------- */
  var starts = $("starts"), tiles = $("tiles"), aura = $("aura"), zlist = $("zlist"), qstrip = $("qstrip"), ptiles = $("ptiles"), hubpage = $("hubpage");
  // Paper's board is Mozaik's, drawn on paper: the fronts only. Its second page holds hubs from the wall below.
  all(".tile", tiles).forEach(function (t) { ptiles.appendChild(plain(t.cloneNode(true))); });
  ["books", "maps", "news", "social", "settings"].forEach(function (id, i) {
    var src = document.querySelector('.ht[data-hub="' + id + '"] .fr'), d = document.createElement("div"), pos = [[0, 0], [1, 0], [0, 1], [2, 1], [3, 1]][i];
    d.className = "tile p2" + (i === 1 || i === 2 ? " wide" : ""); d.style.cssText = "--x:" + pos[0] + ";--y:" + pos[1];
    d.innerHTML = '<span class="face front"><span class="gc">' + src.querySelector("svg").outerHTML + '</span><span class="label">' + src.querySelector("b").innerHTML + "</span></span>"; ptiles.appendChild(d);
  });
  function plain(c) { all(".bk", c).forEach(function (b) { b.remove(); }); var d = document.createElement("div"); d.className = c.className.replace(" live", ""); d.style.cssText = c.style.cssText; d.innerHTML = c.innerHTML; return d; }
  ptiles.dataset.page = 1;

  function clock() {
    var d = new Date(), l = tr() ? "tr-TR" : "en-US", f = function (o) { return d.toLocaleDateString(l, o); }, low = function (s) { return s.toLocaleLowerCase(l); };
    var set = function (s, v) { all(s).forEach(function (e) { if (e.textContent !== v) e.textContent = v; }); };
    set("[data-clock]", hm(d)); set("[data-date]", low(f({ weekday: "short" }) + ", " + d.getDate() + " " + f({ month: "short" })).replace(/\./g, ""));
    set("[data-wday]", low(f({ weekday: "long" }))); set("[data-day]", String(d.getDate()));
    $("zdate").textContent = low(f({ weekday: "long" }) + ", " + (tr() ? d.getDate() + " " + f({ month: "long" }) : f({ month: "long" }) + " " + d.getDate()));
    var z = $("zclock"), now = hm(d); if (z.textContent === now) return;
    if (!lively() || starts.dataset.view !== "aura") { z.textContent = now; return; }
    z.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(-50%)", opacity: 0 }], 400).onfinish = function () { z.textContent = now; z.animate([{ transform: "translateY(50%)", opacity: 0 }, { transform: "none", opacity: 1 }], 400); };
  }
  function hm(d) { return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
  clock(); setInterval(clock, 5000); document.addEventListener("langchange", clock);

  // faces slide in turn; the photo tile moves on a picture; now and then a message comes in
  var live = all(".live", tiles), pics = all(".pics img", tiles), at = 0, pic = 0, beat = 0, inbox = 13, texts = all('.zrow[data-hub="messages"] .zl', aura).map(function (l) { return JSON.parse(l.dataset.lines); })[0];
  every(1500, starts, function () {
    if (starts.dataset.view !== "mozaik") return;
    live[at = (at + 5) % live.length].classList.toggle("flip"); beat++;
    if (beat % 4 === 0) { var a = pics[pic], b = pics[pic = (pic + 1) % pics.length]; all(".gone", tiles).forEach(function (p) { p.style.transition = "none"; p.classList.remove("gone"); void p.offsetWidth; p.style.transition = ""; }); pics.forEach(function (p) { if (p !== a) p.classList.remove("on"); }); a.classList.remove("on"); a.classList.add("gone"); b.classList.remove("gone"); b.classList.add("on"); }
    if (beat % 9 === 0) arrive();
  });
  if (pics[0]) pics[0].classList.add("on");
  function arrive() {
    var t = tiles.querySelector('[data-hub="messages"]'), c = t.querySelector(".count"), m = texts[inbox % texts.length], k = m.tr.indexOf(": "), k2 = m.en.indexOf(": ");
    inbox++; t.classList.remove("flip");
    t.querySelector(".msg").innerHTML = "<b>" + m.tr.slice(0, k) + "</b><span>" + ST.L(m.tr.slice(k + 2), m.en.slice(k2 + 2)) + "</span>";
    c.hidden = false; c.animate([{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-60%)", opacity: 0 }], 160).onfinish = function () { c.textContent = inbox; c.animate([{ transform: "translateY(60%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "ease-out" }); };
  }

  /* ---------- the three layouts, and the hub behind each tile ---------- */
  var home = "mozaik", busy = false, came = null;
  function parts(v) {
    if (v === "mozaik") return all(".tile", tiles);
    if (v === "aura") return all(".strip .zi", aura).concat(all(".zlist .zi", aura).filter(function (e) { return e.offsetTop < zlist.scrollTop + zlist.clientHeight; }));
    if (v === "hub") return [$("hubback"), $("hubname")].concat(all(".hublist.on li", hubpage));
    return [];
  }
  function go(v, last, ready) {
    var from = starts.dataset.view; if (busy || from === v) return;
    busy = true;
    if (from === "aura") quick(false);
    var out = parts(from);
    if (v !== "paper" && from !== "paper" && v !== "hub" && from !== "hub") out = out.concat(all(".word i"));
    return turnstile(out, -1, last).then(function () {
      if (v === "paper" || from === "paper") sheet(v === "paper");
      starts.dataset.view = v; settle(out); if (ready) ready(); if (v === "aura") zlist.scrollTop = 0;
      var next = parts(v); if (from !== "hub" && v !== "hub") next = next.concat(all(".word i"));
      busy = false;
      return turnstile(next, 1);
    });
  }
  // onto paper and back, with e-ink's one short flash
  function sheet(on) {
    if (moving) { var f = document.createElement("div"); f.className = "eink"; document.body.appendChild(f); setTimeout(function () { f.remove(); }, 110); }
    root.classList.toggle("paper-mode", on); paint(cur); freeze();
  }
  var tabs = all(".layouts button");
  function layout(v) {
    if (busy) return;
    if (v === "aura") quick(false); // its name also puts quickplay away
    home = v; tabs.forEach(function (b) { var on = b.dataset.view === v; b.setAttribute("aria-pressed", on); });
    return go(v);
  }
  tabs.forEach(function (b) { b.addEventListener("click", function () { layout(b.dataset.view); }); });
  $("topaper").addEventListener("click", function () { var y = this.getBoundingClientRect().top, b = this; Promise.resolve(layout(root.classList.contains("paper-mode") ? "mozaik" : "paper")).then(function () { scrollBy({ top: b.getBoundingClientRect().top - y, behavior: "instant" }); }); });
  function openHub(id, el) {
    if (busy) return; came = el; var keep = document.activeElement === el;
    go("hub", el, function () {
      $("hubname").innerHTML = (el.querySelector(".zt") || document.querySelector('.zrow[data-hub="' + id + '"] .zt') || el.querySelector(".label")).innerHTML;
      if (id === "weather") $("hubname").innerHTML = ST.L("hava durumu", "weather");
      all(".hublist", hubpage).forEach(function (l) { l.classList.toggle("on", l.dataset.for === id); });
      fit();
      if (id === "messages" || id === "phone" || id === "email") all('[data-hub="' + id + '"] .count, [data-hub="' + id + '"] .zc', starts).forEach(function (c) { c.hidden = true; }); // read, so the number goes
      if (keep) $("hubback").focus({ preventScroll: true });
    });
  }
  // a long name is set smaller, so that all of it stands on the screen
  function fit() {
    var n = $("hubname"); n.style.fontSize = ""; var k = n.clientWidth / n.scrollWidth;
    if (k < 1) n.style.fontSize = (parseFloat(getComputedStyle(n).fontSize) * Math.max(.5, k * .97)).toFixed(1) + "px";
  }
  addEventListener("resize", fit); document.addEventListener("langchange", fit);
  tiles.addEventListener("click", function (e) { var t = e.target.closest(".tile"); if (t) openHub(t.dataset.hub, t); });
  $("hubback").addEventListener("click", function () { go(home, null, function () { if (came) came.focus({ preventScroll: true }); }); });
  hubpage.addEventListener("keydown", function (e) { if (e.key === "Escape") $("hubback").click(); });
  aura.addEventListener("click", function (e) { if (aura.classList.contains("qopen")) return; var r = e.target.closest(".zrow"); if (r) openHub(r.dataset.hub, r); });

  // quickplay: the strip widens and the list steps aside; touching the list brings it back
  function quick(on) {
    if (aura.classList.contains("qopen") === on) return;
    aura.classList.toggle("qopen", on); qstrip.setAttribute("aria-expanded", on);
    if (on) { $("qp").firstElementChild.scrollTop = 0; turnstile(all(".qe", aura), 1); }
  }
  qstrip.addEventListener("click", function (e) { e.stopPropagation(); if (!busy) quick(true); });
  zlist.addEventListener("click", function (e) { if (aura.classList.contains("qopen")) { e.stopPropagation(); quick(false); } }, true);
  aura.addEventListener("keydown", function (e) { if (e.key === "Escape" && aura.classList.contains("qopen")) { quick(false); qstrip.focus(); } });
  // notification lines turn over: the old words leave upwards, the new ones come from below
  var lines = all(".zl", aura).filter(function (l) { return JSON.parse(l.dataset.lines).length > 1; }), ln = 0;
  every(3500, starts, function () {
    if (starts.dataset.view !== "aura") return;
    var l = lines[ln++ % lines.length], d = JSON.parse(l.dataset.lines), i = l.dataset.at = ((+l.dataset.at || 0) + 1) % d.length, s = l.firstElementChild;
    s.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(-100%)", opacity: 0 }], 300).onfinish = function () { s.innerHTML = ST.L(d[i].tr, d[i].en); s.animate([{ transform: "translateY(100%)", opacity: 0 }, { transform: "none", opacity: 1 }], 300); };
  });
  // Paper turns its pages
  all(".ppager button").forEach(function (b) { b.addEventListener("click", function () {
    var n = ptiles.dataset.page = ptiles.dataset.page === "1" ? 2 : 1; $("ppage").textContent = n + " / 2";
    if (moving) { ptiles.style.visibility = "hidden"; ptiles.parentElement.style.background = "#1b1b1a"; setTimeout(function () { ptiles.style.visibility = ""; ptiles.parentElement.style.background = ""; }, 110); }
  }); });

  /* ---------- hubs that scroll sideways: the title travels slower than the columns ---------- */
  all("[data-pan]").forEach(function (pan) {
    // on a phone the opening text stands above, and the row begins with a picture
    var text = pan.firstElementChild, thin = matchMedia("(max-width: 700px)");
    function place() {
      if (thin.matches) pan.before(text);
      else if (text.parentNode !== pan) { pan.prepend(text); pan.scrollLeft = 0; }
    }
    place(); thin.addEventListener("change", place);
    var sec = pan.parentElement, title = sec.querySelector(".run"), ui = sec.querySelector(".pan-ui"), bar = ui.querySelector("i"), btn = all("button", ui), tick = 0;
    function draw() {
      tick = 0; var max = pan.scrollWidth - pan.clientWidth, k = max > 0 ? pan.scrollLeft / max : 0, share = pan.clientWidth / pan.scrollWidth, over = Math.max(0, title.offsetWidth + title.offsetLeft * 2 - innerWidth);
      title.style.transform = "translate3d(" + (-over * k).toFixed(1) + "px,0,0)";
      bar.style.transform = "translateX(" + (k * (1 - share) * 100).toFixed(2) + "%) scaleX(" + share.toFixed(3) + ")";
      btn[0].setAttribute("aria-disabled", k < .005); btn[1].setAttribute("aria-disabled", k > .995); // not disabled: that would drop the keyboard focus
    }
    function ask() { if (!tick) tick = requestAnimationFrame(draw); }
    pan.addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); document.addEventListener("langchange", ask); draw();
    if (document.fonts) document.fonts.ready.then(ask);
    btn.forEach(function (b) { b.addEventListener("click", function () { pan.scrollBy({ left: +b.dataset.go * pan.clientWidth * .7, behavior: lively() ? "smooth" : "auto" }); }); });
  });

  /* ---------- the hub wall ---------- */
  var wall = $("wall"), hts = all("button.ht[data-hub]", wall), held = {}, turned = $("turnall");
  hts.forEach(function (h, i) { h.addEventListener("click", function () { held[i] = h.classList.toggle("on"); h.setAttribute("aria-pressed", held[i]); }); });
  every(1900, wall, function () { // a tile shows its back for a while by itself
    if (turned.classList.contains("turned") || wall.matches(":focus-within")) return;
    var free = hts.filter(function (h, i) { return !held[i] && !h.classList.contains("on"); }), h = free[Math.floor(Math.random() * free.length)]; if (!h) return;
    h.classList.add("on"); setTimeout(function () { if (!held[hts.indexOf(h)]) h.classList.remove("on"); }, 5200);
  });
  turned.addEventListener("click", function () {
    var on = turned.classList.toggle("turned"); held = {}; // its words change, so it is not a pressed state as well
    hts.forEach(function (h, i) { held[i] = on; h.setAttribute("aria-pressed", on); setTimeout(function () { h.classList.toggle("on", on); }, lively() ? i * 45 : 0); });
  });

  // five open hubs in depth, the middle one facing you
  var deck = $("deck"), cards = all(".card", deck), names = all("#decknames button"), mid = 2;
  function face(n) {
    mid = Math.max(0, Math.min(cards.length - 1, n));
    cards.forEach(function (c, i) {
      var o = i - mid, s = Math.sign(o); // the whole fan leans the other way, so its ends stay where they are
      c.style.transform = "translateX(calc(var(--w) * (" + (o * .4 + s * .34).toFixed(2) + " + var(--lean) * " + (mid - 2) + ")))" + (o ? " translateZ(-150px) rotateY(" + -s * 58 + "deg)" : "");
      c.style.zIndex = 9 - Math.abs(o); names[i].toggleAttribute("aria-current", !o); if (!o) names[i].setAttribute("aria-current", "true");
    });
  }
  names.forEach(function (b, i) { b.addEventListener("click", function () { face(i); }); });
  function pick(e) { var c = e.target.closest(".card"), i = cards.indexOf(c); if (i < 0 || i === mid && !swiped) return; if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); e.stopPropagation(); if (!swiped) face(i); swiped = false; }
  var sx = null, swiped = false;
  deck.addEventListener("click", pick, true); deck.addEventListener("keydown", pick, true);
  deck.addEventListener("pointerdown", function (e) { sx = e.clientX; swiped = false; });
  deck.addEventListener("dragstart", function (e) { e.preventDefault(); });
  addEventListener("pointerup", function (e) { if (sx === null) return; var d = e.clientX - sx; sx = null; if (Math.abs(d) > 36) { swiped = true; face(mid + (d < 0 ? 1 : -1)); setTimeout(function () { swiped = false; }, 60); } });
  addEventListener("pointercancel", function () { sx = null; });

  /* ---------- the route through the maps section ---------- */
  var ms = $("haritalar"), poly = ms.querySelector("polyline"), dot = ms.querySelector(".me-dot"), ride = null;
  function route() {
    var o = ms.querySelector(".route").getBoundingClientRect(), P = [];
    var add = function (x, y) { P.push([Math.round(x), Math.round(y)]); };
    var slope = function (x, y) { // go down first, then along the 2:1 of the grid
      var l = P[P.length - 1], dx = x - l[0]; if (dx) add(l[0], y - Math.abs(dx) / 2); add(x, y);
    };
    all(".pin", ms).forEach(function (p, i) { var r = p.getBoundingClientRect(), x = r.left + r.width / 2 - o.left, y = r.top + r.height / 2 - o.top; if (!i) add(x, y); else slope(x, y); });
    if (innerWidth > 1080) { // past the last stop, round its text and away under the phones
      var l = P[0], q = ms.querySelector(".stop:last-child").getBoundingClientRect(), low = q.bottom - o.top + 26, d = (q.right - o.left - l[0]) / 4;
      d = Math.max(20, Math.min(d, o.height - (parseFloat(getComputedStyle(ms.nextElementSibling).getPropertyValue("--eh")) || 0) - 30 - low)); // never under the next ground
      add(l[0], low); add(l[0] + 2 * d, low + d); add(o.width + 60, low + d - (o.width + 60 - l[0] - 2 * d) / 2);
    }
    poly.setAttribute("points", P.join(" "));
    if (ride) ride.cancel(); dot.style.opacity = 1; dot.style.transform = "translate(" + P[0][0] + "px," + P[0][1] + "px)";
    if (!lively()) return;
    var L = [0]; P.forEach(function (p, i) { if (i) L.push(L[i - 1] + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1])); });
    ride = dot.animate(P.map(function (p, i) { return { transform: "translate(" + p[0] + "px," + p[1] + "px)", offset: L[i] / L[L.length - 1] }; }), { duration: L[L.length - 1] * 9, iterations: Infinity });
    if (!msOn) ride.pause();
  }
  // the streets run right up to the cut edge of the ground above
  var line = ms.querySelector(".e-g"), str = ms.querySelector(".streets");
  if (line) { str.style.clipPath = 'path("' + line.getAttribute("d").replace(/V\d+/, "V9000") + '")'; ms.querySelector(".edge").classList.add("over"); }
  var msOn = false, rt = 0;
  ST.onScreen(ms, function (v) { msOn = v; if (ride) v ? ride.play() : ride.pause(); });
  if ("ResizeObserver" in window) new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(route, 80); }).observe(ms.querySelector(".in"));
  route();

  /* ---------- tablet and TV turn through their layouts; a name goes straight to one ---------- */
  all("[data-show]").forEach(function (dev) {
    var sl = all(".slide", dev), bt = all(".picks button", dev), i = 0, hold = 0;
    function to(n) {
      if (n === i) return; var o = sl[i];
      sl.forEach(function (s) { s.classList.remove("out"); }); o.classList.remove("on"); o.classList.add("out"); bt[i].removeAttribute("aria-current");
      setTimeout(function () { o.style.transition = "none"; o.classList.remove("out"); void o.offsetWidth; o.style.transition = ""; }, 820);
      i = n; sl[i].classList.add("on"); bt[i].setAttribute("aria-current", "true");
    }
    bt.forEach(function (b, n) { b.addEventListener("click", function () { hold = 3; to(n); }); });
    setTimeout(function () { every(4500, dev.querySelector(".slides"), function () { if (hold) hold--; else if (!dev.querySelector(".slides").matches(":focus-within")) to((i + 1) % sl.length); }); }, +dev.dataset.delay || 0);
  });

  /* ---------- the lock screen: flick it up ---------- */
  var lock = $("lock"), cover = lock.querySelector(".cover"), flick = $("flick"), ly = null, dy = 0, moved = false, drag = false;
  function lift(up) { lock.classList.toggle("up", up); }
  flick.addEventListener("click", function () { lift(!lock.classList.contains("up")); });
  // the mouse can take the cover anywhere, a finger only by its lower third (.grip): elsewhere a swipe scrolls the page, and a tap lifts
  lock.addEventListener("pointerdown", function (e) { ly = e.clientY; dy = 0; moved = false; drag = !lock.classList.contains("up") && (e.pointerType === "mouse" || e.target.className === "grip"); if (drag) { lock.classList.add("held"); lock.setPointerCapture(e.pointerId); } });
  lock.addEventListener("pointermove", function (e) { if (ly === null) return; if (Math.abs(e.clientY - ly) > 6) moved = true; if (!drag) return; dy = Math.min(0, e.clientY - ly); cover.style.transform = "translateY(" + dy + "px)"; });
  function letGo() { ly = null; lock.classList.remove("held"); void cover.offsetWidth; cover.style.transform = ""; }
  lock.addEventListener("pointerup", function (e) {
    if (ly === null) return; var d = e.clientY - ly, up = lock.classList.contains("up"); letGo();
    if (!moved) lift(!up); else if (drag && d < -60) lift(true); else if (up && e.pointerType === "mouse" && d > 60) lift(false);
  });
  lock.addEventListener("pointercancel", letGo);
  lock.addEventListener("dragstart", function (e) { e.preventDefault(); }); // the picture itself is not to be dragged off

  /* ---------- the motion switch, reduced motion and Paper all hold the page still, recordings too ---------- */
  var sws = $("motion"), gifs = all('img[src$=".gif"]');
  function freeze() {
    var stop = !lively();
    gifs.forEach(function (g) {
      if (stop && !g._still) {
        var c = g._still = document.createElement("canvas"); c.className = "frozen"; c.width = g.getAttribute("width"); c.height = g.getAttribute("height");
        c.setAttribute("role", "img"); c.dataset.tr = g.dataset.tr; c.dataset.en = g.dataset.en; g.after(c);
        var draw = function () { c.getContext("2d").drawImage(g, 0, 0, c.width, c.height); c._drawn = true; swap(g); };
        if (g.complete && g.naturalWidth) draw(); else g.addEventListener("load", draw, { once: true });
      }
      swap(g);
    });
    words();
  }
  // the recording steps out only once its still has been drawn: a hidden lazy image would never load
  function swap(g) { var hold = !lively() && g._still && g._still._drawn; if (g._still) g._still.hidden = !hold; g.hidden = !!hold; }
  function motion(on) { moving = on; sws.setAttribute("aria-checked", on); root.classList.toggle("still-mode", !on); freeze(); route(); if (!on) all(".flip", tiles).forEach(function (t) { t.classList.remove("flip"); }); }
  sws.addEventListener("click", function () { motion(!moving); });
  if (OS_STILL) motion(false);

  /* ---------- the start screen swings in ---------- */
  turnstile(all(".word i").concat(parts("mozaik")), 1);
})();
