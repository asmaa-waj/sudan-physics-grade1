(() => {
  const site = Object.freeze({
    author: "Asmaa Wajdi",
    year: "2026"
  });

  document.querySelectorAll("[data-site-author]").forEach(element => {
    element.textContent = site.author;
  });
  document.querySelectorAll("[data-site-year]").forEach(element => {
    element.textContent = site.year;
  });

  const authorMeta = document.querySelector('meta[name="author"]');
  if (authorMeta) authorMeta.content = site.author;

  document.querySelectorAll("[data-site-footer]").forEach(footer => {
    footer.innerHTML = `
      <p>أعدّ هذا الموقع <bdi dir="ltr">${site.author}</bdi> · <bdi dir="ltr">${site.year}</bdi></p>
      <p>مبني على كتاب الفيزياء للصف الأول الثانوي، المركز القومي للمناهج والبحث التربوي</p>
    `;
  });

  // ---- Analytics + feedback link: fill in the two values below ----
  // 1) Create a free account at goatcounter.com and put your site code here.
  const GOATCOUNTER_CODE = "YOUR-CODE";
  // 2) Your Google Form link; the lesson name is pre-filled from the page title.
  const FEEDBACK_FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLScXUE9cPkpJ-WfV9JTbZYAkCjZE9_-MhEd5NIoUtEpHRwlHoA/viewform";
  const FEEDBACK_LESSON_ENTRY = "entry.752638018"; // the "الدرس" question

  if (GOATCOUNTER_CODE && GOATCOUNTER_CODE !== "YOUR-CODE") {
    const counter = document.createElement("script");
    counter.async = true;
    counter.src = "https://gc.zgo.at/count.js";
    counter.dataset.goatcounter = `https://${GOATCOUNTER_CODE}.goatcounter.com/count`;
    document.head.appendChild(counter);
  }

  if (FEEDBACK_FORM_URL && !FEEDBACK_FORM_URL.includes("XXXX")) {
    document.querySelectorAll("[data-site-footer]").forEach(footer => {
      const paragraph = document.createElement("p");
      const link = document.createElement("a");
      const lessonName = document.title.split("|")[0].trim();
      link.href = `${FEEDBACK_FORM_URL}?usp=pp_url&${FEEDBACK_LESSON_ENTRY}=${encodeURIComponent(lessonName)}`;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = "شاركنا رأيك لتحسين المنصة";
      paragraph.append(link);
      footer.append(paragraph);
    });
  }

  document.querySelectorAll("[data-site-brand-header]").forEach(header => {
    const link = document.createElement("a");
    link.href = "index.html";
    link.innerHTML = `<span>منصة الفيزياء</span><bdi class="site-author-mark" dir="ltr">${site.author}</bdi>`;
    header.append(link);
  });

  const redirect = document.body.dataset.redirect;
  if (redirect) window.setTimeout(() => window.location.replace(redirect), 0);
})();
