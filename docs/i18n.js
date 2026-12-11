/* Simple bilingual switcher.
   Any element with data-en="..." gets its content swapped; data-en-ph swaps placeholders,
   data-en-label swaps aria-label. Choice is remembered, and ?lang=en / ?lang=zh links work. */
(function () {
  const root = document.documentElement;
  const titles = { zh: document.title, en: root.dataset.titleEn || document.title };

  function setLang(lang) {
    lang = lang === "en" ? "en" : "zh";
    document.querySelectorAll("[data-en]").forEach((el) => {
      if (!("zh" in el.dataset)) el.dataset.zh = el.innerHTML;
      el.innerHTML = lang === "en" ? el.dataset.en : el.dataset.zh;
    });
    document.querySelectorAll("[data-en-ph]").forEach((el) => {
      if (!("zhPh" in el.dataset)) el.dataset.zhPh = el.placeholder;
      el.placeholder = lang === "en" ? el.dataset.enPh : el.dataset.zhPh;
    });
    document.querySelectorAll("[data-en-label]").forEach((el) => {
      if (!("zhLabel" in el.dataset)) el.dataset.zhLabel = el.getAttribute("aria-label") || "";
      el.setAttribute("aria-label", lang === "en" ? el.dataset.enLabel : el.dataset.zhLabel);
    });
    root.lang = lang === "en" ? "en" : "zh-Hant";
    document.title = titles[lang];
    try { localStorage.setItem("colorful_art-lang", lang); } catch (e) {}
    document.dispatchEvent(new CustomEvent("langchange", { detail: lang }));
  }

  const q = new URLSearchParams(location.search).get("lang");
  let saved = null;
  try { saved = localStorage.getItem("colorful_art-lang"); } catch (e) {}
  window.setLang = setLang;
  window.getLang = () => (root.lang === "en" ? "en" : "zh");
  setLang(q || saved || "zh");
})();
