/**
 * Les largeurs que Wikimedia accepte de servir.
 *
 * Une adresse directe à toute autre largeur est refusée (400, mesuré le
 * 27 décembre 2026 sur 600 et 900 px) :
 * https://www.mediawiki.org/wiki/Common_thumbnail_sizes
 */
export const LARGEURS_SERVIES = [20, 40, 60, 120, 250, 330, 500, 960, 1280, 1920, 3840];

// La plus proche des 600 px que l'app demandait.
const LARGEUR_FICHE = 500;

// Le nom peut porter un préfixe avant la largeur (« langde-330px-… »,
// « lossy-page1-960px-… »), et contenir lui-même « 900px- » plus loin.
const VIGNETTE = /^(https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/[^/?#]+\/thumb\/[^?#]+\/(?:[a-z0-9-]+?-)??)(\d+)(?=px-[^/?#]+(?:[?#]|$))/i;

const aLaLargeur = (adresse, choisir) =>
  adresse.replace(VIGNETTE, (_, debut, l) => debut + choisir(Number(l)));

/**
 * L'adresse à demander pour une photo déjà enregistrée. Des fiches portent
 * encore 600 ou 900 px : on prend la largeur servie juste en dessous, qui ne
 * dépasse jamais l'original. Toute autre adresse ressort telle quelle.
 */
export function adresseServie(adresse) {
  if (typeof adresse !== 'string') return adresse;
  return aLaLargeur(adresse, l => LARGEURS_SERVIES.filter(s => s <= l).pop() ?? l);
}

/**
 * La photo d'un résumé Wikipédia (`page/summary`), à la taille d'une fiche, ou
 * null. Un original plus petit n'est pas agrandi : on garde la vignette reçue.
 */
export function photoDuResume(resume) {
  const source = resume?.thumbnail?.source;
  if (!source) return null;
  return resume.originalimage?.width >= LARGEUR_FICHE
    ? aLaLargeur(source, () => LARGEUR_FICHE)
    : adresseServie(source);
}
