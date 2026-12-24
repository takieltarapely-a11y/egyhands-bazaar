/* ============================================================
   لوحة الإدارة — Egyhands Bazaar
   الدخول: Firebase Auth (إيميل + كلمة سر). التصريح الحقيقي في
   قواعد Firestore (adminEmails)، والكود هنا بيعرض رسائل أوضح بس.
   ============================================================ */
(function () {
  "use strict";
  var CFG = window.SITE_CONFIG;
  var $ = function (s) { return document.querySelector(s); };
  var rows = [];
  var FB = null; // { authMod, fsMod, auth, db }

  function firebaseReady() {
    var f = CFG.firebase || {};
    return !!(f.apiKey && f.projectId && f.apiKey.indexOf("PASTE") === -1 && f.projectId.indexOf("PASTE") === -1);
  }

  function adminEmails() {
    return (CFG.adminEmails || []).map(function (e) { return String(e).toLowerCase(); });
  }
  function isAllowed(email) {
    return !!email && adminEmails().indexOf(String(email).toLowerCase()) > -1;
  }

  /* ---------------- Firebase ---------------- */
  async function initFirebase() {
    if (FB) return FB;
    var base = "https://www.gstatic.com/firebasejs/10.12.2/";
    var appMod = await import(base + "firebase-app.js");
    var authMod = await import(base + "firebase-auth.js");
    var fsMod = await import(base + "firebase-firestore.js");
    var app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(CFG.firebase);
    FB = { authMod: authMod, fsMod: fsMod, auth: authMod.getAuth(app), db: fsMod.getFirestore(app) };
    return FB;
  }

  /* ---------------- الواجهات ---------------- */
  function showLogin(message) {
    $("#loginView").hidden = false;
    $("#dataView").hidden = true;
    $("#reloadBtn").hidden = true;
    $("#csvBtn").hidden = true;
    $("#signOutBtn").hidden = true;
    var err = $("#loginErr");
    if (message) { err.textContent = message; err.hidden = false; }
    else { err.hidden = true; err.textContent = ""; }
  }

  function showData(email) {
    $("#loginView").hidden = true;
    $("#dataView").hidden = false;
    $("#reloadBtn").hidden = false;
    $("#csvBtn").hidden = false;
    $("#signOutBtn").hidden = false;
    $("#loginErr").hidden = true;
    $("#loginNote").hidden = true;
    if (email) $("#loadedAt").dataset.email = email;
  }

  function setBusy(busy) {
    var btn = $("#loginBtn");
    if (!btn) return;
    btn.disabled = busy;
    btn.textContent = busy ? "بيدخل…" : "دخول";
  }

  function authError(err) {
    var code = (err && err.code) || "";
    if (code.indexOf("invalid-email") > -1) return "الإيميل مش مكتوب صح.";
    if (code.indexOf("missing-password") > -1) return "اكتب كلمة السر.";
    if (code.indexOf("invalid-credential") > -1 || code.indexOf("wrong-password") > -1 || code.indexOf("user-not-found") > -1)
      return "الإيميل أو كلمة السر غلط.";
    if (code.indexOf("too-many-requests") > -1) return "محاولات كتير. استنى دقيقة وحاول تاني.";
    if (code.indexOf("network-request-failed") > -1) return "النت مش واصل. حاول تاني.";
    if (code.indexOf("unauthorized-domain") > -1) return "الدومين اللي فاتح منه الصفحة مش مضاف في Firebase ← Authentication ← Settings ← Authorized domains.";
    if (code.indexOf("operation-not-allowed") > -1) return "تسجيل الدخول بالإيميل والباسورد مش مفعّل في Firebase ← Authentication ← Sign-in method.";
    return "مش عارف أدخّلك: " + (err && err.message ? err.message : "خطأ غير معروف");
  }

  /* ---------------- تسجيل الدخول ---------------- */
  async function boot() {
    if (!firebaseReady()) {
      showLogin("إعدادات Firebase مش موجودة في assets/js/config.js.");
      return;
    }
    try {
      var fb = await initFirebase();
      fb.authMod.onAuthStateChanged(fb.auth, function (user) {
        if (!user) { showLogin(); return; }
        if (!isAllowed(user.email)) {
          fb.authMod.signOut(fb.auth);
          showLogin("الحساب " + user.email + " مش مصرّح له يدخل الصفحة دي.");
          return;
        }
        showData(user.email);
        load();
      });
    } catch (err) {
      showLogin("مش قادر أوصل Firebase: " + (err && err.message ? err.message : "خطأ"));
    }

    $("#loginForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var email = $("#emailInput").value.trim();
      var pass = $("#passInput").value;
      if (!email || !pass) { showLogin("اكتب الإيميل وكلمة السر."); return; }
      setBusy(true);
      try {
        await FB.authMod.signInWithEmailAndPassword(FB.auth, email, pass);
        $("#passInput").value = "";
      } catch (err) {
        showLogin(authError(err));
      } finally {
        setBusy(false);
      }
    });

    $("#signOutBtn").addEventListener("click", function () {
      if (FB) FB.authMod.signOut(FB.auth);
    });

    var admBody = document.querySelector("#admTable tbody");
    if (admBody) {
      admBody.addEventListener("click", function (e) {
        var btn = e.target && e.target.closest ? e.target.closest("button.del") : null;
        if (!btn) return;
        deleteRow(btn.getAttribute("data-id"), btn.getAttribute("data-name"), btn);
      });
    }
  }

  async function deleteRow(id, name, btn) {
    if (!id) return;
    var ok = window.confirm("متأكد إنك عايز تمسح تسجيل " + (name || "ده") + "؟ الحذف نهائي.");
    if (!ok) return;
    var label = btn.textContent;
    btn.disabled = true; btn.textContent = "...";
    try {
      var fb = await initFirebase();
      await fb.fsMod.deleteDoc(fb.fsMod.doc(fb.db, CFG.collection, id));
      rows = rows.filter(function (r) { return r.id !== id; });
      render();
    } catch (err) {
      console.warn(err);
      var note = document.querySelector("#setupNote");
      if (note) {
        note.hidden = false;
        note.textContent = (err && (err.code === "permission-denied" || String(err.message).indexOf("permission") > -1))
          ? "مقدرتش أمسح: قواعد Firestore لسه بتمنع الحذف. لازم تسمح بـ delete للأدمن وتعمل Publish."
          : "مقدرتش أمسح التسجيل: " + (err && err.message ? err.message : "خطأ غير معروف");
      }
    } finally {
      btn.disabled = false; btn.textContent = label;
    }
  }

  /* ---------------- تحميل التسجيلات ---------------- */
  async function load() {
    var note = $("#setupNote");
    $("#reloadBtn").disabled = true;
    try {
      var fb = await initFirebase();
      var fsMod = fb.fsMod;
      var q = fsMod.query(
        fsMod.collection(fb.db, CFG.collection),
        fsMod.orderBy("createdAt", "desc"),
        fsMod.limit(1000)
      );
      var snap = await fsMod.getDocs(q);
      rows = snap.docs.map(function (d) {
        var v = d.data();
        return {
          id: d.id,
          name: v.name || "",
          age: v.age || "",
          brand: v.brand || "",
          offering: v.offering || "",
          phone: v.phone || "",
          photo: v.photo || "",
          packageName: v.packageName || v.packageId || "",
          price: Number(v.price) || 0,
          date: stampToDate(v.createdAt) || (v.createdAtLocal ? new Date(v.createdAtLocal) : null),
        };
      });
      note.hidden = true;
      $("#loadedAt").textContent = "آخر تحديث: " + fmtDate(new Date());
      $("#csvBtn").disabled = rows.length === 0;
    } catch (err) {
      console.warn(err);
      rows = [];
      note.hidden = false;
      if (err && (err.code === "permission-denied" || String(err.message).indexOf("permission") > -1)) {
        note.textContent = "مقدرتش أقرأ التسجيلات: القواعد رفضت القراءة للإيميل ده. اتأكد إن إيميلك مكتوب في adminEmails جوه قواعد Firestore، وإنك عملت Publish.";
      } else if (err && err.code === "failed-precondition") {
        note.textContent = "محتاج أعملك Index على createdAt في Firestore (هيظهرلك لينك جوه Console ← Firestore ← Indexes).";
      } else {
        note.textContent = "مقدرتش أقرأ التسجيلات: " + (err && err.message ? err.message : "خطأ غير معروف");
      }
      $("#csvBtn").disabled = true;
    } finally {
      $("#reloadBtn").disabled = false;
      render();
    }
  }

  /* ---------------- التواريخ ---------------- */
  function stampToDate(v) {
    if (!v) return null;
    if (typeof v.toDate === "function") return v.toDate();
    if (v.seconds) return new Date(v.seconds * 1000);
    return new Date(v);
  }

  function fmtDate(v) {
    if (!v) return "—";
    var d = v instanceof Date ? v : new Date(v);
    if (isNaN(d.getTime())) return "—";
    try {
      return new Intl.DateTimeFormat("ar-EG", {
        dateStyle: "short", timeStyle: "short", timeZone: "Africa/Cairo", numberingSystem: "latn",
      }).format(d);
    } catch (e) {
      return d.toLocaleString();
    }
  }

  function csvDate(v) {
    if (!v) return "";
    var d = v instanceof Date ? v : new Date(v);
    if (isNaN(d.getTime())) return "";
    var p = {};
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hour12: false, numberingSystem: "latn",
    }).formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    return p.year + "-" + p.month + "-" + p.day + " " + p.hour + ":" + p.minute;
  }

  /* ---------------- العرض ---------------- */
  function render() {
    var q = ($("#searchInput").value || "").trim().toLowerCase();
    var list = rows.filter(function (r) {
      if (!q) return true;
      return (r.name + " " + r.brand + " " + r.phone + " " + r.offering).toLowerCase().indexOf(q) > -1;
    });

    var tbody = $("#admTable tbody");
    tbody.innerHTML = list.map(function (r, i) {
      return "<tr>" +
        "<td>" + (i + 1) + "</td>" +
        "<td>" + esc(r.name) + "</td>" +
        "<td>" + (r.photo
          ? '<img class="thumb" src="' + esc(r.photo) + '" data-full="' + esc(r.photo) + '" alt="' + esc(r.brand) + '" loading="lazy" title="دوس للتكبير">'
          : '<span class="adm-muted">—</span>') + "</td>" +
        "<td>" + esc(r.age) + "</td>" +
        "<td>" + esc(r.brand) + "</td>" +
        "<td>" + esc(r.offering) + "</td>" +
        '<td class="phone">' + esc(r.phone) + "</td>" +
        "<td>" + esc(r.packageName) + "</td>" +
        "<td>" + esc(fmtDate(r.date)) + "</td>" +
        '<td><button class="del" type="button" data-id="' + esc(r.id) + '" data-name="' + esc(r.name) + '">حذف</button></td>' +
        "</tr>";
    }).join("");

    $("#emptyMsg").hidden = list.length > 0;

    var deposit = rows.reduce(function (s, r) { return s + (r.price ? r.price * 0.5 : 0); }, 0);
    $("#statCount").textContent = rows.length;
    $("#statDeposit").textContent = new Intl.NumberFormat("en-EG").format(deposit);
    $("#statLast").textContent = rows.length && rows[0].date ? fmtDate(rows[0].date) : "—";
    $("#csvBtn").disabled = rows.length === 0;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  /* ---------------- CSV لـ Excel ---------------- */
  function csvCell(v) {
    var s = String(v == null ? "" : v).replace(/"/g, '""');
    return '"' + s + '"';
  }

  function exportCsv() {
    if (!rows.length) return;
    var head = ["الاسم", "السن", "البراند", "بيقدم إيه", "التليفون", "التاريخ"];
    var lines = [head.map(csvCell).join(",")];
    rows.forEach(function (r) {
      lines.push([
        r.name,
        r.age,
        r.brand,
        r.offering,
        r.phone,
        csvDate(r.date),
      ].map(csvCell).join(","));
    });
    var blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    var d = new Date();
    var stamp = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    a.href = url;
    a.download = "egyhands-registrations-" + stamp + ".csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  /* ---------------- تكبير الصورة ---------------- */
  function openPhoto(src) {
    var box = document.getElementById("photoBox");
    var img = document.getElementById("photoBoxImg");
    if (!box || !img) return;
    img.src = src;
    box.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closePhoto() {
    var box = document.getElementById("photoBox");
    var img = document.getElementById("photoBoxImg");
    if (!box || !img) return;
    box.hidden = true;
    img.removeAttribute("src");
    document.body.style.overflow = "";
  }

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (t && t.classList && t.classList.contains("thumb")) {
      openPhoto(t.getAttribute("data-full") || t.src);
      return;
    }
    if (t && (t.id === "photoBox" || t.id === "photoBoxClose")) closePhoto();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closePhoto();
  });

  /* ---------------- بدء ---------------- */
  $("#reloadBtn").addEventListener("click", load);
  $("#csvBtn").addEventListener("click", exportCsv);
  $("#searchInput").addEventListener("input", render);
  boot();
})();
