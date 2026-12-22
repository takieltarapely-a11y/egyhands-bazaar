# Egyhands Bazaar — موقع حجز العارضين

موقع ستاتيك (HTML / CSS / JS) من غير سيرفر: باب القصر بيتفتح، ساوند في الخلفية بزرار كتم، أنيميشن مع السكرول، عربي RTL افتراضي بزرار AR/EN، الباقات، فورم تسجيل، وصفحة إدارة بتنزّل CSV.

## الملفات

```
index.html            الصفحة الرئيسية
admin.html            صفحة الإدارة (تسجيل دخول + كل المسجلين + CSV)
assets/css/style.css  تنسيق الموقع
assets/css/admin.css  تنسيق الإدارة
assets/js/config.js   ← الإعدادات: الأرقام، الباقات، Firebase، إيميلات الأدمن
assets/js/i18n.js     نصوص عربي/إنجليزي
assets/js/app.js      سلوك الصفحة
assets/js/admin.js    سلوك صفحة الإدارة
firestore.rules       قواعد Firestore (تتحط في Console، مش بتتنشر مع الموقع)
assets/img/           مكان الصور (فاضي دلوقتي)
assets/audio/         مكان ملف الموسيقى (اختياري)
```

## إعداد Firebase (مرة واحدة)

المشروع: `bazar-8rnata`.

1. **Firestore Database**: Console ← Build ← Firestore Database ← Create database ← Production mode ← Create.
2. **القواعد**: نفس الصفحة ← تبويب Rules ← امسح الموجود ← الصق محتوى `firestore.rules` ← Publish.
3. **تسجيل الدخول**: Build ← Authentication ← Get started ← Sign-in method ← Email/Password ← Enable ← Save.
4. **حساب الأدمن**: تبويب Users ← Add user ← الإيميل وكلمة سر قوية.
5. **إضافة أدمن تاني**: في `firestore.rules`، جوه `adminEmails`، ضيف إيميله بين علامتين تنصيص وبعده فاصلة، وبعدين Publish. لو اللستة فاضية، محدش يقدر يقرأ التسجيلات.

مفيش أي مفتاح إدارة في كود الموقع. صفحة الإدارة بتسجّل دخول بـ Firebase Auth، والقراءة مسموحة للإيميلات اللي في `adminEmails` بس.

### اللي مسموح لكل واحد

| مين | يعمل إيه |
| --- | --- |
| زائر (من غير تسجيل دخول) | يضيف تسجيل واحد ببيانات صحيحة، خلاص. مفيش قراءة، مفيش تعديل، مفيش مسح. |
| حساب مسجل مش في `adminEmails` | نفس صلاحيات الزائر: يضيف، ومش يقدر يقرأ. |
| الإيميل اللي في `adminEmails` | يقرأ كل التسجيلات وينزّل CSV. مفيش تعديل ولا مسح. |

الشروط على التسجيل نفسه: الاسم والبراند والتليفون والفئة مطلوبة، السن رقم بين ١٦ و٩٠، التليفون مصري (`01` + ٩ أرقام)، مفيش حقول زيادة، والتاريخ لازم يكون وقت السيرفر.

## النشر على GitHub Pages

1. اعمل repository جديد على GitHub.
2. ارفع الملفات في الـ root (مش جوه فولدر).
3. Settings ← Pages ← Source: Deploy from a branch ← main / root ← Save.
4. بعد دقيقة الموقع على `https://USERNAME.github.io/REPO/`.
5. بعد النشر: Firebase ← Authentication ← Settings ← Authorized domains ← ضيف دومين GitHub Pages، وإلا تسجيل الدخول في صفحة الإدارة هيترفض.

`.nojekyll` موجود عشان GitHub ما يشغّلش Jekyll على الملفات.

## تغيير الإعدادات

كل حاجة في `assets/js/config.js`:

- `whatsappNumber` — الرقم اللي الحجوزات بتوصله (دولي، من غير + ومن غير أصفار).
- `phoneDisplay` — الرقم اللي بيظهر في قسم التواصل.
- `packages` — الباقات وأسعارها ومميزاتها (عربي وإنجليزي).
- `event` — اسم المكان والتواريخ والمواعيد.
- `adminEmails` — قايمة للعرض بس؛ التصريح الحقيقي في `firestore.rules`.
- `audioFile` — مسار ملف موسيقى (مثلاً `assets/audio/theme.mp3`). سايبه فاضي = موسيقى مولّدة من المتصفح.

## الصور

`assets/img/` فاضي، وأماكن الصور معمولة كإطارات فيها «مكان صورة». عشان تحط صورة: حطها في `assets/img/`، وفي `index.html` دوّر على `data-ph="hero"` وحط جوه الإطار:

```html
<img src="assets/img/hero.jpg" alt="قصر غرناطة">
```

نفس الطريقة لـ `data-ph="about"` و `about2` و `form`.

## النصوص

- نصوص الموقع: `assets/js/i18n.js` (نفس المفتاح في `ar` و `en`).
- نصوص الإدارة: في `admin.html` و `admin.js` (عربي).

## تجربة محلية

```bash
python3 -m http.server 8000
```

- الموقع: `http://localhost:8000/`
- صفحة الإدارة: `http://localhost:8000/admin.html`
- من غير شاشة الباب: `index.html?skip=1` — بالإنجليزي: `index.html?lang=en`

> ملاحظة: لو فتحت `index.html` بالدبل كليك (file://) تسجيل الدخول في Firebase Auth ممكن يرفض الدومين. الأفضل تجرب من سيرفر محلي أو من GitHub Pages.
