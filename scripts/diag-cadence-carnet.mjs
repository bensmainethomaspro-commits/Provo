// Banc de mesure : coller un carnet de trente lieux épuise-t-il Google ?
//
// Audit A-098 : la file du carnet n'espace pas ses demandes de point, et un
// captcha ferme la porte 60 s (`pointGoogle`, extract-place). Le constat était
// LU sur le code. Ce banc l'a mesuré le 27 décembre 2026 : aucun captcha, les
// points se perdent à l'expiration des 6 s (`point-google muet`). Trois passes :
//
//   app      les 28 lieux d'un vrai carnet, par la vraie chaîne du téléphone
//            (`lookupPlace`, puis la fonction EN LIGNE si la carte ouverte ne
//            situe pas le nom), à la cadence de `ajouterLeCarnet` ;
//   serveur  les mêmes 28 noms envoyés à la fonction en ligne sans pause ni
//            passage par le téléphone : pire que ce que l'app sait faire ;
//            Ces deux passes redemandent une fois, à la fin, les noms perdus ;
//   google   la demande de `pointGoogle` seule, sous Deno et sans pause, depuis
//            l'exécuteur : à la combientième arrive le captcha ?
//
// Le bac à sable ne joint ni Google ni Supabase : il tourne sur un exécuteur
// (`diagnose-carnet.yml`). Il ne modifie rien.
//
//   node scripts/diag-cadence-carnet.mjs app|serveur
//   deno run --allow-net scripts/diag-cadence-carnet.mjs google

const LIEUX = [
  'Basilique Saint-Marc', 'Palais des Doges & Pont des Soupirs', 'Campanile de Saint-Marc', 'Scala Contarini del Bovolo',
  'Théâtre La Fenice', 'Pont du Rialto & Grand Canal', 'Marché du Rialto', 'Scuola Grande di San Rocco',
  'Galerie dell\'Accademia', 'Chiesa di San Pantalon', 'Murano', 'Burano', 'Torcello',
  'Osteria ai Promessi Sposi', 'Vino Vero', 'Al Timon', 'Osteria da Alberto', 'Mezzopieno',
  'Trattoria Ca\' d\'Oro alla Vedova', 'Caffè Florian', 'Gelateria Gallonetto', 'Al Gobbo di Rialto', 'Antico Forno',
  'Farini', 'Cantine del Vino già Schiavi', 'Taverna San Trovaso', 'Margaret Duchamp', 'Ristorante La Fornace',
];
const DESTINATION = 'Venise';
const ANCRE = { lat: 45.4372, lon: 12.3346 };
const recherche = (nom) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(nom)}`;
const passe = globalThis.Deno ? globalThis.Deno.args[0] : process.argv[2];
const debut = Date.now();
const t = () => `${((Date.now() - debut) / 1000).toFixed(1).padStart(6)} s`;

async function parLeServeur(nom) {
  const CLE = 'sb_publishable_yaO8Y2s2j2WspT4gYsRmlw_SO7m92nD';
  try {
    const r = await fetch('https://usztistixgzdrvjzplqx.supabase.co/functions/v1/extract-place', {
      method: 'POST', signal: AbortSignal.timeout(25000), // le délai de l'app (DELAI_FONCTION_MS)
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${CLE}`, apikey: CLE },
      body: JSON.stringify({ url: recherche(nom), destination: DESTINATION }),
    });
    const d = await r.json();
    return { point: Number.isFinite(d.result?.lat), ressemble: Boolean(d.result?.ressemble), trace: d.geocodeurs || [] };
  } catch (e) { return { point: false, trace: [`appel ${e.name}`] }; }
}

if (passe === 'google') {
  const client = globalThis.Deno.createHttpClient({ http2: false });
  let n = 0, premier = 0, refus = 0;
  for (const nom of LIEUX) for (const q of [`${nom}, ${DESTINATION}`, nom]) {
    n++;
    const t0 = Date.now();
    let dit;
    try {
      const r = await fetch(recherche(q), { client, signal: AbortSignal.timeout(15000), headers: {
        'User-Agent': 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
        'Accept-Language': 'fr,en;q=0.8', Cookie: 'CONSENT=YES+cb.20240101-00-p0.fr+FX+000; SOCS=CAISHAgBEhJnd3NfMjAyNDAxMDEtMF9SQzIaAmZyIAEaBgiA0K2tBg' } });
      await r.body?.cancel();
      const captcha = r.status === 429 || /\/sorry\//.test(r.url);
      if (captcha) { refus++; premier ||= n; }
      dit = captcha ? 'CAPTCHA' : r.status;
    } catch (e) { dit = e.name; }
    console.log(`  ${t()} · ${String(n).padStart(2)} · ${dit} en ${Date.now() - t0} ms · ${q}`);
  }
  console.log(`\nBILAN google : ${n} demandes d'affilée en ${t().trim()}, ${refus} captcha${premier ? `, le premier à la ${premier}e` : ''}`);
} else {
  let lookupPlace = null;
  if (passe === 'app') {
    // Un navigateur s'annonce ; Node, non, et Nominatim refuse les anonymes.
    const vrai = globalThis.fetch;
    globalThis.fetch = (u, i = {}) => vrai(u, { ...i, headers: { 'User-Agent': 'Provo-Travel-App/1.0 (diagnostic)', 'Accept-Language': 'fr', ...(i.headers || {}) } });
    ({ lookupPlace } = await import('../src/utils/enrich.js'));
  }
  const c = { telephone: 0, demandes: 0, points: 0, ressemble: 0, google: 0, unique: 0, aucun: 0, muet: 0, captcha: 0, saute: 0 };
  const dates = [], perdus = [];
  for (const nom of LIEUX) {
    if (lookupPlace && (await lookupPlace(nom, DESTINATION, ANCRE))?.lat) {
      c.telephone++; console.log(`  ${t()} · carte ouverte · ${nom}`); continue;
    }
    c.demandes++; dates.push(Date.now());
    const r = await parLeServeur(nom);
    const g = r.trace.filter(x => x.startsWith('point-google'));
    if (r.ressemble) c.ressemble++; else if (r.point) c.points++;
    if (!r.point || r.ressemble) perdus.push(nom);
    if (g.length) c.google++;
    for (const x of g) {
      if (/unique/.test(x)) c.unique++; else if (/aucun/.test(x)) c.aucun++; else if (/muet/.test(x)) c.muet++;
      else if (/sauté/.test(x)) c.saute++; else if (/captcha/.test(x)) c.captcha++;
    }
    console.log(`  ${t()} · serveur ${r.ressemble ? 'ressemble' : r.point ? 'POINT' : 'sans point'} · ${nom} · ${r.trace.join(', ')}`);
  }
  // Redemandés une fois, le reste du carnet passé : combien reviennent ?
  let revenus = 0;
  for (const nom of perdus) {
    const r = await parLeServeur(nom);
    if (r.point && !r.ressemble) revenus++;
    console.log(`  ${t()} · second essai ${r.point && !r.ressemble ? 'POINT' : 'sans point'} · ${nom} · ${r.trace.join(', ')}`);
  }
  console.log(`\nBILAN second essai (${passe}) : ${revenus} points retrouvés sur ${perdus.length} perdus`);
  const ecarts = dates.slice(1).map((d, i) => d - dates[i]).sort((a, b) => a - b);
  console.log(`\nBILAN ${passe} : ${LIEUX.length} lieux en ${t().trim()} · ${JSON.stringify(c)}`);
  if (ecarts.length) console.log(`Écart entre deux demandes au serveur : min ${ecarts[0]} ms, médiane ${ecarts[ecarts.length >> 1]} ms`);
}
