/**
 * La file d'un carnet collé (`src/utils/fileCarnet.js`, audit A-098).
 *
 * Usage :  node scripts/verif-file-carnet.mjs
 */
import { completerLeCarnet } from '../src/utils/fileCarnet.js';

let ok = 0, ko = 0;
const v = (nom, cond, detail = '') => {
  if (cond) { ok++; console.log(`  ✓ ${nom}`); } else { ko++; console.log(`  ✗ ${nom} — ${detail}`); }
};
const J = JSON.stringify;
const POINT = { lat: 45.43, lon: 12.33 };

/** Colle `n` fiches ; `repond(id, relance)` dit si le point est trouvé. */
async function coller(n, repond, { avant = () => {} } = {}) {
  const reserve = Object.fromEntries(Array.from({ length: n }, (_, i) => [`f${i}`, { title: `Lieu ${i}` }]));
  const appels = [];
  let enCours = 0, deFront = 0;
  await completerLeCarnet(Object.entries(reserve).map(([id, a]) => ({ a, id })), id => reserve[id] || null,
    async (fiche, id, relance) => {
      deFront = Math.max(deFront, ++enCours);
      appels.push(`${id}${relance ? '+' : ''}`);
      await Promise.resolve();
      enCours--;
      avant(id, relance, reserve);
      if (repond(id, relance) === 'erreur') throw new Error('réseau');
      if (repond(id, relance) && reserve[id]) reserve[id] = { ...reserve[id], ...POINT };
      return reserve[id] || fiche;
    });
  return { reserve, appels, deFront, situees: Object.values(reserve).filter(f => f.lat).length };
}

{
  const r = await coller(30, () => true);
  v('tout répond : trente demandes, aucune de plus', r.appels.length === 30 && r.situees === 30, J(r.appels));
  v('une à la fois', r.deFront === 1, String(r.deFront));
}
{
  // Le cas mesuré : les premières expirent, la suite répond.
  const r = await coller(30, (id, relance) => relance || !['f0', 'f1', 'f2', 'f3'].includes(id));
  v('les premières perdues reviennent après le reste du carnet', r.situees === 30
    && J(r.appels.slice(30)) === J(['f0+', 'f1+', 'f2+', 'f3+']), J(r.appels.slice(28)));
}
{
  const r = await coller(5, () => false);
  v('rien ne répond jamais : deux essais par fiche, pas un de plus', r.appels.length === 10 && r.situees === 0, J(r.appels));
}
{
  const r = await coller(4, (id, relance) => (id === 'f1' && !relance ? 'erreur' : true));
  v('une erreur n’arrête pas les suivantes, et la fiche est reprise', r.situees === 4, J(r.appels));
}
{
  const r = await coller(4, () => false, { avant: (id, relance, res) => {
    if (id === 'f3' && !relance) { delete res.f0; res.f1 = { ...res.f1, ...POINT }; }
  } });
  v('annulée ou située à la main entre-temps : pas de second essai', J(r.appels.slice(4)) === J(['f2+', 'f3+']), J(r.appels));
}

console.log(`\n${ok} réussis, ${ko} échoués`);
process.exit(ko ? 1 : 0);
