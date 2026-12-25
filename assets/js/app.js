/* ============================================================
   Egyhands Bazaar — سلوك الصفحة
   ============================================================ */
(function () {
  "use strict";

  var CFG = window.SITE_CONFIG;
  var T = window.I18N;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lang = localStorage.getItem("eb_lang") === "en" ? "en" : "ar";
  var lastRegistration = null;

  /* ---------------- أدوات ---------------- */
  function get(obj, path) {
    return path.split(".").reduce(function (o, k) { return o && o[k] !== undefined ? o[k] : undefined; }, obj);
  }
  function t(key) {
    var v = get(T[lang], key);
    return v === undefined ? key : v;
  }
  function fmt(n) {
    return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);
  }
  function waLink(text) {
    return "https://wa.me/" + CFG.whatsappNumber + "?text=" + encodeURIComponent(text);
  }
  function firebaseReady() {
    var f = CFG.firebase || {};
    return !!(f.apiKey && f.projectId && f.apiKey.indexOf("PASTE") === -1 && f.projectId.indexOf("PASTE") === -1);
  }

  /* ---------------- اللغة ---------------- */
  function applyLanguage(next) {
    lang = next;
    localStorage.setItem("eb_lang", lang);
    var dict = T[lang];
    document.documentElement.lang = lang === "ar" ? "ar" : "en";
    document.documentElement.dir = dict.dir;

    $$("[data-i18n]").forEach(function (el) {
      var v = get(dict, el.getAttribute("data-i18n"));
      if (typeof v === "string") el.textContent = v;
    });
    $$("[data-i18n-ph]").forEach(function (el) {
      var v = get(dict, el.getAttribute("data-i18n-ph"));
      if (typeof v === "string") el.setAttribute("placeholder", v);
    });
    $$("[data-i18n-aria]").forEach(function (el) {
      var v = get(dict, el.getAttribute("data-i18n-aria"));
      if (typeof v === "string") el.setAttribute("aria-label", v);
    });

    document.title = lang === "ar"
      ? "Egyhands Bazaar — Ramadan Edition | حجز العارضين"
      : "Egyhands Bazaar — Ramadan Edition | Exhibitor Booking";

    buildLists();
    updateMuteLabel();
    if (lastRegistration) updateSuccessLink(lastRegistration, lastRegistration.saved);
  }

  /* ---------------- بناء القوائم ---------------- */
  function buildLists() {
    var dict = T[lang];

    // شريط متحرك
    var strip = $("#stripTrack");
    if (strip) {
      var items = dict.strip.concat(dict.strip);
      strip.innerHTML = items.map(function (s) { return "<span>" + esc(s) + "</span>"; }).join("");
    }

    // حقائق البازار
    var facts = $("#facts");
    if (facts) {
      facts.innerHTML = dict.about.facts.map(function (f) {
        return "<li><b>" + esc(f.k) + "</b><span>" + esc(f.v) + "</span></li>";
      }).join("");
    }

    // الفئات
    var cats = $("#catGrid");
    if (cats) {
      cats.innerHTML = dict.categories.items.map(function (c) {
        return "<li>" + esc(c) + "</li>";
      }).join("");
    }

    // الباقات
    var grid = $("#packGrid");
    if (grid) {
      grid.innerHTML = CFG.packages.map(function (p, i) {
        var featured = i === CFG.packages.length - 1;
        var feats = (lang === "ar" ? p.featuresAr : p.featuresEn).map(function (f) {
          return "<li>" + esc(f) + "</li>";
        }).join("");
        return '<article class="pack' + (featured ? " pack--featured" : "") + ' reveal">' +
          (featured ? '<span class="pack__badge">' + esc(dict.packages.popular) + "</span>" : "") +
          '<p class="pack__name">' + esc(lang === "ar" ? p.nameAr : p.nameEn) + "</p>" +
          ((p.noteAr || p.noteEn) ? '<p class="pack__note" style="margin:-8px 0 10px;font-size:.78rem;color:#d8b45a;opacity:.92">' + esc(lang === "ar" ? p.noteAr : p.noteEn) + "</p>" : "") +
          '<div class="pack__price"><span class="pack__num">' + fmt(p.price) + "</span>" +
          '<span class="pack__cur">' + esc(dict.packages.currency) + "</span>" +
          '<span class="pack__per">' + esc(dict.packages.per) + "</span></div>" +
          "<ul>" + feats + "</ul>" +
          '<button class="btn ' + (featured ? "btn--gold" : "btn--ghost") + '" type="button" data-pack="' + esc(p.id) + '">' +
          esc(dict.packages.cta) + "</button></article>";
      }).join("");
      $$("[data-pack]", grid).forEach(function (b) {
        b.addEventListener("click", function () {
          var sel = $("#fPack");
          if (sel) sel.value = b.getAttribute("data-pack");
          document.getElementById("booking").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
          setTimeout(function () { var n = $("#fName"); if (n) n.focus({ preventScroll: true }); }, 600);
        });
      });
      observeReveals(grid);
    }

    // اختيار الباقة في الفورم
    var sel = $("#fPack");
    if (sel) {
      var current = sel.value;
      sel.innerHTML = CFG.packages.map(function (p) {
        var nm = lang === "ar" ? p.nameAr : p.nameEn;
        return '<option value="' + esc(p.id) + '">' + esc(nm) + " — " + fmt(p.price) + " " + esc(dict.packages.currency) + "</option>";
      }).join("");
      if (current) sel.value = current;
    }
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  /* ---------------- الحركة مع السكرول ---------------- */
  var observer = null;
  function observeReveals(root) {
    if (!("IntersectionObserver" in window) || reduceMotion) {
      $$(".reveal", root || document).forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    if (!observer) {
      observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            observer.unobserve(e.target);
          }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    }
    $$(".reveal", root || document).forEach(function (el, i) {
      if (el.classList.contains("is-in")) return;
      if (!el.style.getPropertyValue("--d")) el.style.setProperty("--d", (i % 6) * 80 + "ms");
      observer.observe(el);
    });
  }

  // شبكة أمان: لو الـ IntersectionObserver اتأخر، نظهر اللي في الشاشة
  function checkReveals() {
    if (reduceMotion) return;
    var vh = window.innerHeight || 800;
    $$(".reveal:not(.is-in)").forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > -40) el.classList.add("is-in");
    });
  }

  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var bar = $("#progressBar");
    if (bar) bar.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0) + "%";
    var head = $("#siteHead");
    if (head) head.classList.toggle("is-stuck", y > 30);
    if (!reduceMotion) {
      $$(".arch").forEach(function (a, i) {
        a.style.setProperty("--p", (y * (0.06 + i * 0.05)).toFixed(1) + "px");
      });
      var frame = $(".hero__frame");
      if (frame) frame.style.transform = "translateY(" + (y * -0.04).toFixed(1) + "px)";
    }
  }

  /* ---------------- القائمة على الموبايل ---------------- */
  function initNav() {
    var burger = $("#burger");
    var nav = $("#nav");
    if (burger && nav) {
      burger.addEventListener("click", function () {
        var open = nav.classList.toggle("is-open");
        burger.setAttribute("aria-expanded", open ? "true" : "false");
      });
      $$("a", nav).forEach(function (a) {
        a.addEventListener("click", function () {
          nav.classList.remove("is-open");
          burger.setAttribute("aria-expanded", "false");
        });
      });
    }
    var langBtn = $("#langBtn");
    if (langBtn) langBtn.addEventListener("click", function () { applyLanguage(lang === "ar" ? "en" : "ar"); });
    var gateLang = $("#gateLang");
    if (gateLang) gateLang.addEventListener("click", function () { applyLanguage(lang === "ar" ? "en" : "ar"); });
  }

  /* ---------------- الصوت ---------------- */
  var audioEl = $("#themeAudio");
  var audioCtx = null, masterGain = null, ambientTimer = null;
  var muted = localStorage.getItem("eb_muted") === "1";

  function startAmbient() {
    if (audioEl && CFG.audioFile) {
      audioEl.src = CFG.audioFile;
      audioEl.volume = 0.45;
      audioEl.muted = muted;
      var p = audioEl.play();
      if (p && p.catch) p.catch(function () {});
      return;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) {
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = muted ? 0 : 0.10;
      masterGain.connect(audioCtx.destination);
      startPad();
      scheduleNotes();
    } else if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  }

  function startPad() {
    // طبقة هادية في الخلفية
    var freqs = [110, 164.81, 220];
    freqs.forEach(function (f, i) {
      var osc = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      var lp = audioCtx.createBiquadFilter();
      osc.type = i === 2 ? "triangle" : "sine";
      osc.frequency.value = f;
      lp.type = "lowpass";
      lp.frequency.value = 700;
      g.gain.value = 0.16 / (i + 1);
      osc.connect(lp).connect(g).connect(masterGain);
      osc.start();
      var lfo = audioCtx.createOscillator();
      var lfoGain = audioCtx.createGain();
      lfo.frequency.value = 0.05 + i * 0.02;
      lfoGain.gain.value = 0.05;
      lfo.connect(lfoGain).connect(g.gain);
      lfo.start();
    });
  }

  function scheduleNotes() {
    // نغمات شرقية خفيفة (مقام حجاز) كل شوية
    var scale = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 523.25, 587.33];
    function pluck(freq, when, dur, vol) {
      var osc = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      var lp = audioCtx.createBiquadFilter();
      osc.type = "triangle";
      osc.frequency.value = freq;
      lp.type = "lowpass";
      lp.frequency.value = 2400;
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(vol, when + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, when + dur);
      osc.connect(lp).connect(g).connect(masterGain);
      osc.start(when);
      osc.stop(when + dur + 0.05);
    }
    function loop() {
      if (!audioCtx) return;
      var now = audioCtx.currentTime + 0.05;
      var n = scale[Math.floor(Math.random() * scale.length)];
      pluck(n, now, 2.4, 0.09);
      if (Math.random() > 0.45) pluck(n / 2, now + 0.55, 3.0, 0.05);
      ambientTimer = setTimeout(loop, 1400 + Math.random() * 1800);
    }
    loop();
  }

  function updateMuteLabel() {
    var btn = $("#muteBtn");
    if (!btn) return;
    btn.setAttribute("aria-pressed", muted ? "true" : "false");
    var key = muted ? "a11y.unmute" : "a11y.mute";
    btn.setAttribute("aria-label", t(key));
    var lbl = $("#muteLabel");
    if (lbl) lbl.textContent = t(key);
  }

  function setMuted(next) {
    muted = next;
    localStorage.setItem("eb_muted", muted ? "1" : "0");
    if (audioEl && CFG.audioFile) audioEl.muted = muted;
    if (masterGain && audioCtx) {
      masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.10, audioCtx.currentTime, 0.2);
    }
    updateMuteLabel();
  }

  function initAudio() {
    var btn = $("#muteBtn");
    if (btn) btn.addEventListener("click", function () { setMuted(!muted); });
    document.addEventListener("visibilitychange", function () {
      if (!audioCtx) return;
      if (document.hidden) audioCtx.suspend(); else if (!muted) audioCtx.resume();
    });
  }

  /* ---------------- باب القصر ---------------- */
  function openGate() {
    var gate = $("#gate");
    document.body.classList.remove("locked");
    if (gate) {
      gate.classList.add("is-open");
      setTimeout(function () { gate.style.display = "none"; }, 1500);
    }
    startAmbient();
    setTimeout(function () { observeReveals(document); onScroll(); checkReveals(); }, 300);
    setTimeout(checkReveals, 1600);
  }

  function initGate() {
    var params = new URLSearchParams(location.search);
    if (params.get("skip") === "1") {
      document.body.classList.remove("locked");
      var g = $("#gate"); if (g) g.style.display = "none";
      observeReveals(document); onScroll(); startAmbient();
      return;
    }
    document.body.classList.add("locked");
    var btn = $("#gateEnter");
    if (btn) btn.addEventListener("click", openGate);
    else openGate();
  }

  /* ---------------- الفورم ---------------- */
  var PHONE_RE = /^(?:\+?20|0)?1[0125]\d{8}$/;

  function normalizePhone(v) {
    var digits = String(v).replace(/[^\d+]/g, "").replace(/^\+/, "");
    if (/^20\d{10}$/.test(digits)) return "0" + digits.slice(2);
    if (/^1[0125]\d{8}$/.test(digits)) return "0" + digits;
    return digits;
  }

  function showError(msg, field) {
    var box = $("#formError");
    if (box) { box.textContent = msg; box.hidden = false; }
    $$(".field").forEach(function (f) { f.classList.remove("invalid"); });
    if (field) {
      var wrap = field.closest(".field");
      if (wrap) wrap.classList.add("invalid");
      field.focus({ preventScroll: false });
    }
  }

  function clearError() {
    var box = $("#formError");
    if (box) { box.hidden = true; box.textContent = ""; }
    $$(".field").forEach(function (f) { f.classList.remove("invalid"); });
  }

  /* ---------------- صورة منتجات العارض ---------------- */
  var photoData = null;
  var PHOTO_MAX = 1000;

  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var w = img.naturalWidth, h = img.naturalHeight;
          if (!w || !h) throw new Error("empty");
          var scale = Math.min(1, PHOTO_MAX / Math.max(w, h));
          var cw = Math.round(w * scale), ch = Math.round(h * scale);
          var canvas = document.createElement("canvas");
          canvas.width = cw; canvas.height = ch;
          canvas.getContext("2d").drawImage(img, 0, 0, cw, ch);
          URL.revokeObjectURL(url);
          var q = 0.72;
          var data = canvas.toDataURL("image/jpeg", q);
          while (data.length > 620000 && q > 0.36) {
            q -= 0.1;
            data = canvas.toDataURL("image/jpeg", q);
          }
          resolve(data);
        } catch (err) { URL.revokeObjectURL(url); reject(err); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("bad image")); };
      img.src = url;
    });
  }

  function initPhoto() {
    var input = $("#fPhoto");
    if (!input) return;
    input.addEventListener("change", async function () {
      var file = input.files && input.files[0];
      if (!file) return;
      clearError();
      try {
        photoData = await compressImage(file);
      } catch (err) {
        photoData = null;
        showError(t("booking.photoBad"), input);
        return;
      }
      var prev = $("#photoPreview");
      if (prev) { prev.src = photoData; prev.hidden = false; }
      var hint = $("#photoHint");
      if (hint) hint.textContent = t("booking.photoChange");
    });
  }

  function readForm() {
    return {
      name: $("#fName").value.trim(),
      age: parseInt($("#fAge").value, 10),
      brand: $("#fBrand").value.trim(),
      offering: $("#fOffer").value.trim(),
      phone: normalizePhone($("#fPhone").value),
      packageId: $("#fPack").value,
      photo: photoData,
    };
  }

  function validate(d) {
    if (!d.name || d.name.length < 2) return { msg: t("booking.required"), field: $("#fName") };
    if (!d.age || d.age < 16 || d.age > 90) return { msg: t("booking.badAge"), field: $("#fAge") };
    if (!d.brand || d.brand.length < 2) return { msg: t("booking.required"), field: $("#fBrand") };
    if (!d.offering || d.offering.length < 3) return { msg: t("booking.required"), field: $("#fOffer") };
    if (!PHONE_RE.test(d.phone)) return { msg: t("booking.badPhone"), field: $("#fPhone") };
    if (!d.photo) return { msg: t("booking.photoRequired"), field: $("#fPhoto") };
    return null;
  }

  function packageOf(id) {
    return CFG.packages.filter(function (p) { return p.id === id; })[0] || CFG.packages[0];
  }

  function messageFor(d) {
    var p = packageOf(d.packageId);
    var pName = lang === "ar" ? p.nameAr : p.nameEn;
    if (lang === "ar") {
      return "حجز عارض — Egyhands Bazaar (٢٨–٢٩ يناير ٢٠٢٧، قصر غرناطة)\n" +
        "الاسم: " + d.name + "\n" +
        "السن: " + d.age + "\n" +
        "البراند: " + d.brand + "\n" +
        "بيقدّم: " + d.offering + "\n" +
        "التليفون: " + d.phone + "\n" +
        "الباقة: " + pName + " — " + fmt(p.price) + " جنيه\n" +
        "عايز أدفع العربون ٥٠٪ وأأكد الحجز.";
    }
    return "Exhibitor booking — Egyhands Bazaar (28–29 Jan 2027, Ghurnata Palace)\n" +
      "Name: " + d.name + "\n" +
      "Age: " + d.age + "\n" +
      "Brand: " + d.brand + "\n" +
      "Offering: " + d.offering + "\n" +
      "Phone: " + d.phone + "\n" +
      "Package: " + pName + " — " + fmt(p.price) + " EGP\n" +
      "I'd like to pay the 50% deposit and confirm my booking.";
  }

  function updateSuccessLink(data, saved) {
    var a = $("#waBtn");
    if (a) a.href = waLink(messageFor(data));
    var note = $("#successNote");
    if (note) note.hidden = !!saved;
  }

  async function writeRegistration(data) {
    var base = "https://www.gstatic.com/firebasejs/10.12.2/";
    var appMod = await import(base + "firebase-app.js");
    var fsMod = await import(base + "firebase-firestore.js");
    var app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(CFG.firebase);
    var db = fsMod.getFirestore(app);
    var p = packageOf(data.packageId);
    await fsMod.addDoc(fsMod.collection(db, CFG.collection), {
      name: data.name,
      age: data.age,
      brand: data.brand,
      offering: data.offering,
      phone: data.phone,
      photo: data.photo,
      packageId: p.id,
      packageName: p.nameAr,
      price: p.price,
      lang: lang,
      createdAt: fsMod.serverTimestamp(),
      createdAtLocal: new Date().toISOString(),
    });
    return { saved: true };
  }

  async function saveToFirestore(data) {
    if (!firebaseReady()) return { saved: false, reason: "not-configured" };
    var guard = new Promise(function (resolve) {
      setTimeout(function () { resolve({ saved: false, reason: "timeout" }); }, 6000);
    });
    var attempt = writeRegistration(data).catch(function (err) {
      console.warn("Firestore save failed:", err && err.message);
      return { saved: false, reason: "error" };
    });
    return Promise.race([attempt, guard]);
  }

  function initForm() {
    var form = $("#bookForm");
    if (!form) return;
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      clearError();
      var data = readForm();
      var bad = validate(data);
      if (bad) { showError(bad.msg, bad.field); return; }

      var btn = $("#submitBtn");
      var label = btn.textContent;
      btn.disabled = true;
      btn.textContent = t("booking.submitting");

      // نعرض النتيجة على طول، والحفظ يكمل في الخلفية
      lastRegistration = Object.assign({}, data, { saved: false });
      updateSuccessLink(data, false);
      var noteEl = $("#successNote");
      if (noteEl) noteEl.hidden = true;
      form.hidden = true;
      $("#success").hidden = false;
      $("#success").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });

      btn.disabled = false;
      btn.textContent = label;

      var res = await saveToFirestore(data);
      lastRegistration.saved = res.saved;
      if (noteEl) noteEl.hidden = !!res.saved;
    });

    $("#againBtn").addEventListener("click", function () {
      form.reset();
      photoData = null;
      var prev = $("#photoPreview"); if (prev) { prev.hidden = true; prev.removeAttribute("src"); }
      var hint = $("#photoHint"); if (hint) hint.textContent = t("booking.photoHint");
      form.hidden = false;
      $("#success").hidden = true;
      lastRegistration = null;
      clearError();
      $("#fName").focus();
    });
  }

  /* ---------------- روابط واتساب ---------------- */
  function initLinks() {
    var hello = lang === "ar"
      ? "السلام عليكم، عايز أستفسر عن بازار Egyhands (٢٨–٢٩ يناير، قصر غرناطة)."
      : "Hello, I'd like to ask about Egyhands Bazaar (28–29 Jan, Ghurnata Palace).";
    var links = [$("#waContact"), $("#floatWa")];
    links.forEach(function (a) { if (a) a.href = waLink(hello); });
    var phone = $("#phoneLink");
    var call = $("#callBtn");
    if (phone) { phone.textContent = CFG.phoneDisplay; phone.href = "tel:" + CFG.phoneDisplay; }
    if (call) call.href = "tel:" + CFG.phoneDisplay;
  }

  /* ---------------- بدء ---------------- */
  function boot() {
    var y = $("#year");
    if (y) y.textContent = new Date().getFullYear();
    var foot = $(".foot__wrap");
    if (foot && !foot.querySelector(".foot__credit")) {
      var credit = document.createElement("span");
      credit.className = "tiny foot__credit";
      credit.style.cssText = "flex-basis:100%;opacity:.75;margin-top:6px";
      credit.textContent = "Created by the designer teko nader";
      foot.appendChild(credit);
    }
    if (reduceMotion) document.body.classList.add("no-motion");
    var qLang = new URLSearchParams(location.search).get("lang");
    applyLanguage(qLang === "en" || qLang === "ar" ? qLang : lang);
    initNav();
    initAudio();
    initForm();
    initPhoto();
    initLinks();
    initGate();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("load", checkReveals);
    setTimeout(checkReveals, 400);
    setTimeout(checkReveals, 1500);
    window.addEventListener("resize", onScroll);
    observeReveals(document);
    onScroll();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
