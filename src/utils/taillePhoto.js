/**
 * La bonne taille d'une photo de Wikimedia pour l'endroit où on la montre.
 *
 * Une fiche repliée montre sa photo en 52 × 52 et la demandait en pleine
 * largeur (audit A-099). Wikimedia fabrique la petite à la demande : seule la
 * largeur change dans l'adresse.
 *
 * Mais pas n'importe quelle largeur : depuis 2026, une adresse directe n'est
 * servie qu'aux tailles de sa liste (20, 40, 60, 120, 250, 330, 500, 960…),
 * et refusée sinon (https://www.mediawiki.org/wiki/Common_thumbnail_sizes).
 * Les vignettes viennent de deux hôtes : `upload` pour les fiches d'avant,
 * `thumb` pour ce que l'API rend aujourd'hui (relevé le 27 décembre 2026).
 * 250 est la première qui couvre 52 px sur un écran à trois points par pixel.
 */
export const LARGEUR_VIGNETTE = 250;

const VIGNETTE_WIKIMEDIA = /^(https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/[^?#]+\/thumb\/[^?#]+\/(?:[a-z0-9-]+?-)??)(\d+)(px-[^/?#]+)/i;

/**
 * L'adresse de la petite image. Rend l'adresse telle quelle quand on ne sait
 * pas en faire une plus petite : pièce rangée à part, autre site, original
 * d'un fichier déjà petit.
 */
export function vignetteDe(adresse) {
  const texte = String(adresse || '');
  const m = VIGNETTE_WIKIMEDIA.exec(texte);
  if (!m || Number(m[2]) <= LARGEUR_VIGNETTE) return texte;
  return `${m[1]}${LARGEUR_VIGNETTE}${m[3]}${texte.slice(m[0].length)}`;
}
