/* About page: fills the contact list from /api/executives (managed in the admin panel). */
(function () {
  const box = document.getElementById("ab-execs");
  if (!box) return;
  const el = (tag, cls, text, style) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls; if (text) e.textContent = text; if (style) e.style.cssText = style; return e;
  };
  const note = (t) => { box.textContent = ""; box.appendChild(el("p", "ab-contact-desc", t)); };
  fetch("/api/executives").then((r) => r.json()).then(({ executives }) => {
    if (!executives || !executives.length) return note("Contact details coming soon.");
    box.textContent = "";
    executives.forEach((x) => {
      const item = el("div", "ab-contact-item"), body = el("div");
      body.append(el("div", "ab-contact-label", x.role), el("div", "ab-contact-value", x.name));
      if (x.detail) body.append(el("div", "", x.detail, "font-size:12px;color:var(--text-dim);margin-top:2px"));
      const links = el("div", "", "", 'font-size:13px;margin-top:4px;font-family:"Roboto Mono",monospace');
      const ph = (x.phone || "").replace(/[^\d+]/g, "");
      if (ph) { const a = el("a", "", x.phone, "color:var(--cyan);text-decoration:none"); a.href = "tel:" + ph; links.append(a); }
      if (x.email && /^[^\s@]+@[^\s@]+$/.test(x.email)) {
        const a = el("a", "", x.email, "color:var(--cyan);text-decoration:none;display:block"); a.href = "mailto:" + x.email; links.append(a);
      }
      body.append(links); item.append(el("span", "ab-contact-icon"), body); box.append(item);
    });
  }).catch(() => note("Contact details are unavailable right now."));
})();
