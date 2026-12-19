(function () {
  if (document.getElementById("veaNav")) return;

  const ITEMS = [
    { href: "acceuil.html", label: "Accueil",
      svg: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>' },
    { href: "favoris.html", label: "Favoris",
      svg: '<path d="M2 3.5h3l2.3 11h11l2.2-8H5.6"/><path d="M8.5 9.5h11.6"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>' },
    { href: "story.html", label: "Story", badge: "story",
      svg: '<circle cx="12" cy="12" r="9" stroke-dasharray="3.2 3.2"/><path d="M13 7l-4 6h3l-1 4 4-6h-3z"/>' },
    { href: "abonnement.html", label: "Abonnements", badge: "abonnement",
      svg: '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9a2.67 2.67 0 0 0 5.33 0 2.67 2.67 0 0 0 5.34 0A2.67 2.67 0 0 0 20 9"/><path d="M5 12v8h14v-8"/><path d="M10 20v-4h4v4"/>' },
    { href: "premium.html", label: "Premium", seller: true, badge: "premium",
      svg: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>' }
  ];

  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyCY5GYE-TeUEVu6rkYQcwIkELmTM-mPZEc",
    authDomain: "v-ea-fb4c4.firebaseapp.com",
    projectId: "v-ea-fb4c4",
    storageBucket: "v-ea-fb4c4.firebasestorage.app",
    messagingSenderId: "357462139035",
    appId: "1:357462139035:web:7aa2ee50350d88a843a63e"
  };
  const FB_VERSION = "10.12.2";
  const FENETRE_PRODUITS = 48 * 3600 * 1000;   // un produit est "nouveau" pendant 48 h
  const ALERTE_PREMIUM = 24 * 3600 * 1000;     // alerte quand il reste moins de 24 h
  const PAUSE_VERIF = 2 * 60 * 1000;           // pas plus d'une vérification toutes les 2 min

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
  #veaNav .ic{position:relative;width:46px;height:28px;border-radius:14px;display:flex;align-items:center;justify-content:center;transition:background .2s,transform .15s}
  #veaNav svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
  #veaNav a.on{color:#0284c7}
  #veaNav a.on .ic{background:rgba(2,132,199,.14)}
  #veaNav a.on svg{stroke-width:1.7}
  #veaNav .vd{position:absolute;top:-1px;right:3px;width:12px;height:12px;border-radius:50%;
    background:#ef4444;border:2px solid #fff;box-shadow:0 1px 4px rgba(239,68,68,.45)}
  [data-theme="dark"] #veaNav .vd{border-color:#1e293b}

  @media (max-width:999px){
    #veaNav{
      left:12px;right:12px;bottom:calc(10px + env(safe-area-inset-bottom,0px));
      padding:6px;border-radius:26px;overflow:hidden;
      background:rgba(255,255,255,.55);
      border:1px solid rgba(255,255,255,.65);
      -webkit-backdrop-filter:blur(22px) saturate(180%)!important;
      backdrop-filter:blur(22px) saturate(180%)!important;
      box-shadow:0 10px 30px rgba(15,23,42,.16),
                 inset 0 1px 0 rgba(255,255,255,.9),
                 inset 0 -1px 0 rgba(255,255,255,.2);
    }
    #veaNav::before{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;
      background:linear-gradient(180deg,rgba(255,255,255,.5) 0%,rgba(255,255,255,.08) 50%,rgba(255,255,255,0) 100%)}
    #veaNav a{position:relative;z-index:1;font-size:.62rem;padding:3px 0}
    #veaNav a:active .ic{transform:scale(.88)}
    #veaNav a.on .ic{background:rgba(2,132,199,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 2px 8px rgba(2,132,199,.18)}

    [data-theme="dark"] #veaNav{
      background:rgba(15,23,42,.5);
      border-color:rgba(255,255,255,.12);
      box-shadow:0 10px 30px rgba(0,0,0,.45),
                 inset 0 1px 0 rgba(255,255,255,.14),
                 inset 0 -1px 0 rgba(255,255,255,.04);
    }
    [data-theme="dark"] #veaNav::before{
      background:linear-gradient(180deg,rgba(255,255,255,.12) 0%,rgba(255,255,255,.02) 50%,rgba(255,255,255,0) 100%)}
    [data-theme="dark"] #veaNav a.on{color:#38bdf8}
    [data-theme="dark"] #veaNav a.on .ic{background:rgba(56,189,248,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}

    html{padding-bottom:calc(84px + env(safe-area-inset-bottom,0px))}
    .add-product-btn{bottom:calc(92px + env(safe-area-inset-bottom,0px))!important}
    .reseau-toast,.toast-notification,.toast{bottom:calc(94px + env(safe-area-inset-bottom,0px))!important}
  }

  @supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){
    @media (max-width:999px){
      #veaNav{background:rgba(255,255,255,.94)}
      [data-theme="dark"] #veaNav{background:rgba(15,23,42,.94)}
    }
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

  // ---------- stockage ----------
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const lire = (k) => { try { return JSON.parse(lsGet(k)) || {}; } catch (_) { return {}; } };

  const CLE_ETAT = "vea_nav_etat";
  // etat = { uid, t, abonnement: date du dernier produit, story: date de la dernière story, premium: date de fin proche }
  const etat = () => lire(CLE_ETAT);
  const cleVu = (uid) => "vea_nav_vu_" + uid;

  function lireRole() {
    try {
      const c = JSON.parse(lsGet("vea_profil_cache"));
      return (c && c.role) || "";
    } catch (_) { return ""; }
  }

  // ---------- pastilles ----------
  function aPastille(id, e, vu) {
    if (!e.uid) return false;
    if (id === "premium") return !!e.premium && e.premium !== vu.premium;
    return (e[id] || 0) > (vu[id] || 0);
  }

  // Arriver sur la page : sa pastille disparaît
  function marquerVu(id, e) {
    if (!e.uid) return;
    const vu = lire(cleVu(e.uid));
    vu[id] = id === "premium" ? (e.premium || 0) : Math.max(Date.now(), e[id] || 0);
    lsSet(cleVu(e.uid), JSON.stringify(vu));
  }

  function dessiner() {
    const role = lireRole();
    const estVendeur = role === "vendeurs" || role === "vendeurs_clients";
    const e = etat();
    const courant = ITEMS.find((it) => it.href === page);
    if (courant && courant.badge) marquerVu(courant.badge, e);
    const vu = e.uid ? lire(cleVu(e.uid)) : {};

    nav.innerHTML = ITEMS.filter((it) => !it.seller || estVendeur).map((it) => {
      const on = it.href === page;
      const point = !on && it.badge && aPastille(it.badge, e, vu);
      return `<a href="${it.href}" class="${on ? "on" : ""}"${on ? ' aria-current="page"' : ""}>
        <span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true">${it.svg}</svg>${point ? '<i class="vd"></i>' : ""}</span>${it.label}</a>`;
    }).join("");
  }

  // ---------- vérification Firestore ----------
  let fbPromesse = null;
  function chargerFirebase() {
    if (fbPromesse) return fbPromesse;
    fbPromesse = (async () => {
      const B = `https://www.gstatic.com/firebasejs/${FB_VERSION}/`;
      const [A, F, U] = await Promise.all([
        import(B + "firebase-app.js"),
        import(B + "firebase-firestore.js"),
        import(B + "firebase-auth.js")
      ]);
      const app = A.getApps().length ? A.getApp() : A.initializeApp(FIREBASE_CONFIG);
      return { F, U, db: F.getFirestore(app), auth: U.getAuth(app) };
    })();
    fbPromesse.catch(() => { fbPromesse = null; });
    return fbPromesse;
  }

  const ms = (v) => {
    if (!v) return 0;
    if (typeof v.toMillis === "function") return v.toMillis();
    const t = typeof v === "number" ? v : Date.parse(v);
    return Number.isFinite(t) ? t : 0;
  };

  let enCours = false;
  async function verifier(force) {
    if (enCours || !navigator.onLine) return;
    if (!force && Date.now() - (etat().t || 0) < PAUSE_VERIF) return;
    enCours = true;
    try {
      const { F, U, db, auth } = await chargerFirebase();
      const user = await new Promise((ok) => {
        const off = U.onAuthStateChanged(auth, (u) => { off(); ok(u); });
      });
      if (!user) { lsSet(CLE_ETAT, "{}"); dessiner(); return; }

      // Profil : on essaie d'abord la collection déjà connue
      let col = null, profil = null;
      let ordre = ["vendeurs_clients", "vendeurs", "acheteurs"];
      try {
        const pref = JSON.parse(lsGet("vea_profil_cache") || "null")?.collection;
        if (pref) ordre = [pref, ...ordre.filter((c) => c !== pref)];
      } catch (_) {}
      for (const c of ordre) {
        const s = await F.getDoc(F.doc(db, c, user.uid));
        if (s.exists()) { col = c; profil = s.data() || {}; break; }
      }
      if (!profil) return;
      const estVendeur = col !== "acheteurs";
      const maintenant = Date.now();

      // 1. Abonnements : produit récent d'une boutique suivie
      let abonnement = 0;
      const suivis = Array.isArray(profil.abonnements) ? profil.abonnements : [];
      if (suivis.length) {
        const depuis = F.Timestamp.fromMillis(maintenant - FENETRE_PRODUITS);
        const snap = await F.getDocs(F.query(
          F.collection(db, "produits"),
          F.where("createdAt", ">", depuis),
          F.orderBy("createdAt", "desc"),
          F.limit(200)
        ));
        snap.forEach((d) => {
          const x = d.data();
          if (!suivis.includes(x.vendeurId)) return;
          const t = ms(x.createdAt);
          if (t > abonnement) abonnement = t;
        });
      }

      // 2. Story : nouvelle story d'une autre boutique
      let story = 0;
      const snapS = await F.getDocs(F.query(
        F.collection(db, "stories"),
        F.where("expiresAt", ">", F.Timestamp.now()),
        F.orderBy("expiresAt", "desc"),
        F.limit(100)
      ));
      snapS.forEach((d) => {
        const x = d.data();
        if (x.vendeurId === user.uid) return;
        const t = ms(x.createdAt);
        if (t > story) story = t;
      });

      // 3. Premium (vendeurs) : Premium ou boost qui finit dans moins de 24 h
      let premium = 0;
      if (estVendeur) {
        const fins = [];
        if (profil.vip === true) fins.push(ms(profil.vipUntil));
        if (profil.isBoosted) fins.push(ms(profil.boostUntil));
        const snapB = await F.getDocs(F.query(
          F.collection(db, "produits"),
          F.where("vendeurId", "==", user.uid),
          F.where("isBoosted", "==", true),
          F.limit(50)
        ));
        snapB.forEach((d) => fins.push(ms(d.data().boostUntil)));
        const proches = fins.filter((t) => t > maintenant && t - maintenant <= ALERTE_PREMIUM);
        if (proches.length) premium = Math.min(...proches);
      }

      lsSet(CLE_ETAT, JSON.stringify({ uid: user.uid, t: Date.now(), abonnement, story, premium }));
      dessiner();
    } catch (err) {
      console.warn("nav pastilles :", err);
    } finally {
      enCours = false;
    }
  }

  dessiner();
  // Le profil se charge après l'affichage : on se met à jour quand il change
  window.addEventListener("storage", dessiner);
  window.addEventListener("pageshow", () => { dessiner(); verifier(false); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") verifier(false); });
  let dernier = lireRole();
  setInterval(() => { const r = lireRole(); if (r !== dernier) { dernier = r; dessiner(); } }, 1500);
  setInterval(() => verifier(false), 3 * 60 * 1000);
  setTimeout(() => verifier(false), 800);   // après l'affichage de la page
})();