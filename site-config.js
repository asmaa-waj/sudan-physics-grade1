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

  document.querySelectorAll("[data-site-brand-header]").forEach(header => {
    const link = document.createElement("a");
    link.href = "index.html";
    link.innerHTML = `<span>منصة الفيزياء</span><bdi class="site-author-mark" dir="ltr">${site.author}</bdi>`;
    header.append(link);
  });

  const redirect = document.body.dataset.redirect;
  if (redirect) window.setTimeout(() => window.location.replace(redirect), 0);
})();
