/* ============================================================
   Egyhands Bazaar — الإعدادات
   كل القيم اللي بتتغير موجودة هنا وبس.
   ملاحظة: بيانات firebase دي مش سر، هي معرّف المشروع في المتصفح.
   الحماية الحقيقية في قواعد Firestore (ملف firestore.rules).
   ============================================================ */

window.SITE_CONFIG = {
  /* ---------- بيانات البازار ---------- */
  event: {
    name: "Egyhands Bazaar — Ramadan Edition",
    venueAr: "قصر غرناطة",
    venueEn: "Ghurnata Palace",
    dateAr: "٢٨–٢٩ يناير ٢٠٢٧",
    dateEn: "28–29 January 2027",
    startAr: "من ٩ صباحًا",
    startEn: "From 9 AM",
  },

  /* ---------- الأرقام ---------- */
  phoneDisplay: "01034272519",
  whatsappNumber: "201034272519", // الرقم بصيغة دولية من غير + وبدون أصفار

  /* ---------- الباقات ---------- */
  packages: [
    {
      id: "promo",
      price: 7000,
      nameAr: "عرض تراثنا ميراثنا",
      nameEn: "Our Heritage, Our Legacy Offer",
      noteAr: "دعم من مبادرة تراثنا ميراثنا",
      noteEn: "Supported by the Turathna Mirathna initiative",
      featuresAr: ["خيمة ٢×٢ متر وترابيزة ٢ متر", "بدل ١٠,٠٠٠ أو ١٢,٠٠٠ جنيه", "العرض لحد ٣١ ديسمبر ٢٠٢٦", "إدراج البراند في قائمة العارضين"],
      featuresEn: ["2×2 m tent and 2 m table", "Instead of 10,000 or 12,000 EGP", "Offer ends 31 December 2026", "Brand listed with the exhibitors"],
    },
    {
      id: "standard",
      price: 10000,
      nameAr: "الباقة الأساسية",
      nameEn: "Standard Package",
      featuresAr: ["خيمة ٢×٢ متر", "ترابيزة ٢ متر", "مكان مخصص للعارض", "إدراج البراند في قائمة العارضين"],
      featuresEn: ["2×2 m tent", "2 m table", "Dedicated exhibitor spot", "Brand listed with the exhibitors"],
    },
    {
      id: "plus",
      price: 12000,
      nameAr: "الباقة الأوسع",
      nameEn: "Plus Package",
      featuresAr: ["خيمة أكبر", "أو مساحة أوسع", "مكان مخصص للعارض", "إدراج البراند في قائمة العارضين"],
      featuresEn: ["Larger tent", "or a wider space", "Dedicated exhibitor spot", "Brand listed with the exhibitors"],
    },
  ],

  /* ---------- Firebase ----------
     مشروع تيكو: bazar-8rnata (Firestore). */
  firebase: {
    apiKey: "AIzaSyD5Y0iaMb-vNhU7y269QVYpojHS95cBNu4",
    authDomain: "bazar-8rnata.firebaseapp.com",
    databaseURL: "https://bazar-8rnata-default-rtdb.firebaseio.com",
    projectId: "bazar-8rnata",
    storageBucket: "bazar-8rnata.firebasestorage.app",
    messagingSenderId: "82525545714",
    appId: "1:82525545714:web:29a5cefba58958e0ea5c6b",
  },

  /* اسم مجموعة التسجيلات في Firestore */
  collection: "registrations",

  /* ---------- صفحة الإدارة ----------
     الدخول بإيميل وباسورد Firebase Auth.
     القايمة دي للعرض بس (رسالة أوضح للمستخدم)؛
     التصريح الحقيقي في firestore.rules في adminEmails. */
  adminEmails: ["takieltarapely@gmail.com"],

  /* ---------- الساوند ----------
     سيبها فاضية والسايت هيشغّل موسيقى هادية مولّدة من المتصفح.
     أو حط مسار ملف mp3 في assets/audio/. */
  audioFile: "",
};

/* ---------- عرض الحجز المبكر: بيختفي لوحده بعد ٣١ ديسمبر ٢٠٢٦ ---------- */
(function () {
  var S = window.SITE_CONFIG;
  var end = new Date("2026-12-31T23:59:59+02:00").getTime();
  if (Date.now() > end) {
    S.packages = S.packages.filter(function (p) { return p.id !== "promo"; });
  }
})();
