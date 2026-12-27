// La petite photo d'une fiche repliée (audit A-099).
//
//   node scripts/verif-taille-photo.mjs
import { readFileSync } from 'node:fs';
import { vignetteDe, LARGEUR_VIGNETTE } from '../src/utils/taillePhoto.js';

let ok = 0, ko = 0;
const v = (quoi, vrai, detail = '') => {
  if (vrai) ok++; else { ko++; console.log(`✗ ${quoi}${detail ? ` : ${detail}` : ''}`); }
};
const W = 'https://upload.wikimedia.org/wikipedia/commons';
const devient = (quoi, de, vers) => v(quoi, vignetteDe(de) === vers, vignetteDe(de));

devient('une photo de 960 px', `${W}/thumb/a/ab/San_Marco.jpg/960px-San_Marco.jpg`, `${W}/thumb/a/ab/San_Marco.jpg/250px-San_Marco.jpg`);
devient('une ancienne adresse de 600 px', `${W}/thumb/a/ab/San_Marco.jpg/600px-San_Marco.jpg`, `${W}/thumb/a/ab/San_Marco.jpg/250px-San_Marco.jpg`);
devient('un nom de fichier qui contient lui-même une largeur', `${W}/thumb/a/ab/900px-x.jpg/960px-900px-x.jpg`, `${W}/thumb/a/ab/900px-x.jpg/250px-900px-x.jpg`);
devient('un TIFF, rendu en JPEG', `${W}/thumb/a/ab/Plan.tif/lossy-page1-960px-Plan.tif.jpg`, `${W}/thumb/a/ab/Plan.tif/lossy-page1-250px-Plan.tif.jpg`);
devient('les paramètres d’adresse restent', `${W}/thumb/a/ab/X.jpg/960px-X.jpg?utm_source=x`, `${W}/thumb/a/ab/X.jpg/250px-X.jpg?utm_source=x`);

// L'hôte et la forme que l'API rend depuis la fin de 2026, copiés d'une vraie réponse.
const T = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c3/%28Venice%29_Ca%27_Foscari.jpg';
const Q = '?utm_source=en.wikipedia.org&utm_campaign=imageinfo&utm_content=thumbnail';
devient('le nouvel hôte des vignettes', `${T}/960px-%28Venice%29_Ca%27_Foscari.jpg${Q}`, `${T}/250px-%28Venice%29_Ca%27_Foscari.jpg${Q}`);

// Ce qu'on ne sait pas réduire passe tel quel.
for (const [quoi, a] of [
  ['déjà petite', `${W}/thumb/a/ab/X.jpg/120px-X.jpg`],
  ['déjà à la bonne taille', `${W}/thumb/a/ab/X.jpg/250px-X.jpg`],
  ['l’original d’un petit fichier', `${W}/a/ab/X.jpg`],
  ['une pièce rangée à part', 'pj:0123456789abcdef01234567'],
  ['une donnée en clair', 'data:image/png;base64,AAAA'],
  ['un autre site', 'https://exemple.fr/thumb/960px-X.jpg'],
]) devient(quoi, a, a);
v('rien ne casse sans photo', vignetteDe(undefined) === '' && vignetteDe(null) === '');

// Wikimedia refuse toute largeur hors de sa liste.
v('la largeur est de celles que Wikimedia sert', [120, 250, 330, 500, 960].includes(LARGEUR_VIGNETTE), LARGEUR_VIGNETTE);

// Le cache des photos doit survivre au ménage de chaque mise à jour.
const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
v('le ménage du service worker garde les photos', /const garder = new Set\(\[[^\]]*\]?[^\]]*PHOTO_CACHE/.test(sw));

console.log(`${ok} cas passent, ${ko} échouent`);
process.exit(ko ? 1 : 0);
