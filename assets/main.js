/* kevinnovation.de – Interaktionen, ohne externe Bibliotheken */
(function () {
  "use strict";

  var root = document.documentElement;
  // ?static = preview without animations (for screenshots)
  var shot = /[?&]static\b/.test(location.search);
  if (shot) root.classList.add("static-shot");
  var reduce = shot || matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---------- Einstieg ---------- */
  requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add("ready"); }); });

  /* ---------- Jahr ---------- */
  $$("#year").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Statistik (Umami, optional) ---------- */
  function trackEvent(name, data) {
    try { if (window.umami && typeof window.umami.track === "function") window.umami.track(name, data); } catch (e) {}
  }

  /* ---------- Toast ---------- */
  var toastEl = $(".toast"), toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2600);
  }

  function copy(text, msg) {
    var done = function () { toast(msg || "Email copied. Talk soon."); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { toast(text); });
    } else {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast(text); }
      ta.remove();
    }
  }
  $$("[data-copy]").forEach(function (b) { b.addEventListener("click", function () { copy(b.getAttribute("data-copy")); }); });

  /* ---------- Navigation: Rand beim Scrollen, aktiver Link ---------- */
  var nav = $(".nav");
  var navLinks = $$(".nav nav a");
  var sections = navLinks.map(function (a) { return $(a.getAttribute("href")); }).filter(Boolean);

  /* ---------- Kompaktes Menü (schmale Bildschirme) ---------- */
  var menuBtn = $(".menu-btn");
  function setMenu(open) {
    if (!nav || !menuBtn) return;
    nav.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  if (nav && menuBtn) {
    menuBtn.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
    navLinks.forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menuBtn.focus(); }
    });
    document.addEventListener("click", function (e) {
      if (nav.classList.contains("open") && !nav.contains(e.target)) setMenu(false);
    });
    var wide = matchMedia("(min-width: 901px)");
    var onWide = function () { if (wide.matches) setMenu(false); };
    if (wide.addEventListener) wide.addEventListener("change", onWide); else if (wide.addListener) wide.addListener(onWide);
  }

  /* ---------- Optionales Porträt: nur zeigen, wenn die Datei existiert ---------- */
  $$(".portrait[data-src]").forEach(function (box) {
    var img = new Image();
    img.alt = box.getAttribute("data-alt") || "";
    img.decoding = "async";
    img.onload = function () { box.appendChild(img); box.hidden = false; };
    img.src = box.getAttribute("data-src");
  });

  /* ---------- Aurora (WebGL) ---------- */
  (function aurora() {
    var canvas = $(".aurora"), hero = $("#hero");
    if (!canvas || reduce) return;
    var gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return;

    var vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    var fs = [
      "precision mediump float;",
      "uniform vec2 r;uniform float t;uniform vec2 m;",
      "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
      "float n(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);",
      " return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}",
      "float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}",
      "void main(){",
      " vec2 p=(gl_FragCoord.xy-.5*r)/r.y;",
      " float T=t*.045;",
      " vec2 q=vec2(fbm(p*1.4+vec2(T,-T*.6)),fbm(p*1.4+vec2(-T*.8,T)+4.2));",
      " vec2 w=vec2(fbm(p*1.1+q*1.8+vec2(T*1.6,0.)+m*.25),fbm(p*1.1+q*1.8+vec2(0.,-T*1.3)+3.1));",
      " float f=fbm(p*1.3+w*1.4);",
      " vec3 blue=vec3(.16,.59,1.),violet=vec3(.75,.35,.95),pink=vec3(1.,.22,.37),teal=vec3(.39,.82,1.);",
      " vec3 col=mix(blue,violet,smoothstep(.25,.75,w.x));",
      " col=mix(col,pink,smoothstep(.55,.95,w.y)*.7);",
      " col=mix(col,teal,smoothstep(.6,.9,q.x)*.35);",
      " float band=smoothstep(.35,.9,f)*(.55+.45*sin(p.x*1.5+T*3.));",
      " float vig=smoothstep(1.25,.15,length(p*vec2(.75,1.25)+vec2(0.,.12)));",
      " col*=(band*1.5+.12)*vig;",
      " col+=vec3(.043,.047,.063)*(1.-vig*.6);",
      " gl_FragColor=vec4(col,1.);",
      "}"
    ].join("\n");

    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    }
    var v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) return;
    var pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uR = gl.getUniformLocation(pr, "r"), uT = gl.getUniformLocation(pr, "t"), uM = gl.getUniformLocation(pr, "m");

    var scale = 0.5, visible = true, raf = 0, start = performance.now();
    var mouse = [0, 0], target = [0, 0];

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.max(1, Math.round(hero.clientWidth * dpr * scale));
      var hh = Math.max(1, Math.round(hero.clientHeight * dpr * scale));
      if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; gl.viewport(0, 0, w, hh); }
    }
    function frame(now) {
      raf = 0;
      if (!visible || document.hidden) return;
      mouse[0] += (target[0] - mouse[0]) * 0.04;
      mouse[1] += (target[1] - mouse[1]) * 0.04;
      gl.uniform2f(uR, canvas.width, canvas.height);
      gl.uniform1f(uT, (now - start) / 1000);
      gl.uniform2f(uM, mouse[0], mouse[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(frame);
    }
    function play() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); }

    resize();
    addEventListener("resize", resize);
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      target[0] = (e.clientX - r.left) / r.width - 0.5;
      target[1] = 0.5 - (e.clientY - r.top) / r.height;
    });
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; play(); }).observe(hero);
    document.addEventListener("visibilitychange", play);
    canvas.classList.add("on");
    play();
  })();

  /* ---------- Statement: words light up on scroll ---------- */
  var scrub = $(".scrub"), words = [];
  if (scrub) {
    var hl = ["tools,", "pipelines", "architecture", "AI"];
    var parts = scrub.textContent.trim().split(/\s+/);
    scrub.textContent = "";
    parts.forEach(function (w, i) {
      var s = document.createElement("span");
      s.className = "w" + (hl.indexOf(w) >= 0 ? " hl" : "");
      s.textContent = w;
      scrub.appendChild(s);
      if (i < parts.length - 1) scrub.appendChild(document.createTextNode(" "));
      words.push(s);
    });
    if (reduce) words.forEach(function (s) { s.classList.add("lit"); });
  }
  function updateScrub() {
    if (!scrub || reduce) return;
    var r = scrub.getBoundingClientRect(), vh = innerHeight;
    var p = clamp((vh * 0.8 - r.top) / (r.height + vh * 0.25), 0, 1);
    var n = Math.round(p * words.length);
    for (var i = 0; i < words.length; i++) words[i].classList.toggle("lit", i < n);
  }

  /* ---------- Reveal + counters ---------- */
  function countUp(el) {
    var since = el.getAttribute("data-count-since");
    var to = since ? new Date().getFullYear() - parseInt(since, 10) : parseInt(el.getAttribute("data-count"), 10);
    var fmt = function (v) { return v.toLocaleString("en-US"); };
    if (reduce) { el.textContent = fmt(to); return; }
    var t0 = performance.now(), dur = 1600;
    (function step(now) {
      var k = clamp((now - t0) / dur, 0, 1);
      el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 4))));
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  var counters = $$("[data-count], [data-count-since]");

  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        $$("[data-count], [data-count-since]", e.target).forEach(countUp);
        io.unobserve(e.target);
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -60px 0px" });
    $$(".reveal").forEach(function (el) {
      var idx = el.parentElement ? $$(":scope > .reveal", el.parentElement).indexOf(el) : 0;
      el.style.transitionDelay = clamp(idx, 0, 5) * 90 + "ms";
      io.observe(el);
    });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
    counters.forEach(countUp);
  }

  /* ---------- Lichtkegel auf Kacheln ---------- */
  if (finePointer) {
    $$(".spot").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--x", (e.clientX - r.left) + "px");
        el.style.setProperty("--y", (e.clientY - r.top) + "px");
      });
    });
  }

  /* ---------- Detox Launcher: Schweben nur wenn sichtbar, Parallaxe der Ebenen ---------- */
  (function detox() {
    var stage = $(".dx-stage");
    if (!stage) return;
    var card = stage.closest(".feature");
    if ("IntersectionObserver" in window && !reduce) {
      new IntersectionObserver(function (entries) {
        card.classList.toggle("dx-live", entries[0].isIntersecting);
      }).observe(card);
    }
    if (!finePointer || reduce) return;
    var layers = $$(".dx-layer", stage).map(function (el) {
      return { el: el, d: parseFloat(el.getAttribute("data-depth")) || 0 };
    });
    var tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    function tick() {
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;
      layers.forEach(function (l) {
        l.el.style.transform = "translate3d(" + (x * l.d).toFixed(2) + "px," + (y * l.d * 0.7).toFixed(2) + "px,0)";
      });
      raf = (Math.abs(tx - x) > 0.002 || Math.abs(ty - y) > 0.002) ? requestAnimationFrame(tick) : 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(tick); }
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      tx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1);
      ty = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1);
      kick();
    });
    card.addEventListener("pointerleave", function () { tx = 0; ty = 0; kick(); });
  })();

  /* ---------- Magnetische Buttons ---------- */
  if (finePointer && !reduce) {
    $$(".magnetic").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.28;
        var y = (e.clientY - r.top - r.height / 2) * 0.4;
        el.style.transform = "translate(" + x + "px," + y + "px)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  }

  /* ---------- Terminal ---------- */
  (function terminal() {
    var code = $(".term code");
    if (!code) return;
    var script = [
      { c: "cargo build --release" },
      { o: "   Compiling devtool v2.4.0", k: "d", w: 500 },
      { o: "    Finished release in 4.21s", k: "ok", w: 700 },
      { c: "git push origin main" },
      { o: "→ Jenkins: pipeline #2481 started", k: "b", w: 600 },
      { o: "  ✓ checkout   ✓ build   ✓ test", k: "", w: 900 },
      { o: "  ✓ release    green in 1m 12s", k: "ok", w: 700 },
      { c: "" }
    ];
    function line(cls) { var s = document.createElement("span"); if (cls) s.className = cls; code.appendChild(s); return s; }
    function cursor() { var c = document.createElement("span"); c.className = "cursor"; return c; }

    if (reduce) {
      script.forEach(function (s) {
        if ("c" in s) { line("p").textContent = "❯ "; code.appendChild(document.createTextNode(s.c + "\n")); }
        else { line(s.k).textContent = s.o + "\n"; }
      });
      return;
    }

    var running = false, timers = [];
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function run() {
      code.textContent = "";
      var i = 0;
      (function next() {
        if (i >= script.length) { later(run, 4500); return; }
        var s = script[i++];
        if ("c" in s) {
          line("p").textContent = "❯ ";
          var t = document.createTextNode(""); code.appendChild(t);
          var cur = cursor(); code.appendChild(cur);
          if (!s.c) return later(run, 5200); // am Ende Cursor blinken lassen
          var j = 0;
          (function type() {
            t.data = s.c.slice(0, ++j);
            if (j < s.c.length) later(type, 45 + Math.random() * 60);
            else later(function () { cur.remove(); code.appendChild(document.createTextNode("\n")); next(); }, 420);
          })();
        } else {
          later(function () { line(s.k).textContent = s.o + "\n"; next(); }, s.w);
        }
      })();
    }
    new IntersectionObserver(function (es) {
      if (es[0].isIntersecting && !running) { running = true; run(); }
    }, { threshold: 0.3 }).observe(code);
  })();

  /* ---------- Pipeline (Werdegang) ---------- */
  var pipe = $("#pipeline"), track = $(".pipe-track"), stages = $$(".stage"), bar = $(".pipe-progress span"), doneEl = $(".pipe-done");
  var pipeStatic = true, dist = 0;
  var narrow = matchMedia("(max-width: 760px)");

  function layoutPipe() {
    if (!pipe) return;
    pipeStatic = narrow.matches || reduce;
    pipe.classList.toggle("static", pipeStatic);
    if (pipeStatic) { pipe.style.height = ""; track.style.transform = ""; return; }
    dist = Math.max(0, track.scrollWidth - innerWidth);
    pipe.style.height = (innerHeight + dist * 1.1) + "px";
  }
  function updatePipe() {
    if (!pipe) return;
    var done = 0, vw = innerWidth, vh = innerHeight;
    if (pipeStatic) {
      stages.forEach(function (s) {
        var on = s.getBoundingClientRect().top < vh * 0.75;
        s.classList.toggle("passed", on); if (on) done++;
      });
    } else {
      var r = pipe.getBoundingClientRect();
      var total = pipe.offsetHeight - vh;
      var p = total > 0 ? clamp(-r.top / total, 0, 1) : 0;
      var x = p * dist;
      track.style.transform = "translate3d(" + (-x) + "px,0,0)";
      stages.forEach(function (s) {
        var center = s.offsetLeft + s.offsetWidth / 2 - x;
        var on = center < vw * 0.6 || p > 0.98;
        s.classList.toggle("passed", on); if (on) done++;
      });
      if (bar) bar.style.setProperty("--p", (done / stages.length).toFixed(3));
    }
    if (doneEl) doneEl.textContent = Math.min(done, stages.length - 1) + (done === stages.length ? 1 : 0);
  }

  /* ---------- Scroll-Schleife ---------- */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      if (nav) nav.classList.toggle("scrolled", scrollY > 10);
      updateScrub();
      updatePipe();
      var mid = innerHeight * 0.4, active = null;
      sections.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) active = s.id; });
      navLinks.forEach(function (a) { a.classList.toggle("active", a.getAttribute("href") === "#" + active); });
    });
  }
  layoutPipe();
  onScroll();
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", function () { layoutPipe(); onScroll(); });
  addEventListener("load", function () { layoutPipe(); onScroll(); });

  /* ---------- Befehlspalette (⌘K / Strg+K) ---------- */
  (function cmdk() {
    var dlg = $("#cmdk");
    if (!dlg || typeof dlg.showModal !== "function") {
      $$("[data-cmdk]").forEach(function (b) { b.style.display = "none"; });
      return;
    }
    var input = $("input", dlg), list = $(".cmdk-list", dlg);
    var mail = "kevin.paul@tuta.io";
    function go(sel) { return function () { setTimeout(function () { var el = $(sel); if (el) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }, 60); }; }
    // Mail direkt in der Klick-Geste öffnen; Adresse zusätzlich kopieren, falls kein Mailprogramm eingerichtet ist
    function mailto(q) { return function () { copy(mail, "Opening your mail app. Address copied, too."); location.href = "mailto:" + mail + (q || ""); }; }
    function open(url) { return function () { window.open(url, "_blank", "noopener"); }; }
    var cmds = [
      { ic: "◆", t: "Go to Focus", k: "focus skills stack tech schwerpunkte", h: "focus", run: go("#focus") },
      { ic: "⎇", t: "Go to Career", k: "career experience resume cv pipeline jobs werdegang lebenslauf", h: "career", run: go("#pipeline") },
      { ic: "▣", t: "Go to Projects", k: "projects apps detox launcher home server github projekte", h: "projects", run: go("#projects") },
      { ic: "✉", t: "Write an email", k: "contact mail email write hello message kontakt", h: "mail", run: mailto() },
      { ic: "⧉", t: "Copy email address", k: "copy mail email address clipboard kopieren", h: "copy", run: function () { copy(mail); } },
      { ic: "↓", t: "Request résumé", k: "resume résumé cv pdf request lebenslauf bewerbung", h: "mail", run: mailto("?subject=R%C3%A9sum%C3%A9%20request") },
      { ic: "◐", t: "Open Detox Launcher", k: "detox launcher app android website", h: "↗", run: open("https://detox-launcher.com") },
      { ic: "⌥", t: "Open GitHub", k: "github code repos source kgruhler", h: "↗", run: open("https://github.com/kgruhler") },
      { ic: "§", t: "Open legal notice & privacy", k: "impressum legal privacy imprint datenschutz", h: "legal", run: function () { location.href = "impressum.html"; } },
      { ic: "$", t: "whoami", k: "whoami who about wer", h: "shell", run: function () { toast("kevin – DevOps engineer, tool builder."); } },
      { ic: "#", t: "sudo hire kevin", k: "sudo hire job recruit work einstellen", h: "shell", run: function () { toast("Permission granted. Next step: " + mail); } }
    ];
    var shown = [], sel = 0;

    function render() {
      var q = input.value.trim().toLowerCase();
      shown = cmds.filter(function (c) { return !q || (c.t + " " + c.k).toLowerCase().indexOf(q) >= 0; });
      sel = clamp(sel, 0, Math.max(0, shown.length - 1));
      list.textContent = "";
      if (!shown.length) {
        var e = document.createElement("li"); e.className = "empty"; e.textContent = "Nothing found. Try “whoami”.";
        list.appendChild(e); return;
      }
      shown.forEach(function (c, i) {
        var li = document.createElement("li");
        li.setAttribute("role", "option");
        if (i === sel) { li.className = "sel"; li.setAttribute("aria-selected", "true"); }
        var ic = document.createElement("span"); ic.className = "ic"; ic.textContent = c.ic;
        var t = document.createElement("span"); t.textContent = c.t;
        var h = document.createElement("span"); h.className = "hint"; h.textContent = c.h;
        li.appendChild(ic); li.appendChild(t); li.appendChild(h);
        li.addEventListener("mousemove", function () { if (sel !== i) { sel = i; render(); } });
        li.addEventListener("click", function () { exec(i); });
        list.appendChild(li);
      });
      var cur = list.children[sel]; if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: "nearest" });
    }
    function exec(i) { var c = shown[i]; if (!c) return; close(); trackEvent("command", { command: c.t }); c.run(); }
    function openDlg() { if (dlg.open) return; trackEvent("command-palette-open"); input.value = ""; sel = 0; render(); dlg.showModal(); input.focus(); }
    function close() { if (dlg.open) dlg.close(); }

    input.addEventListener("input", function () { sel = 0; render(); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); sel = (sel + 1) % Math.max(1, shown.length); render(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); sel = (sel - 1 + shown.length) % Math.max(1, shown.length); render(); }
      else if (e.key === "Enter") { e.preventDefault(); exec(sel); }
    });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); });
    $$("[data-cmdk]").forEach(function (b) { b.addEventListener("click", openDlg); });
    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) { e.preventDefault(); dlg.open ? close() : openDlg(); }
      else if (e.key === "/" && !dlg.open && !/input|textarea/i.test((e.target.tagName || ""))) { e.preventDefault(); openDlg(); }
    });

    // Show "Ctrl K" instead of "⌘ K" on Windows/Linux
    if (!/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) {
      $$("kbd").forEach(function (k) { if (k.textContent === "⌘") k.textContent = "Ctrl"; });
    }
  })();
  /* =================================================================
     VARIANT B HERO – ein Build-Lauf, der den Namen „baut“
     HTML/CSS zeigen den fertigen Lauf; hier wird er nur abgespielt.
     ================================================================= */
  (function vbHero() {
    var hero = $(".vb");
    if (!hero) return;
    var words = $$(".vb-title .vb-w", hero), caret = $(".vb-caret", hero), scan = $(".vb-scan", hero), glow = $(".vb-glow", hero);
    var prompt = $(".vb-prompt", hero), typed = $(".vb-typed", hero), checks = $$(".vb-chk", hero);
    var ins = $$("[data-vb-in]", hero).map(function (el) { return { el: el, t: parseFloat(el.getAttribute("data-vb-in")) || 0 }; });
    var cmdBtn = $(".vb-cmd", hero), cmdT = $(".vb-cmd-t", hero);
    var CMD = typed ? typed.textContent : "", FINAL = cmdT ? cmdT.textContent : "", cmdNow = FINAL;

    // Befehlszeile öffnet die Palette – vorbelegt mit dem gerade gezeigten Befehl
    if (cmdBtn) cmdBtn.addEventListener("click", function () {
      var dlg = $("#cmdk"), inp = dlg && $("input", dlg);
      if (!inp || !dlg.open) return;
      inp.value = cmdNow; inp.dispatchEvent(new Event("input"));
    });

    // Licht sitzt genau auf dem Cursor (Fallback im CSS: rechts am Namen)
    function placeGlow() {
      if (!glow || !caret) return;
      glow.style.left = (caret.offsetLeft + caret.offsetWidth / 2) + "px";
      glow.style.top = (caret.offsetTop + caret.offsetHeight / 2) + "px";
    }
    placeGlow();
    addEventListener("resize", placeGlow);

    if (reduce || !words.length || !caret) return;
    if (hero.getBoundingClientRect().bottom < innerHeight * 0.35) return; // schon weggescrollt

    var T0 = 0.06, DT = 0.04, ENTER = 0.3, RUN0 = 0.34, RUN1 = 1.04, END = 1.5, PASS = [0.6, 0.82, 1.04];
    var inOut = function (u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
    var out = function (u) { return 1 - Math.pow(1 - u, 3); };

    hero.classList.add("vb-play");
    if (cmdT) cmdT.textContent = "";
    var last = words[words.length - 1];
    var m = words.map(function (w) { return { l: w.offsetLeft, t: w.offsetTop, w: w.offsetWidth }; });
    var W = m.reduce(function (a, b) { return a + b.w; }, 0);
    var cl = caret.offsetLeft, gap = cl - (last.offsetLeft + last.offsetWidth), lt = last.offsetTop;

    function state(t) {
      // 1 – Befehl tippen
      var n = clamp(Math.floor((t - T0) / DT) + 1, 0, CMD.length);
      if (typed) typed.textContent = CMD.slice(0, n);
      if (prompt) prompt.classList.toggle("is-typing", t < ENTER);
      // 2 – Name füllen, Cursor läuft mit
      var u = clamp((t - RUN0) / (RUN1 - RUN0), 0, 1), P = inOut(u) * W, acc = 0, x = m[0].l, y = m[0].t;
      words.forEach(function (w, i) {
        var p = clamp((P - acc) / m[i].w, 0, 1), b = 1;
        if (p > 0) { x = m[i].l + p * m[i].w; y = m[i].t; }
        if (i < words.length - 1) b = clamp(1 - (P - acc - m[i].w) / (0.3 * W), 0, 1);
        else if (u >= 1) b = clamp(1 - (t - RUN1) / 0.4, 0, 1);
        w.style.setProperty("--p", p.toFixed(4));
        w.style.setProperty("--b", b.toFixed(3));
        acc += m[i].w;
      });
      var move = "translate(" + (x + gap - cl).toFixed(1) + "px," + (y - lt).toFixed(1) + "px)";
      caret.style.transform = move;
      if (glow) glow.style.transform = move;
      caret.style.opacity = t < ENTER ? 0 : clamp((t - ENTER) / 0.08, 0, 1);
      if (scan) {
        scan.style.transform = "translateX(" + x.toFixed(1) + "px)";
        scan.style.opacity = (t < RUN0 ? 0 : t < RUN1 ? clamp((t - RUN0) / 0.12, 0, 1) : clamp(1 - (t - RUN1) / 0.3, 0, 1)).toFixed(3);
      }
      // 3 – Checks: warten → laufen → bestanden
      checks.forEach(function (c, i) {
        c.classList.toggle("is-run", t >= ENTER && t < PASS[i]);
        c.classList.toggle("is-ok", t >= PASS[i]);
      });
      // 4 – Rest blendet ein
      ins.forEach(function (o) {
        var k = out(clamp((t - o.t) / 0.55, 0, 1));
        o.el.style.opacity = k.toFixed(3);
        o.el.style.transform = k < 1 ? "translateY(" + ((1 - k) * 14).toFixed(1) + "px)" : "";
      });
    }

    function finish() {
      words.forEach(function (w) { w.style.removeProperty("--p"); w.style.removeProperty("--b"); });
      caret.style.transform = caret.style.opacity = "";
      if (glow) glow.style.transform = "";
      if (scan) scan.style.transform = scan.style.opacity = "";
      if (prompt) prompt.classList.remove("is-typing");
      if (typed) typed.textContent = CMD;
      checks.forEach(function (c) { c.classList.remove("is-run", "is-ok"); });
      ins.forEach(function (o) { o.el.style.opacity = o.el.style.transform = ""; });
      hero.classList.remove("vb-play");
      suggest();
    }

    // Vorschläge in der Befehlszeile: einmal durchlaufen, dann ruhig stehen bleiben
    function suggest() {
      if (!cmdT) return;
      var list = ["go to career", "open github", FINAL], li = 0;
      cmdT.textContent = "";
      cmdBtn.classList.add("is-typing");
      (function typeIt() {
        var s = list[li], j = 0;
        cmdNow = s;
        (function step() {
          cmdT.textContent = s.slice(0, ++j);
          if (j < s.length) return setTimeout(step, 42 + Math.random() * 46);
          if (++li >= list.length) return setTimeout(function () { cmdBtn.classList.toggle("is-typing", false); }, 1200);
          setTimeout(function erase() {
            cmdT.textContent = cmdT.textContent.slice(0, -1);
            if (cmdT.textContent) setTimeout(erase, 22); else setTimeout(typeIt, 260);
          }, 1700);
        })();
      })();
    }

    var start = performance.now();
    (function frame(now) {
      var t = (now - start) / 1000;
      if (t >= END) return finish();
      state(t);
      requestAnimationFrame(frame);
    })(start);
  })();
})();
