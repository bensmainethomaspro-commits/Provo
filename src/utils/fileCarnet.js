/**
 * Compléter les fiches d'un carnet collé : l'une après l'autre, puis un second
 * essai, une seule fois, pour celles qui sont restées sans point.
 *
 * L'audit A-098 craignait que trente lieux d'affilée déclenchent le captcha de
 * Google, et proposait d'espacer. Mesuré le 27 décembre 2026
 * (`diag-cadence-carnet.mjs`) : aucun captcha, même sans pause. Ce qui se perd,
 * ce sont les PREMIÈRES demandes, qui expirent à 6 s quand la fonction vient de
 * se réveiller ; la minute suivante, les mêmes appels aboutissent. Une fiche
 * perdue là n'était redemandée qu'au voyage rouvert plus tard. Le reste du
 * carnet passé, la fonction est réveillée : c'est le bon moment.
 *
 * Pur, sans réseau : vérifié par `scripts/verif-file-carnet.mjs`.
 *
 * @param {Array<{a: object, id: string}>} ajouts  les fiches, telles qu'ajoutées
 * @param {(id: string) => object|null} ficheDe  la fiche aujourd'hui, ou null si
 *   elle n'est plus à compléter (annulée, rangée ailleurs, hors ligne)
 * @param {(fiche: object, id: string, relance: boolean) => Promise<object>} completer
 */
export async function completerLeCarnet(ajouts, ficheDe, completer) {
  const situee = (f) => Number.isFinite(f?.lat) && Number.isFinite(f?.lon);
  const perdues = [];
  for (const { a, id } of ajouts) {
    if (!ficheDe(id)) continue;
    // Une fiche qui échoue n'arrête pas les suivantes.
    const aJour = await completer(a, id, false).catch(() => null);
    if (!situee(aJour)) perdues.push(id);
  }
  for (const id of perdues) {
    // La fiche d'aujourd'hui, pas celle du collage : elle a pu être corrigée,
    // ou située à la main entre-temps.
    const fiche = ficheDe(id);
    if (fiche && !situee(fiche)) await completer(fiche, id, true).catch(() => {});
  }
}
