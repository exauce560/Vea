// Vea Market : signaler un article ou un compte
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const MOTIFS = {
  arnaque: ["Arnaque ou faux paiement", "Scam or fake payment"],
  inapproprie: ["Photo ou texte inapproprié", "Inappropriate photo or text"],
  interdit: ["Produit interdit", "Forbidden product"],
  faux: ["Fausse annonce ou contrefaçon", "Fake listing or counterfeit"],
  usurpation: ["Usurpation d'identité", "Impersonation"],
  autre: ["Autre", "Other"]
};
const en = () => localStorage.getItem("app_lang") === "en";
const t = (fr, ang) => (en() ? ang : fr);

const style = document.createElement("style");
style.textContent = `
.sig-lien{align-self:center;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);color:#e2e8f0;font-size:.8rem;font-weight:700;border-radius:20px;padding:8px 18px;cursor:pointer;transition:background .2s,color .2s}
.sig-lien:hover{background:rgba(220,38,38,.25);color:#fff}
.sig-fond{position:fixed;inset:0;z-index:200;background:rgba(2,6,23,.65);backdrop-filter:blur(6px);display:flex;align-items:flex-end;justify-content:center;text-shadow:none;animation:sigFond .2s ease}
.sig-carte{width:100%;max-width:480px;max-height:85vh;max-height:85dvh;overflow-y:auto;overscroll-behavior:contain;background:#151c2c;color:#fff;border-top:3px solid #dc2626;border-radius:28px 28px 0 0;padding:12px 20px calc(env(safe-area-inset-bottom,0px) + 20px);box-shadow:0 -20px 60px rgba(0,0,0,.5);animation:sigMonte .35s cubic-bezier(.2,.8,.2,1)}
.sig-carte::before{content:"";display:block;width:44px;height:5px;border-radius:3px;background:#334155;margin:0 auto 16px}
.sig-carte h3{margin-bottom:16px;font-size:1.2rem;text-align:center}
.sig-carte label{display:block;font-size:.78rem;font-weight:700;color:#94a3b8;margin-bottom:12px}
.sig-carte select,.sig-carte textarea{display:block;width:100%;margin-top:6px;padding:13px;border-radius:14px;border:1.5px solid #2b3650;background:#0b0f19;color:#fff;font-size:1rem;outline:none;transition:border-color .2s,box-shadow .2s}
.sig-carte textarea{resize:vertical;min-height:84px}
.sig-carte select:focus,.sig-carte textarea:focus{border-color:#ef4444;box-shadow:0 0 0 4px rgba(239,68,68,.2)}
.sig-envoyer,.sig-annuler{width:100%;min-height:50px;border:0;border-radius:14px;font-size:.95rem;font-weight:800;cursor:pointer;margin-top:6px;transition:filter .2s,transform .1s}
.sig-envoyer{background:#dc2626;color:#fff}
.sig-envoyer:hover{filter:brightness(1.12)}
.sig-envoyer:active{transform:scale(.98)}
.sig-envoyer:disabled{opacity:.5;cursor:wait}
.sig-annuler{background:none;color:#94a3b8}
.sig-annuler:hover{background:rgba(255,255,255,.06)}
.sig-lien:focus-visible,.sig-envoyer:focus-visible,.sig-annuler:focus-visible{outline:3px solid #38bdf8;outline-offset:2px}
@media(min-width:700px){
.sig-fond{align-items:center;padding:24px}
.sig-carte{border-radius:24px;padding:28px;box-shadow:0 30px 80px rgba(0,0,0,.6);animation-name:sigZoom}
.sig-carte::before{display:none}}
@keyframes sigFond{from{opacity:0}}
@keyframes sigMonte{from{transform:translateY(100%)}}
@keyframes sigZoom{from{opacity:0;transform:scale(.94)}}
@media(prefers-reduced-motion:reduce){.sig-fond,.sig-carte{animation:none}}`;
document.head.appendChild(style);

export function brancherSignalement(card, { db, utilisateur, articleId, vendeurId, toast }) {
  const lien = document.createElement("button");
  lien.type = "button";
  lien.className = "sig-lien";
  lien.textContent = t("⚑ Signaler", "⚑ Report");
  card.querySelector(".product-details").appendChild(lien);

  lien.onclick = () => {
    const user = utilisateur();
    if (!user) return toast(t("Connectez-vous pour signaler.", "Sign in to report."));
    if (!vendeurId || user.uid === vendeurId) return toast(t("Signalement impossible ici.", "You cannot report this."));

    const fond = document.createElement("div");
    fond.className = "sig-fond";
    fond.innerHTML = `<div class="sig-carte" role="dialog" aria-modal="true">
      <h3>${t("Signaler", "Report")}</h3>
      <label>${t("Que voulez-vous signaler ?", "What do you want to report?")}
        <select class="sig-type">
          <option value="article">${t("Cet article", "This item")}</option>
          <option value="compte">${t("Ce compte", "This account")}</option>
        </select></label>
      <label>${t("Motif", "Reason")}
        <select class="sig-motif">${Object.entries(MOTIFS).map(([k, v]) => `<option value="${k}">${v[en() ? 1 : 0]}</option>`).join("")}</select></label>
      <label>${t("Détails (facultatif)", "Details (optional)")}
        <textarea class="sig-detail" rows="3" maxlength="300"></textarea></label>
      <button class="sig-envoyer">${t("Envoyer le signalement", "Send report")}</button>
      <button class="sig-annuler">${t("Annuler", "Cancel")}</button>
    </div>`;
    document.body.appendChild(fond);

    const q = (c) => fond.querySelector(c);
    const fermer = () => fond.remove();
    fond.onclick = (e) => { e.stopPropagation(); if (e.target === fond) fermer(); };
    fond.onkeydown = (e) => e.stopPropagation(); // les flèches ne font pas défiler le fil
    q(".sig-annuler").onclick = fermer;

    q(".sig-envoyer").onclick = async () => {
      const type = q(".sig-type").value;
      const cibleId = type === "article" ? articleId : vendeurId;
      q(".sig-envoyer").disabled = true;
      try {
        // Un seul signalement par personne et par cible
        await setDoc(doc(db, "signalements", `${user.uid}_${type}_${cibleId}`), {
          type, cibleId, vendeurId,
          auteurId: user.uid,
          motif: q(".sig-motif").value,
          detail: q(".sig-detail").value.trim(),
          statut: "nouveau",
          createdAt: serverTimestamp()
        });
        fermer();
        toast(t("Merci, votre signalement est envoyé.", "Thank you, your report was sent."));
      } catch (e) {
        console.error("signalement :", e);
        q(".sig-envoyer").disabled = false;
        toast(e.code === "permission-denied"
          ? t("Déjà signalé, ou envoi refusé.", "Already reported, or refused.")
          : t("Envoi impossible. Vérifiez la connexion.", "Could not send. Check your connection."));
      }
    };
  };
}