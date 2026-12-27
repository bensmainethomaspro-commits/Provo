/**
 * Le réseau, joué au lieu d'être coupé.
 *
 * Les parcours hors ligne prouvent que l'app tient sans réseau. Ils ne disent
 * rien de ce qui arrive AVEC : est-ce qu'une réponse est bien lue, est-ce
 * qu'une panne se voit, est-ce qu'un service muet laisse un rouage tourner
 * dans le vide ?
 *
 * On ne peut pas répondre en appelant les vrais services : ils sont lents,
 * changeants, limités en débit — et surtout **on ne peut pas leur demander de
 * tomber en panne**. Or c'est précisément là que sont les bugs.
 *
 * Chaque service est donc rejoué ici, avec des réponses de la forme exacte que
 * l'app attend, et une panne au choix. Deux exécutions donnent le même
 * résultat, et « le serveur renvoie 500 » devient un cas de test comme un autre.
 *
 * Le mode `--reseau=reel` court-circuite tout ceci et appelle les vrais
 * services : c'est l'autre question — « sont-ils encore là, et répondent-ils
 * encore ça ? » — et elle se pose ailleurs (GitHub Actions).
 */

/** Réponses de référence, calquées sur ce que les services renvoient vraiment. */
export const REPONSES = {
  // Nominatim : recherche d'un lieu par nom ou adresse.
  nominatim: [{
    place_id: 1, lat: '48.2081743', lon: '16.3738189',
    display_name: 'Café Central, Herrengasse 14, Innere Stadt, Wien, 1010, Österreich',
    name: 'Café Central', class: 'amenity', type: 'cafe', importance: 0.55,
    address: { amenity: 'Café Central', road: 'Herrengasse', house_number: '14',
      city: 'Wien', postcode: '1010', country: 'Österreich', country_code: 'at' },
    extratags: { opening_hours: 'Mo-Sa 08:00-21:00; Su 10:00-18:00', website: 'https://cafecentral.wien' },
    namedetails: { name: 'Café Central' },
  }],

  // Open-Meteo : prévisions journalières.
  meteo: (dates) => ({
    daily: {
      time: dates,
      temperature_2m_max: dates.map((_, i) => 22 + (i % 4)),
      temperature_2m_min: dates.map((_, i) => 12 + (i % 3)),
      weathercode: dates.map((_, i) => [0, 1, 3, 61][i % 4]),
    },
  }),

  // Frankfurter : taux de change.
  taux: { amount: 1, base: 'EUR', date: '2026-08-04', rates: { USD: 1.09, GBP: 0.84, CHF: 0.95, JPY: 172.4 } },
  // Une copie reçue par lien. Même identifiant que le voyage de la fixture,
  // exprès : c'est le cas où l'ancien code REMPLAÇAIT le voyage local.
  copie: { id: 'tr1', name: 'Vienne (copie reçue)', destination: 'Vienne', emoji: '🇦🇹',
    startDate: '2026-10-01', endDate: '2026-10-02', travelers: 2, initialBudget: 0,
    days: [{ id: 'cd1', date: '2026-10-01', startTime: '09:00', activities: [] },
      { id: 'cd2', date: '2026-10-02', startTime: '09:00', activities: [] }], reserve: [] },
  tauxSecours: { result: 'success', base_code: 'EUR', rates: { EUR: 1, USD: 1.1, JPY: 170, MAD: 10.8, AED: 4.0, EGP: 53 } },

  // Wikidata, Wikipédia et Wikimedia Commons : la photo créditée et la
  // présentation d'un lieu que la carte ouverte relie à Wikidata.
  wikidata: { entities: { Q95569: {
    claims: { P18: [{ mainsnak: { datavalue: { value: 'Kunsthistorisches Museum Wien.jpg' } } }] },
    sitelinks: { frwiki: { title: "Musée d'Histoire de l'art de Vienne" } },
  } } },
  wikipediaFr: { extract: "Le musée d'Histoire de l'art de Vienne (en allemand : Kunsthistorisches Museum) "
    + "est l'un des premiers musées d'art au monde. Il abrite les collections des Habsbourg. Il a ouvert en 1891." },
  commons: { query: { pages: { 7: { imageinfo: [{
    url: 'https://upload.wikimedia.org/wikipedia/commons/7/7a/Kunsthistorisches_Museum_Wien.jpg',
    thumburl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7a/Kunsthistorisches_Museum_Wien.jpg/900px-Kunsthistorisches_Museum_Wien.jpg',
    descriptionurl: 'https://commons.wikimedia.org/wiki/File:Kunsthistorisches_Museum_Wien.jpg',
    extmetadata: { Artist: { value: '<a href="//commons.wikimedia.org/wiki/User:Thomas_Ledl">Thomas Ledl</a>' },
      LicenseShortName: { value: 'CC BY-SA 4.0' } },
  }] } } } },

  // Overpass : lieux autour d'un point.
  overpass: { elements: [{ type: 'node', id: 1, lat: 48.2085, lon: 16.3735,
    tags: { name: 'Stephansdom', tourism: 'attraction', opening_hours: 'Mo-Su 06:00-22:00' } }] },

  // Edge Function `extract-place` : ce qu'un lien contient.
  extractPlace: { ok: true, result: {
    title: 'Café Central', address: 'Herrengasse 14, 1010 Wien, Autriche',
    lat: 48.2101, lon: 16.3654, openingHours: 'Mo-Sa 08:00-21:00; Su 10:00-18:00',
    link: 'https://cafecentral.wien', category: 'resto',
  } },

  // Edge Function `extract-place`, corps `{ texte }` : une légende collée à la
  // main. TikTok ne rend plus les siennes — ni par oEmbed, ni dans la page
  // servie aux robots — donc le texte du post arrive par le presse-papier.
  legende: { ok: true, result: {
    title: 'Deoun', address: 'Neubaugasse 12, 1070 Wien, Autriche',
    lat: 48.1985, lon: 16.3495, category: 'resto', source: 'legende',
  } },

  // Edge Function `enrich-place` : ce que le site du lieu dit.
  enrichPlace: {
    horaires: 'Mo-Sa 08:00-21:00; Su 10:00-18:00',
    prixMin: 12, prixMax: 25, devise: '€',
    description: 'Café viennois historique, réputé pour ses pâtisseries et sa salle voûtée.',
    site: 'https://cafecentral.wien',
    photo: null,
    source: 'site', confiance: 'haute',
  },
  // Le même service quand il n'a rien trouvé — un cas fréquent, et distinct
  // d'une panne : on a cherché, il n'y a rien.
  enrichVide: { horaires: null, prixMin: null, description: null, site: null, photo: null,
    source: 'aucune', confiance: 'basse' },

  // Rien pour le ticket de caisse : depuis que l'OCR tourne dans le navigateur,
  // il n'y a plus de service à simuler. Le moteur est servi par l'app elle-même
  // et le parcours le lit pour de vrai — voir « Photographier le ticket ».

  // Edge Function `read-booking` : ce qu'une confirmation collée donne.
  reservation: { ok: true, titre: 'Hôtel Sacher', lieu: 'Hotel Sacher Wien',
    adresse: 'Philharmoniker Str. 4, 1010 Wien', date: '', heure: '15:00', fin: '',
    reference: 'ABC12345', categorie: 'repos', confiance: 'haute' },
  // Le texte a été lu, mais la date ou le lieu restent flous : la fiche
  // s'ouvre en grand pour qu'on vérifie.
  reservationDouteuse: { ok: true, titre: 'Hôtel', lieu: '', adresse: '', date: '',
    heure: '', fin: '', reference: '', categorie: 'repos', confiance: 'basse' },
  // Ce n'était pas une réservation.
  pasUneReservation: { error: 'pas_une_reservation' },

  wikipedia: { query: { search: [{ title: 'Hofburg', snippet: 'Palais impérial de Vienne' }] } },

  // Nager.Date : les jours fériés du pays. `global: false` = fête régionale,
  // que l'app doit ignorer — l'annoncer partout serait faux.
  feries: (annee) => [
    { date: `${annee}-01-01`, localName: 'Neujahr', name: "New Year's Day", global: true },
    { date: `${annee}-08-15`, localName: 'Mariä Himmelfahrt', name: 'Assumption Day', global: true },
    { date: `${annee}-12-25`, localName: 'Christtag', name: 'Christmas Day', global: true },
    { date: `${annee}-11-15`, localName: 'Leopolditag', name: 'St. Leopold', global: false },
  ],
};

const json = (corps) => ({ status: 200, contentType: 'application/json',
  body: JSON.stringify(typeof corps === 'function' ? corps() : corps) });

/**
 * Les autres réponses possibles d'un service en bon état. « Rien trouvé » n'est
 * pas une panne : le service a répondu, il n'a simplement rien à dire — et
 * l'app doit traiter les deux cas différemment.
 */
export const VARIANTES = {
  enrichPlace: { vide: REPONSES.enrichVide },
  // Une légende de reel qui cite plusieurs adresses — le cas normal, pas
  // l'exception : c'est ce que le lecteur ne savait pas rendre jusqu'ici.
  extractPlace: {
    plusieurs: {
      ok: true,
      result: { title: 'Café Central', address: 'Herrengasse 14, 1010 Wien, Autriche',
        lat: 48.2101, lon: 16.3654, category: 'resto', source: 'tiktok' },
      // Des noms absents du voyage de référence : sinon un « il est bien
      // ressorti » se confondrait avec une fiche qui y était déjà.
      autres: [
        { title: 'Zum Schwarzen Kameel', category: 'resto', location: 'Bognergasse 5, Vienne, Autriche' },
        { title: 'Café Sperl', category: 'resto', location: 'Gumpendorfer Str. 11, Vienne, Autriche' },
        { title: 'Volksgarten', category: 'balade', location: 'Volksgarten, Vienne, Autriche' },
      ],
    },
    aucun: { ok: false },
    // Un lien de partage Google vers un restaurant de ROME, collé dans un
    // voyage ailleurs : le cas du 11 novembre 2026, tel que la fonction le rend
    // depuis qu'elle cherche là où le lien dit que le lieu se trouve.
    loin: {
      ok: true,
      result: { title: 'ADEVA Cucina Moderna', address: '29 Via dei Maroniti, Rome, Italie',
        lat: 41.9021228, lon: 12.4847452, category: 'resto',
        link: 'https://share.google/y4QMh42nQx6DiSBfZ', source: 'google_maps' },
      geocodeurs: ['apercu-google facebook lu', 'photon 200'],
    },
    // Un NOM envoyé par l'app sous la forme d'un lien de recherche Maps : la
    // carte ouverte ne le porte pas, le serveur a demandé son point à Google.
    parLeNom: {
      ok: true,
      result: { title: 'Schönbrunner Palais', address: 'Schönbrunner Schloßstraße, Vienne, Autriche',
        lat: 48.1858124, lon: 16.312764, category: 'visite',
        link: 'https://www.google.com/maps/search/?api=1&query=Sch%C3%B6nbrunner%20Palais', source: 'google_maps' },
      geocodeurs: ['photon 200', 'ailleurs rien', 'point-google unique', 'photon-inverse 200'],
    },
    // Les géocodeurs ne répondaient plus à la fonction (le soir du 12 novembre
    // 2026) : elle n'a pu recouper le point avec rien, et l'a marqué. Mais il
    // tombe DANS le voyage — et le téléphone, lui, sait où est le voyage.
    nonRecoupeDansLeVoyage: {
      ok: true,
      result: { title: 'Schönbrunner Palais', lat: 48.1858124, lon: 16.312764, category: 'visite',
        aConfirmer: true, link: 'https://share.google/abcDEF', source: 'google_maps' },
      geocodeurs: ['nominatim sauté (refus récent)', 'photon AbortError', 'point-google unique',
        'photon-inverse sauté (muet)', 'point-google à confirmer'],
    },
    // Google s'est tu, et la carte ouverte n'a qu'un lieu qui RESSEMBLE : un
    // autre palais de Vienne, à 1,7 km du Belvédère (banc du 13 novembre 2026).
    ressemble: {
      ok: true,
      result: { title: 'Palais du Belvedere', nomTrouve: 'Palais Henckel von Donnersmarck',
        address: 'Parkring, Vienne, Autriche', lat: 48.2068, lon: 16.3794, category: 'visite',
        ressemble: true, link: 'https://share.google/belvedere', source: 'google_maps' },
      geocodeurs: ['photon 200', 'point-google muet (0, 6003 ms)', 'ressemble seulement'],
    },
    // Un nom qui n'existe pas : Google a quand même rendu UN lieu, à côté du
    // serveur qui posait la question (mesuré le 12 novembre 2026, en Virginie).
    // Rien ne le confirme et il est loin du voyage : la fonction le marque.
    aConfirmer: {
      ok: true,
      result: { title: 'Trattoria Zzqxj', address: 'Main Street, Front Royal, États-Unis',
        lat: 38.6572722, lon: -78.2267183, category: 'resto', aConfirmer: true,
        link: 'https://www.google.com/maps/search/?api=1&query=Trattoria%20Zzqxj', source: 'google_maps' },
      geocodeurs: ['photon 200', 'ailleurs rien', 'point-google unique', 'photon-inverse 200', 'point-google à confirmer'],
    },
  },
  // Le modèle a lu le texte, mais n'y a trouvé aucun lieu nommé.
  legende: { aucun: { ok: false } },
  nominatim: { aucun: [],
    // Un monument que la carte ouverte relie à Wikidata, avec son quartier.
    monument: [{
      place_id: 7, lat: '48.2038', lon: '16.3614', name: 'Kunsthistorisches Museum',
      display_name: 'Kunsthistorisches Museum, 5, Burgring, Innere Stadt, Wien, 1010, Österreich',
      class: 'tourism', type: 'museum', importance: 0.6,
      address: { tourism: 'Kunsthistorisches Museum', road: 'Burgring', house_number: '5',
        suburb: 'Innere Stadt', city: 'Wien', postcode: '1010', country: 'Österreich', country_code: 'at' },
      extratags: { opening_hours: 'Tu-Su 10:00-18:00', wikidata: 'Q95569',
        wikipedia: 'de:Kunsthistorisches Museum', reservation: 'recommended' },
      namedetails: { name: 'Kunsthistorisches Museum' },
    }] },
  reservation: { douteux: REPONSES.reservationDouteuse,
    aucun: REPONSES.pasUneReservation, sansCle: { error: 'cle_absente' } },
  overpass: { aucun: { elements: [] } },
};

/**
 * Les pannes qu'on veut pouvoir provoquer. Une seule ligne dans un parcours
 * suffit alors à demander « et si ce service tombait ? ».
 */
export const PANNES = {
  // Le serveur répond, mais mal.
  err500: { status: 500, contentType: 'text/plain', body: 'Internal Server Error' },
  // Nominatim quand on dépasse une requête par seconde : ce n'est même pas du JSON.
  err429: { status: 429, contentType: 'text/html', body: '<html><body>Too Many Requests</body></html>' },
  // Le pire cas : 200, mais le corps n'est pas ce qu'on croit.
  malforme: { status: 200, contentType: 'application/json', body: '{"pas":"ce qui est attendu"' },
  // Injoignable — coupure réseau, DNS mort, service disparu.
  coupe: null,
};

/**
 * Branche les services sur la page.
 *
 * @param {import('playwright').Page} page
 * @param {string} base — l'app elle-même, jamais interceptée
 * @param {object} plan — { service: 'ok' | nom de panne | réponse sur mesure }
 * @returns {{appels: () => Record<string, number>}} le compte des appels reçus,
 *   qui répond à « ce rouage a-t-il seulement tourné ? »
 */
export async function brancherReseau(page, base, plan = {}) {
  const appels = {};
  const compter = (nom) => { appels[nom] = (appels[nom] || 0) + 1; };

  const servir = async (route, nom, reponseOk) => {
    compter(nom);
    const choix = plan[nom] ?? 'ok';
    if (choix === 'coupe' || choix === null) return route.abort('failed');
    if (typeof choix === 'string' && choix !== 'ok') {
      // Une variante d'abord — c'est une vraie réponse ; une panne ensuite.
      const variante = VARIANTES[nom]?.[choix];
      if (variante !== undefined) return route.fulfill(json(variante));
      const p = PANNES[choix];
      if (p === null) return route.abort('failed');
      if (!p) throw new Error(`ni variante ni panne connue pour ${nom} : « ${choix} »`);
      return route.fulfill(p);
    }
    const corps = choix === 'ok' ? reponseOk : choix;
    return route.fulfill(json(corps));
  };

  // Les dates du voyage sont inconnues d'ici : la météo se calque sur ce que
  // l'app demande, sinon aucune date ne correspondrait et rien ne s'afficherait.
  const datesDemandees = (url) => {
    const u = new URL(url);
    const d = u.searchParams.get('start_date'), f = u.searchParams.get('end_date');
    if (!d || !f) return [];
    const out = []; const cur = new Date(d), fin = new Date(f);
    while (cur <= fin && out.length < 30) {
      out.push(cur.toISOString().slice(0, 10));
      cur.setDate(cur.getDate() + 1);
    }
    return out;
  };

  // Posé EN PREMIER, donc de plus faible priorité : Playwright applique les
  // routes dans l'ordre inverse d'enregistrement. Tout service non prévu ci-
  // dessous tombe ici et se voit comme une panne franche, plutôt que de partir
  // chercher sur Internet au milieu d'un test.
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(base)) return route.fallback();
    compter('autre');
    return route.abort('failed');
  });

  const routes = [
    ['**/nominatim.openstreetmap.org/**', 'nominatim', () => REPONSES.nominatim],
    ['**/photon.komoot.io/**', 'photon', () => ({ features: [] })],
    ['**/overpass-api.de/**', 'overpass', () => REPONSES.overpass],
    ['**/api.open-meteo.com/**', 'meteo', null],
    ['**/archive-api.open-meteo.com/**', 'meteo', null],
    ['**/api.frankfurter.app/**', 'taux', () => REPONSES.taux],
    // La source de secours, pour ce que la BCE ne publie pas (dirhams, livre égyptienne…).
    ['**/open.er-api.com/**', 'taux', () => REPONSES.tauxSecours],
    ['**/en.wikipedia.org/**', 'wikipedia', () => REPONSES.wikipedia],
    ['**/www.wikidata.org/**', 'wikidata', () => REPONSES.wikidata],
    ['**/fr.wikipedia.org/**', 'wikipediaFr', () => REPONSES.wikipediaFr],
    ['**/commons.wikimedia.org/**', 'commons', () => REPONSES.commons],
    ['**/router.project-osrm.org/**', 'osrm', () => ({ routes: [{ duration: 900, distance: 3200 }] })],
    ['**/api.rss2json.com/**', 'actualites', () => ({ items: [] })],
    ['**/date.nager.at/**', 'feries', null],
  ];

  for (const [motif, nom, reponse] of routes) {
    await page.route(motif, (route) => {
      if (nom === 'feries') {
        compter('feries');
        const choix = plan.feries ?? 'ok';
        if (choix === 'coupe') return route.abort('failed');
        if (typeof choix === 'string' && choix !== 'ok') return route.fulfill(PANNES[choix]);
        // L'URL porte l'année : .../PublicHolidays/2026/AT
        const an = Number(route.request().url().match(/\/(\d{4})\//)?.[1]) || new Date().getFullYear();
        return route.fulfill(json(REPONSES.feries(an)));
      }
      if (nom === 'meteo') {
        compter('meteo');
        const choix = plan.meteo ?? 'ok';
        if (choix === 'coupe') return route.abort('failed');
        if (typeof choix === 'string' && choix !== 'ok') return route.fulfill(PANNES[choix]);
        return route.fulfill(json(REPONSES.meteo(datesDemandees(route.request().url()))));
      }
      return servir(route, nom, reponse());
    });
  }

  // Les images de Wikimedia : un aplat suffit, il s'agit de vérifier que la
  // fiche l'affiche, pas ce qu'elle montre. Il a la largeur demandée, et chaque
  // largeur se compte à part : c'est ainsi qu'on voit une liste redemander des
  // photos pleine taille (audit A-099).
  //
  // Posé sur la page ET sur le contexte : une fois le service worker aux
  // commandes, c'est lui qui demande la photo, et `page.route` ne le voit pas.
  // Le contexte ne le voit que si PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS
  // est posée (parcours.mjs s'en charge) ; sans elle, la demande partirait sur
  // le vrai Internet au milieu d'un test.
  const image = (route) => {
    const l = Number(route.request().url().match(/\/(\d+)px-/)?.[1]) || 1200;
    if (plan.image === 'coupe') { compter('imageCoupee'); return route.abort('failed'); }
    compter('image');
    compter(`image${l}`);
    return route.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' },
      body: `<svg xmlns="http://www.w3.org/2000/svg" width="${l}" height="${Math.round(l * 2 / 3)}"><rect width="100%" height="100%" fill="#8B5E3C"/></svg>` });
  };
  for (const hote of ['upload', 'thumb']) {
    await page.route(`**/${hote}.wikimedia.org/**`, image);
    await page.context().route(`**/${hote}.wikimedia.org/**`, image);
  }

  // Les fonctions Edge passent toutes par le même hôte : on les distingue au
  // chemin, sinon un plan de panne sur l'une couperait l'autre.
  await page.route('**/*.supabase.co/functions/v1/**', (route) => {
    const url = route.request().url();
    if (url.includes('extract-place')) {
      // Le même service lit un lien ET une légende collée. On les distingue au
      // corps de la requête, sinon un parcours « la légende a bien été lue » se
      // contenterait de l'appel que le lien déclenche déjà.
      let corps = {};
      try { corps = route.request().postDataJSON() || {}; } catch { /* pas du JSON */ }
      if (corps.texte) return servir(route, 'legende', REPONSES.legende);
      return servir(route, 'extractPlace', REPONSES.extractPlace);
    }
    if (url.includes('enrich-place')) return servir(route, 'enrichPlace', REPONSES.enrichPlace);
    if (url.includes('read-booking')) return servir(route, 'reservation', REPONSES.reservation);
    return route.fulfill(json({ ok: false }));
  });

  // Le lien d'une copie de voyage (`?share=`) se lit par une fonction SQL, et
  // plus en lisant la table : celle-ci n'est plus lisible en liste (A-001).
  await page.route('**/*.supabase.co/rest/v1/rpc/lire_voyage_partage', (route) =>
    servir(route, 'copie', REPONSES.copie));

  return { appels: () => ({ ...appels }) };
}
