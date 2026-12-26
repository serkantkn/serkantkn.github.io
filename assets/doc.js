/* Document pages: beta, privacy, account deletion, developers. Loaded after site.js (and iso.js where there is a scene);
   each part runs only where its elements are. The beta forms and their settings live in their own pages. */
(function () {
  "use strict";
  var root = document.documentElement, main = document.querySelector("main"), L = ST.L;
  var all = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };

  /* ---------- Zeta: the ground is the accent the visitor picked on the Zeta page, darkened until white text reads on it ---------- */
  if (root.classList.contains("k-zeta")) (function () {
    var c = "", m, v;
    try { c = localStorage.getItem("zeta-accent-v2") || ""; } catch (e) {}
    m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c);
    if (!m) return;
    v = [1, 2, 3].map(function (i) { return parseInt(m[i], 16); });
    function white() {
      var l = v.map(function (x) { x /= 255; return x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); });
      return 1.05 / (.2126 * l[0] + .7152 * l[1] + .0722 * l[2] + .05);
    }
    while (white() < 4.7) v = v.map(function (x) { return x * .97; });
    c = "#" + v.map(function (x) { return ("0" + Math.round(x).toString(16)).slice(-2); }).join("");
    root.style.setProperty("--g", c);
    document.querySelector('meta[name="theme-color"]').content = c;
  })();

  /* ---------- a link to a section opens the page in that section's language, without changing the visitor's own choice ---------- */
  function reveal() {
    var t = document.getElementById(location.hash.slice(1)), doc = t && t.closest("article[lang]");
    if (!doc || doc.lang === root.lang) return;
    root.setAttribute("data-lang", doc.lang); root.lang = doc.lang;
    document.dispatchEvent(new CustomEvent("langchange", { detail: doc.lang }));
    t.scrollIntoView();
  }
  reveal(); addEventListener("hashchange", reveal);

  /* the language link at the end of a page does what the one in the header does */
  all("[data-switch]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault(); document.querySelector(".top .lang").click();
      if (location.hash) history.replaceState(null, "", location.pathname + location.search); // a leftover #tr-6 would switch the language back on reload
      scrollTo({ top: 0, behavior: "instant" }); main.focus({ preventScroll: true });
    });
  });

  /* code that runs past the edge can be scrolled with the arrow keys (Safari does not focus it by itself) */
  var code = all(".doc-body pre");
  function reach() { code.forEach(function (p) { if (p.scrollWidth > p.clientWidth + 1) p.tabIndex = 0; else p.removeAttribute("tabindex"); }); }
  if (code.length) { reach(); addEventListener("resize", reach); document.addEventListener("langchange", reach); }

  /* ---------- Zeta: the square before each heading opens the list of headings, the way letters do in a long Metro list ---------- */
  if (document.querySelector(".k-zeta main:not(.beta) .doc-body section[id]")) (function () {
    var box = document.createElement("dialog"), back = null;
    box.className = "jump"; box.innerHTML = '<button type="button" class="shut">' + L("kapat", "close") + "</button><ul></ul>";
    main.appendChild(box);
    box.querySelector(".shut").addEventListener("click", function () { box.close(); });
    box.addEventListener("close", function () { if (back) back.focus({ preventScroll: true }); });
    all(".doc-body").forEach(function (doc) {
      var secs = all("section[id]", doc), en = doc.lang === "en", name = en ? "All sections" : "Bütün bölümler";
      secs.forEach(function (s) {
        var h = s.querySelector("h2"), b = document.createElement("button");
        b.type = "button"; b.className = "letter"; b.textContent = h.textContent.trim().charAt(0).toLocaleLowerCase(en ? "en" : "tr");
        b.title = name; b.setAttribute("aria-label", name); b.setAttribute("aria-haspopup", "dialog");
        h.before(b);
        if (!box.showModal) { b.disabled = true; return; }
        b.addEventListener("click", function () {
          var ul = box.querySelector("ul"), here;
          back = b; ul.innerHTML = ""; box.setAttribute("aria-label", name);
          secs.forEach(function (t, i) {
            var li = document.createElement("li"), a = document.createElement("a"), k = document.createElement("b");
            k.textContent = t.querySelector(".letter").textContent; k.setAttribute("aria-hidden", "true");
            a.href = "#" + t.id; a.append(k, t.querySelector("h2").textContent.replace(/^\d+\.\s*/, "")); li.style.setProperty("--i", i);
            if (t === s) { here = a; a.setAttribute("aria-current", "true"); }
            a.addEventListener("click", function () { back = t.querySelector(".letter"); box.close(); });
            li.appendChild(a); ul.appendChild(li);
          });
          box.showModal(); here.focus();
        });
      });
    });
  })();

  /* a Metro tile leans towards the finger that presses it */
  all(".k-zeta main .btn, .num").forEach(function (t) {
    function up() { t.style.transform = ""; }
    t.addEventListener("pointerdown", function (e) {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      var r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      t.style.transform = "perspective(600px) rotateX(" + (-y * 22).toFixed(1) + "deg) rotateY(" + (x * 22).toFixed(1) + "deg) scale(.97)";
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) { t.addEventListener(n, up); });
  });

  /* ---------- Synapse: the sidebar marks the section you are reading ---------- */
  all(".doc-body").forEach(function (doc) {
    var on = doc.querySelector(".side .on"); if (!on) return;
    var links = all(".side a", doc), cur = null, due = false, chosen = -1;
    var secs = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
    function mark() {
      due = false; if (!on.offsetParent) return;
      // the reading line sits near the top and sinks towards the middle as the end comes into view, so the last sections get their turn
      var H = innerHeight, line = 90 + H * .45 * Math.max(0, Math.min(1, 2 - doc.getBoundingClientRect().bottom / H)), n = 0;
      secs.forEach(function (s, i) { if (s.getBoundingClientRect().top < line) n = i; });
      if (chosen >= 0) n = chosen;
      if (links[n] === cur) return;
      if (cur) cur.removeAttribute("aria-current"); cur = links[n]; cur.setAttribute("aria-current", "true");
      on.style.height = cur.offsetHeight + "px"; on.style.transform = "translateY(" + cur.offsetTop + "px)";
    }
    function soon() { if (!due) { due = true; requestAnimationFrame(mark); } }
    links.forEach(function (a, i) { a.addEventListener("click", function () { chosen = i; soon(); }); });
    ["wheel", "touchmove", "keydown"].forEach(function (e) { addEventListener(e, function () { chosen = -1; }, { passive: true }); });
    addEventListener("scroll", soon, { passive: true });
    addEventListener("resize", function () { cur = null; links.forEach(function (a) { a.removeAttribute("aria-current"); }); soon(); });
    document.addEventListener("langchange", function () { cur = null; soon(); }); soon();
  });

  /* ---------- Runehold: the document is a standing stone. Its eight sections carry the eight runes of the game's name,
     and a rune fills with fire once the reader has come that far ---------- */
  (function () {
    var stone = document.querySelector(".stone"); if (!stone) return;
    var RUNE = ["M2 16V0L8 4L2.6 8L8 16", "M2 16V0L8 5V16", "M5 0V16M1.5 6L8.5 10", "M1 16V0L5 5L9 0V16", "M1.5 0V16M8.5 0V16M1.5 6L8.5 10", "M1 16L8.5 6L5 1L1.5 6L9 16", "M3 16V0L8 5", "M1 0V16L9 0V16L1 0V16"]; // R U N E H O L D, as on the project page
    var calm = matchMedia("(prefers-reduced-motion: reduce)").matches, face = stone.querySelector(".face"), warm = stone.querySelector(".warm"), svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), was = "";
    // everything above the line at two thirds of the window has been reached
    var io = calm ? null : new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("lit", e.isIntersecting); }); }, { rootMargin: "99999px 0px -34% 0px" });
    all(".doc-body").forEach(function (doc) {
      all("h2", doc).forEach(function (h, i) {
        var d = RUNE[i % 8], b = document.createElement("i"); b.className = "rn"; b.setAttribute("aria-hidden", "true");
        b.innerHTML = '<svg viewBox="-1 -1 12 18"><path d="' + d + '" stroke="#E6DED1" stroke-width="2.1" transform="translate(.3 .36)"/><path d="' + d + '" stroke="#40362C" stroke-width="2"/>' +
          '<g class="hot"><path d="' + d + '" stroke="#A83E0C" stroke-width="2"/><path d="' + d + '" stroke="#FF9A45" stroke-width="1.15"/><path d="' + d + '" stroke="#FFE3B0" stroke-width=".45"/></g></svg>';
        h.prepend(b); if (io) io.observe(h); else h.classList.add("lit");
      });
    });

    function seeded(s) { return function () { s = s * 48271 % 2147483647; return s / 2147483647; }; }
    (function () { // the same speckled stone as the slabs on the project page
      var c = document.createElement("canvas"), g = c.getContext("2d"), n = c.width = c.height = 300, r = seeded(31681);
      for (var i = 0; i < 5600; i++) { g.fillStyle = r() < .5 ? "rgba(30,22,14," + r() * .13 + ")" : "rgba(255,248,235," + r() * .2 + ")"; g.fillRect(r() * n, r() * n, 1 + r() * 2, 1 + r() * 1.4); }
      c.toBlob(function (b) { if (b) stone.style.setProperty("--grain", "url(" + URL.createObjectURL(b) + ")"); });
    })();

    /* the outline with its chips, the corner that has broken off, the upper side, the steps and the shadow, for the size the text needs */
    function pts(p) { return p.map(function (q) { return q[0].toFixed(1) + " " + q[1].toFixed(1); }); }
    function poly(p, fill) { return '<path fill="' + fill + '" d="M' + pts(p).join("L") + 'z"/>'; }
    function line(p, col, w) { return '<path fill="none" stroke="' + col + '" stroke-width="' + w + '" d="M' + pts(p).join("L") + '"/>'; }
    function cut() {
      var W = stone.clientWidth, H = stone.clientHeight, key = W + "/" + H; if (!W || key === was) return; was = key;
      var r = seeded(77003), small = W < 700, k = small ? .6 : 1, s = "", up = 30 * k, i, y;
      var B = [[W - 122 * k, 0], [W - 99 * k, 27 * k], [W - 45 * k, 44 * k], [W - 30 * k, 84 * k], [W, 116 * k]];
      var A = [[W - 112 * k, -up], [W - 86 * k, -2 * k], [W - 38 * k, 15 * k], [W - 21 * k, 52 * k], [W - 9 * k, 80 * k]];
      // chips down both sides: [from the edge, y]
      function side(from, to) {
        var out = []; for (y = from; y < to;) { var h = 18 + r() * 60, d = (3 + r() * 8) * k; out.push([0, y], [d, y + h * .22], [d * .55, y + h * .7], [0, y + h]); y += h + 90 + r() * 300; } return out;
      }
      var R = side(H * .11 + 60, H - 120), Lf = side(90, H - 150);
      var right = R.map(function (q) { return [W - q[0], q[1]]; }), left = Lf.map(function (q) { return [q[0], q[1]]; });
      var P = [[0, 0]].concat(B, right, [[W, H - 26 * k], [W - 12 * k, H]], [[16 * k, H], [0, H - 18 * k]], left.slice().reverse());
      function clip(p, dy) { return "polygon(" + p.map(function (q) { return q[0].toFixed(1) + "px " + (q[1] + dy).toFixed(1) + "px"; }).join(",") + ")"; }
      face.style.clipPath = clip(P, 0); warm.style.clipPath = clip([[0, 0], [34 * k, -up]].concat(A, [B[4], [W - 8, 330], [0, 330]]), 30);

      // shadow on the floor, then the two steps, each a row of blocks
      var o1 = small ? 0 : 26, o2 = small ? 10 : 62, h1 = 44 * k, h2 = 50 * k, t1 = 16 * k, t2 = 24 * k, y1 = H + t1, y2 = y1 + h1 + t2, end = y2 + h2;
      s += '<defs><linearGradient id="rs" gradientUnits="userSpaceOnUse" x1="' + W + '" x2="' + (W + 380) + '" y1="0" y2="0"><stop stop-opacity=".42"/><stop offset="1" stop-opacity="0"/></linearGradient></defs>' +
        poly([[W, H], [W + o1, y1 + h1], [W + o2, end], [W + 380, end - 190 + o2 / 2], [W + 380, H - 190 - W / 2], [W, H - W / 2]], "url(#rs)");
      function step(o, back, y, t, h, cols, seed) {
        var q = seeded(seed), x = -o, out = poly([[-back, y - t], [W + back, y - t], [W + o, y], [-o, y]], cols[0]), n = 0;
        out += poly([[-o, y], [W + o, y], [W + o, y + h], [-o, y + h]], cols[1]);
        while (x < W + o - 2) {
          var w = (small ? 84 : 130) + q() * (small ? 60 : 120); if (W + o - x - w < 60) w = W + o - x;
          out += poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], n++ % 2 ? "rgba(255,240,215,.05)" : "rgba(0,0,0,.05)") + line([[x + w, y], [x + w - 2 + q() * 4, y + h * .5], [x + w, y + h]], "#1D1814", 2.5) + line([[x + 3, y + 1], [x + w - 3, y + 1]], cols[2], 2);
          for (var j = 0; j < 3; j++) { var a = x + 10 + q() * (w - 30), b = y + 8 + q() * (h - 20), z = 4 + q() * 9; out += poly([[a, b], [a + z * 1.6, b + z * .3], [a + z, b + z], [a - z * .3, b + z * .7]], q() < .6 ? "rgba(0,0,0,.2)" : "rgba(255,240,215,.09)"); }
          x += w;
        }
        return out + line([[-o, y + h - 1.5], [W + o, y + h - 1.5]], "#17130F", 3);
      }
      s += step(o2, o1, y2, t2, h2, ["#6B6154", "#4B4339", "#7D7264"], 911) + step(o1, -6 * k, y1, t1, h1, ["#7B7062", "#584F44", "#8C8172"], 4177);
      s += poly([[10 * k, H], [W - 8 * k, H], [W + 20 * k, H + t1], [W - 40 * k, H + t1], [W - 60 * k, H + 5 * k], [22 * k, H + 5 * k]], "rgba(0,0,0,.36)");
      // the piece that came off lies in front
      if (!small) s += '<g transform="translate(' + (W - (innerWidth > 1400 ? 168 : 330)) + " " + (end + 8) + ')">' + poly([[8, 46], [92, 46], [150, 26], [104, 12]], "rgba(0,0,0,.3)") + poly([[0, 28], [16, 4], [52, 0], [84, 16], [58, 27]], "#CFC5B7") + poly([[0, 28], [58, 27], [66, 50], [12, 48]], "#A29687") + poly([[58, 27], [84, 16], [98, 38], [66, 50]], "#6F6557") + "</g>";

      // the upper side and the broken corner
      s += poly([[0, 0], B[0], A[0], [W * .62, -up], [W * .6, -up + 5 * k], [W * .57, -up], [34 * k, -up]], "#D9D0C3");
      ["#6F6557", "#CDC3B5", "#7A6F61", "#978B7C"].forEach(function (c, i) { s += poly([B[i], B[i + 1], A[i + 1], A[i]], c); });
      s += line([[1, 1], [B[0][0], 1]], "#EDE6DB", 2) + line(B.slice(0, 5), "rgba(255,248,236,.55)", 1.5);
      // the edge away from the light, the edge towards it, the foot
      var inner = [B[4]].concat(right, [[W, H - 26 * k]]);
      s += poly(inner.concat(inner.slice().reverse().map(function (q) { return [q[0] - 7 * k, q[1] + (q === B[4] ? -8 * k : 0)]; })), "#8A7E6F");
      s += line([[0, 1]].concat(left, [[0, H - 18 * k]]).map(function (q) { return [q[0] + 1.5, q[1]]; }), "rgba(255,250,240,.4)", 3);
      s += poly([[W - 12 * k, H], [16 * k, H], [0, H - 18 * k], [2, H - 18 * k], [18 * k, H - 9 * k], [W - 16 * k, H - 9 * k], [W, H - 26 * k]], "#857969");
      // cracks: from the broken corner, and in from the edges, never as far as the text
      function crack(x, y, dx, dy, n) { var p = [[x, y]]; while (n--) p.push([x += dx * (.5 + r()), y += dy * (r() * 1.5 - .25)]); s += line(p.map(function (q) { return [q[0] + 1, q[1] + 1.2]; }), "rgba(255,248,236,.5)", 1.4) + line(p, "rgba(40,30,20,.55)", 1.6); return p; }
      var c = crack(B[3][0], B[3][1], -7 * k, 30 * k, small ? 3 : 5); if (!small) crack(c[2][0], c[2][1], 9 * k, 16 * k, 2);
      for (i = 0; i < R.length; i += 8) crack(right[i + 1][0], right[i + 1][1], -9 * k, 17 * k, small ? 2 : 4);
      for (i = 4; i < Lf.length; i += 8) crack(left[i + 1][0], left[i + 1][1], 9 * k, 19 * k, small ? 1 : 4);

      svg.setAttribute("width", W); svg.setAttribute("height", H); svg.innerHTML = s; stone.classList.add("cut");
    }
    svg.setAttribute("aria-hidden", "true"); stone.insertBefore(svg, stone.querySelector(".doc-body"));
    cut(); new ResizeObserver(cut).observe(stone);
  })();

  /* ================= scenes ================= */
  if (!window.ISO) return;
  var RED = ISO.REDUCED, S = "../../assets/scene/", V = "?v=8";

  /* A scene on the grid of iso.js that repaints only the rectangles in which something changed.
     o.layout(w, h) → { t, ox, oy, mode }; o.build(p) → the things on it; o.ground(p) draws what never changes; o.step(p, dt, time) moves things.
     A thing: { img: atlas, key, x, y } and if needed k (scale), z (px up), lean, sy, d (depth), or its own box(p), look() and show(p). */
  function Scene(canvas, o) {
    var p = Object.create(ISO.Plot.prototype), ctx = canvas.getContext("2d"), still = document.createElement("canvas"), sc = still.getContext("2d");
    var things = [], raf = 0, last = 0, time = 0, seen = false;
    this.plot = p;
    function resize() {
      var r = canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
      if (!r.width || (p.w === r.width && p.h === r.height && p.d === d)) return;
      var l = o.layout(r.width, r.height);
      p.w = r.width; p.h = r.height; p.d = d; p.t = l.t; p.ox = l.ox; p.oy = l.oy; p.mode = l.mode;
      canvas.width = still.width = Math.round(p.w * d); canvas.height = still.height = Math.round(p.h * d);
      things = o.build(p);
      sc.setTransform(d, 0, 0, d, 0, 0); p.ctx = sc; o.ground(p); p.ctx = ctx;
      paint(0, true);
    }
    // where a thing is drawn, in whole device pixels
    function box(q) {
      var b;
      if (q.box) b = q.box(p);
      else {
        var f = q.img.f[q.key], at = p.at(q.x, q.y), k = p.t / q.img.tile * (q.k || 1), y = at[1] - (q.z || 0), lean = Math.abs(q.lean || 0) * f[5] * k;
        b = [at[0] - f[4] * k - lean, y - f[5] * k * Math.max(1, q.sy || 1), at[0] + (f[2] - f[4]) * k + lean, y + (f[3] - f[5]) * k];
      }
      return [Math.max(0, Math.floor(b[0] * p.d) - 1), Math.max(0, Math.floor(b[1] * p.d) - 1), Math.min(canvas.width, Math.ceil(b[2] * p.d) + 1), Math.min(canvas.height, Math.ceil(b[3] * p.d) + 1)];
    }
    function meet(a, b) { return a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]; }
    function paint(dt, whole) {
      var dirty = whole ? [[0, 0, canvas.width, canvas.height]] : [];
      function spoil(b) {
        if (b[0] >= b[2] || b[1] >= b[3]) return;
        for (var i = 0; i < dirty.length; i++) if (meet(dirty[i], b)) {
          var a = dirty.splice(i, 1)[0]; b = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; i = -1;
        }
        dirty.push(b);
      }
      time += dt; o.step(p, dt, time);
      things.forEach(function (q) {
        var look = q.look ? q.look() : [q.key, Math.round(q.x * p.t * 2), Math.round(q.y * p.t * 2), Math.round((q.z || 0) * 4), (q.k || 1).toFixed(2), q.lean || 0, (q.sy || 1).toFixed(2)].join();
        if (look === q.was) return;
        if (q.rect && !whole) spoil(q.rect);
        q.was = look; q.rect = box(q);
        if (!whole) spoil(q.rect);
      });
      if (!dirty.length) return;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath();
      dirty.forEach(function (b) { ctx.rect(b[0], b[1], b[2] - b[0], b[3] - b[1]); }); ctx.clip();
      dirty.forEach(function (b) {
        var w = b[2] - b[0], h = b[3] - b[1];
        ctx.clearRect(b[0], b[1], w, h); ctx.drawImage(still, b[0], b[1], w, h, b[0], b[1], w, h);
      });
      ctx.setTransform(p.d, 0, 0, p.d, 0, 0);
      things.forEach(function (q) { q.depth = q.d == null ? q.x + q.y : q.d; });
      things.sort(function (a, b) { return a.depth - b.depth; }).forEach(function (q) {
        if (!dirty.some(function (b) { return meet(b, q.rect); })) return;
        if (q.show) q.show(p); else p.put(q.img, q.key, q.x, q.y, q);
      });
      ctx.restore();
    }
    // 30 pictures a second are plenty for grass, hens and parcels
    function tick(now) {
      raf = seen ? requestAnimationFrame(tick) : 0;
      if (last && now - last < 30) return;
      var dt = last ? Math.min(.06, (now - last) / 1000) : 0; last = now; paint(dt);
    }
    this.repaint = function () { if (p.w) paint(0, true); };
    resize(); new ResizeObserver(resize).observe(canvas);
    ST.onScreen(canvas, function (on) { seen = on && !RED; if (seen && !raf) { last = 0; raf = requestAnimationFrame(tick); } });
  }
  function frame(atlas, name, t) { var a = atlas.a[name], i = Math.floor(t * a[1]) % a[0]; return name + "_" + (i < 10 ? "0" + i : i); }
  function sway(time, d, much) { return RED ? 0 : Math.round(Math.sin(time * 1.7 + d * .55) * much * 500) / 500; }

  /* ---------- PocketFarm: the meadow around the notice board ----------
     What stands on it: sprite, across and down (0 to 1 of the canvas), size; beds are crop, across, down, columns, rows; run is where the animals walk. */
  var YARDS = {
    beta: {
      hill: {
        wide: { t: 78, things: [["object_coop", .8, .37, 2.7], ["object_tree", .6, .2, 1.9], ["object_apple_tree_fruit", .96, .34, 1.8], ["object_hay_bales", .69, .42, 1.7]], beds: [["wheat", .55, .56, 3, 3], ["pumpkin", .79, .58, 3, 2]], hens: [[.88, .6], [.95, .66], [.92, .53]], run: [.84, .5, .98, .69] },
        small: { t: 46, things: [["object_coop", .84, .36, 2.2], ["object_tree", .06, .36, 1.8]], beds: [["wheat", .3, .24, 4, 2]], hens: [[.6, .42], [.72, .5]], run: [.5, .3, .95, .52] }
      },
      yard: {
        wide: { t: 84, things: [["object_tree", .04, .5, 2.1], ["object_flowers", .13, .72, 1.6], ["object_hay_bales", .9, .5, 1.9], ["object_apple_tree_fruit", .97, .74, 2], ["world_lamp", .8, .62, 1.7]], beds: [["carrot", .24, .34, 5, 2], ["sunflower", .62, .4, 4, 2]], hens: [[.45, .6], [.5, .72], [.38, .68]], farmer: [.56, .74], run: [.3, .5, .76, .8] },
        small: { t: 46, things: [["object_tree", .07, .44, 1.8], ["object_hay_bales", .9, .5, 1.7]], beds: [["carrot", .46, .34, 4, 2]], hens: [[.3, .66], [.5, .71]], run: [.14, .56, .86, .74] }
      }
    },
    privacy: {
      hill: {
        wide: { t: 82, things: [["object_well", .83, .47, 2], ["object_tree", .8, .2, 2], ["object_apple_tree_fruit", .95, .5, 1.9], ["object_flowers", .93, .62, 1.6]], beds: [["sunflower", .5, .3, 5, 2]], hens: [[.74, .54]], dog: [.86, .56], run: [.7, .46, .97, .57] },
        small: { t: 46, things: [["object_well", .84, .4, 1.9], ["object_tree", .06, .36, 1.8]], beds: [["sunflower", .32, .26, 3, 2]], hens: [[.66, .5]], dog: [.52, .46], run: [.4, .36, .95, .52] }
      },
      yard: {
        wide: { t: 84, things: [["object_apple_tree_fruit", .05, .56, 2], ["object_beehive", .15, .66, 1.8], ["object_flowers", .3, .74, 1.6], ["world_lamp", .84, .6, 1.7], ["object_tree", .95, .6, 2.1]], beds: [["strawberry", .44, .38, 5, 2]], hens: [[.62, .66], [.7, .72]], run: [.5, .56, .82, .8] },
        small: { t: 46, things: [["object_beehive", .12, .56, 1.7], ["object_tree", .92, .5, 1.8]], beds: [["strawberry", .46, .34, 4, 2]], hens: [[.4, .7], [.6, .72]], run: [.2, .6, .84, .74] }
      }
    },
    deletion: {
      hill: {
        wide: { t: 84, things: [["world_mailbox", .55, .52, 3], ["object_tree", .72, .27, 2.1], ["object_apple_tree_fruit", .93, .4, 1.9], ["object_flowers", .63, .55, 1.7]], beds: [["cabbage", .8, .37, 3, 3]], hens: [[.68, .47], [.95, .55]], run: [.6, .4, .98, .56] },
        small: { t: 46, things: [["world_mailbox", .84, .5, 2.8], ["object_tree", .06, .36, 1.8], ["object_flowers", .7, .5, 1.5]], beds: [["cabbage", .4, .24, 3, 2]], hens: [[.24, .46], [.56, .5]], run: [.14, .36, .7, .52] }
      },
      yard: {
        wide: { t: 84, things: [["object_tree", .06, .58, 2], ["object_scarecrow", .2, .56, 1.6], ["world_lamp", .82, .6, 1.7], ["object_hay_bales", .93, .7, 1.8]], beds: [["cabbage", .4, .38, 5, 2]], hens: [[.6, .66], [.68, .74]], run: [.5, .56, .8, .8] },
        small: { t: 46, things: [["object_tree", .07, .5, 1.8], ["object_hay_bales", .9, .56, 1.7]], beds: [["cabbage", .44, .34, 4, 2]], hens: [[.36, .68], [.6, .7]], run: [.2, .6, .84, .74] }
      }
    }
  };
  var place = YARDS[main.getAttribute("data-yard")], beds = all(".steps .bed");
  if (place || beds.length) Promise.all([ISO.load(S + "farm.json" + V), ISO.load(S + "things.json" + V)]).then(function (A) {
    if (place) Object.keys(place).forEach(function (id) { yard(A[0], A[1], document.getElementById(id), place[id], id === "hill"); });
    if (beds.length) steps(A[0], A[1]);
  });

  /* animals wander, and the hens come running for grain when you touch the grass */
  function yard(F, O, cv, sets, hill) {
    var hens = [], walkers = [], cells = [], tufts = [], grain = { x: 0, y: 0, n: 0 };
    grain.look = function () { return Math.ceil(grain.n) + "," + grain.x + "," + grain.y; };
    grain.box = function (p) { var q = p.at(grain.x, grain.y), r = p.t * .4; return grain.n > 0 ? [q[0] - r, q[1] - r, q[0] + r, q[1] + r] : [0, 0, 0, 0]; };
    grain.d = -1e4;
    grain.show = function (p) {
      p.ctx.fillStyle = "#F4C93F";
      for (var i = 0; i < grain.n; i++) { var q = p.at(grain.x + Math.sin(i * 2.4) * .3, grain.y + Math.cos(i * 3.1) * .3); p.ctx.fillRect(q[0], q[1], 3, 3); }
    };
    var scene = new Scene(cv, {
      layout: function (w, h) {
        var mode = innerWidth > 1100 ? "wide" : "small", t = sets[mode].t;
        return { mode: mode, t: mode === "wide" ? Math.min(t * 1.2, Math.max(t * .86, innerWidth / 1440 * t)) : Math.min(66, Math.max(t, w / 12.4)), ox: w * .5, oy: h * .5 };
      },
      build: function (p) {
        var set = sets[p.mode], still = [];
        hens = []; walkers = []; cells = []; tufts = []; grain.n = 0; grain.was = null;
        function spot(at) { return p.cell(p.w * at[0], p.h * at[1]); }
        set.beds.forEach(function (b) {
          var o = spot([b[1], b[2]]);
          for (var i = 0; i < b[3]; i++) for (var j = 0; j < b[4]; j++) cells.push({ img: F, key: "crop_" + b[0] + "_s3", x: Math.round(o[0]) + i, y: Math.round(o[1]) + j, k: 1.22 });
        });
        set.things.forEach(function (t) { var o = spot([t[1], t[2]]); still.push({ img: O, key: t[0], x: o[0], y: o[1], k: t[3] }); });
        function free(x, y) {
          var q = p.at(x, y), r = set.run;
          return q[0] > p.w * r[0] && q[0] < p.w * r[2] && q[1] > p.h * r[1] && q[1] < p.h * r[3] &&
            !cells.some(function (k) { return Math.abs(k.x - x) < .9 && Math.abs(k.y - y) < .9; }) && !still.some(function (k) { return Math.abs(k.x - x) + Math.abs(k.y - y) < k.k * .55; });
        }
        function walker(kind, at, speed, rest, dir) {
          var o = spot(at), w = new ISO.Walker({ x: o[0], y: o[1], speed: speed, walk: kind + "_walk", rest: rest, dir: dir, wait: 1 + Math.random() * 3, next: function (a) {
            for (var n = 0; n < 10; n++) {
              var along = Math.random() < .5, d = (Math.random() - .5) * 4, x = a.x + (along ? d : 0), y = a.y + (along ? 0 : d);
              if (free(x, y) && free((x + a.x) / 2, (y + a.y) / 2)) return [x, y];
            }
            return null;
          } });
          w.img = F; w.k = 1.55; walkers.push(w); return w;
        }
        set.hens.forEach(function (h, i) { hens.push(walker("animal_chicken", h, .8, i % 2 ? "animal_chicken_idle" : "animal_chicken_eat", i % 2 ? "sw" : "se")); });
        if (set.dog) walker("animal_dog", set.dog, 1.5, "animal_dog_idle", "se");
        if (set.farmer) walker("villager_farmer", set.farmer, 1, "villager_farmer_idle", "sw");
        // no grass where the heading stands
        for (var i = 0; i < p.w * p.h / 9000; i++) { var x = Math.random(), y = Math.random(); if (!hill || p.mode !== "wide" || x > .46 || y > .7) tufts.push([x * p.w, y * p.h, .7 + Math.random() * .7, Math.random() < .2]); }
        return [grain].concat(cells, still, walkers);
      },
      ground: function (p) {
        var c = p.ctx, u = p.t / 64; c.lineWidth = 1.6 * u; c.lineCap = "round"; c.strokeStyle = "#8BAE4E";
        tufts.forEach(function (f) {
          var x = f[0], y = f[1], h = 6 * f[2] * u;
          if (f[3]) {
            c.fillStyle = "#FFFDF2"; [[-2, 0], [2, 0], [0, -1.4], [0, 1.4]].forEach(function (o) { c.beginPath(); c.arc(x + o[0] * u, y + o[1] * u, 1.5 * u, 0, 7); c.fill(); });
            c.fillStyle = "#D98A1E"; c.beginPath(); c.arc(x, y, 1.1 * u, 0, 7); c.fill(); return;
          }
          c.beginPath(); c.moveTo(x, y); c.lineTo(x - 3 * u, y - h * .8); c.moveTo(x + 1.5 * u, y); c.lineTo(x + u, y - h); c.moveTo(x + 3 * u, y); c.lineTo(x + 6 * u, y - h * .7); c.stroke();
        });
        cells.forEach(function (k) { p.put(O, "soil", k.x, k.y); });
      },
      step: function (p, dt, time) {
        if (grain.n > 0) {
          if (hens.some(function (h) { return !h.goal && Math.abs(h.x - grain.x) + Math.abs(h.y - grain.y) < 1.4; })) grain.n -= dt * 2.4;
        } else hens.forEach(function (h) { h.speed = .8; });
        walkers.forEach(function (w) { w.step(dt); w.key = frame(F, (w.goal ? w.walk : w.rest) + "_" + w.dir, w.t); });
        cells.forEach(function (k) { k.lean = sway(time, k.x + k.y, .016); });
      }
    });
    if (!RED) main.addEventListener("click", function (e) {
      var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (e.target.closest(".board, a, h1") || x < 0 || y < 0 || x > r.width || y > r.height) return;
      var q = scene.plot.cell(x, y); grain.x = q[0]; grain.y = q[1]; grain.n = 12;
      hens.forEach(function (h, i) { h.wait = 0; h.speed = 2.6; h.rest = "animal_chicken_eat"; h.goal = [q[0] + [.8, -.8, 0][i % 3], q[1] + [-.2, .1, .9][i % 3]]; });
    });
  }

  /* one bed for each step of the beta: sprouts at first, ripe once you have followed that step's link (kept in this browser) */
  function steps(F, O) {
    var KEY = "pf-beta-steps", done = {}, CROPS = ["carrot", "sunflower", "pumpkin"], LINKS = ["group", "optin", "store"], rows = [];
    try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    function back(k) { return 1 + 2.9 * Math.pow(k - 1, 3) + 1.9 * Math.pow(k - 1, 2); }
    all(".steps").forEach(function (ol) {
      all(".bed", ol).forEach(function (cv, n) {
        var plant = { img: F, x: 0, y: 0, k: 1.16 }, v = RED ? (done[n] ? 3 : 1) : 0, t = 0;
        function key() { plant.key = "crop_" + CROPS[n] + "_" + ["s0", "s1", "s2_v1", "s3"][v]; }
        key();
        var scene = new Scene(cv, {
          layout: function (w, h) { return { t: w * .84, ox: w * .47, oy: h * .7 }; },
          build: function () { plant.was = null; return [plant]; },
          ground: function (p) { p.put(O, "soil", 0, 0); },
          step: function (p, dt, time) {
            t += dt;
            if (v < (done[n] ? 3 : 1) && t > .45) { v++; t = 0; key(); }
            plant.lean = v ? sway(time, n * 2, .02) : 0;
            plant.sy = t < .32 && !RED ? .55 + .45 * back(t / .32) : 1;
          }
        });
        rows.push({ n: n, ripe: function () { v = 3; key(); scene.repaint(); } });
      });
    });
    LINKS.forEach(function (name, n) {
      all('[data-link="' + name + '"]').forEach(function (a) {
        a.addEventListener("click", function () {
          if (!a.href) return;
          done[n] = 1; try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) {}
          if (RED) rows.forEach(function (r) { if (r.n === n) r.ripe(); });
        });
      });
    });
  }

  /* ---------- Synapse: a closed loop of tiles between the phone and the Mac; what travels on it goes round and never leaves ---------- */
  var ring = document.getElementById("ring");
  if (ring) ISO.load(S + "desk.json" + V).then(function (D) {
    var way = [], i;
    for (i = 0; i < 7; i++) way.push([i, 6]);
    for (i = 5; i > 0; i--) way.push([6, i]);
    for (i = 6; i > 0; i--) way.push([i, 0]);
    for (i = 0; i < 6; i++) way.push([0, i]);
    var N = way.length, tiles = way.map(function (q) {
      var x = .35 + q[0] * .5, y = .6 + q[1] * .5, tile = { x: x, y: y, g: 0, d: -1e4 };
      tile.look = function () { return Math.round(tile.g * 20); };
      tile.box = function (p) { var o = p.at(x, y), w = p.t * .21; return [o[0] - w, o[1] - w / 2, o[0] + w, o[1] + w / 2]; };
      tile.show = function (p) { if (tile.g > 0) p.diamond(x - .21, y - .21, .42, .42, "rgba(244,201,63," + (.95 * tile.g).toFixed(3) + ")"); };
      return tile;
    });
    var run = ["p_clip", "p_photo", "p_bubble", "p_page"].map(function (k, n) { return { img: D, key: k, x: 0, y: 0, k: .01, i: Math.round(n * N / 4), t: RED ? 0 : -n * .22 }; });
    new Scene(ring, {
      layout: function (w, h) { var t = Math.min(w / 5.2, h / 2.75); return { t: t, ox: w * .5, oy: h * .5 - t * 1.02 }; },
      build: function () {
        var things = tiles.concat({ img: D, key: "laptop", x: 2.95, y: .95, k: .86, d: 3.2 }, { img: D, key: "phone", x: .55, y: 3.2, k: .9, d: 3.7 }, run);
        things.forEach(function (q) { q.was = null; }); return things;
      },
      ground: function (p) { tiles.forEach(function (c) { p.diamond(c.x - .21, c.y - .21, .42, .42, "rgba(255,255,255,.15)"); }); },
      step: function (p, dt) {
        tiles.forEach(function (c) { c.g = Math.max(0, c.g - dt * 1.2); });
        run.forEach(function (r) {
          if (!RED) r.t += dt / .3;
          if (r.t >= 1) { r.t -= 1; r.i = (r.i + 1) % N; tiles[r.i].g = 1; }
          var a = tiles[r.i], b = tiles[(r.i + 1) % N], k = Math.max(0, r.t), at = r.i + k;
          var far = Math.min(Math.abs(at - 11.5), Math.abs(at - N), at), s = Math.max(0, Math.min(1, (far - 1) / 1.2)); // small as it slips into the Mac or the phone
          r.x = a.x + (b.x - a.x) * k; r.y = a.y + (b.y - a.y) * k; r.k = Math.max(.004, .72 * s); r.z = Math.sin(k * Math.PI) * p.t * .18;
        });
      }
    });
  });

  /* ---------- Runehold: the temple is awake; its two braziers light the floor and the top of the stone ---------- */
  var hall = document.getElementById("hall");
  if (hall) Promise.all(["human_temple_active", "hero_s"].map(function (n) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = "img/art/" + n + ".webp?v=2"; }); })).then(function (P) {
    var temple = P[0], hero = P[1], fire = document.createElement("canvas"), glow = document.createElement("canvas"), cells = [], power = 1, k = 1;
    // the flame is lifted out of the picture of the temple: what is bright in there, without the wall behind it
    fire.width = 14; fire.height = 32;
    (function () {
      var c = fire.getContext("2d"), d, i, a; c.drawImage(temple, -78, -306);
      try { d = c.getImageData(0, 0, 14, 32); } catch (e) { fire = null; return; }
      for (i = 0, a = d.data; i < a.length; i += 4) a[i + 3] = 255 * Math.max(0, Math.min(1, (a[i] - 170) / 50));
      c.putImageData(d, 0, 0);
    })();
    function foot(p) { return p.at(0, 0); }
    // 24 pictures of the flame, each drawn row by row with rows that swing more the higher they are; two tongues, the smaller one in front
    var FW = 40, FH = 58, FN = 24, burn = document.createElement("canvas");
    function kindle(d) {
      var S = k * d, w = Math.ceil(FW * S), h = Math.ceil(FH * S), c = burn.getContext("2d"); burn.width = w * FN; burn.height = h;
      if (fire) for (var n = 0; n < FN; n++) {
        var a = n / FN * Math.PI * 2;
        [[1.26 + .17 * Math.sin(a * 2) + .1 * Math.sin(a * 5 + 1), 1, 0, .95], [.98 + .22 * Math.sin(a * 3 + 2), .74, 1.7, .8]].forEach(function (v) {
          var rows = Math.round(32 * v[0] * S), wide = 14 * v[1] * S; c.globalAlpha = v[3];
          for (var i = 0; i < rows; i++) { var u = 1 - i / rows; c.drawImage(fire, 0, 32 * i / rows, 14, 32 / rows, n * w + (FW / 2 * S - wide / 2) + Math.sin(a * 4 - u * 5 + v[2]) * 4.2 * u * u * S, Math.round((FH - 5) * S) - rows + i, wide, 1); }
        });
      }
    }
    // x, y: the middle of the bowl in the picture of the temple
    function flame(x, y, off) {
      var f = { d: 1, n: off };
      f.look = function () { return f.n; };
      f.box = function (p) { var o = foot(p), X = o[0] + (x - 151 - FW / 2) * k, Y = o[1] + (y - 333.7 - FH + 5) * k; return [X, Y, X + FW * k, Y + FH * k]; };
      f.show = function (p) { var b = f.box(p), w = burn.width / FN; p.ctx.drawImage(burn, f.n * w, 0, w, burn.height, b[0], b[1], w / p.d, burn.height / p.d); };
      return f;
    }
    var flames = [flame(85, 337, 0), flame(193, 337, 11)], sparks = [0, 1, 2, 3, 4, 5, 6].map(function (i) {
      var s = { d: 2, i: i, t: -.01 - i * .55, life: 1, x: 0, y: 0, r: 2 };
      s.look = function () { return s.t < 0 ? "" : s.t.toFixed(2); };
      s.box = function () { return s.t < 0 ? [0, 0, 0, 0] : [s.x - 1, s.y - 1, s.x + s.r + 1, s.y + s.r + 1]; };
      s.show = function (p) { if (s.t < 0) return; p.ctx.globalAlpha = 1 - s.t / s.life; p.ctx.fillStyle = "#FFB45E"; p.ctx.fillRect(s.x, s.y, s.r, s.r); p.ctx.globalAlpha = 1; };
      return s;
    });
    var light = { d: -1e4, look: function () { return power; }, box: function (p) { return [0, foot(p)[1] - p.t * 1.6, p.w, p.h]; }, show: function (p) { p.ctx.globalAlpha = power; p.ctx.drawImage(glow, 0, 0, p.w, p.h); p.ctx.globalAlpha = 1; } };
    function picture(im, d, at, w, ax, ay) {
      return { d: d, look: function () { return 0; }, box: function (p) { var o = at(p), h = w * k * im.height / im.width; return [o[0] - ax * k, o[1] - ay * k, o[0] - ax * k + w * k, o[1] - ay * k + h]; }, show: function (p) { var o = at(p); p.ctx.drawImage(im, o[0] - ax * k, o[1] - ay * k, w * k, w * k * im.height / im.width); } };
    }
    var stand = picture(temple, 0, foot, 560, 151, 333.7), guard = picture(hero, 3, function (p) { return p.at(1.62, -.62); }, 166, 62, 108);
    new Scene(hall, {
      layout: function (w, h) {
        var wide = matchMedia("(min-width: 1101px)").matches, t = wide ? 128 : matchMedia("(min-width: 761px)").matches ? 96 : 72;
        var a = hall.getBoundingClientRect(), m = main.getBoundingClientRect(), mid = m.left + m.width / 2 - a.left, top = m.top - 140 - a.top;
        // the scene stands on a corner of the floor's own grid
        var y = t === 72 ? 196 : t === 96 ? 262 : 352, x = t === 72 ? -20 : Math.min(363, innerWidth * (wide ? .252 : .21));
        var j = Math.round((y - top) / (t / 4)), i = Math.round(x / (t / 2)); if ((i + j) % 2 === 0) i += x / (t / 2) > i ? 1 : -1;
        k = t / 128 * 1.01;
        document.querySelector(".stone").style.setProperty("--lx", Math.round(a.left + mid + i * t / 2 - document.querySelector(".stone").getBoundingClientRect().left) + "px");
        return { mode: wide ? "wide" : "small", t: t, ox: mid + i * t / 2, oy: top + j * t / 4 };
      },
      build: function (p) {
        glow.width = Math.round(p.w * p.d); glow.height = Math.round(p.h * p.d);
        kindle(p.d);
        var g = glow.getContext("2d"), seed = 11; function r() { seed = seed * 48271 % 2147483647; return seed / 2147483647; }
        g.scale(p.d, p.d);
        for (var x = -9; x < 10; x++) for (var y = -9; y < 10; y++) {
          var d = Math.hypot(x + .5 - 1.1, y + .5 - 1.1), f = Math.max(0, .7 * Math.exp(-d * d / 8) * (.72 + r() * .4) - .012), o = p.at(x, y), T = p.t, e = T * .016;
          if (f < .006) continue;
          g.beginPath(); g.moveTo(o[0], o[1] + e); g.lineTo(o[0] + T / 2 - e * 2, o[1] + T / 4); g.lineTo(o[0], o[1] + T / 2 - e); g.lineTo(o[0] - T / 2 + e * 2, o[1] + T / 4); g.closePath();
          g.fillStyle = "rgba(210,116,46," + f.toFixed(3) + ")"; g.fill();
          g.strokeStyle = "rgba(255,206,150," + (f * .6).toFixed(3) + ")"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(o[0] - T / 2 + e * 2, o[1] + T / 4); g.lineTo(o[0], o[1] + e); g.lineTo(o[0] + T / 2 - e * 2, o[1] + T / 4); g.stroke();
        }
        var things = [light, stand, guard].concat(flames, sparks); things.forEach(function (q) { q.was = null; }); return things;
      },
      ground: function () {},
      step: function (p, dt, time) {
        if (RED) return;
        power = Math.round((.87 + .07 * Math.sin(time * 2.3) + .06 * Math.sin(time * 5.1 + 1)) * 40) / 40;
        flames.forEach(function (f, i) { f.n = (Math.floor(time * 14) + i * 11) % FN; });
        sparks.forEach(function (s) {
          s.t += dt;
          if (s.t > s.life || !s.life0) { s.life0 = 1; if (s.t > s.life) s.t = 0; s.life = 1.3 + Math.random() * 1.5; var o = foot(p), l = s.i % 2 ? 85 : 193; s.x = o[0] + (l - 151 + Math.random() * 10 - 5) * k; s.y = o[1] + (337 - 333.7 - 30) * k; s.r = 1.2 + Math.random() * 1.8; s.w = Math.random() * 6; s.v = 20 + Math.random() * 26; }
          if (s.t < 0) return;
          s.x += Math.sin(s.t * 2.6 + s.w) * 16 * dt; s.y -= s.v * dt;
        });
      }
    });
  });
})();
