/**
 * L'app ne demande à Wikimedia que des largeurs qu'il sert
 * (`src/utils/photoWikimedia.js`). Aucun appel réseau.
 *
 * Usage :  node scripts/verif-photo-wikimedia.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';
import { adresseServie, photoDuResume, LARGEURS_SERVIES } from '../src/utils/photoWikimedia.js';

let ok = 0, ko = 0;
const v = (nom, eu, attendu) => {
  if (eu === attendu) { ok++; console.log(`  ✓ ${nom}`); } else { ko++; console.log(`  ✗ ${nom} : ${eu}`); }
};
const W = 'https://upload.wikimedia.org/wikipedia/commons';
const T = 'https://thumb.wikimedia.org/wikipedia/commons';
const Q = '?utm_source=de.wikipedia.org&utm_campaign=api&utm_content=thumbnail';

console.log('\n1 · Une adresse déjà enregistrée dans une fiche');
v('600 px devient 500', adresseServie(`${W}/thumb/a/ab/X.jpg/600px-X.jpg`), `${W}/thumb/a/ab/X.jpg/500px-X.jpg`);
v('900 px devient 500', adresseServie(`${W}/thumb/a/ab/X.jpg/900px-X.jpg`), `${W}/thumb/a/ab/X.jpg/500px-X.jpg`);
v('le nouvel hôte, paramètres gardés', adresseServie(`${T}/thumb/a/ab/X.jpg/600px-X.jpg${Q}`), `${T}/thumb/a/ab/X.jpg/500px-X.jpg${Q}`);
v('un fichier qui porte lui-même une largeur', adresseServie(`${W}/thumb/a/ab/900px-x.jpg/600px-900px-x.jpg`), `${W}/thumb/a/ab/900px-x.jpg/500px-900px-x.jpg`);
v('un TIFF rendu en JPEG', adresseServie(`${W}/thumb/a/ab/P.tif/lossy-page1-600px-P.tif.jpg`), `${W}/thumb/a/ab/P.tif/lossy-page1-500px-P.tif.jpg`);
for (const l of LARGEURS_SERVIES) {
  const a = `${W}/thumb/a/ab/X.jpg/${l}px-X.jpg`;
  v(`${l} px, déjà servie, ne bouge pas`, adresseServie(a), a);
}
for (const [nom, a] of [
  ['l’original', `${W}/a/ab/600px-X.jpg`],
  ['une pièce rangée à part', 'pj:0123456789abcdef01234567'],
  ['une donnée en clair', 'data:image/png;base64,AAAA'],
  ['un autre site', 'https://exemple.fr/thumb/a/ab/X.jpg/600px-X.jpg'],
  ['pas de photo', undefined],
]) v(`${nom} : inchangé`, adresseServie(a), a);

console.log('\n2 · La photo d’un résumé Wikipédia');
const resume = (source, width) => ({ thumbnail: { source }, originalimage: { width } });
v('grand original : 500 px', photoDuResume(resume(`${T}/thumb/a/ab/X.jpg/330px-X.jpg${Q}`, 4000)), `${T}/thumb/a/ab/X.jpg/500px-X.jpg${Q}`);
v('petit original : la vignette reçue, sans l’agrandir', photoDuResume(resume(`${T}/thumb/a/ab/X.jpg/330px-X.jpg${Q}`, 420)), `${T}/thumb/a/ab/X.jpg/330px-X.jpg${Q}`);
// Copié d'une vraie réponse de de.wikipedia.org, le 27 décembre 2026.
const LOGO = `${T}/thumb/e/ee/KHM_Logo_neu.svg/langde-330px-KHM_Logo_neu.svg.png${Q}`;
v('un SVG traduit', photoDuResume(resume(LOGO, 170)), LOGO);
v('original rendu tel quel', photoDuResume(resume(`${W}/a/ab/X.jpg`, 300)), `${W}/a/ab/X.jpg`);
v('article sans image', photoDuResume({}), null);
v('réponse vide', photoDuResume(null), null);

console.log('\n3 · Personne ne refabrique une largeur à la main');
const src = new URL('../src/', import.meta.url);
const fautifs = readdirSync(src, { recursive: true }).filter(f => /\.jsx?$/.test(f) && !f.endsWith('photoWikimedia.js'))
  .filter(f => /['"`/]\d+px-/.test(readFileSync(new URL(f, src), 'utf8')));
v('aucune adresse « NNNpx- » écrite dans src/', fautifs.join(', '), '');

console.log(`\n${ok} cas passent, ${ko} échouent`);
process.exit(ko ? 1 : 0);
