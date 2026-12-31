/* Serkan Tiken: language, header, footer and the few behaviours every page shares */
(function () {
  "use strict";
  var root = document.documentElement;
  // Zeta on televisions in the Play beta: false while Google reviews it, true once it is approved (it was, on 28 December 2026).
  var ZETA_TV_OPEN = true;
  root.setAttribute("data-zeta-tv", ZETA_TV_OPEN ? "open" : "review");
  var R = root.getAttribute("data-root") || "";
  var page = root.getAttribute("data-page") || "home";
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var KEY = "st-lang";
  window.ST = window.ST || {};
  var L = ST.L = function (tr, en) { return '<span lang="tr">' + tr + '</span><span lang="en">' + en + "</span>"; };

  /* ---------- language ---------- */
  function setLang(l) {
    root.setAttribute("data-lang", l);
    root.setAttribute("lang", l);
    document.dispatchEvent(new CustomEvent("langchange", { detail: l }));
  }
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved !== "tr" && saved !== "en") {
    saved = (navigator.language || "tr").toLowerCase().indexOf("tr") === 0 ? "tr" : "en";
  }
  // privacy.html#en opens in English without changing the visitor's own choice
  function fromHash() { var h = location.hash.slice(1); if ((h === "en" || h === "tr") && !document.getElementById(h)) { setLang(h); return true; } }
  if (!fromHash()) setLang(saved);
  addEventListener("hashchange", fromHash);

  /* ---------- header and footer ---------- */
  var PROJECTS = [
    { id: "pocketfarm", name: "PocketFarm", tr: "Çiftlik oyunu", en: "Farming game", privacy: true },
    { id: "pocketmall", name: "PocketMall", tr: "AVM kurma oyunu", en: "Mall building game", privacy: true },
    { id: "yuva", name: "Yuva", tr: "Yaşam oyunu, deneysel", en: "Life game, experimental" },
    { id: "synapse", name: "Synapse", tr: "Telefonla bilgisayar arasında köprü", en: "A bridge between phone and computer", privacy: true },
    { id: "zeta", name: "Zeta", tr: "Canlı karolu arayüz paketi", en: "Interface suite with live tiles", privacy: true },
    { id: "runehold", name: "Runehold", tr: "Aksiyon RPG", en: "Action RPG", privacy: true }
  ];
  window.ST_PROJECTS = PROJECTS;
  var url = function (p, f) { return R + "projeler/" + p.id + "/" + (f || "index.html"); };

  var top = document.createElement("header");
  top.className = "top";
  top.innerHTML =
    '<a class="skip" href="#icerik">' + L("İçeriğe geç", "Skip to content") + "</a>" +
    '<a class="me" href="' + R + 'index.html">Serkan Tiken</a>' +
    '<nav aria-label="' + (saved === "tr" ? "Projeler" : "Projects") + '">' + PROJECTS.map(function (p) {
      return '<a href="' + url(p) + '"' + (page === p.id ? ' aria-current="page"' : "") + ">" + p.name + "</a>";
    }).join("") + "</nav>" +
    '<button class="lang" type="button"><span lang="tr">English</span><span lang="en">Türkçe</span></button>';
  document.body.prepend(top);
  var main = document.querySelector("main") || top.nextElementSibling;
  if (main && !document.getElementById("icerik")) { if (!main.id) main.id = "icerik"; else top.querySelector(".skip").href = "#" + main.id; main.setAttribute("tabindex", "-1"); }

  var foot = document.createElement("footer");
  foot.className = "foot";
  foot.innerHTML =
    '<div class="wrap">' +
      '<ul class="foot-list">' + PROJECTS.map(function (p) {
        return "<li><a class=\"nm\" href=\"" + url(p) + '">' + p.name + "</a><p>" + L(p.tr, p.en) + "</p>" +
          (p.privacy ? '<a href="' + url(p, "privacy.html") + '">' + L("Gizlilik politikası", "Privacy policy") + "</a>" : "") + "</li>";
      }).join("") + "</ul>" +
      '<p class="foot-end"><span>© 2026 Serkan Tiken</span><a href="https://github.com/serkantkn">GitHub</a></p>' +
    "</div>";
  document.body.appendChild(foot);

  top.querySelector(".lang").addEventListener("click", function () {
    var next = root.getAttribute("data-lang") === "tr" ? "en" : "tr";
    setLang(next);
    try { localStorage.setItem(KEY, next); } catch (e) {}
  });

  /* ---------- pause what isn't on screen ---------- */
  // ST.onScreen(el, fn): fn(true|false) when el enters or leaves the viewport (or the tab is hidden)
  ST.onScreen = function (el, fn) {
    if (!el) return;
    var vis = true;
    function tell() { fn(vis && !document.hidden); }
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { vis = es[es.length - 1].isIntersecting; tell(); }, { rootMargin: "100px" }).observe(el);
    document.addEventListener("visibilitychange", tell);
  };
  document.querySelectorAll("[data-pause]").forEach(function (a) { ST.onScreen(a, function (on) { a.classList.toggle("paused", !on); }); });
  // ST.once(el, fn): fn() the first time el is properly in view
  ST.once = function (el, fn, share) {
    if (!el) return;
    if (!("IntersectionObserver" in window)) { fn(); return; }
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fn(); } }, { threshold: share || .25 });
    io.observe(el);
  };

  /* ---------- plot edges ----------
     <i class="edge" data-seed="3"></i> first in a .plot: the plot slides under the one above it, whose ground
     ends along the tiles of the 2:1 grid and shows its earth where it is cut.
     data-tile, data-depth, data-steps shape it; --cut-l and --cut-r colour the two cut faces. */
  var NS = "http://www.w3.org/2000/svg";
  document.querySelectorAll(".edge").forEach(function (el) {
    var small = innerWidth < 760, seed = +(el.dataset.seed || 1) * 7919, W = 2700;
    var T = +(el.dataset.tile || 34) * (small ? .62 : 1), H = +(el.dataset.depth || 22) * (small ? .7 : 1), max = +(el.dataset.steps || 4);
    function rnd() { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }
    var x = -T * 2, lv = Math.round(rnd() * max), dir = 1, pts = [[x, lv]];
    while (x < W) {
      var room = dir > 0 ? max - lv : lv, n = Math.min(room, 1 + Math.floor(rnd() * rnd() * 5));
      if (n > 0) { x += n * T; lv += dir * n; pts.push([x, lv]); }
      dir = -dir;
    }
    var P = pts.map(function (p) { return [p[0], p[1] * T / 2]; }), line = "", l = "", r = "", sh = "";
    P.forEach(function (p, i) {
      line += (i ? "L" : "M") + p[0] + " " + p[1];
      if (!i) return;
      var a = P[i - 1], d = "M" + a[0] + " " + a[1] + "L" + p[0] + " " + p[1] + "v" + H + "L" + a[0] + " " + (a[1] + H) + "z";
      if (p[1] > a[1]) l += d; else r += d;
      sh += "M" + a[0] + " " + (a[1] + H) + "L" + p[0] + " " + (p[1] + H) + "l26 13L" + (a[0] + 26) + " " + (a[1] + H + 13) + "z";
    });
    var s = document.createElementNS(NS, "svg"), h = Math.ceil(max * T / 2 + H + 16);
    s.setAttribute("width", W); s.setAttribute("height", h); s.setAttribute("aria-hidden", "true");
    s.innerHTML = '<path class="e-g" d="' + line + "V" + h + "H" + -T * 2 + 'z"/><path class="e-sh" d="' + sh + '"/><path class="e-l" d="' + l + '"/><path class="e-r" d="' + r + '"/>';
    el.style.height = h + "px";
    el.parentElement.style.setProperty("--eh", h + "px");
    el.appendChild(s);
  });

  /* ---------- pictures open large ---------- */
  var gal = document.querySelectorAll(".gallery img, [data-zoom]");
  if (gal.length && window.HTMLDialogElement) {
    var lb = document.createElement("dialog"), back = null;
    lb.className = "lb";
    lb.innerHTML = '<button type="button">' + L("Kapat", "Close") + '</button><img alt="">';
    document.body.appendChild(lb);
    var big = lb.querySelector("img");
    lb.addEventListener("click", function (e) { if (e.target !== big) lb.close(); });
    lb.addEventListener("close", function () { if (back) back.focus({ preventScroll: true }); });
    gal.forEach(function (img) {
      img.tabIndex = 0; img.setAttribute("role", "button");
      function open() { back = img; big.src = img.currentSrc || img.src; big.alt = img.alt; lb.showModal(); }
      img.addEventListener("click", open);
      img.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });
  }

  /* ---------- latest GitHub release ----------
     The newest release that really carries the file the box offers: a store-only release has no files, and its number
     must not end up on an older download. Without [data-asset] the newest release counts. Kept for an hour per tab; boxes asking at the same time share one request. */
  var asked = {};
  function releases(repo) { return asked[repo] || (asked[repo] = fetchReleases(repo)); }
  function fetchReleases(repo) {
    var key = "st-rel-" + repo, old = null;
    try { old = JSON.parse(sessionStorage.getItem(key)); } catch (e) {}
    if (old && Date.now() - old.at < 36e5) return Promise.resolve(old.list);
    return fetch("https://api.github.com/repos/" + repo + "/releases?per_page=10", { headers: { Accept: "application/vnd.github+json" } })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (list) {
        list = list.filter(function (x) { return !x.draft; }).map(function (x) {
          return { name: (x.name || x.tag_name).replace(/^v/, ""), assets: (x.assets || []).map(function (a) { return { name: a.name, size: a.size, url: a.browser_download_url }; }) };
        });
        try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), list: list })); } catch (e) {}
        return list;
      });
  }
  document.querySelectorAll("[data-release]").forEach(function (box) {
    releases(box.getAttribute("data-release")).then(function (list) {
      var links = Array.prototype.slice.call(box.querySelectorAll("[data-asset]"));
      function file(rel, a) { var suf = a.getAttribute("data-asset"); return rel.assets.find(function (x) { return x.name.slice(-suf.length) === suf; }); }
      var rel = links.length ? list.find(function (r) { return links.some(function (a) { return file(r, a); }); }) : list[0];
      if (!rel) return;
      links.forEach(function (a) {
        var f = file(rel, a), sz = a.querySelector(".size");
        if (!f) return;
        a.href = f.url;
        if (sz) sz.textContent = Math.round(f.size / 1048576) + " MB";
      });
      box.querySelectorAll("[data-version]").forEach(function (v) { v.textContent = rel.name; });
    }).catch(function () {});
  });
})();
