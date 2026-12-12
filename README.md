# sudan-physics-grade1
Here is a comprehensive, professional `README.md` file for your project. You can save this as `README.md` in the root folder of your project. It explains the project's purpose, features, architecture, and how to add new lessons (which is very helpful for future you or any other developer).

---

# 📘 منصة الفيزياء للصف الأول الثانوي - منهج السودان
**(Physics Platform for 1st Year Secondary - Sudan Curriculum)**

منصة تعليمية تفاعلية مخصصة لطلاب الصف الأول الثانوي في السودان لدراسة مادة الفيزياء. تم تصميم المنصة لتكون خفيفة وسريعة ومتوافقة مع الهواتف المحمولة، لتناسب الطلاب في المناطق ذات الاتصال بالإنترنت المحدود.

An interactive educational platform designed for 1st-year secondary students in Sudan. Built to be lightweight, mobile-first, and highly accessible for areas with limited bandwidth.

---

## ✨ المميزات الرئيسية (Key Features)

*   **تصميم متجاوب بالكامل (Mobile-First Design):** يعمل بسلاسة على الهواتف، الأجهزة اللوحية، وأجهزة الكمبيوتر.
*   **دعم كامل للغة العربية (Full RTL Support):** تصميم مريح للعين مع خط Cairo الواضح.
*   **أنشطة تفاعلية (Interactive Activities):** رسوم بيانية متحركة، ألعاب سحب وإفلات، واستراتيجيات حل مسائل تفاعلية.
*   **أسئلة تمهيدية (Prerequisite Questions):** اختبارات سريعة في بداية كل درس لتنشيط معرفة الطالب السابقة.
*   **قاموس صوتي (Audio Vocabulary):** قسم مخصص للمفردات العلمية في نهاية كل درس، مع زر نطق (Text-to-Speech) لسماع الكلمة الإنجليزية.
*   **تتبع التقدم (Progress Tracking):** يتم حفظ تقدم الطالب تلقائياً في المتصفح (Local Storage) وإظهار شريط تقدم لكل وحدة.
*   **اختبارات فورية (Instant Quizzes):** تقييم ذاتي في نهاية كل درس مع تلميحات (Hints) للإجابات الخاطئة.

---

## 🛠️ التقنيات المستخدمة (Tech Stack)

هذا المشروع مبني بأسلوب "Vanilla" (بدون أطر عمل ثقيلة) لضمان أقصى سرعة وأداء:
*   **HTML5:** هيكل الصفحات (Semantic HTML).
*   **CSS3:** التنسيقات، والتأثيرات الحركية (Animations)، والتجاوب.
*   **Vanilla JavaScript:** منطق الموقع، بناء الصفحات الديناميكي، الاختبارات، والتفاعل.
*   **Web Speech API:** لقراءة الكلمات الإنجليزية صوتياً في قسم المفردات.
*   **Tailwind CSS (CDN):** يُستخدم في بعض صفحات الدروس لسرعة التنسيق.

---

## 📂 هيكل المشروع (Project Structure)

```text
📁 my-physics-website/
│
├── 📄 index.html               # الصفحة الرئيسية (فهرس الوحدات والدروس)
├── 📄 unit2.html               # صفحة الوحدة الثانية (اختياري)
│
├── 📄 lesson1.html             # هيكل الدرس الأول (وحدة 1)
├── 📄 lesson2.html             # هيكل الدرس الثاني (وحدة 1)
├── 📄 unit2_lesson1.html       # هيكل الدرس الأول (وحدة 2)
├── 📄 ...
├── 📄 unit3_lesson1.html       # هيكل الدرس الأول (وحدة 3)
│
├── 📄 assessment1.html         # تقويم الوحدة الأولى
│
├── 📄 lessons-data.js          # قاعدة بيانات المحتوى (بيانات الدروس، الأسئلة، المفردات)
├── 📄 script.js                # المحرك الأساسي (بناء الصفحات، الاختبارات، التوجيه)
├── 📄 site-config.js           # إعدادات الموقع العامة (الاسم، السنة)
│
├── 🎨 styles.css               # التنسيقات الأساسية
├── 🎨 site-theme.css           # التنسيقات الخاصة بالثيم العام (الألوان، الخطوط)
│
└── 📄 README.md                # هذا الملف
```

---

## 🧠 كيف يعمل الموقع؟ (Architecture & Data Flow)

الموقع لا يعتمد على كتابة محتوى الدروس داخل ملفات HTML بشكل يدوي. بدلاً من ذلك، يستخدم **نظام بناء ديناميكي**:

1.  **ملفات HTML الفارغة (Shells):** كل ملف درس (مثل `unit3_lesson1.html`) يكون فارغاً تقريباً ويحتوي فقط على هيكل الصفحة الأساسي و`<main id="lesson"></main>` وسمة `data-static-lesson-index="X"` في الـ `<body>`.
2.  **قاعدة البيانات (`lessons-data.js`):** يحتوي على مصفوفة `LESSONS` حيث يتم تخزين (عنوان الدرس، الأهداف، المفردات، أسئلة الاختبار).
3.  **المحرك (`script.js`):** يقرأ رقم الدرس من الـ HTML، ويجلب بياناته من `lessons-data.js`، ثم يستخدم دوال مثل `renderForceAndMotionLesson()` لبناء صفحة HTML كاملة وإدخالها في الـ `<main>`.

---

## 🚀 كيفية التشغيل محلياً (How to Run Locally)

لا تحتاج إلى خادم أو أدوات بناء (Build tools). 
1. قم بتحميل المشروع (أو استنساخه).
2. افتح ملف `index.html` في أي متصفح حديث (Chrome, Edge, Firefox).
3. *نصيحة:* استخدم إضافة **Live Server** في VS Code لتحديث الصفحات تلقائياً أثناء التعديل.

---

## 📝 كيفية إضافة درس جديد (Adding a New Lesson)

لإضافة درس جديد (مثلاً الدرس الثاني في الوحدة الثالثة)، اتبع هذه الخطوات:

1.  **إنشاء ملف HTML:** انسخ أي ملف درس سابق (مثل `unit3_lesson1.html`) وسمّه `unit3_lesson2.html`. غير الـ `<title>` وتأكد من أن `data-static-lesson-index="10"`.
2.  **تحديث البيانات:** افتح `lessons-data.js` وأضف كائن (Object) جديد في نهاية المصفوفة `LESSONS.push({...})` يحتوي على بيانات الدرس (العنوان، المفردات، الاختبار).
3.  **كتابة دالة العرض:** افتح `script.js`، وقم بإنشاء دالة جديدة `function renderNewtonLawsLesson(i, L) { ... }` تحتوي على كود HTML الخاص بالدرس (يمكنك استخدام دوال المساعدة `section()`, `el()`, `button()`).
4.  **تحديث الموجه (Router):** في أسفل `script.js` (داخل دالة `initApp`)، أضف شرطاً جديداً `else if (activeLesson === 10) { renderNewtonLawsLesson(...) }`.
5.  **تحديث القائمة الجانبية:** تأكد من إضافة الدرس الجديد في مصفوفة `MENU_UNITS` و `LESSON_ROUTES` في أعلى `script.js`.

---

## 📚 المصدر (Credits)
تم بناء المحتوى العلمي بناءً على:
*   **كتاب الفيزياء للصف الأول الثانوي - المرحلة الثانوية.**
*   **جمهورية السودان - وزارة التعليم والتربية الوطنية - المركز القومي للمناهج والبحث التربوي (بخت الرضا).**
*   الطبعة الأولى 2025م.

---
*تم تطوير هذه المنصة لتكون عوناً لطلاب السودان في رحلتهم التعليمية.* 🇸🇩