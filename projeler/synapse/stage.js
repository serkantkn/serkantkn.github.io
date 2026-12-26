/* The animated computer + phone scene in the hero (styles in stage.css). The computer is a Mac or a
   Windows PC: same markup, .stage.pc restyles it, O() holds the words and pieces that differ.
   The computer's desktop and the phone's screen are real DOM. Where the app streams one onto the other,
   the scene holds a second copy of it, and every change goes to both: see all(). */
(function () {
  var box = document.getElementById("stage");
  if (!box) return;
  var REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isTr = function () { return document.documentElement.dataset.lang === "tr"; };
  var L = function (tr, en) { return '<span lang="tr">' + tr + '</span><span lang="en">' + en + "</span>"; };

  var O = function (mac, pc) { return '<span class="om">' + mac + '</span><span class="op">' + pc + "</span>"; };
  var PCO = function (h) { return '<span class="op">' + h + "</span>"; };      // only on the PC
  var PCNAME = L("Masaüstü", "Desktop PC");

  /* ---------- icons ---------- */
  var P = {
    syn: '<path d="M12 12V5.5M12 12l-6 4M12 12l6 4"/><g fill="currentColor" stroke="none"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="5" r="2.6"/><circle cx="5.6" cy="16.4" r="2.6"/><circle cx="18.4" cy="16.4" r="2.6"/></g>',
    lock: '<rect x="5" y="11" width="14" height="9.5" rx="2.5" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    wifi: '<path d="M3 9.5a13 13 0 0 1 18 0M6.5 13a8 8 0 0 1 11 0"/><circle cx="12" cy="17.5" r="1.6" fill="currentColor"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3.6 6 3.6 9S15 18 12 21c-3-3-3.6-6-3.6-9S9 6 12 3"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>',
    menu: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 9.5h18M7 13h6"/>',
    kb: '<rect x="2" y="6" width="20" height="12.5" rx="2.5"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14.5h10"/>',
    lap: '<rect x="4.5" y="5" width="15" height="10.5" rx="1.8"/><path d="M2.5 19h19"/>', win: '<rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="M3 9h18"/>',
    disp: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/>', ch: '<path d="M9 5l7 7-7 7"/>', bk: '<path d="M15 5l-7 7 7 7"/>',
    key: '<circle cx="8" cy="8" r="4.2"/><path d="M11 11l9 9M16.5 16.5l2.5-2.5"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"/>',
    tel: '<path d="M5 4h4l1.5 5-2.5 1.5a12 12 0 0 0 5.500 5.500L15 13.500l5 1.500v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    msg: '<path d="M12 4c5 0 9 3.200 9 7.300s-4 7.300-9 7.300c-1 0-2-.100-3-.400L4.500 20l1-3.400C4 15.200 3 13.300 3 11.300 3 7.200 7 4 12 4z"/>',
    pic: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 17l5-5 4 4 3-3 4 4"/>', grid: '<rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500"/>',
    mir: '<rect x="3" y="4" width="13" height="10" rx="2"/><rect x="8" y="10" width="13" height="10" rx="2" fill="none"/>', gear: '<circle cx="12" cy="12" r="3.200"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100"/>',
    spk: '<path d="M4 10v4h3l5 4V6L7 10z" fill="currentColor"/><path d="M15.500 9a4.500 4.500 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/>', doc: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>', link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
    clip: '<rect x="5" y="5" width="14" height="16" rx="2.500"/><path d="M9 5V3h6v2zM9 11h6M9 15h4"/>', mus: '<path d="M9 17.500V6l10-2v11.500"/><circle cx="6.600" cy="17.500" r="2.400" fill="currentColor"/><circle cx="16.600" cy="15.500" r="2.400" fill="currentColor"/>',
    fol: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.500h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="currentColor" stroke="none"/>', sli: '<rect x="3.500" y="4.500" width="17" height="11" rx="1.500"/><path d="M12 15.500V20M8 20h8M8 12V9.500M12 12V7.500M16 12v-2"/>',
    lines: '<path d="M6 12h12M6 16h8"/>', comp: '<circle cx="12" cy="12" r="9"/><path d="M15.500 8.500l-2 5-5 2 2-5z" fill="currentColor"/>', cam: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.500"/>',
    pau: '<path d="M8 5v14M16 5v14" stroke-width="4"/>', play: '<path d="M7 5l12 7-12 7z" fill="currentColor"/>', nx: '<path d="M4 6l8 6-8 6zM12 6l8 6-8 6z" fill="currentColor"/>', pv: '<path d="M20 6l-8 6 8 6zM12 6l-8 6 8 6z" fill="currentColor"/>',
    ok: '<path d="M5 12.500l4.500 4.500L19 7.500" stroke-width="2.600"/>', up: '<path d="M12 19V6M6 11.500L12 5.500l6 6" stroke-width="2.600"/>', down: '<path d="M12 4v12M6.500 11L12 16.500 17.500 11M5 20.500h14"/>',
    face: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M8.500 9v1.500M15.500 9v1.500M12 9v4h-1M8.800 15.500a4.500 4.500 0 0 0 6.400 0" stroke-width="1.700"/>',
    sig: '<path d="M4 18v-2M9 18v-5M14 18V9.500M19 18V6" stroke-width="3"/>', bat: '<rect x="2" y="7.500" width="18" height="9.500" rx="3" stroke-width="1.500"/><rect x="4" y="9.500" width="13" height="5.500" rx="1.500" fill="currentColor" stroke="none"/><path d="M22.300 11v2.500"/>', black: '<rect x="4" y="6" width="16" height="12" rx="2" fill="currentColor"/>', hom: '<circle cx="12" cy="12" r="7"/>', arr: '<path d="M20 12H5M11 6l-6 6 6 6"/>', chu: '<path d="M6 15l6-6 6 6"/>', beg: '<path d="M7 6v12"/><path d="M19 6l-9 6 9 6z" fill="currentColor"/>'
  };
  var I = function (n, c) { return '<svg class="i ' + (c || "") + '" viewBox="0 0 24 24">' + P[n] + "</svg>"; };
  var ap = function (c, n, k) { return '<span class="ap ' + c + '"' + (k ? ' data-k="' + k + '"' : "") + ">" + (n ? I(n) : "") + "</span>"; };
  var TL = '<span class="tl"><i></i><i></i><i></i></span>';
  var nv = function (n, tr, en, x) { return '<div class="nv ' + (x === "a" ? "a" : "") + '">' + I(n) + L(tr, en) + (x > 0 ? "<em>" + x + "</em>" : "") + "</div>"; };

  /* ---------- pieces shared by the computer and the phone ---------- */
  var notes = '<div class="nl"><div class="a"><b>' + L("Alışveriş listesi", "Shopping list") + "</b><small>" + L("Bugün", "Today") + "</small></div><div>" + L("Toplantı notları", "Meeting notes") + "<small>" + L("Dün", "Yesterday") + "</small></div><div>" + L("Tatil planı", "Holiday plan") + "<small>" + L("Cuma", "Friday") + "</small></div></div>" +
    '<div class="nb"><h6>' + L("Alışveriş listesi", "Shopping list") + '</h6><div class="ck d">' + L("Kahve", "Coffee") + '</div><div class="ck">' + L("Zeytinyağı", "Olive oil") + '</div><div class="ck">' + L("Domates", "Tomatoes") + '</div><div class="ck" data-k="line"><span><span data-k="ntext"></span><i class="car"></i></span></div></div>';
  var slides = [["#22452F", "Yeni sezon", "New season", "Ekip sunumu", "Team presentation", ""], ["#124A6E", "Büyüme", "Growth", "", "", '<div class="bars"><i style="--h:35%"></i><i style="--h:52%"></i><i style="--h:68%"></i><i style="--h:96%"></i></div>'], ["#A93226", "Sırada ne var?", "What's next?", "Üç hedef, tek takvim", "Three goals, one calendar", ""]];

  var android = '<div class="ascr"><i class="ho"></i><div class="st" data-k="ast"><b data-k="clock"></b><span>' + I("wifi") + I("sig") + I("bat") + "</span></div>" +
    '<div class="clk"><span data-k="clock"></span><small data-k="date"></small></div>' +
    '<div class="gr">' + [["tel cha", "tel", "Telefon", "Phone"], ["cha", "msg", "Mesajlar", "Messages"], ["cam", "cam", "Kamera", "Camera"], ["mus", "mus", "Müzik", "Music", "amus"], ["web", "comp", "Tarayıcı", "Browser"], ["fol", "fol", "Dosyalar", "Files"], ["set", "gear", "Ayarlar", "Settings"], ["syn", "syn", "Synapse", "Synapse"]].map(function (a) { return "<div>" + ap(a[0], a[1], a[4]) + L(a[2], a[3]) + "</div>"; }).join("") + "</div>" +
    '<div class="apg a-mus" data-k="pmus"><div class="cov">' + I("mus") + '</div><b><span class="t1">' + L("Gece Yolculuğu", "Night Journey") + '</span></b><small>Mavi Kuşlar</small><div class="pb"><i></i></div><div class="cc"><span>' + I("pv") + "</span><span>" + I("pau") + '</span><span data-k="next">' + I("nx") + "</span></div></div>" +
    '<div class="apg a-cha" data-k="pcha"><div class="hd"><span class="av">AY</span>Ayşe Yılmaz</div><div class="bub">' + L("Az kaldı, geliyorum", "Almost there") + '</div><div class="bub m">' + L("Kapıda kod var mı?", "Is there a door code?") + '</div><div class="bub" data-k="code">' + L("Kapı kodu: 4821#", "Door code: 4821#") + '</div><div class="cpm" data-k="cpm"><span data-k="copy">' + L("Kopyala", "Copy") + "</span><span>" + L("Yanıtla", "Reply") + "</span></div></div>" +
    '<div class="hu" data-k="hu"><div class="rw"><span data-k="huic"></span><div><b data-k="hut"></b><div data-k="hub"></div></div></div><div class="me" data-k="hume"></div></div>' +
    '<div class="rng" data-k="rng"><span class="bl">' + I("bell") + "</span><b>" + L("Telefonun aranıyor", "Finding your phone") + '</b><span class="stp" data-k="stop">' + L("Durdur", "Stop") + "</span></div></div>";

  var desk = '<div class="desk"><div class="mbar"><b data-k="mapp"></b>' + ["Dosya|File", "Düzen|Edit", "Görünüm|View", "Pencere|Window"].map(function (m) { m = m.split("|"); return "<span>" + L(m[0], m[1]) + "</span>"; }).join("") + '<div class="r">' + I("syn") + I("wifi") + I("bat") + '<span data-k="clock"></span></div></div>' +
    '<div class="win w-syn" data-k="wsyn">' + TL + '<div class="side"><div class="brand2">' + ap("syn", "syn") + "<div><b>Synapse</b><small><i class=\"dot\"></i>" + L("Bağlı", "Connected") + '</small></div></div><div class="cap">' + L("Telefon", "Phone") + "</div>" + nv("grid", "Pano", "Dashboard", "a") + nv("tel", "Çağrılar", "Calls") + nv("msg", "Mesajlar", "Messages") + nv("bell", "Bildirimler", "Notifications", 2) + nv("pic", "Fotoğraflar", "Photos") + '<div data-k="navmir">' + nv("mir", "Ekran Yansıtma", "Mirroring") + '</div><div class="cap">' + L("Bağlantı", "Connection") + "</div>" + nv("link", "Eşleşme", "Pairing", 1) + PCO(nv("gear", "Ayarlar", "Settings")) + '</div><div class="main"><div class="tb"><div><b>' + L("Pano", "Dashboard") + '</b><small>' + O("Galaxy S24 FE", '<i class="dot"></i>' + L("Galaxy S24 FE bağlı", "Galaxy S24 FE connected")) + '</small></div><div class="btns2"><span data-k="ringb">' + I("spk") + PCO(L("Telefonu Bul", "Find my phone")) + "</span><span>" + O(I("doc"), I("up") + L("Dosya Gönder", "Send a file")) + "</span><span>" + I("link") + PCO(L("Linki Gönder", "Send link")) + '</span></div></div>' +
    '<div class="cd hero2"><div class="mph"></div><div><h6>Galaxy S24 FE</h6><i class="dot"></i>' + L("Bağlı · uçtan uca şifreli", "Connected · end-to-end encrypted") + '<br><span class="pill">' + I("bat") + L("%82", "82%") + '</span><span class="pill b" data-k="clipp">' + I("clip") + L("Pano eşitleniyor", "Clipboard synced") + '</span></div></div><div class="t3"><div class="cd"><span class="sq" style="--q:#30b85a">' + I("tel") + '</span><b>Burak Demir</b><small>' + L("Son arama", "Last call") + '</small></div><div class="cd"><span class="sq">' + I("msg") + "</span><b>Ayşe Yılmaz</b><small>" + L("Son mesaj", "Last message") + '</small></div><div class="cd"><span class="sq" style="--q:#ff8a00">' + I("bell") + "</span><b>2</b><small>" + L("Bildirim", "Notifications") + '</small></div></div><div class="cd np2"><span class="art">' + I("mus") + "</span><div><b class=\"t1\">" + L("Gece Yolculuğu", "Night Journey") + '</b><small>Mavi Kuşlar</small></div><div class="ct">' + I("pv") + I("pau") + I("nx") + "</div></div>" + PCO('<div class="cd snc"><span class="sq">' + I("up") + "</span><div><b>" + L("Telefona dosya gönder", "Send a file to the phone") + "</b><small>" + L("Dosyaları bu karta sürükleyip bırak ya da seç.", "Drop files on this card or choose them.") + "</small></div></div>") + '<div class="dropz" data-k="dropz">' + I("down") + L("Telefona göndermek için bırak", "Drop to send to the phone") + "</div></div></div>" +
    '<div class="win w-not" data-k="wnot"><div class="notes">' + TL + PCO('<span class="wt">' + ap("not", "lines") + L("Notlar", "Notes") + "</span>") + notes + "</div></div>" +
    '<div class="win w-sli" data-k="wsli">' + TL + '<div class="sb">' + PCO(ap("sli", "sli")) + L("Ekip sunumu", "Team presentation") + "</div>" + slides.map(function (s, i) { return '<div class="sl" data-k="sl' + i + '" style="--s:' + s[0] + '"><h6>' + L(s[1], s[2]) + "</h6>" + (s[3] ? "<p>" + L(s[3], s[4]) + "</p>" : "") + s[5] + "</div>"; }).join("") + "</div>" +
    '<div class="win w-fil" data-k="wfil">' + TL + '<div class="sb">' + PCO(ap("fol", "fol")) + L("Belgeler", "Documents") + "</div>" + PCO('<div class="adr">' + I("arr") + I("chu") + "<span>" + I("fol") + L("Belgeler", "Documents") + "</span></div>") + '<div class="fs"><div class="fi" data-k="pdf"><div class="pg">PDF</div><span>' + L("rapor.pdf", "report.pdf") + '</span></div><div class="fi"><div class="pg" style="--k:#1f9d49">XLS</div><span>' + L("bütçe.xlsx", "budget.xlsx") + '</span></div></div></div><div class="pg drag" data-k="drag">PDF</div>' +
    '<div class="win w-mir" data-k="wmir">' + TL + '<div class="sb"></div><div class="hold"></div>' + PCO('<span class="mt"><i class="dot"></i>Galaxy S24 FE</span><span class="mn"><i>' + I("grid") + "</i><i>" + I("hom") + "</i><i>" + I("arr") + "</i></span>") + "</div>" +
    '<div class="ban" data-k="ban">' + PCO('<div class="th">' + ap("syn", "syn") + "Synapse" + I("x") + "</div>") + '<div class="rw">' + ap("cha", "msg") + "<div><b>Ayşe Yılmaz</b><div>" + L("Akşam 8 gibi orada mısın?", "Will you be there around 8?") + '</div></div></div><div class="rp" data-k="rp"><div><span class="fld"><span class="ph">' + L("Yanıt yaz", "Type a reply") + '</span><span data-k="rtext"></span><i class="car" style="background:var(--blue)"></i></span><span class="snd" data-k="snd">' + I("up") + "</span></div></div></div>" +
    '<div class="dlg" data-k="dlg"><span class="lk">' + I("lock") + "</span><b>" + L("Yükleyici değişiklik yapmak istiyor.", "Installer wants to make changes.") + "</b><p>" + L("İzin vermek için parolanı gir.", "Enter your password to allow this.") + '</p><div class="fl">' + L("Kullanıcı", "User") + '</div><div class="fl fo"><span data-k="pw"></span><i class="car" style="background:#333"></i></div><div class="bt"><span>' + L("Vazgeç", "Cancel") + "</span><span>" + L("Tamam", "OK") + "</span></div></div>" +
    '<div class="done" data-k="done">' + I("ok") + L("Yükleme tamamlandı", "Installation complete") + "</div>" +
    '<div class="dock"><span class="ap sta"><i></i><i></i><i></i><i></i></span>' + ap("fol", "fol", "dfil") + ap("web", "comp") + ap("cha", "msg") + ap("not", "lines", "dnot") + ap("sli", "sli", "dsli") + ap("mus", "mus") + ap("set", "gear") + ap("syn", "syn", "dsyn") + '<div class="tray">' + I("chu") + I("syn") + I("wifi") + I("spk") + '<span><span data-k="clock"></span><br><span data-k="dshort"></span></span></div></div>' +
    '<div class="ptr" data-k="ptr"><svg width="17" height="24" viewBox="0 0 17 24"><path d="M1.500 1.500v17l4.300-3.900 2.700 6.400 3-1.300-2.700-6.200 5.900-.300z" fill="#111" stroke="#fff" stroke-width="1.500" stroke-linejoin="round"/></svg></div></div>';

  var row = function (icon, t, d, k) { return '<div class="ro"' + (k ? ' data-k="' + k + '"' : "") + ">" + icon + "<div><b>" + t + "</b><small>" + d + '</small></div><span class="ch">' + I("ch") + "</span></div>"; };
  var keys = function (s) { return "<div>" + s.split("").map(function (c) { return '<i data-c="' + c + '">' + c + "</i>"; }).join("") + "</div>"; };
  var iphone = '<div class="scrn"><div class="sts" data-k="ist"><span class="t" data-k="clock"></span><span>' + I("sig") + '<b class="net5">5G</b>' + I("wifi", "wf") + I("bat") + '</span></div><div class="isl" data-k="isl">' + I("face", "s") + I("ok", "k") + "</div>" +
    '<div class="pgx" data-k="phome"><h5>' + O("MacBook Air", PCNAME) + '</h5><div class="sbt">' + O(L("Mac ile", "With Mac"), L("Windows ile", "With Windows")) + '</div><div class="gl hh"><span class="orb">' + O(I("lap"), I("disp")) + '</span><b data-k="hst"></b><small data-k="hsub"></small></div><div class="t3i"><div class="gl"><span class="sq" style="--q:#30b85a">' + I("lock") + "</span><b>" + L("Şifreli", "Encrypted") + "</b><small>" + L("Bağlantı", "Connection") + '</small></div><div class="gl"><span class="sq">' + I("wifi") + '</span><b data-k="hnet"></b><small>' + L("Ağ", "Network") + '</small></div><div class="gl"><span class="sq" style="--q:#ff8a00">' + I("win") + "</span><b>3</b><small>" + L("Açık pencere", "Open windows") + '</small></div></div><div class="gl">' + row('<span class="sq">' + O(I("lap"), I("disp")) + "</span>", L("Bilgisayarı kullan", "Use the computer"), L("Bir pencereyi telefonda aç", "Open a window on the phone"), "huse") + '</div><div class="sh">' + L("Ev dışından erişim", "Access from outside") + '</div><div class="gl"><div class="ro"><span class="sq">' + I("globe") + "</span><div><b>" + L("Mobil veride de bağlan", "Connect on mobile data") + "</b><small>Tailscale</small></div><span class=\"sw\"></span></div></div></div>" +
    '<div class="pgx r" data-k="plist"><h5>' + L("Bilgisayarı kullan", "Use the computer") + '</h5><div class="sbt">' + O(L("MacBook Air'deki bir pencereyi telefonda aç", "Open a MacBook Air window on the phone"), L("Bilgisayardaki bir pencereyi telefonda aç", "Open a window from the PC on the phone")) + '</div><div class="sh">' + L("Tüm ekran", "Whole screen") + '</div><div class="gl">' + row('<span class="sq">' + I("disp") + "</span>", O(L("Yerleşik Ekran", "Built-in Display"), L("Harici ekran", "External display")), L("Ekranın tamamı", "The whole screen") + " · " + O("2560×1664", "2560×1440"), "rdisp") + '</div><div class="sh">' + L("Pencereler", "Windows") + '</div><div class="gl">' + row(ap("not", "lines"), L("Notlar", "Notes"), L("Alışveriş listesi", "Shopping list"), "rnot") + row(ap("web", "comp"), L("Tarayıcı", "Browser"), L("Hava durumu", "Weather")) + row(ap("sli", "sli"), L("Sunum", "Slides"), L("Ekip sunumu", "Team presentation")) + '</div><div class="sh">' + L("Diğer uygulamalar", "Other apps") + '</div><div class="gl">' + row(ap("mus", "mus"), L("Müzik", "Music"), L("Açmak için dokun", "Tap to open")) + row(ap("set", "gear"), L("Ayarlar", "Settings"), L("Açmak için dokun", "Tap to open")) + "</div></div>" +
    '<div class="pgx strm" data-k="pstr"><div class="cap2 l"><span>' + I("x") + "</span><span>" + I("menu") + '</span></div><div class="cap2 rr"><span>' + I("more") + '</span><span data-k="kbb">' + I("kb") + '</span></div><div class="notes fit" data-k="pnot">' + notes + '</div><div class="kb" data-k="kb">' + keys("qwertyuiop") + keys("asdfghjkl") + "<div><i class=\"g\">⇧</i>" + "zxcvbnm".split("").map(function (c) { return '<i data-c="' + c + '">' + c + "</i>"; }).join("") + '<i class="g">⌫</i></div><div><i class="g">' + O("⌘", "Ctrl") + '</i><i class="g">123</i><i class="sp" data-c=" ">' + L("boşluk", "space") + '</i><i class="g">↵</i></div></div></div>' +
    '<div class="landp" data-k="land"><div class="fr">' + desk + '</div><span class="sb2" style="left:22px;top:52px">' + I("x") + '</span><span class="sb2" style="left:22px;top:150px">' + I("menu") + '</span><span class="sb2" style="right:22px;top:52px">' + I("more") + '</span><span class="sb2" style="right:22px;top:150px">' + I("kb") + "</span></div>" +
    '<div class="shd" data-k="shd"></div><div class="sheet" data-k="sheet">' + I("lock") + "<b>" + L("MacBook Air parola istiyor", "MacBook Air wants its password") + "</b><p>" + L("Yükleyici değişiklik yapmak istiyor.", "Installer wants to make changes.") + '</p><div class="go" data-k="go">' + I("face") + L("Face ID ile onayla", "Approve with Face ID") + '</div><div class="no">' + L("Bilgisayarın başında gireceğim", "I'll enter it at the computer") + "</div></div></div>";

  box.innerHTML = '<div class="stage" aria-hidden="true"><div class="mac"><div class="lid">' + desk + '</div><div class="mfoot"></div></div>' +
    '<div class="lnk"><div class="nd">' + I("wifi", "wf") + I("globe", "gb") + '</div><span class="llb"><span class="hm">' + L("Ev ağı", "Home network") + '</span><span class="aw">Tailscale</span><br>' + L("şifreli", "encrypted") + "</span></div>" +
    '<div class="phone"><div class="shake"><div class="bod ios" data-k="ios">' + iphone + '</div><div class="bod and" data-k="and"><div class="scrn">' + android + "</div></div></div></div>" +
    '<div class="watch" data-k="watch"><div class="cs"><div class="fc"><div class="tm" data-k="clock"></div><div class="nxt" data-k="wnx">' + I("ch") + L("İleri", "Next") + '</div><div class="sm"><span>' + I("bk") + "</span><span>" + I("beg") + "</span><span>" + I("black") + "</span></div></div></div></div>" +
    '<div class="pkt"></div><div class="tch"></div></div>';
  var stage = box.firstChild, mac = stage.querySelector(".mac"), md = mac.querySelector(".desk"), pkt = stage.querySelector(".pkt"), tch = stage.querySelector(".tch");
  mac.querySelector(".hold").innerHTML = android;        // the mirrored phone, on the Mac
  stage.querySelector(".landp .w-mir").remove();         // not needed in the phone's copy of the Mac

  /* ---------- helpers ---------- */
  var all = function (k) { return Array.prototype.slice.call(stage.querySelectorAll('[data-k="' + k + '"]')); };
  var on = function (k, c) { all(k).forEach(function (e) { e.classList.add(c || "on"); }); };
  var off = function (k, c) { all(k).forEach(function (e) { e.classList.remove(c || "on"); }); };
  var html = function (k, h) { all(k).forEach(function (e) { e.innerHTML = h; }); };
  var st = function (c, v) { stage.classList.toggle(c, v); };
  var one = function (sel) { return typeof sel === "string" ? stage.querySelector(sel) : sel; };
  var inMac = function (k) { return md.querySelector('[data-k="' + k + '"]'); };
  var inPh = function (k) { return stage.querySelector('.phone [data-k="' + k + '"]'); };
  // the middle of an element in the coordinates of a (possibly scaled, never rotated) parent
  function at(el, root, fx, fy) {
    var r = el.getBoundingClientRect(), R = root.getBoundingClientRect(), s = R.width / root.offsetWidth || 1;
    return [(r.left + r.width * (fx == null ? .5 : fx) - R.left) / s, (r.top + r.height * (fy == null ? .5 : fy) - R.top) / s];
  }
  var move = function (el, p) { el.style.transform = "translate(" + p[0].toFixed(1) + "px," + p[1].toFixed(1) + "px)"; };

  // The Notes window takes the phone's shape: the new box is laid out at once, then played from the old one with transforms alone.
  // The frame is scaled and its contents are scaled back by the same amount, so nothing in it is stretched on the way.
  var ease = function (u) { return 1 - Math.pow(1 - u, 3.4); };
  function swap(fit) {
    all("wnot").forEach(function (e) {
      var inn = e.firstChild, was = [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight], A = [], B = [];
      (e._run || []).forEach(function (m) { m.cancel(); }); e._run = [];
      if (e.classList.contains("fit") === fit) return;
      e.classList.toggle("fit", fit);
      if (REDUCED || !e.classList.contains("on") || !e.animate) return;
      var now = [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight];
      for (var i = 0; i <= 24; i++) {
        var u = 1 - ease(i / 24), sx = 1 + (was[2] / now[2] - 1) * u, sy = 1 + (was[3] / now[3] - 1) * u;
        A.push({ transformOrigin: "0 0", transform: "translate(" + (was[0] - now[0]) * u + "px," + (was[1] - now[1]) * u + "px) scale(" + sx + "," + sy + ")" });
        B.push({ transform: "scale(" + 1 / sx + "," + 1 / sy + ")" });
      }
      e._run = [e.animate(A, 700), inn.animate(B, 700)]; e._run.forEach(play);
    });
  }

  /* ---------- time: waits stop while paused or off screen, and end when another scene starts ---------- */
  var gen = 0, held = false, vis = false, STOP = {};
  function clockFor(g) {
    var t = {
      wait: function (ms) {
        return new Promise(function (res, rej) {
          if (REDUCED) return g === gen ? res() : rej(STOP);
          var left = ms, last = performance.now();
          (function step() {
            if (g !== gen) return rej(STOP);
            var now = performance.now(), run = vis && !held;
            if (run) left -= Math.min(now - last, 120);
            last = now;
            if (left <= 0 && run) res(); else setTimeout(step, run ? Math.min(40, Math.max(left, 4)) : 250);
          })();
        });
      },
      tap: async function (el, long) {
        move(tch, at(el, stage)); tch.classList.add("on");
        await t.wait(780); move(tch, at(el, stage)); tch.classList.add("dn");
        await t.wait(long ? 750 : 170); tch.classList.remove("dn");
      },
      lift: function () { tch.classList.remove("on"); },
      // the Mac's pointer (and its copy on the phone)
      point: async function (el, fx, fy) { var p = at(el, md, fx, fy); all("ptr").forEach(function (c) { move(c, p); }); await t.wait(850); },
      click: async function () { on("ptr", "dn"); await t.wait(160); off("ptr", "dn"); },
      fly: async function (icon, a, b) {
        pkt.innerHTML = I(icon);
        var p = at(a, stage), q = at(b, stage), lift = Math.min(p[1], q[1]) - 60, f = [];
        if (!REDUCED) {
          for (var i = 0; i <= 12; i++) { var u = i / 12, v = 1 - u; f.push({ opacity: i === 0 || i === 12 ? 0 : 1, transform: "translate(" + (v * v * p[0] + 2 * v * u * (p[0] + q[0]) / 2 + u * u * q[0]) + "px," + (v * v * p[1] + 2 * v * u * lift + u * u * q[1]) + "px) scale(" + (i === 0 || i === 12 ? .4 : 1) + ")" }); }
          play(pkt.animate(f, { duration: 950, easing: "cubic-bezier(.45,0,.3,1)" }));
        }
        await t.wait(860);
      },
      type: async function (k, text, press) {
        if (REDUCED) return html(k, text);
        for (var i = 1; i <= text.length; i++) {
          var c = text[i - 1].toLowerCase();
          if (press) stage.querySelectorAll(".kb .pr").forEach(function (e) { e.classList.remove("pr"); });
          if (press) stage.querySelectorAll('.kb [data-c="' + c + '"]').forEach(function (e) { e.classList.add("pr"); });
          html(k, text.slice(0, i));
          await t.wait(press ? 135 : 60);
        }
        stage.querySelectorAll(".kb .pr").forEach(function (e) { e.classList.remove("pr"); });
      }
    };
    return t;
  }
  // everything started from script, so that Pause and the next scene can stop it
  var moving = [];
  function play(a) { moving = moving.filter(function (m) { return m.playState === "running" || m.playState === "paused"; }); moving.push(a); if (held) a.pause(); }

  var STATES = ["on", "hit", "fit", "fid", "ok", "was", "dn", "nx", "mob", "w", "dk", "hop", "sel", "a2"];
  function reset(kind) {
    moving.forEach(function (m) { m.cancel(); }); moving = []; swap(false);
    all2("[data-k], .cap2 span").forEach(function (e) { STATES.forEach(function (c) { e.classList.remove(c); }); });
    tch.classList.remove("on", "dn");
    ["land", "away", "conn", "ringing", "wrist"].forEach(function (c) { st(c, false); });
    ["ntext", "rtext", "pw", "hume"].forEach(function (k) { html(k, ""); });
    all("drag").forEach(function (e) { e.style.cssText = ""; });
    all("ptr").forEach(function (e) { e.style.transform = ""; });
    html("mapp", "Synapse"); html("hst", L("Bağlandı", "Connected")); html("hsub", L("Ev ağı · uçtan uca şifreli", "Home network · end-to-end encrypted")); html("hnet", L("Ev ağı", "Home"));
    on("wsyn"); on("sl0"); on(kind === "and" ? "and" : "ios"); on("phome"); on("pnot", "fit");
  }
  function all2(s) { return Array.prototype.slice.call(stage.querySelectorAll(s)); }
  function heads(icon, title, body) { html("huic", icon); html("hut", title); html("hub", body); on("hu"); }

  /* ---------- the scenes ---------- */
  var SCENES = [
    { id: "use", g: 0, icon: "win", tab: ["Pencere kullan", "Use a window"], cap: ["Mac'teki pencere telefonuna sığar", "The Mac's window fits your phone"], txt: ["Pencereyi seç; Mac onu telefonun ekranına göre boyutlandırsın. Telefonda yazdığın Mac'te yazılır.", "Pick a window and the Mac resizes it for your phone. What you type on the phone is typed on the Mac."],
      run: async function (t) {
        off("wsyn"); on("wnot"); off("phome"); on("plist"); html("mapp", L("Notlar", "Notes"));
        await t.wait(1100); await t.tap(inPh("rnot")); on("rnot", "hit"); await t.wait(200); t.lift();
        off("plist"); on("pstr"); on("ist", "w"); swap(true);
        await t.wait(1200); await t.tap(inPh("kbb")); on("kbb", "hit"); on("kb"); t.lift();
        await t.wait(700); await t.type("ntext", isTr() ? "peynir ve ekmek" : "cheese and bread", true); await t.wait(500);
      } },
    { id: "screen", g: 0, icon: "disp", tab: ["Tüm ekran", "Whole screen"], cap: ["Mac ekranının tamamı telefonda", "The whole Mac screen on the phone"], txt: ["Telefonu yan çevir, Mac'in ekranını kullan. Dokunduğun yere tıklanır.", "Turn the phone sideways and use the Mac's screen. Where you tap, it clicks."],
      run: async function (t) {
        off("phome"); on("plist"); await t.wait(900); await t.tap(inPh("rdisp")); on("rdisp", "hit"); await t.wait(200); t.lift();
        on("land"); on("ist", "w"); st("land", true); await t.wait(1300);
        await t.tap(inPh("dsli")); await t.point(inMac("dsli")); await t.click(); on("dsli", "hop"); await t.wait(250); off("dsli", "hop"); on("wsli"); html("mapp", L("Sunum", "Slides"));
        await t.wait(1000); await t.tap(inPh("wsli")); await t.point(inMac("wsli")); await t.click(); on("sl0", "was"); off("sl0"); on("sl1"); t.lift(); await t.wait(900);
      } },
    { id: "auth", g: 0, mac: true, icon: "face", tab: ["Parola onayı", "Password approval"], cap: ["Parolayı Face ID ile onayla", "Approve a password with Face ID"], txt: ["macOS parola sorunca telefonuna gelir. Kayıtlı parola Face ID ya da parmak iziyle açılır, şifreli gider.", "When macOS asks for a password, it comes to your phone. The saved one opens with Face ID or a fingerprint and is sent encrypted."],
      run: async function (t) {
        await t.wait(700); on("dlg"); await t.wait(800); await t.fly("lock", inMac("dlg"), one(".phone")); on("shd"); on("sheet");
        await t.wait(1000); await t.tap(inPh("go")); on("go", "hit"); await t.wait(150); off("go", "hit"); t.lift(); if (REDUCED) return;
        on("isl", "fid"); await t.wait(1100); on("isl", "ok"); await t.wait(650); off("isl", "fid"); off("isl", "ok"); await t.fly("key", one(".phone"), inMac("dlg"));
        await t.type("pw", "••••••••"); await t.wait(450); off("sheet"); off("shd"); off("dlg"); await t.wait(500); on("done"); await t.wait(600);
      } },
    { id: "away", g: 0, icon: "globe", tab: ["Evden uzakta", "Away from home"], cap: ["Dışarıdayken de bağlı kalır", "It stays connected when you're out"], txt: ["Wi-Fi'dan çıkınca bağlantı mobil veride, kendi Tailscale hesabın üzerinden yeniden kurulur.", "When you leave Wi-Fi, the connection comes back over mobile data through your own Tailscale account."],
      run: async function (t) {
        off("wsyn"); swap(true); on("wnot"); html("mapp", L("Notlar", "Notes")); html("ntext", isTr() ? "peynir" : "cheese");
        await t.wait(1400); on("ist", "mob"); st("conn", true); html("hst", L("Yeniden deneniyor", "Reconnecting")); html("hsub", O("MacBook Air", PCNAME)); html("hnet", "…");
        await t.wait(1700); st("conn", false); st("away", true); html("hst", L("Bağlandı", "Connected")); html("hsub", L("Uzak · uçtan uca şifreli", "Remote · end-to-end encrypted")); html("hnet", L("Uzak", "Remote"));
        await t.wait(1300); await t.tap(inPh("huse")); on("huse", "hit"); await t.wait(180); t.lift(); off("phome"); on("plist"); await t.wait(800); await t.tap(inPh("rnot")); on("rnot", "hit"); await t.wait(180); t.lift(); off("plist"); on("pstr"); on("ist", "w"); await t.wait(1000);
      } },
    { id: "watch", g: 0, icon: "sli", tab: ["Saatten kumanda", "Watch remote"], cap: ["Sunumu saatinden yönet", "Run a presentation from your watch"], txt: ["Apple Watch ve Galaxy Watch sunumu, medyayı ve imleci yönetir. Saat, telefon üzerinden bağlanır.", "Apple Watch and Galaxy Watch control slides, media and the pointer. The watch connects through the phone."],
      run: async function (t) {
        off("wsyn"); on("wsli"); html("mapp", L("Sunum", "Slides")); await t.wait(500); on("watch"); st("wrist", true); await t.wait(1000);
        for (var i = 0; i < 2; i++) { await t.tap(one('[data-k="wnx"]')); on("wnx", "hit"); await t.wait(160); off("wnx", "hit"); on("sl" + i, "was"); off("sl" + i); on("sl" + (i + 1)); await t.wait(1300); }
        t.lift();
      } },
    { id: "notif", g: 1, icon: "msg", tab: ["Bildirim ve yanıt", "Notifications"], cap: ["Mesaja Mac'ten yanıt ver", "Reply from the Mac"], txt: ["Android telefonuna gelen bildirim Mac'te de görünür. Klavyeden yaz, yanıt telefondan gitsin.", "Notifications on your Android phone show on the Mac too. Type your reply and the phone sends it."],
      run: async function (t) {
        await t.wait(1000); heads(ap("cha", "msg"), "Ayşe Yılmaz", L("Akşam 8 gibi orada mısın?", "Will you be there around 8?")); await t.wait(700);
        await t.fly("msg", one(".phone .hu"), inMac("wsyn")); on("ban"); await t.wait(800); await t.point(inMac(win ? "rp" : "ban"), win ? .7 : .6, .5); await t.click(); on("rp"); await t.wait(500);
        var reply = isTr() ? "Evet, masayı ayırttım" : "Yes, I booked a table"; await t.type("rtext", reply); await t.point(inMac("snd")); await t.click(); if (!REDUCED) off("ban"); await t.fly("up", inMac("ban"), one(".phone .hu"));
        html("hume", L("Sen: Evet, masayı ayırttım", "You: Yes, I booked a table")); on("hume"); await t.wait(700);
      } },
    { id: "mirror", g: 1, icon: "mir", tab: ["Ekran yansıtma", "Mirroring"], cap: ["Telefonu fareyle kullan", "Use the phone with your mouse"], txt: ["Telefonun ekranı Mac'te bir pencerede. Tıkladığın yere telefonda dokunulur.", "Your phone's screen in a Mac window. Where you click, the phone is tapped."],
      run: async function (t) {
        await t.wait(900); await t.point(inMac("navmir")); await t.click(); await t.wait(200); on("wmir"); await t.wait(1000);
        await t.point(inMac("amus")); await t.click(); on("pmus"); await t.wait(1300); await t.point(inMac("next")); await t.click(); on("next", "hit"); on("pmus", "nx"); all2(".t1").forEach(function (e) { e.innerHTML = L("Sabah Işığı", "Morning Light"); }); await t.wait(250); off("next", "hit"); await t.wait(700);
      } },
    { id: "clip", g: 1, icon: "clip", tab: ["Ortak pano", "Clipboard"], cap: ["Pano iki cihazda ortak", "One clipboard for both devices"], txt: ["Telefonda kopyaladığın metin Mac'in panosuna düşer; tersi de çalışır.", "Text you copy on the phone lands on the Mac's clipboard, and the other way round."],
      run: async function (t) {
        on("pcha"); on("ast", "dk"); on("wnot"); html("mapp", L("Notlar", "Notes")); await t.wait(1200); await t.tap(inPh("code"), true); on("code", "hit"); on("cpm"); await t.wait(500);
        await t.tap(inPh("copy")); on("copy", "hit"); await t.wait(200); t.lift(); off("cpm"); await t.fly("clip", inPh("code"), inMac("line")); on("clipp", "hit"); await t.wait(350);
        await t.point(inMac("line"), .35, .5); await t.click(); await t.wait(250); html("ntext", isTr() ? "Kapı kodu: 4821#" : "Door code: 4821#"); await t.wait(800);
      } },
    { id: "file", g: 1, icon: "doc", tab: ["Dosya gönder", "Send a file"], cap: ["Mac'ten telefona dosya gönder", "Send a file from the Mac to the phone"], txt: ["Dosyayı Synapse penceresine bırak; telefonda İndirilenler/Synapse klasörüne düşer.", "Drop a file on the Synapse window and it lands in Downloads/Synapse on the phone."],
      run: async function (t) {
        on("wfil"); await t.wait(1100); await t.point(inMac("pdf"), .5, .4); on("ptr", "dn"); on("pdf", "sel");
        var a = at(inMac("pdf"), md, .5, .4), b = [330, 225], d = all("drag"); d.forEach(function (e) { move(e, a); void e.offsetWidth; e.style.opacity = .92; }); await t.wait(120);
        d.forEach(function (e) { e.style.transition = "transform 1.1s cubic-bezier(.45,.05,.2,1), opacity .25s"; move(e, b); }); all("ptr").forEach(function (e) { e.style.transitionDuration = "1.1s"; move(e, b); }); await t.wait(500); on("dropz"); await t.wait(850);
        off("ptr", "dn"); all("ptr").forEach(function (e) { e.style.transitionDuration = ""; }); d.forEach(function (e) { e.style.opacity = 0; }); off("dropz"); await t.fly("doc", inMac("dropz"), one(".phone"));
        heads(ap("syn", "syn"), L("Dosya alındı", "File received"), L("rapor.pdf · İndirilenler/Synapse", "report.pdf · Downloads/Synapse")); await t.wait(700);
      } },
    { id: "ring", g: 1, icon: "bell", tab: ["Telefonu bul", "Find my phone"], cap: ["Telefonu Mac'ten çaldır", "Ring the phone from the Mac"], txt: ["Mac'teki düğme telefonun sesini açıp çaldırır. İki taraftan da durdurulur.", "One button on the Mac turns the volume up and rings the phone. Stop it from either side."],
      run: async function (t) {
        await t.wait(900); await t.point(inMac("ringb")); await t.click(); on("ringb", "hit"); await t.fly("bell", inMac("ringb"), one(".phone")); on("rng"); st("ringing", true); await t.wait(2600); if (REDUCED) return;
        st("ringing", false); await t.tap(inPh("stop")); on("stop", "hit"); await t.wait(250); t.lift(); off("rng"); off("ringb", "hit"); await t.wait(300);
      } }
  ];

  // what the caption says when the computer is a Windows PC (the rest is the same on both)
  var PC = {
    use: { cap: ["Bilgisayardaki pencere telefonuna sığar", "The PC's window fits your phone"], txt: ["Pencereyi seç; Windows onu telefonun ekranına göre boyutlandırsın. Telefonda yazdığın bilgisayarda yazılır.", "Pick a window and Windows resizes it for your phone. What you type on the phone is typed on the PC."] },
    screen: { cap: ["Bilgisayar ekranının tamamı telefonda", "The whole PC screen on the phone"], txt: ["Telefonu yan çevir, bilgisayarın ekranını kullan. Dokunduğun yere tıklanır.", "Turn the phone sideways and use the PC's screen. Where you tap, it clicks."] },
    notif: { cap: ["Mesaja Windows'tan yanıt ver", "Reply from Windows"], txt: ["Android telefonuna gelen bildirim Windows bildirimi olarak da görünür. Yanıtı kutuya yaz, telefondan gitsin.", "Notifications on your Android phone show up as Windows notifications too. Type your reply in the box and the phone sends it."] },
    mirror: { txt: ["Telefonun ekranı bilgisayarda ayrı bir pencerede. Tıkladığın yere telefonda dokunulur.", "Your phone's screen in its own window on the PC. Where you click, the phone is tapped."] },
    clip: { txt: ["Telefonda kopyaladığın metin Windows'un panosuna düşer; tersi de çalışır.", "Text you copy on the phone lands on the Windows clipboard, and the other way round."] },
    file: { cap: ["Bilgisayardan telefona dosya gönder", "Send a file from the PC to the phone"], txt: ["Dosyayı Synapse'in panosuna bırak; telefonda İndirilenler/Synapse klasörüne düşer.", "Drop a file on the Synapse dashboard and it lands in Downloads/Synapse on the phone."] },
    ring: { cap: ["Telefonu bilgisayardan çaldır", "Ring the phone from the PC"], txt: ["Bilgisayardaki düğme telefonun sesini açıp çaldırır. İki taraftan da durdurulur.", "One button on the PC turns the volume up and rings the phone. Stop it from either side."] }
  };

  /* ---------- controls ---------- */
  var cap = document.getElementById("stCap"), tabs = document.getElementById("stTabs"), playBtn = document.getElementById("stPlay"), osBar = document.getElementById("stOs"), cur = 0, btns = [];
  var win = /Windows/.test(navigator.userAgent);         // start with the visitor's own kind of computer
  var usable = function (s) { return !(win && s.mac); };
  // the computer turns away and comes back as the other one, the way the phone does
  var turning = null;
  function dress(w) {
    if (turning) { turning.onfinish = null; turning.cancel(); turning = null; }
    if (REDUCED || !gen || !mac.animate || stage.classList.contains("pc") === w) return st("pc", w);
    var half = function (a, b, ms, e) {
      var f = [a, b].map(function (d) { return { transform: (box.classList.contains("tall") ? "scale(.5) " : "") + "translateX(400px) rotateY(" + d + "deg) translateX(-400px)" }; });
      return turning = mac.animate(f, { duration: ms, easing: e });
    };
    half(0, 90, 240, "ease-in").onfinish = function () { st("pc", w); half(90, 0, 380, "cubic-bezier(.2,.8,.2,1)"); };
  }
  function setOs(w) {
    win = w; dress(w); osBar.classList.toggle("w", w);
    osBar.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", (b.dataset.w === "1") === w); });
    tabs.innerHTML = [L("Bilgisayar telefonda", "The computer on your phone"), w ? L("Android telefon Windows'ta", "Your Android phone on Windows") : L("Android telefon Mac'te", "Your Android phone on the Mac")].map(function (title, g) {
      return '<div class="st-g"><p>' + title + "</p><div>" + SCENES.map(function (s, i) { return s.g === g && usable(s) ? '<button type="button" aria-pressed="false" data-i="' + i + '">' + L(s.tab[0], s.tab[1]) + "</button>" : ""; }).join("") + "</div></div>";
    }).join("");
    btns = Array.prototype.slice.call(tabs.querySelectorAll("button"));
    btns.forEach(function (b) { b.addEventListener("click", function () { hold(false); show(+b.dataset.i); }); });
    room();
  }
  function next(i) { do { i = (i + 1) % SCENES.length; } while (!usable(SCENES[i])); return i; }

  // the button under the caption stays where it is from scene to scene: the caption keeps the height of the longest one
  var words = function (s) { var o = win && PC[s.id] || {}, c = o.cap || s.cap, x = o.txt || s.txt; return "<b>" + L(c[0], c[1]) + '</b><span class="tx">' + L(x[0], x[1]) + "</span>"; };
  function room() {
    var now = cap.innerHTML, h = 0; cap.style.minHeight = 0;
    SCENES.filter(usable).forEach(function (s) { cap.innerHTML = words(s); h = Math.max(h, Math.ceil(cap.getBoundingClientRect().height)); });
    cap.innerHTML = now; cap.style.minHeight = h + "px";
  }

  function show(i) {
    var g = ++gen, s = SCENES[i], t = clockFor(g); cur = i;
    btns.forEach(function (b) { var me = +b.dataset.i === i; b.setAttribute("aria-pressed", me); if (me && b.parentNode.scrollWidth > b.parentNode.clientWidth) b.parentNode.scrollTo({ left: b.offsetLeft - b.parentNode.offsetLeft - 20, behavior: "smooth" }); });
    cap.innerHTML = words(s);
    all2(".t1").forEach(function (e) { e.innerHTML = L("Gece Yolculuğu", "Night Journey"); });
    reset(s.g ? "and" : "ios");
    t.wait(500).then(function () { if (g !== gen) throw STOP; return s.run(t); }).then(function () { return t.wait(2600); }).then(function () { if (!REDUCED) show(next(i)); })
      .catch(function (e) { if (e !== STOP) throw e; });
  }
  function hold(v) {
    held = v; stage.classList.toggle("held", v); moving.forEach(function (m) { if (m.playState !== "finished") v ? m.pause() : m.play(); });
    playBtn.innerHTML = v ? '<svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z"/></svg>' + L("Oynat", "Play") : '<svg viewBox="0 0 24 24"><path d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg>' + L("Duraklat", "Pause");
  }
  osBar.querySelectorAll("button").forEach(function (b) { b.addEventListener("click", function () { hold(false); setOs(b.dataset.w === "1"); show(usable(SCENES[cur]) ? cur : 0); }); });
  playBtn.addEventListener("click", function () { hold(!held); });
  if (REDUCED) playBtn.hidden = true;

  /* ---------- size, clock, start ---------- */
  function fit() {
    var tall = innerWidth <= 760; box.classList.toggle("tall", tall);
    stage.style.transform = "scale(" + box.clientWidth / (tall ? 400 : 1140) + ")";
  }
  function clock() {
    var d = new Date(); html("clock", String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"));
    var s = d.toLocaleDateString(isTr() ? "tr-TR" : "en-US", { weekday: "long", day: "numeric", month: "long" }); html("dshort", d.toLocaleDateString(isTr() ? "tr-TR" : "en-US")); html("date", s.charAt(0).toUpperCase() + s.slice(1));
  }
  var wide = innerWidth;
  fit(); addEventListener("resize", function () { fit(); if (innerWidth !== wide) { wide = innerWidth; room(); } }); clock(); setInterval(clock, 10000);
  document.addEventListener("langchange", function () { clock(); room(); show(cur); });
  ST.onScreen(box, function (v) { vis = v; });
  setOs(win); hold(false); show(0);
  window.SynapseStage = { show: show, setOs: function (w) { setOs(w); show(usable(SCENES[cur]) ? cur : 0); }, hold: hold, scenes: SCENES.map(function (s) { return s.id; }) };
})();
