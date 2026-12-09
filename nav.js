(function () {
  if (document.getElementById("veaNav")) return;

  const ITEMS = [
    { href: "acceuil.html", label: "Accueil",
      svg: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>' },
    { href: "favoris.html", label: "Favoris",
      svg: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z"/>' },
    { href: "story.html", label: "Story",
      svg: '<circle cx="12" cy="12" r="9" stroke-dasharray="3.2 3.2"/><path d="M13 7l-4 6h3l-1 4 4-6h-3z"/>' },
    { href: "abonnement.html", label: "Abonnements",
      svg: '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9a2.67 2.67 0 0 0 5.33 0 2.67 2.67 0 0 0 5.34 0A2.67 2.67 0 0 0 20 9"/><path d="M5 12v8h14v-8"/><path d="M10 20v-4h4v4"/>' },
    { href: "premium.html", label: "Premium", seller: true,
      svg: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>' }
  ];

  const page = (location.pathname.split("/").pop() || "acceuil.html").toLowerCase();

  const BG = "var(--bg-color,var(--bg-main,var(--card,#fff)))";
  const BD = "var(--border-color,var(--card-border,var(--bd,rgba(128,128,128,.25))))";
  const MUT = "var(--text-muted,var(--mut,#64748b))";

  const css = `
  #veaNav{position:fixed;z-index:900;left:0;right:0;bottom:0;display:flex;justify-content:space-around;align-items:stretch;
    padding:6px 6px calc(6px + env(safe-area-inset-bottom,0px));
    background:${BG};border-top:1px solid ${BD}}
  #veaNav a{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px 0;text-decoration:none;
    color:${MUT};font:600 .66rem/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
    -webkit-tap-highlight-color:transparent}
  #veaNav .ic{width:46px;height:28px;border-radius:14px;display:flex;align-items:center;justify-content:center;transition:background .2s}
  #veaNav svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  #veaNav a.on{color:#0284c7}
  #veaNav a.on .ic{background:rgba(2,132,199,.14)}
  #veaNav a.on svg{stroke-width:2.3}

  @media (max-width:999px){
    html{padding-bottom:calc(66px + env(safe-area-inset-bottom,0px))}
    .add-product-btn{bottom:calc(80px + env(safe-area-inset-bottom,0px))!important}
    .reseau-toast,.toast-notification,.toast{bottom:calc(84px + env(safe-area-inset-bottom,0px))!important}
  }
  @media (min-width:1000px){
    #veaNav{top:0;bottom:0;right:auto;width:84px;flex-direction:column;justify-content:center;gap:10px;
      padding:16px 6px;border-top:0;border-right:1px solid ${BD}}
    #veaNav a{flex:0 0 auto;padding:8px 0}
    #veaNav a:hover{color:#0284c7}
    html{padding-left:84px}
    header,.search-tabs{left:84px!important}
  }`;

  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  const nav = document.createElement("nav");
  nav.id = "veaNav";
  nav.setAttribute("aria-label", "Navigation principale");
  document.body.appendChild(nav);

  function lireRole() {
    try {
      const c = JSON.parse(localStorage.getItem("vea_profil_cache"));
      return (c && c.role) || "";
    } catch (_) { return ""; }
  }

  function dessiner() {
    const role = lireRole();
    const estVendeur = role === "vendeurs" || role === "vendeurs_clients";
    nav.innerHTML = ITEMS.filter((it) => !it.seller || estVendeur).map((it) => {
      const on = it.href === page;
      return `<a href="${it.href}" class="${on ? "on" : ""}"${on ? ' aria-current="page"' : ""}>
        <span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true">${it.svg}</svg></span>${it.label}</a>`;
    }).join("");
  }

  dessiner();
  // Le profil se charge après l'affichage : on se met à jour quand il change
  window.addEventListener("storage", dessiner);
  window.addEventListener("pageshow", dessiner);
  let dernier = lireRole();
  setInterval(() => { const r = lireRole(); if (r !== dernier) { dernier = r; dessiner(); } }, 1500);
})();