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
.sig-lien{align-self:center;background:none;border:0;color:#e2e8f0;font-size:.82rem;font-weight:600;text-decoration:underline;padding:4px 10px;cursor:pointer}
.sig-fond{position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}
.sig-carte{width:100%;max-width:480px;max-height:85vh;overflow-y:auto;background:#151c2c;color:#fff;border-radius:28px 28px 0 0;padding:22px 20px calc(env(safe-area-inset-bottom,0px) + 20px)}
.sig-carte h3{margin-bottom:14px;font-size:1.1rem}
.sig-carte label{display:block;font-size:.8rem;color:#94a3b8;margin-bottom:10px}
.sig-carte select,.sig-carte textarea{width:100%;margin-top:4px;padding:12px;border-radius:12px;border:1px solid #2b3650;background:#0b0f19;color:#fff;font-size:.95rem}
.sig-envoyer,.sig-annuler{width:100%;padding:14px;border:0;border-radius:14px;font-weight:800;cursor:pointer;margin-top:6px}
.sig-envoyer{background:#dc2626;color:#fff}
.sig-envoyer:disabled{opacity:.5}
.sig-annuler{background:none;color:#94a3b8}`;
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