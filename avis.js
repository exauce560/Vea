// avis-web.js (web et PWA) : carte de suspension et carte "article supprimé" sur l'accueil
import { doc, onSnapshot, collection, query, where, updateDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

const CLE = "vea_suspendu";
const el = (balise, classe, texte) => {
  const e = document.createElement(balise);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = texte;
  return e;
};

const style = el("style");
style.textContent = `
.av-fond{position:fixed;inset:0;display:flex;align-items:flex-end;justify-content:center;background:rgba(4,8,20,.9);z-index:5000}
.av-carte{width:100%;max-width:480px;max-height:64vh;overflow-y:auto;background:#0a1022;color:#f8fafc;border-top:2px solid #ef4444;border-radius:26px 26px 0 0;padding:10px 20px calc(18px + env(safe-area-inset-bottom,0px));animation:av-monte .4s cubic-bezier(.22,1,.36,1)}
.av-poignee{width:42px;height:5px;border-radius:3px;background:rgba(255,255,255,.22);margin:0 auto 16px}
.av-carte h2{font-size:1.15rem;margin-bottom:8px}
.av-carte p{font-size:.86rem;color:#cbd5e1;line-height:1.5;margin-bottom:10px}
.av-info{background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.35);border-radius:14px;padding:11px 13px;margin-bottom:10px;font-size:.86rem;line-height:1.5}
.av-btn{display:block;width:100%;border:0;border-radius:16px;padding:13px;font-weight:800;font-size:.92rem;background:#f8fafc;color:#0f172a;cursor:pointer}
@keyframes av-monte{from{transform:translateY(100%)}}
@media(prefers-reduced-motion:reduce){.av-carte{animation:none}}`;
document.head.appendChild(style);

function fiche(id, titre, texte, infos, libelle, action) {
  document.getElementById(id)?.remove();
  const fond = el("div", "av-fond");
  fond.id = id;
  const c = el("div", "av-carte");
  c.setAttribute("role", "alertdialog");
  c.setAttribute("aria-label", titre);
  const b = el("button", "av-btn", libelle);
  b.onclick = action;
  c.append(el("div", "av-poignee"), el("h2", "", titre), el("p", "", texte), ...infos.map((t) => el("div", "av-info", t)), b);
  fond.append(c);
  document.body.append(fond);
  document.body.style.overflow = "hidden";
}

function retirer(id) {
  document.getElementById(id)?.remove();
  document.body.style.overflow = "";
}

function ficheSuspension(s, auth) {
  const fin = new Date(s.fin).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });
  fiche("ficheSuspension", "Votre compte est suspendu",
    "Votre compte a été signalé. Après vérification, il est suspendu temporairement.",
    [`Durée : ${s.jours} jour(s), jusqu'au ${fin}`, `Motif : ${s.motif}`],
    "Se déconnecter",
    async () => { localStorage.removeItem(CLE); await signOut(auth); window.location.href = "verification.html"; });
}

// Affiche tout de suite la carte si on sait déjà que ce compte est suspendu
try {
  const s = JSON.parse(localStorage.getItem(CLE));
  if (s && s.fin > Date.now()) ficheSuspension(s, null);
} catch (_) {}

function suivreArticlesSupprimes(db, uid) {
  onSnapshot(query(collection(db, "avis"), where("uid", "==", uid), where("lu", "==", false)), (snap) => {
    if (snap.empty) return retirer("ficheAvis");
    const docs = snap.docs;
    fiche("ficheAvis", docs.length > 1 ? "Des articles ont été supprimés" : "Un de vos articles a été supprimé",
      "Après un signalement, nous avons retiré ce qui suit.",
      docs.map((d) => `« ${d.data().nom} » — Motif : ${d.data().motif}`),
      "J'ai compris",
      () => { retirer("ficheAvis"); docs.forEach((d) => updateDoc(d.ref, { lu: true }).catch(console.error)); });
  }, (e) => console.error("avis :", e));
}

// Renvoie true si le compte est suspendu : l'accueil ne charge alors aucun article
export function verifierAvis(db, auth) {
  const uid = auth.currentUser.uid;
  return new Promise((ok) => {
    let premiere = true, bloque = false;
    const repondre = (v) => {
      if (!premiere) return;
      premiere = false;
      bloque = v;
      if (!v) suivreArticlesSupprimes(db, uid);
      ok(v);
    };
    setTimeout(() => repondre(false), 4000); // réseau lent : on n'attend pas indéfiniment

    onSnapshot(doc(db, "suspensions", uid), (snap) => {
      const d = snap.data();
      const fin = d?.jusqua?.toMillis() || 0;
      if (d?.suspendu === true && fin > Date.now()) {
        const s = { fin, jours: d.jours || Math.ceil((fin - Date.now()) / 864e5), motif: d.motif || "Non précisé" };
        localStorage.setItem(CLE, JSON.stringify(s));
        ficheSuspension(s, auth);
        bloque = true;
        repondre(true);
      } else {
        if (snap.metadata.fromCache && document.getElementById("ficheSuspension")) return;
        localStorage.removeItem(CLE);
        retirer("ficheSuspension");
        if (bloque) return window.location.reload(); // suspension levée
        repondre(false);
      }
    }, (e) => { console.error("suspension :", e); repondre(false); });
  });
}