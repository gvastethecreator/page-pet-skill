// Keep the demo running. Only exchange the text and metadata of the two static pages.
(() => {
  const fields = body => {
    const list = [];
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.data.trim() && !node.parentElement.closest("script,style,noscript")) list.push(node);
      } else {
        for (const attr of ["aria-label","placeholder","title","alt","label"]) {
          if (node.hasAttribute(attr)) list.push(node.getAttributeNode(attr));
        }
      }
    }
    return list;
  };
  // Keep icons and reference links valid when the address changes in place.
  for (const link of document.querySelectorAll(".workflow-links a, link[rel$=icon]")) link.href = link.href;
  const nodes = fields(document.body);
  const initial = document.documentElement.lang;
  const pages = { [initial]: nodes.map(node => node.nodeValue) };
  const meta = 'link[rel=canonical],meta[name=description],meta[property^="og:"],meta[name^="twitter:"]';
  const metadata = { [initial]: [...document.querySelectorAll(meta)] };
  const titles = { [initial]: document.title };
  document.addEventListener("click", async event => {
    const link = event.target.closest("a[data-language]");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const lang = link.dataset.language;
    if (!pages[lang]) {
      const response = await fetch(link.pathname);
      if (!response.ok) return;
      const doc = new DOMParser().parseFromString(await response.text(), "text/html");
      const next = fields(doc.body);
      if (doc.documentElement.lang !== lang || next.length !== nodes.length) return;
      pages[lang] = next.map(node => node.nodeValue);
      metadata[lang] = [...doc.querySelectorAll(meta)];
      titles[lang] = doc.title;
    }
    const previous = document.documentElement.lang;
    if (previous === lang) return;
    document.documentElement.lang = lang;
    document.title = titles[lang];
    metadata[previous].forEach(node => node.remove());
    document.head.append(...metadata[lang]);
    nodes.forEach((node, i) => {
      if (node.nodeValue === pages[previous][i] && node.nodeValue !== pages[lang][i]) node.nodeValue = pages[lang][i];
    });
    document.querySelector("[data-language][aria-current]").removeAttribute("aria-current");
    link.setAttribute("aria-current","page");
    const petHome = document.querySelector('.brand-name');
    if (petHome) {
      const home = lang === "es" ? "/page-pet-skill/es/" : "/page-pet-skill/";
      petHome.href = home;
      for (const sub of document.querySelectorAll("[data-subpage]")) sub.href = home + sub.dataset.subpage;
    }
    history.replaceState(history.state, "", link.href);
    document.dispatchEvent(new Event("site-language"));
  });
})();
