// partage.js : partage des articles et des stories (téléphone + PC)

export const SITE_URL = "https://vea-market.duckdns.org";

const estApp = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

// Télécharge la photo et la renvoie en base64 (pour l'envoyer avec le lien)
async function imageEnBase64(url) {
  const u = String(url).includes("res.cloudinary.com")
    ? url.replace("/upload/", "/upload/f_jpg,q_auto,w_900/")
    : url;
  const r = await fetch(u);
  if (!r.ok) throw new Error("image");
  const blob = await r.blob();
  return await new Promise((ok, non) => {
    const fr = new FileReader();
    fr.onloadend = () => ok(String(fr.result).split(",")[1]);
    fr.onerror = non;
    fr.readAsDataURL(blob);
  });
}

// Retourne true si le partage a été fait (ou annulé), false si on doit afficher un menu de secours
export async function partager({ titre, texte, lien, image }) {
  // ===== Dans l'application (Capacitor) =====
  if (estApp()) {
    const { Share, Filesystem } = window.Capacitor.Plugins;
    const message = `${texte}\n${lien}`;
    try {
      if (image && Filesystem) {
        const data = await imageEnBase64(image);
        const f = await Filesystem.writeFile({
          path: `partage_${Date.now()}.jpg`,
          data,
          directory: "CACHE"
        });
        await Share.share({ title: titre, text: message, files: [f.uri], dialogTitle: "Partager" });
        return true;
      }
    } catch (e) {
      if (e && /cancel/i.test(String(e.message || e))) return true;
      // si l'image échoue, on partage le lien seul juste en dessous
    }
    try {
      await Share.share({ title: titre, text: message, url: lien, dialogTitle: "Partager" });
      return true;
    } catch (e) {
      return !!(e && /cancel/i.test(String(e.message || e)));
    }
  }

  // ===== Navigateur sur téléphone =====
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (mobile && navigator.share) {
    try {
      await navigator.share({ title: titre, text: texte, url: lien });
      return true;
    } catch (e) {
      return !!(e && e.name === "AbortError");
    }
  }

  // ===== PC : on laisse ton menu (WhatsApp / Facebook / Copier) =====
  return false;
}
