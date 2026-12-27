# Notes projet — Provo

**Propre à ce dépôt.** Contrairement à `ux-playbook.md`, ce fichier ne se copie
pas d'un projet à l'autre : il est vidé et réécrit dans chaque nouveau projet.

Sert à `/audit` pour ne pas reproposer ce qui est déjà fait, et pour garder la
trace de ce qu'on a sciemment écarté.

---

## Contexte

- PWA de planification de voyage, en français, mobile d'abord (max 480 px).
- React + Vite, Supabase, hors ligne, déployé sur Vercel.
- Écran de référence pour les vérifications : **390 × 844** (et 375 × 667 pour
  le cas le plus défavorable).
- Le principe produit directeur est dans `CLAUDE.md` à la racine.

## Règles du playbook déjà appliquées

| Règle | Où |
|---|---|
| A1 · 5 onglets max | Barre du bas ; Notes et Valise dans le menu `⋯` |
| A2 · Fusionner le rare | Menu `⋯` ; 4 entrées inutilisées supprimées |
| A3 · Replié par défaut | `TlActivity` : heure + titre, détail au tap |
| A4 · Chiffre principal | Budget, soldes, compte à rebours ; titre d'activité > date du jour |
| A5 · Contenu qui remplit | Dates d'en-tête retirées ; la carte de jour prend la hauteur de son contenu |
| A6 · Pas de doublon | Bloc « Réserve d'idées » retiré du Planning |
| B1 · Contraste réel | Badge horaire corrigé (accent sur accent) |
| B2 · Grille unique | `.trip-controls` : une rangée, espaceurs explicites |
| B3 · Cartes détachées | Contraste inversé entre thème clair et sombre |
| B4 · Accent, pas mur | Palette bleu clair `--accent: #35A7DD` |
| C1 · Phrase, pas données | « Sam doit 60 € à Alex » ; « la journée finirait à 23:30 » |
| C2 · Chemin direct | Dépense sans activité associée |
| C3 · Complétion auto | `enrich.js` ; jours fériés (Nager.Date) ; lecture de ticket |
| C4 · Point de vue connecté | Solde personnel via `profileId` |
| D1 · Proposer en pop-up | Piochage, itinéraire ; `PropositionSheet` (fermé, férié, déborde, loin) |
| D2 · Bénéfice chiffré | « tu économises 1,8 km » |
| D3 · Rien à signaler | Aucune pop-up si le piochage ne pose pas de problème |
| D4 · Annulable | `withUndo` dans `TripView` |
| D5 · Confirmer | « ↩ Action annulée » |
| E2 · Mesurer, pas deviner | `.github/workflows/diagnose-link.yml` |
| E6 · Prouver qu'on est arrivé | Champ `repere` de chaque écran dans `verif-ui.mjs` |
| E7 · Une échelle récitable | `--t-xs…--t-3xl`, 3 graisses, `--radius-xs…lg` + `pill` |
| F1 · Cache PWA | `vercel.json` |
| F6 · Saisie locale jamais écrasée | `src/utils/synchro.js`, clé `provo_synchro`, `verif-synchro-demarrage` |
| E3 · Corollaire, état vierge | Parcours « Un lien ouvre le voyage dès le tout premier lancement » (désinscrit le service worker avant de suivre le lien) |
| C3 · Complétion auto, sans bouton | `TripView` : fouille 10 s après l'ouverture et au retour du réseau (≤ 1 fois / 30 min), annonce « ✨ N fiches complétées en ligne · Voir » |
| D1 · Proposer, jamais imposer | `ConflitsSheet` : « Laisser ainsi » / « Remettre la mienne » quand un champ a changé ici ET ailleurs |
| C2 · Chemin direct | `deviseParDefaut` : la dernière devise notée, sinon celle du pays |
| E6 · Écrans visités | `verif-ui` : Partager, Hors ligne, Fiche de la Réserve, Annuler, Fiches complétées, Conflits, Piocher (heure fixée à 10 h) |
| B1 · Contraste réel, même sur un dégradé | `verif-ui` mesure au pixel les textes posés sur un fond non uni (deux captures, texte rendu transparent) |
| B5 / E7 · Une seule déclaration | `src/styles/tokens.css` ; `verif-jetons` refuse un jeton racine hors de ce fichier et plafonne couleurs, ombres, dégradés, `!important` |
| B6 · L'émoji est du contenu, l'icône est du chrome | `components/Icone.jsx` (Lucide, licence ISC) : barre d'onglets, en-têtes, menus, fermetures |
| E6 · Écrans visités | `verif-ui` : Accueil vide, Nouveau voyage (tout déplié), Réserve vide, Dépenses vide |
| D5 · Montrer ce que l'action a produit | Feuille d'ajout : le pli « Détails » porte le nom et l'adresse du lieu trouvé ; écran « Ajout (lieu trouvé) » dans `verif-ui` ; les parcours d'import lisent le pli FERMÉ |
| E10 · La même demande, le même moteur | `diagnose-link` envoie la destination, comme l'app ; `diag-deno-google.ts` mesure sous Deno, comme la fonction |
| F5 · Rempli n'est pas juste | `diag-verify` compte les fiches posées à moins d'1 km du point attendu |
| F2 · Fusionné n'est pas livré | Après une fusion qui touche `supabase/functions/` : lire « Déployer les fonctions Supabase », puis `diagnose-link` et le banc sur `main` (ils mesurent la production). CLI Supabase figé en 3.1.0 dans `deploy-edge-functions.yml` |
| A7 · Porté par l'existant | Un carnet se colle dans le champ d'ajout ou par le bouton « Coller » de la Réserve : aucun bouton de plus. La fiche ouverte EST la page du carnet ; le rangement par quartier est une option du tri |
| D4 · Annulable, même en lot | Coller un carnet : « 📦 32 lieux mis en réserve » · « Annuler » retire tout d'un geste (`ajouterLeCarnet`, `TripView`) |
| C3 · Complétion auto, sans rien inventer | Fiche d'un carnet : situer puis illustrer dans la foulée, une fiche après l'autre ; des horaires « à vérifier » restent du texte, jamais un « Fermé » deviné (`horairesVersOsm`) |

## Détection de lieux — ce qui a été mesuré

Bancs dans `scripts/diag-*.mjs`, lancés par
`.github/workflows/diagnose-places.yml`. Ne pas refaire ces mesures sans raison.

| Question | Réponse mesurée |
|---|---|
| Nominatim est-il le maillon faible ? | **Non** — 24 lieux trouvés sur 27 (Photon : 25/27) |
| Comment remplir une fiche depuis un lien Maps ? | **Nom + ville déduite des coordonnées** (64 pts) ≫ nom seul (57) ≫ géocodage inverse (28) |
| Chercher le nom sans ville ? | **Dangereux** — « Da Enzo al 29 » ramène une rue au Brésil |
| Overpass par nom en repli ? | **Écarté** — 504 sur deux requêtes sur trois, 9 s de latence |
| Une page `share.google` porte-t-elle des coordonnées ? | **Non** — ni `@lat,lon`, ni JSON-LD, ni adresse. Le paramètre `q=` est le seul signal *de la page servie à un téléphone*. Voir les trois lignes suivantes (12 nov. 2026) |
| Que sert Google à un **robot de messagerie** pour un lien `share.google` ? | Un aperçu de 5 ko : `og:title` « Nom · Ville, Région, Pays », `og:description` « 4.8 ⭐ · Restaurant », en **ISO-8859-1**. Facebook et Twitter le reçoivent ; WhatsApp et Discord, quinze octets ; un téléphone, 93 ko de coquille JavaScript. **Capricieux** : plein à 13 h 39, vide à 8 h 47 pour le même agent |
| Google Maps donne-t-il le **point** d'un lieu par son nom, sans clé ? | **Oui**, dans la vignette `og:image` de `/maps/search/?api=1&query=…` servie aux robots : `center=lat,lon`, `zoom=17`, `900x900`, sans épingle quand la recherche désigne UN lieu ; `200x200` et des épingles quand il y en a plusieurs ; le logo de Maps quand il n'y a rien ; `zoom=14` pour une ville. 9 contrôles justes sur 9, à 5 m près, y compris un lieu absent d'OSM et des noms dits dans une autre langue. **La page ne dit PAS le nom de ce qu'elle a trouvé** : le point se recoupe, il ne se croit pas sur parole |
| Ajouter la ville aide-t-il Google ? | **Ça dépend** : « Café Central » seul → quarante cafés, avec « Vienne » → un. Mais « ADEVA Cucina Moderna, Rome » → deux épingles, le nom seul → une. D'où l'ordre : avec la ville, puis sans. Donné avec la MAUVAISE ville, un nom distinctif ramène quand même le bon lieu |
| Google sert-il ces pages à un centre de données ? | **Pas toujours.** Sur deux exécuteurs GitHub le même jour : l'un a tout obtenu, l'autre a reçu le captcha (429 `/sorry/`) dès son premier appel. Le QUATRIÈME appel d'affilée sur un même lien le déclenche aussi. La fonction retient un captcha trois minutes et continue sur la carte ouverte |
| Google Maps répond-il à Deno, sous lequel tourne la fonction ? | **Pas en HTTP/2.** Même adresse, mêmes en-têtes, sept variantes (13 nov. 2026) : le client ordinaire de Deno reçoit un 403 après neuf secondes d'attente, quels que soient l'agent, le témoin de consentement ou la compression ; forcé en HTTP/1.1 (`Deno.createHttpClient({ http2: false })`), 200 en 0,4 s, la vignette au 1 854e octet. Node parle HTTP/1.1 : c'est pour ça que la sonde obtenait tout et la fonction rien, deux bancs de suite. **Une sonde qui ne tourne pas sous le même moteur que le code ne prouve rien pour lui** |
| Coller un carnet de trente lieux déclenche-t-il le captcha de Google ? (audit A-098, `diag-cadence-carnet.mjs`, 27 déc. 2026, 28 lieux de Venise, deux bancs) | **Non, et espacer ne servirait à rien.** Zéro captcha sur 56 demandes d'affilée en moins de 30 s depuis un exécuteur (deux fois), et zéro sur 28 noms envoyés sans pause à la fonction en ligne (deux fois). Dans la vraie chaîne, la carte ouverte situe 25 lieux sur 28 : **trois seulement** arrivent au serveur, à 15 s d'écart au moins. Ce qui les perd est l'expiration à 6 s (`point-google muet`) : 1 point obtenu sur 3, puis 0 sur 3. Envoyés d'affilée, les mêmes noms en obtiennent 22 puis 24 sur 28, les pertes étant surtout au début. **Essayé et retiré** : redemander une fois les fiches perdues en fin de carnet, 0 point retrouvé sur 3 à la cadence de l'app. Limite : la partie « téléphone » a tourné sur un exécuteur, pas sur un vrai téléphone |
| Un lecteur tiers (r.jina.ai) pour le panneau Google ? | **Écarté** — panneau entier à 16 h 27, captcha de Google à 21 h 16 le même jour |
| Les géocodeurs répondent-ils à la fonction, là où elle tourne ? | **Pas toujours, et parfois aucun.** Nominatim refuse l'hébergeur (403) depuis le 28 sept. 2026 ; Photon était donc le SEUL, et le 12 nov. au soir il ne répondait plus (`photon AbortError`) : la fonction en ligne rendait un titre nu pour tout lien sans coordonnées. D'où trois choses tenues dans le code : un refus et un délai dépassé sont retenus (10 min, 1 min) au lieu d'être repayés à chaque recherche ; le point demandé à Google ne dépend d'aucun des deux ; et la fiche se complète ensuite depuis le TÉLÉPHONE, auquel Nominatim répond |
| De quoi une fiche « carnet » (photo, présentation, bon à savoir) se nourrit-elle gratuitement ? (`diag-carnet.mjs`, 14 nov. 2026, les 28 lieux d'un carnet de Venise, recherche simple par le nom) | **Les monuments, oui ; les restaurants, non.** Visites trouvées : une photo et deux phrases en français pour 9 sur 10 (Wikidata → Wikipédia), d'autres photos sur Commons pour toutes ; horaires 3 sur 13. Restaurants, cafés, bars : **une photo du lieu pour 1 sur 15** (le seul qui a sa page Wikipédia), **aucun texte pour 12 sur 15**, horaires 4 sur 15. Une photo libre prise à moins de 80 m existe pour 12 sur 15 — mais c'est la rue, pas l'établissement, et Venise est la ville la plus photographiée qui soit. Les faits de la carte dont on tirerait un « bon à savoir » sont maigres (terrasse, accès fauteuil) : 12 lieux sur 28. **L'aperçu d'un lien de partage Google ne porte aucune image** (`diag-lien-google`, même jour, lu par le robot de Discord alors que Twitter et Facebook recevaient un captcha) : cette porte-là donne le nom, la ville et le genre, pas de photo. Non mesuré ici : ce qu'apporte un import par vidéo (couverture et légende), déjà gardé par l'app |
| TikTok depuis un serveur ? | **Captcha** sur le HTML ; seul l'oEmbed répond |
| Instagram depuis un serveur ? | **Fermé** — page sans balises `og:`, oEmbed 404/400 sans jeton Facebook, proxys 403/521. Abandonné sciemment |

Conséquence tenue dans le code : les coordonnées d'un lien servent à *situer et
vérifier* une recherche par nom, jamais à interroger la carte à l'aveugle.

**Limite assumée, et réduite le 12 novembre 2026 :** un lieu absent
d'OpenStreetMap n'aura jamais ses HORAIRES par cette voie. Il a maintenant son
point (demandé à Google Maps par le nom) et sa rue (ce que la carte ouverte
connaît à ce point) — tant que Google sert la page à l'hébergeur. Sinon l'app
garde le titre et le lien, et le dit franchement plutôt que de laisser croire à
une panne. (« Agapii Mou », pris ici pour un restaurant d'Athènes, est à
Biarritz : c'est Google qui l'a dit, la carte ouverte ne le connaît pas.)

### Lecture des légendes par un modèle

Aucune règle ne transforme « Perfect restaurant for Gen-Zs » en nom de lieu ;
un modèle, si.

> **Correction (9 août 2026).** Cette section disait « inspiré de Punkt AI, qui
> fait lire la vidéo par une IA ». C'est une lecture fausse de ce qui fait
> marcher Punkt, et elle a coûté une journée : elle a fait chercher un meilleur
> modèle côté serveur, là où le problème n'est pas.
> Précisé par l'utilisateur : Punkt est une **application installée**, et on lui
> envoie le post par le menu *Partager*. Son avantage n'est pas l'IA — c'est que
> sa requête part du téléphone de la personne, à qui TikTok sert la vraie page.
> Le modèle ne fait que lire la légende **une fois qu'on l'a obtenue**. Voir
> « TikTok : c'est le téléphone qui lit la page » plus bas, et E10 du playbook.

`classifyWithLLM` s'active dès que le secret **`ANTHROPIC_API_KEY`** est posé
dans Supabase › Edge Functions › Secrets. Trois garde-fous, parce que la clé
est payante et que la clé publique Supabase est lisible dans le bundle :

1. Seules les origines de l'app déclenchent l'appel (`origineAutorisee`).
   **Ce garde-fou vit dans `supabase/functions/_shared/origine.ts`, importé par
   les fonctions qui vont chercher des pages.** Écrit une seule fois dans
   `extract-place`, il n'avait pas suivi celles ajoutées ensuite — `read-booking`
   et `enrich-place` appelaient le modèle payant sans aucun contrôle. Il protège
   maintenant la bande passante et non plus le crédit, et toute nouvelle fonction
   qui va chercher quelque chose au dehors l'importe. Le dossier `_shared` n'a pas
   d'`index.ts` : la boucle de déploiement l'ignore comme fonction, et le CLI
   l'embarque dans chaque paquet qui l'importe.
   Ce que ce contrôle **ne** fait pas : l'en-tête `Origin` n'est imposé que par
   les navigateurs. Il ferme l'abus depuis un autre site — le vecteur réaliste
   d'une dépense massive — pas l'appel forgé en ligne de commande.
2. Le modèle n'est appelé que si les règles ont échoué — une légende contenant
   déjà « 📍 Bouillon Chartier, Paris » se lit sans lui.
3. Sa réponse repasse par le géocodeur, qui refuse ce qui ne correspond à rien,
   et une réponse marquée `confiance: "basse"` ne peut ni nommer ni situer.

Modèle : `claude-haiku-4-5-20251001`, environ 0,001 € par lien.

## Décisions récentes

- **Le carnet de visite, sans PDF à part** (14–15 novembre 2026). Demandé, avec
  un carnet de Venise de 33 pages : « une PDF avec les lieux, sur la forme de
  celui que je te joins », sinon « que chaque activité ajoutée ressemble
  davantage à chaque page d'activité », mais « je ne veux pas non plus générer
  un PDF à part […] le but est de passer le moins de temps possible sur
  l'application ». Recommandé puis accepté (« Ok pour tout ») :
  · **La fiche ouverte est la page du carnet** (`pageFiche.js`) : catégorie ·
    quartier, présentation, tuiles Horaires et Prix, « Bon à savoir », crédit
    de la photo. Rien n'est affiché vide.
  · **Photo et deux phrases de Wikipédia, créditées**, sans rien demander
    (`illustrer.js`) : Wikidata → Wikipédia en français → Commons. Mesuré
    (`diag-carnet`) : les monuments oui (9 sur 10), les restaurants non (1 sur
    15) — on n'invente pas de photo pour ceux-là.
  · **La Réserve se range par quartier** (`quartiers.js`). Mesuré dans cinq
    villes : aucun champ de la carte ouverte n'est le quartier partout, d'où
    un niveau choisi par voyage.
  · **Coller un carnet crée ses fiches d'un coup** (`carnet.js`) : nom,
    adresse, présentation, horaires, prix, « bon à savoir », quartier. Mesuré
    sur le carnet entier, sous trois formes d'extraction : `pdftotext -raw`,
    la copie d'un lecteur de PDF (pdf.js, celui de Firefox : capitales
    espacées « V I S I T E ») et `pdftotext` par défaut (lignes vides, tuiles
    lues titre après titre) : **32 lieux sur 32** sous les trois. La première
    version en lisait 21 : elle mesurait la ligne pleine sur le « bon à
    savoir », plus large que la colonne de présentation, et collait l'adresse
    au nom. La colonne se mesure maintenant sur les lignes coupées en pleine
    phrase (la suivante commence par une minuscule).
  · **Un seul bouton pour tout mettre en réserve : celui du bas de la
    feuille**, toujours visible, qui devient « 📦 31 en réserve » et prend les
    deux tiers du pied. Le premier rendu en montrait deux (« Mettre 31 en
    réserve » dans la liste, « En réserve » en bas, qui aurait enregistré une
    fiche vide). Ce qui est déjà dans le voyage part décoché, et le dit ;
    « Annuler » retire tout le lot d'un geste.
  · **Les horaires d'un carnet ne passent au format machine que s'ils sont
    sûrs** : 8 lieux sur 32 (« Lun-sam 9h30 - 17h15 », « Dim-jeu 10h30 -
    22h30 »…) ; adresse, présentation, « bon à savoir » et quartier pour les
    32, un montant pour 27 (« Gratuit », « Budget élevé » n'en sont pas). « Midi et soir », « Fermé le jeudi (à vérifier) », « ≈ 16h -
    1h » restent du texte — l'app ne dira ni « ouvert » ni « fermé » plutôt
    que de se tromper. Si la carte ouverte apporte ensuite des horaires sûrs,
    ils font foi sur la page (« à vérifier », c'est vérifié).
  · **Le quartier de la carte passe AVANT celui du carnet**, qui comble ses
    trous (une île, une fiche pas encore située). Mesuré sur ce carnet : il
    range ses visites par paires de sestieri (« San Marco & Rialto ») et ses
    restaurants un par un (« San Marco », « Rialto ») ; suivi à la lettre,
    San Marco faisait trois groupes. Une fiche montrée seule garde les mots
    du carnet.
  · **Pas d'export PDF** : la demande l'écartait d'emblée (« pas un PDF à
    part »), tout reste dans la fiche. Si l'utilisateur le redemande, la voie
    gratuite est l'impression du navigateur — non vérifiée en mode
    application sur iPhone.

- **Un lieu qui n'est pas là où se passe le voyage, et un nom que la carte
  ouverte ne porte pas** (11–12 novembre 2026). Demandé : « quand je copie des
  liens de partage Google, cela ne fonctionne toujours pas. Aussi lorsque je
  copie des liens ou des noms de restaurant, lieu, activités qui viennent de
  l'étranger » — avec un lien `share.google` vers un restaurant de Rome et la
  capture de ce qu'on devait trouver.
  · **L'erreur.** La destination du voyage servait de MUR, pas de départage,
    à trois étages : la fonction ne cherchait le nom que dans le pays et le
    rayon de la destination ; l'app relançait « nom, destination » ; la
    complétion cherchait autour du voyage. Mesuré en production, les deux
    appels côte à côte : `{url}` → fiche complète en 3,3 s ; `{url,
    destination:"Biarritz"}` → un titre nu en 10 s. **Aucun banc ne rejouait ce
    que l'app envoie** : `diagnose-link` n'envoyait pas la destination,
    `diag-verify` seulement celle où se trouve le lieu.
  · **La règle qui remplace la proximité** (`_shared/lecture-lien.ts`,
    `src/utils/situer.js`) : le NOM ENTIER passe avant la distance. Près du
    voyage d'abord ; sinon ailleurs, s'il est SEUL à porter ce nom ; sinon on
    PROPOSE. Un voisin qui partage un mot ne s'écrit plus tout seul.
  · **Quatre échelons pour un lien Google sans point** (`extract-place`,
    chacun inscrit dans `geocodeurs`) : l'aperçu servi aux robots de messagerie
    (nom, ville, genre) → la carte ouverte autour de la ville du LIEN → le point
    demandé à Google Maps par le nom → ce que la carte ouverte connaît à ce
    point. Voir le tableau des mesures plus haut.
  · **Ce qui est trouvé AU point n'est pas le lieu** s'il n'en porte pas le
    nom : du voisin on ne garde que la rue et la ville. Avant, ses horaires, son
    tarif et son numéro partaient dans la fiche (un restaurant absent de la
    carte héritait des heures de la pharmacie d'à côté).
  · **Un point que rien ne confirme se propose** (`aConfirmer`) : pour un nom
    qui n'existe pas, Google a rendu une fois sur quatre un lieu précis à côté
    du serveur. Loin du voyage et sans que la carte ouverte y porte ce nom, le
    point part marqué, et l'écran demande « Est-ce celui-ci ? ».
  · **Un nom tapé passe par le même chemin** : quand la carte ouverte ne situe
    rien près du voyage, l'app envoie le nom au serveur sous la forme d'un lien
    de recherche Maps (`situerParLeServeur`), qui ne ressort jamais dans la
    fiche. Les fiches déjà en Réserve sans point en profitent par la complétion.
  · **La complétion se fait autour de la FICHE** quand elle a son point (2 km,
    `RAYON_FICHE_KM`), plus autour du voyage ; et le lien d'origine d'une fiche
    importée (partage, vidéo) n'est plus pris pour le site du lieu
    (`lienDePassage`).
  · **L'écran dit ce qu'il a trouvé.** Vu en regardant le rendu : après un
    import RÉUSSI, rien ne changeait à l'écran — champ vidé, pli « Détails »
    muet, fiche remplie derrière. Le pli porte maintenant le nom et l'adresse
    du lieu (aucun élément ajouté). Et un lieu hors du voyage est annoncé au
    moment où la fiche se remplit : « … est à Rome, Italie — à 1 100 km de
    Biarritz », sans rien bloquer ; ce qui vient d'être dit n'est pas redit par
    le contrôle des lieux (`placeCheckSig`).
  · **Un mot en commun n'est pas le lieu, côté serveur non plus** (13 nov.).
    Le banc a posé « Palais du Belvedere » sur un autre palais de Vienne, à
    1,7 km : près du voyage `geocode` acceptait un accord « faible », et comme
    la carte ouverte avait « trouvé », Google n'était plus interrogé. Un accord
    faible ne ferme plus la porte à Google ; s'il ne reste que lui, la fonction
    le marque `ressemble` et l'app le propose sous son propre nom. Reste à
    faire, hors de ce signalement : les chemins légende, TikTok et site
    générique de la fonction écrivent encore un accord faible.
  · **Autour d'un point, seul le nom entier fait adopter une fiche** (13 nov.).
    Une fois le point de Google obtenu, la recherche du nom autour adoptait un
    lieu qui n'en partage qu'un mot, coordonnées comprises (« Palais Dumba »
    pour le Belvédère). `resolvePlace` exige maintenant le nom entier ; sinon
    c'est ce qui se trouve AU point qui parle (`auPoint`). Même exigence pour
    la complétion autour d'une fiche située, côté téléphone.
  · **Le serveur muet ne fait pas confirmer pour rien.** Quand aucun géocodeur
    ne lui répond, la fonction ne peut rien recouper et marque tout point
    `aConfirmer`. Le téléphone, lui, sait où est le voyage : un point qui tombe
    dedans s'écrit sans question (`aProposerSeulement`).
  · **Ce qui n'est pas acquis, à ne pas présenter comme tel.** Les deux portes
    Google ne sont pas des API : rien ne garantit qu'elles durent, et Google
    sert son captcha à certaines adresses de centre de données. Mesuré une fois
    depuis l'hébergeur de la fonction : il répond 200, sans captcha — mais les
    échelons eux-mêmes n'y ont pas encore tourné (la fonction ne se déploie
    qu'à la fusion). Le prix (« 30–80 € ») et les horaires du panneau Google ne
    se lisent par aucune voie gratuite : ils viennent de la carte ouverte quand
    elle connaît le lieu, sinon restent à compléter.
  · **Mesure finale (13 nov. 2026, banc de la branche, fonction lancée sous
    Deno dans un exécuteur GitHub)** : 20 fiches renseignées sur 21 (la
    fonction en ligne : 13 sur 17 le 11 nov.), 7 sur 7 posées à moins d'un
    kilomètre du point attendu, catégorie juste 16 sur 18, horaires 12 sur 21.
    Le seul échec est « Site du Prado », un site générique hors de ce
    signalement. Côté app : 23 suites, 97 parcours, `verif-ui` à zéro hors
    épingles de carte dans les deux thèmes. **Rien de tout cela n'a tourné
    chez l'hébergeur réel** : la fonction ne se déploie qu'à la fusion sur
    `main`, et c'est le canari du lendemain qui dira ce que Google lui sert.
  · **Le déploiement de la fusion #107 a échoué, et la production est restée
    quatorze heures sur l'ancienne fonction** (13 nov. 18 h 55 → 14 nov.
    9 h 30 UTC). Le workflow installait le CLI Supabase « latest » ; le 3.0
    (2 nov.) exige une confirmation (`--yes`) avant de toucher un projet en
    ligne. L'alerte #108 s'est ouverte aussitôt — le garde-fou de septembre a
    tenu — mais la PR promettait « à la fusion, le workflow redéploie » sans
    que ce chemin ait tourné depuis le 1er octobre. Corrigé (CLI figé en 3.1.0,
    `--yes`, `--remote=`), relancé depuis la branche : `extract-place` v39,
    `enrich-place` v14.
  · **Mesuré chez l'hébergeur réel (14 nov. 2026, banc `diagnose-places`
    lancé sur `main` juste après)** : 19 fiches renseignées sur 21, 7 sur 7 à
    moins d'un kilomètre du point attendu, catégorie juste 15 sur 18,
    **horaires 0 sur 21** (attendu : Nominatim refuse toujours l'hébergeur,
    Photon ne porte pas d'horaires, c'est le téléphone qui complète ensuite).
    Le lien du signalement, avec la destination « Biarritz » : fiche entière
    cinq fois sur cinq, en 1,5 à 3,2 s (un titre nu en 10 s le 11).
    Ce que Google sert à Supabase : l'aperçu du lien lu 5 fois sur 6
    (Twitterbot 3, Facebook 2 quand Twitterbot recevait un captcha, les deux
    refusés 1 fois) ; le point par le nom obtenu 3 fois sur 5, les deux autres
    demandes ont expiré à 6 s (cause inconnue : pas le HTTP/2, qui les ferait
    toutes échouer). Les deux échecs : « Site du Prado » (connu) et
    « Agapii Mou » — aperçu refusé, inconnu de Photon, point expiré : titre
    seul, que le téléphone situe ensuite avec SON Nominatim.
    Vu au passage, pas corrigé : « La Cité du Vin » sort en « trajet » en
    production — Photon rend l'arrêt de tram du même nom, à 180 m du musée.
  · **Le jeton du captcha pris pour un nom (A-097, 14 nov.)** : trouvé par ce
    même banc. `avantLeCaptcha` et `jetonOpaque` (module partagé, donc aussi
    le téléphone) ; `verif-fonction-captcha.ts` lance la fonction entière sous
    Deno face à un réseau simulé, sur chaque PR. **Ce correctif-là n'est pas
    en ligne tant que sa branche n'est pas fusionnée.**
  · **Garde-fous.** `diag-lien-google.mjs` relit Google avec les lecteurs de la
    fonction à chaque poussée ; `diag-verify` porte six cas de plus (lieu hors
    du voyage, noms étrangers) ; `diagnose-link` envoie enfin la destination et
    montre la réponse entière ; le canari quotidien passe au rouge si ce lien
    ressort sans point. Deno s'installe dans le bac à sable (`npm i deno`,
    `DENO_CERT=/root/.ccr/ca-bundle.crt deno check …`) : le typage des
    fonctions se vérifie sans attendre l'intégration continue.

- **Critique design du 1er octobre 2026, appliquée** (rapport :
  `.audit/critique-design-2026-10-01.md`, journal A-066 à A-074). Demandé :
  « fais tout ce que tu penses être le mieux ». Mesuré avant, vérifié après :
  `verif-ui` à zéro hors carte sur 30 écrans par thème, 92 parcours verts,
  21 suites vertes.
  · **Un seul design system.** `src/styles/tokens.css` porte chaque jeton une
    fois (le passage a été vérifié sans un seul écart de style calculé, élément
    par élément, sur tous les écrans des deux thèmes). Les composants refaits
    (en-tête, budget, barre d'onglets, carte « En voyage », accueil, bouton
    flottant, compte à rebours, menu ⋯, champ de saisie, couleur d'un voyage)
    ont perdu leurs trois à dix couches : une description chacun, en fin
    d'`index.css`, sous « COMPOSANTS ». `verif-jetons` empêche le retour en
    arrière.
  · **Aplats.** Plus de dégradé sous un texte : le blanc sur le dégradé bleu
    clair tenait 2,6:1. Boutons pleins en `--accent-deep`, onglet actif teinté
    (`--accent-texte`), ombres neutres, aucune ombre portée sur un texte. Le
    fond de page n'est plus posé en JavaScript (`App.jsx`) mais par le CSS ; la
    barre d'état du téléphone prend la teinte de la page.
  · **Police système** (SF Pro sur iPhone, Roboto sur Android). Inter venait
    de Google Fonts, jamais gardée par le service worker.
  · **Mouvement** : trois durées (`--d-1/2/3`), deux courbes ; `transition:
    all` interdit. Les feuilles entrent avec la courbe iOS. Deux animations
    utiles : la coche « fait » qui se dessine, le pourcentage du bilan qui
    monte. La réduction de mouvement les coupe.
  · **Icônes** : `Icone.jsx` + Lucide. Les émojis restent là où l'utilisateur
    les choisit (voyage, catégorie, voyageur, drapeau).
  · **Premier contact** : l'introduction en quatre écrans est supprimée
    (`OnboardingOverlay.jsx`) ; l'accueil vide dit ce que fait Provo et porte
    un seul bouton (le bouton flottant n'apparaît qu'avec un premier voyage).
    La Réserve vide montre « Coller un lien ». Elle ne promet PAS Instagram :
    abandonné sciemment (voir plus bas).
  · **Créer un voyage** : feuille plein écran, destination obligatoire et en
    premier, nom déduit d'elle, dates sans débordement, le reste replié. La
    couleur choisie est enregistrée (`createTrip` l'oubliait). Une seule
    palette, `COULEURS_VOYAGE` dans `helpers.js`, sans rouge (réservé aux
    erreurs).
  · **Repas posés d'office** (`repasEnAttente`) : ce ne sont plus des
    activités (compteurs, avancement, « activités préférées »). Leur prix
    RESTE dans la prévision, comme le documentait `budgetStats` (« pour qu'on
    sache à quoi s'attendre ») ; il est maintenant dit : « ≈ 200 € de repas
    prévus » quand ce n'est que ça, « dont 200 € de repas » sinon. Arbitrage
    pris contre ma propre recommandation du rapport (les sortir de
    l'estimé) : ça aurait effacé une décision de conception documentée.
  · **En-tête du voyage** : le budget passe dans la ligne sous le nom (une
    rangée de moins sur trois onglets), la destination ne s'affiche que si
    elle dit autre chose que le nom (`destinationUtile`). Plus de compteurs
    sur les onglets. La vue se choisit par un contrôle segmenté « Frise ·
    Grille ».
  · **Mots** : « Annulée » (plus « Nogo »/« Skip »), « Plus haut / Plus bas
    dans la liste », tutoiement partout, plus de « clique ».
  · **Trouvé en chemin** : un champ posé dans une feuille ne se voyait pas
    (`border: none` + le fond de la feuille, A-072). Le formulaire de dépense
    garde ses champs gris, voulus comme Tricount (`.ef .form-input`).
  · Limite : les captures sont faites sans police Apple (Linux) ; le rendu
    SF Pro n'a pas été vu sur un vrai iPhone.

- **Audit Pareto, 30 septembre 2026** (20 leviers, code et UX, PR #98).
  Mesuré et reproduit avant de corriger, chaque garde-fou prouvé rouge sur
  le code d'avant.
  · **La synchro ne remplace plus, elle fusionne** (`src/utils/synchro.js`).
    Le nuage écrasait les modifications locales non envoyées : au démarrage,
    et à CHAQUE retour dans l'app, car auth-js émet `SIGNED_IN` au passage
    visible. La file « à envoyer » et le dernier ancêtre commun vivent sous
    `provo_synchro` ; rien n'est écrit avant la lecture du nuage ; relance
    au retour du réseau. Garde-fous : `verif-synchro` (13 cas) et
    `verif-synchro-demarrage` (Supabase simulé, 7 échecs sur l'ancien code).
  · **Frappe : 239 → 33 ms** avec un billet de 1,5 Mo joint (CPU ×4). La
    synchro compare les voyages par identité ; le stockage local s'écrit
    400 ms après, et tout de suite au passage en arrière-plan. Les parcours
    qui lisent le stockage attendent donc 500 ms (`t.voyage()`).
  · **Le bandeau hors ligne dit l'état** : rien en attente, modifications
    qui partiront, ou envoi refusé (rouge, « Réessayer »).
  · **Premier lancement** : le service worker ne recharge plus la page s'il
    n'y avait pas d'ancienne version (le lien d'ouverture était perdu), et
    une nouvelle version recharge au passage en arrière-plan, jamais sous
    les doigts.
  · **Devises** : jamais de 1:1 inventé. Dernier taux gardé sans limite,
    `tauxManquant` sinon (compte pour 0, converti dès que le taux arrive),
    source de secours open.er-api.com pour ce que la BCE ne publie pas
    (non joignable depuis le bac à sable). `enEuros()` est la seule lecture
    d'un montant en euros.
  · **Partage** : un seul « Partager », deux gestes, « Inviter » (le vrai
    lien d'invitation, sorti des Paramètres) et « Envoyer une copie ».
    `shared_trips` refermé (migration `20260930125445_partage_securise.sql`) ; un
    lien de copie importe un voyage à soi et ne remplace plus rien.
    `profiles` a `display_name`, pas `name` : les prénoms ne se publiaient
    jamais.
  · **Délais** : `src/utils/reseau.js` ; `verif-delais` refuse tout appel
    réseau de `src/` sans délai.
  · **Planning** : « 🌙 Demain » seulement à partir de 17 h (ou la veille du
    départ) ; « 🎯 2h de libre · piocher une idée » sur la carte du jour
    quand il reste 30 min et des idées (sinon rien). « Que faire
    maintenant ? » reste aussi dans le menu ⋯.
  · **Menu ⋯ : 11 entrées.** « Mode sombre » et « Recharger l'app » vivent
    sur l'accueil seulement.
  · **Accueil** : la carte « En voyage » montre ce qui vient, avec l'heure.
    **Réserve** : le tri par défaut s'appelle « Mon ordre ».
  · **CI** : `.github/workflows/verif.yml` (build, suites, dette ESLint
    plafonnée par `verif-lint`, 87 parcours) sur chaque PR.
  · **Service worker versionné au build** (greffon `provo-service-worker`
    dans `vite.config.js`) : précharge toute l'app, garde la version
    précédente, purge le reste ; cache OCR nommé d'après tesseract.js.
  · Reste à faire à la main : la protection contre les mots de passe
    compromis (Supabase › Authentication), peut-être réservée aux offres
    payantes.

- **Améliorations proposées après l'audit, 30 septembre 2026** (PR #99).
  · **Devise par défaut** du formulaire de dépense : la dernière notée dans
    le voyage, sinon celle du pays de destination, sinon l'euro.
  · **Moteur des tickets préchargé** (4,5 Mo) quand le départ est dans
    10 jours ou moins, en ligne et hors économie de données ; hors ligne sans
    moteur, le message le dit au lieu de « illisible ».
  · **Complétion automatique** au retour du réseau, résultats proposés
    (barre de messages « Voir »), rien d'écrit sans accord.
  · **Conflits visibles** : la fusion relève ce qu'elle tranche contre ce
    téléphone (champ modifié des deux côtés, fiche modifiée ici et supprimée
    ailleurs) ; le serveur reste en place, la feuille laisse remettre sa
    version. Champs techniques jamais montrés. Au passage : l'écho de sa
    propre écriture n'est plus fusionné comme une version d'ailleurs.
  · **Pièces jointes à côté du voyage** (`utils/pieces.js`) : IndexedDB sur
    le téléphone, référence `pj:<empreinte SHA-256 du contenu>` dans le
    voyage, copie dans le dossier privé Supabase Storage
    `pieces/<voyage>/<empreinte>` (migration `20260930151113_pieces_jointes.sql`,
    appliquée ; propriétaire et membres seulement). Tout est rapatrié
    aussitôt sur chaque téléphone. Seuils : JPEG/PNG/WebP/GIF/PDF de plus
    de 2 ko ; un SVG reste dans le voyage. « Envoyer une copie » ne
    transporte plus les billets ni les PDF. Limite : une ancienne version
    installée de l'app (APK Android) affiche une image cassée à la place
    d'une pièce rangée à part. Depuis le 7 octobre (audit A-061, A-062) :
    un voyage qui est peut-être dans le nuage ne perd une donnée qu'après
    son dépôt dans le dossier (elle reste en clair d'ici là) ; ce qui n'a
    pas pu être échangé est retenté seul (5 s, 15 s, 45 s, 2 min, puis
    5 min), et tout de suite au retour du réseau ou au premier plan.
  · **Migrations alignées sur la base** (8 octobre, A-075) : chaque fichier
    de `supabase/migrations/` porte la version à 14 chiffres que la base a
    enregistrée (`verif-migrations` le tient). Sans ça, le contrôle
    « Supabase Preview » échoue sur `main`, et un fichier inconnu de la base
    serait appliqué en production par l'intégration GitHub.
  · **Budget de 20 s** pour tout un appel d'`extract-place` et
    d'`enrich-place` (`_shared/budget.ts`, `AsyncLocalStorage`) ; la sonde
    de santé dit `budget: true` s'il fonctionne chez l'hébergeur, et le
    canari quotidien le relève (orange s'il est inactif).
  · **Correctif urgent** : annuler une activité du jour faisait planter l'app
    (créneau `null` lu par `tempsRestant`, depuis la ligne « piocher » de la
    PR #98). Trouvé par les nouveaux écrans de `verif-ui`.
  · `verif-ui` a aussi trouvé : le badge « Modifier ensemble » de Partager
    (4,09:1 clair, 2,78:1 sombre) et le lien des fiches (3,51:1), passés
    sur `--accent-texte`.

- **Liens et complétion, 29 septembre 2026.**
  · `extract-place` lit, sans réseau, les liens Plans (Apple), OpenStreetMap,
    Waze, Bing, Yandex et Mapy ; le JSON-LD des pages (nom, adresse, point,
    horaires) ; les meta de position ; le titre débarrassé du nom du site ; et
    le nom dans l'adresse des pages Tripadvisor, Booking, TheFork et Yelp
    (`_shared/lecture-lien.ts`, 48 cas dans `verif-lecture-lien.mjs`).
    Mesuré sur un exécuteur : Plans et Waze donnent des fiches complètes.
  · **Non résolu :** le site du Prado rend `no_data` depuis la fonction ;
    cause non établie (blocage probable des robots).
  · Les noms se comparent dans toutes les écritures et toutes les variantes
    OSM (`name:en`, `int_name`…). Avant, un nom grec normalisait en chaîne
    vide et « correspondait » à tout.
  · La complétion automatique (`lookupPlace`) exige le nom du lieu, reste à
    150 km du voyage, se replie sur Photon. Elle écrivait auparavant le
    résultat le mieux renseigné, sans nom, jusqu'à 500 km.
  · Un partage collé avec du texte autour se lit (`lienColle.js`), comme les
    adresses `geo:`.
- **« Cherché, rien trouvé »** (30 septembre 2026, proposé par l'audit) : une
  fiche déjà fouillée en ligne, telle qu'elle est, dans les trois dernières
  semaines (`dejaFouillee`, deepEnrich.js) affiche « horaires, prix
  introuvables en ligne » en gris ; le geste ouvre la fiche pour remplir à la
  main. « N infos à compléter » ne reste que sur ce qui n'a jamais été cherché.
- **Repère de distances** (idée tirée de Tripsy) : un lieu ou l'hôtel, commun
  à la Carte (cercles de 1, 2, 3 km) et à la Réserve (tri « 📍 Depuis… »).
- **Doublon signalé à l'ajout**, sans bloquer (`doublon.js`) : même lien, même
  point sous un nom apparenté, ou même nom.
- **Tripsy : on s'arrête là** (30 septembre 2026). Seuls le repère de
  distances et l'avertissement de doublon sont repris ; voir « Écarté
  sciemment ».

- **Les fonctions Edge n'étaient plus déployées depuis le 31 août** (constaté
  le 28 septembre 2026). `deploy-edge-functions.yml` échoue à chaque fusion
  sur `401 Unauthorized` : le secret GitHub `SUPABASE_ACCESS_TOKEN` n'est plus
  accepté par Supabase. Le workflow finit en rouge sur `main`, et personne ne
  lit le rouge d'un workflow de déploiement. La production tournait donc sur
  les versions du **17 août** : tout le passage au « tout gratuit » (#82, #83),
  et les correctifs de liens (#89), n'avaient jamais été mis en ligne côté
  serveur.
  · Déployé à la main le 28 septembre par le connecteur Supabase :
    `extract-place` v33, `enrich-place` v10, `read-booking` v6, depuis `main`
    (df9d1c5).
  · **À FAIRE À LA MAIN :** créer un nouveau jeton (Supabase › Account ›
    Access Tokens) et le reposer dans GitHub › Settings › Secrets › Actions ›
    `SUPABASE_ACCESS_TOKEN`, puis relancer « Déployer les fonctions
    Supabase ». Tant que ce n'est pas fait, toute fusion qui touche
    `supabase/functions/` n'arrive PAS en production.
  · **Mesuré en production juste après** (`diagnose-places.yml`, ligne
    « géocodeurs ») : **Nominatim répond 403 à l'hébergeur Supabase**, sur
    chaque appel. C'est la cause du 0/9 : l'adresse IP est refusée, pas le
    code. Photon prend le relais : 9 fiches sur 10 avec adresse, catégorie
    juste 8 sur 9, mais **0 horaire** — Photon n'en porte pas. Les horaires
    arrivent ensuite par `enrich-place` (Overpass + site du lieu), à l'ajout.
  · La leçon : un déploiement qui échoue doit se voir ailleurs que dans
    l'onglet Actions. Le canari quotidien mesure la production : c'est lui
    qui aurait dû le dire, et il ne compare pas la version déployée à `main`.

- **Liens et adresses à l'étranger** (28 septembre 2026). Signalé : « l'ajout
  de liens ne fonctionne pas très bien » et « les lieux sont souvent hors de
  France ». Mesuré avant de toucher (`scripts/diag-adresses.mjs`,
  `diag-verify.mjs`, exécuteur GitHub) :

  | Mesure | Résultat |
  |---|---|
  | Fonction `extract-place` en production, 9 liens Maps | **0/9 fiches complètes** (8/9 le 2 août) : titre et point, ni adresse ni horaires |
  | 23 adresses tapées à l'étranger | Photon **20** · Nominatim 17 · Nominatim limité au pays 17 |
  | 6 adresses à moitié tapées | Photon 5 · Nominatim 5 · Nominatim limité au pays **3** |
  | 12 noms seuls (liens de sites, légendes) | sans ville 9 (homonymes jusqu'à 10 318 km) · avec la ville **12** |

  Ce qui en découle :
  · **La fonction ignorait la destination** que le client lui envoie depuis
    toujours. Elle la géocode maintenant : code pays + rayon (40 à 150 km
    selon l'étendue ; un pays entier, pas de rayon). Rien dans ce cadre vaut
    mieux qu'un homonyme : sans coordonnées, le client propose.
  · **Photon en secours de Nominatim dans la fonction**, et la trace des
    géocodeurs (`geocodeurs`) dans chaque réponse. La cause exacte du 0/9
    n'est pas établie : Nominatim répond depuis GitHub, plus depuis
    l'hébergeur. L'agent annonce désormais un contact, comme le demande sa
    politique d'usage.
  · **Le client complète** une fiche rendue sans adresse : recherche autour
    du point du lien, un établissement du même nom à moins d'un kilomètre.
  · **Recherche d'adresse : Photon d'abord**, Nominatim en complément quand
    rien n'est près du voyage. Nominatim n'autorise pas la recherche à la
    frappe, que l'app faisait.
  · **Filtre par pays écarté** : mesuré sans gain, et nuisible à la frappe.
  · **L'adresse tapée à la main** se géocodait à l'enregistrement sans aucun
    repère du voyage. Elle passe par la même recherche située, puis avec la
    destination si la saisie n'a pas de ville.
  · Les liens Maps au format officiel `/maps/search/?api=1&query=…` n'étaient
    pas lus (`query` ignoré), des deux côtés.

  À vérifier une fois la fonction déployée : relancer `diagnose-places.yml`
  et lire la ligne « géocodeurs » de chaque lien.

- **La Réserve se trie par distance à l'hôtel** (28 septembre 2026), repris
  de Tripsy. Option du tri existant, présente seulement si l'hébergement est
  localisé ; la distance affichée suit la même référence (🏠).

- **Tout gratuit : plus aucun appel payant** (31 août 2026, terminé). Demandé :
  « je veux que tout soit gratuit, plus d'API ». Quatre fonctions Edge
  appelaient le modèle payant. Arbitré avec l'utilisateur : **on garde les
  capacités, on remplace le moyen** — couper net aurait fait tomber trois
  principes de `CLAUDE.md` d'un coup (« aucune fiche ne doit être incomplète »,
  les dépenses en un geste, coller une confirmation).

  | Fonction | Remplacé par | État |
  |---|---|---|
  | `enrich-place` | JSON-LD schema.org du site + OpenStreetMap | **fait** |
  | `read-booking` | lecture par règles (dates, heures, adresses) | **fait** |
  | `read-receipt` | OCR dans le navigateur (fonction supprimée) | **fait** |
  | `extract-place` | l'échelle de repli + lecture de légende par règles | **fait** |

  **`enrich-place`, ce qui a été appris.** Le modèle lisait en langue naturelle
  ce que les sites publient DÉJÀ en JSON-LD pour Google : horaires, fourchette
  de prix, téléphone, description. Sur ces champs-là, les données structurées
  sont **plus sûres** que la lecture par un modèle — on recopie ce que le lieu
  affirme de lui-même au lieu de le déduire — et elles sont instantanées.
  · Les horaires ressortent au format d'OpenStreetMap, le seul que l'app sache
    lire (`ouvertMaintenant`) : deux formats auraient voulu dire deux lecteurs.
  · **`priceRange: "€€"` n'est jamais converti en euros.** C'est une catégorie
    de prix, pas un prix, et une fourchette inventée se recopie dans le budget
    de quelqu'un. Seuls les chiffres comptent.
  · `lirePage` rend maintenant le HTML BRUT en plus du texte : les données
    structurées vivent dans un `<script>`, que le nettoyeur retirait justement.
  · Le contrôle d'origine reste, avec un autre motif : ce n'est plus le crédit
    qu'il protège, c'est la bande passante de l'hébergeur.

  **`read-booking`, ce qui a été appris.** Une confirmation n'est pas de la
  prose : c'est un formulaire déguisé, écrit pour être lu vite par quelqu'un de
  pressé. Des règles le lisent aussi bien.
  · **La date est le seul champ qui fasse vraiment mal.** « 09/12 » se lit dans
    les deux sens ; quand rien ne tranche on prend l'ordre français ET on
    abaisse la confiance. Quand un des deux nombres dépasse 12, l'ambiguïté
    tombe d'elle-même. Une fausse date se découvre le jour du départ.
  · Sans année, on prend celle qui vient — et on le signale.
  · Quatre pièges trouvés par le test, tous du même genre : une alternation
    prend le PREMIER qui marche (« sept » l'emportait sur « september ») ; une
    étiquette écrite avec une majuscule en tête de courriel (« Hôtel ») ne
    correspond pas à un motif en minuscules ; `\s` franchit les retours à la
    ligne et colle le mot suivant au nom du lieu ; et le premier motif trouvé
    n'est pas le bon — « Votre billet de train » masquait « Dossier : TR88201 »
    trois lignes plus bas. Il faut parcourir TOUTES les correspondances.

  **`extract-place`, ce qui a été appris.** Trois appels payants vivaient là :
  lire le nom sur l'image de couverture, envoyer un agent chercher sur le web,
  classer la légende. Les trois sont partis ; **l'échelle qui VA CHERCHER la
  légende reste entière** — c'est elle qui fait le travail, et elle n'a jamais
  rien coûté.
  · `lireLegende` lit les conventions : une épingle 📍 par lieu, des mots-dièse
    pour la nature, une liste quand il y en a plusieurs.
  · **Un titre n'est pas une phrase.** « Le meilleur café de Vienne » est un
    avis : on rend la main plutôt qu'un faux nom. Une fiche qui porte un faux
    nom, on ne la vérifie plus.
  · **Perte assumée** : une vidéo SANS légende ne se laisse plus nommer — c'est
    la couverture qui la nommait. La fiche porte le nom du compte et on corrige.
  · Le canari ne surveille plus la clé : elle n'existe plus, et garder l'alerte
    ferait sonner l'alarme tous les matins sur un état devenu normal.
  · Un défaut trouvé au passage, le même que dans `read-booking` : le motif de
    l'épingle utilisait `\s`, qui franchit les retours à la ligne — deux
    épingles sur deux lignes n'en faisaient qu'une. Corrigé dans les trois
    motifs concernés.

  **`read-receipt`, ce qui a été appris.** La fonction n'a pas été remplacée :
  elle a été **supprimée**. La photo se lit maintenant sur le téléphone, avec
  Tesseract en WebAssembly (`src/utils/ocrTicket.js`), et l'image ne part plus
  nulle part — ce qui règle au passage une question qu'on n'avait jamais posée :
  un ticket de caisse porte le nom de la carte, l'heure et le lieu.
  · **Le moteur est servi par l'app, pas par un CDN.** `scripts/vendor-tesseract.mjs`
    le recopie depuis node_modules dans `public/tesseract/` en `prebuild`. Servi
    depuis notre origine, il passe par le service worker et se garde comme le
    reste : le deuxième ticket se lit sans réseau, et l'app Android — qui n'a pas
    d'origine distante — fonctionne tout court. Un CDN aurait été un aller-retour
    réseau au milieu d'un dîner à l'étranger.
  · Douze mégaoctets recopiés, **~4,5 Mo par appareil** : trois cœurs WebAssembly
    (SIMD relâché, SIMD, aucun — impossible de deviner à la compilation lequel le
    téléphone saura lire), dont un seul est téléchargé. Non versionnés.
  · **L'interprétation est séparée du moteur.** `src/utils/ticket.js` est pur :
    quel nombre est le total, c'est là que ça se décide, donc ça se vérifie sans
    navigateur (`npm run verif-ticket`, 19 cas). Trois règles y sont figées : le
    total ANNONCÉ l'emporte ; « sous-total », « TVA », « rendu monnaie » ne sont
    jamais le total ; rien de lisible → rien du tout, jamais un chiffre au hasard.
  · **Un OCR ne corrige pas les chiffres.** Il confond O/0 et S/5 sur le papier
    thermique ; deviner à sa place, c'est inventer un montant. On ne normalise
    que la ponctuation et les espaces, et un montant que le ticket n'a pas
    désigné lui-même sort en `confiance: 'basse'`.
  · **Perte assumée** : sur un ticket froissé ou surexposé, c'est franchement
    moins bon qu'une lecture par un modèle, et il faut trois à dix secondes. Le
    formulaire le porte — un compteur d'avancement, un montant présenté comme une
    proposition, et la saisie à la main qui reste possible pendant la lecture.
  · **Le parcours lit un vrai ticket, pour de vrai** (`scripts/fixtures/ticket.jpg`).
    C'est possible justement parce que le moteur vient de chez nous : il traverse
    la coupure réseau du test comme n'importe quel fichier de l'app. Retirer le
    modèle de langue fait tomber le parcours — vérifié. C'est le seul endroit qui
    attrape un mauvais chemin dans `vendor-tesseract.mjs`.
  · Un détail qui n'en est pas un : `String(48.4)` écrivait « 48.4 » dans un champ
    dont le repère est « 0,00 ». L'app écrit maintenant « 48,40 », comme on l'y
    taperait. Et la date du ticket remplit le champ `Quand` — jamais une date à
    venir, ce serait une faute de lecture (2062 pour 2026) et une dépense datée
    du futur disparaît du bilan.

  **À FAIRE À LA MAIN, une seule fois.** Deux choses vivent hors du dépôt et
  n'ont pas pu partir avec le code :
  · **supprimer la fonction `read-receipt` chez Supabase** (Edge Functions › la
    fonction › Delete). La boucle de déploiement parcourt le dossier et déploie
    ce qu'elle y trouve — elle ne supprime jamais. Retirée du dépôt, la fonction
    reste déployée, appelable, et hors de vue.
  · **retirer le secret `ANTHROPIC_API_KEY`** (Edge Functions › Secrets) : plus
    aucune fonction ne le lit. Un secret qui traîne finit par être réutilisé.

  **Le découpeur de types**, dans `scripts/ts-sans-types.mjs` — partagé, parce
  qu'il a été réécrit trois fois de suite avec les mêmes pièges (règle E13). `scripts/verif-fiche.mjs` doit exécuter du
  TypeScript Deno sous Node. Retirer les annotations au motif dévorait les
  expressions régulières du code (`/^(\d{1,2}):(\d{2})/` contient « ) … : … {
  »). Il travaille désormais LIGNE PAR LIGNE, et seulement sur les lignes de
  déclaration : les annotations vivent sur les signatures, les expressions
  régulières dans les corps. Et `null as number | null` doit être avalé
  entièrement — sans l'union, il reste « null | null », un OU binaire qui vaut
  **0**, et le test passait au vert sur des prix faux.



- **Le formulaire de dépense EST celui de Tricount** (17 août 2026). Demandé
  mot pour mot, capture à l'appui : « fais exactement la même interface que
  Tricount pour l'ajout des dépenses, avec toutes les fonctionnalités que cela
  implique comme par exemple les calculs dès l'ajout de la dépense ». Ce qui
  renverse le « écarté » de l'entrée suivante : le sélecteur à quatre modes,
  jugé trop lourd deux jours plus tôt, est maintenant explicitement demandé.
  Une préférence produit énoncée par moi ne survit pas à une demande directe.

  Ce que le formulaire fait désormais :
  · en-tête `Annuler · titre`, et trois segments `Dépense · Revenu · Transfert` ;
  · titre AVANT montant (la tâche #34 avait choisi l'inverse — assumé, c'est ce
    que fait Tricount et c'est ce qui est demandé) ;
  · le choix d'icône EST le choix de catégorie : une seule décision, une seule
    commande ;
  · la date devient saisissable — le champ existait dans les données depuis
    toujours, aucun écran ne le proposait ;
  · `Payé par` (`Reçu par` pour un revenu, `De` pour un transfert) et `Quand`
    côte à côte ;
  · quatre modes de partage, et **les euros de chacun s'affichent PENDANT la
    saisie** — c'est le « calcul dès l'ajout » demandé ;
  · ce qui ne tombe pas juste se dit avant d'enregistrer (« Il reste 20 € à
    répartir ») et refuse la validation, au lieu de se découvrir dans les
    dettes à la fin du voyage.

  Trois choix de structure, pris pour que le tout tienne à l'écran :
  1. **Le bouton de validation est collant** (`position: sticky`), pas
     simplement suivi de creux. C'est la troisième fois que ce bouton repasse
     sous la barre d'onglets (#33, puis les parts inégales, puis ici) : chaque
     correctif par le creux ne tenait que jusqu'au champ suivant. Collant, la
     question ne se repose plus. `bottom: 4px` et non 108 : les décalages d'un
     élément collant se comptent depuis la boîte de CONTENU du conteneur
     défilant, et `.tab-content` réserve déjà 104 px.
  2. **La palette d'icônes se pose par-dessus le formulaire**, elle ne l'écarte
     pas. Dépliée dans le flux elle ajoutait 250 px, et le bouton collant se
     retrouvait au milieu de la liste des personnes. Un choix d'icône ne doit
     pas déplacer le montant qu'on vient de taper.
  3. **Le formulaire ouvert passe en TÊTE de l'onglet.** Il était rendu après
     la liste : en remontant, on voyait le bouton collant flotter au-dessus de
     l'en-tête du formulaire, borné par sa boîte. Un élément collant ne peut
     pas sortir de son parent — si le parent commence sous l'écran, le bouton
     se colle en haut de ce parent, pas en bas de l'écran.

  Le formulaire a maigri de 69 px (interlignes, intitulés, rembourrage des
  champs, intitulé du dernier champ fondu dans sa liste) : le cas courant —
  deux voyageurs, parts égales — tient entièrement à l'écran, bouton compris,
  sans avoir à défiler pour valider. Mesuré : 627 px de formulaire pour 639 px
  disponibles. `/verif-ui` est vert sur les trois écrans du formulaire, dans
  les deux thèmes, y compris les trois cibles sous 44 px signalées « non
  traitées » l'avant-veille : les pastilles de catégorie ont disparu avec le
  pli « Détails ».

- **Une dépense commune prévient les autres voyageurs** (17 août 2026).
  Demandé : « quand on ajoute une dépense commune, la personne participant au
  voyage doit être notifiée du montant et du titre si elle a accepté les
  notifications ». Nouvelle fonction Edge `notifier-depense`, appelée par le
  téléphone qui saisit, juste après l'ajout.

  **La règle qui tient tout : ce qui est envoyé ne vient pas de l'appel.** La
  requête ne porte que deux identifiants — le voyage et la dépense. Le texte est
  reconstruit côté serveur à partir de la base. Sans ça, n'importe quel membre
  pourrait faire afficher n'importe quoi sur le téléphone des autres.
  Trois conditions avant d'envoyer : l'appelant est authentifié (son jeton,
  vérifié par `auth.getUser(jeton)` — pas une clé publiable), il est membre du
  voyage, et la dépense concerne plusieurs personnes. Jamais à l'auteur.

  Le téléphone n'envoie rien lui-même, et ce n'est pas un détour : la table des
  abonnements n'expose que les siens (RLS), et les clés VAPID ne sont pas dans
  le paquet du navigateur.

  · Une dépense pour soi seul ne notifie personne — une notification qui n'aide
    pas est une notification qu'on désactive, en emportant celles qui
    servaient. Un remboursement, lui, prévient toujours : il change ce que
    l'autre doit.
  · Le verbe suit le signe : un revenu est stocké en négatif, et « a ajouté
    −40 € » ne se lit pas. Ça donne « a noté une rentrée de 40 € ».
  · `tag: depense:<id>` — une seule bulle par dépense, même sur deux appareils.
  · Le client synchronise avec 700 ms de retard : la fonction relit une fois,
    1,5 s plus tard, si la dépense n'est pas encore en base. Deux lectures au
    maximum.
  · `scripts/verif-notif-depense.mjs` fige les 13 cas — qui on dérange, et ce
    qu'on écrit — en découpant les deux fonctions dans la fonction Edge.

  **La notification ouvre l'écran dont elle parle** (`?voyage=…&onglet=…`,
  ajouté juste après, sur demande). Trois précautions :
  · l'onglet demandé est vérifié contre la liste réelle — un paramètre venu de
    l'extérieur ne pose pas l'app dans un état qui n'existe pas ;
  · on attend que le voyage SOIT LÀ avant d'y aller. Il vient du stockage local
    au premier rendu quand on l'a déjà ouvert, et de la synchro sinon ; naviguer
    trop tôt afficherait « Ce voyage n'existe plus » à quelqu'un qui vient
    d'être prévenu d'une dépense. S'il n'arrive jamais, on reste sur l'accueil ;
  · l'onglet initial est DÉDUIT de la route, pas rangé dans un second état :
    poser un état depuis un effet fait un rendu en cascade, et eslint le dit.

  **Un bug trouvé en chemin, sans rapport avec la demande** : `addExpense`
  écrasait la date de la dépense par celle du jour. Le champ « Quand », ajouté
  avec le formulaire Tricount deux livraisons plus tôt, existait donc à l'écran
  et ne servait à rien — une dépense notée le lendemain se rangeait au mauvais
  jour, en silence. Corrigé, et le parcours d'ajout choisit désormais une date
  et vérifie qu'elle est bien celle qui est enregistrée (vérifié : sans le
  correctif, il tombe en rouge).

- **Le montant d'une dépense peut être un CALCUL** (17 août 2026). Retour :
  « on ne peut toujours pas faire de calcul directement en ajoutant le montant,
  sur Tricount on peut le faire ». Le champ accepte désormais « 12,50+8 »,
  « 36/3 », « 3×4,50+6 », et quatre touches `+ − × ÷` s'ouvrent sous lui —
  aucun clavier système ne les propose sur un pavé décimal, c'est pour ça que
  Tricount dessine le sien.

  · L'évaluateur est écrit à la main dans `helpers.js`, **jamais `eval` ni
    `new Function`** : ce champ reçoit du texte tapé, dans une app qui
    synchronise son contenu entre appareils.
  · Il rend `null` au moindre doute — « 12€ », « 1o », « 12++8 », « 10/0 »,
    et même « 12 8 » (deux nombres séparés par une espace, qui devenait 128 en
    silence). Entre deviner et demander de retaper, un carnet de comptes
    demande. `scripts/verif-calcul.mjs` fige les 45 cas.
  · Un opérateur en attente s'ignore (« 12+ » vaut 12) : sinon l'aperçu
    clignoterait à chaque frappe.
  · Le champ passe en `type="text"` — un champ numérique refuse le texte d'une
    opération — avec `inputMode="decimal"` pour garder le pavé numérique.
  · Les montants du formulaire s'écrivent au centime (`formatMontantExact`) :
    « 33 € · 33 € · 33 € » pour 100 € partagés en trois se lit comme une erreur
    de calcul, et depuis qu'on peut taper une division, les sommes rondes sont
    l'exception. `formatPrice` (arrondi à l'euro) reste la règle partout
    ailleurs — c'est le bon choix pour lire un budget.

  **Le piège, attrapé par un parcours.** La rangée de touches se repliait dès
  la perte du focus : au `mousedown` sur « Ajouter », ses 50 px s'évanouissaient,
  tout remontait, et le `mouseup` tombait à côté du bouton — donc aucun clic, et
  la modification n'était jamais enregistrée. Sous un vrai doigt : le bouton
  saute au moment où on le touche. La rangée se referme maintenant 180 ms après,
  pas pendant. **Règle générale : un élément qui disparaît au blur ne doit pas
  déplacer ce qu'on est en train de toucher.**

  Quatre parcours visaient le champ par `input[type="number"]` — un détail
  d'implémentation. Ils visent maintenant `.ef__montant`.

- **Un seul dessin de fiche, et la Réserve s'ouvre sur des idées** (17 août
  2026, tâches #39 et #44). Deux dettes anciennes, sur l'écran qui EST le
  produit. Tout est mesuré sur le même voyage de référence, écran de 844 px.

  **La fiche.** Trois dessins cohabitaient : frise 278×32, jour 358×66,
  Réserve 358×**174**. Les 108 px d'écart tenaient dans deux rangées à moitié
  vides que la Réserve empilait autour de la fiche commune — la ligne d'état
  (« Ouvert · 1,2 km · 2 infos à compléter ») au-dessus, le bouton
  « Assigner » en dessous, avec 250 px de vide à sa gauche. Elles rentrent
  toutes les deux dans la fiche, par deux fentes ouvertes dans `ActivityCard` :
  · `etat` se range dans la ligne de méta, avec durée, prix et adresse — une
    seule ligne de faits, comme sur la fiche d'un jour ;
  · `action` se range dans la rangée du haut, à côté du ⋯ : cette rangée fait
    déjà 52 px de haut à cause de la vignette, le bouton n'y coûte rien.
  Résultat : **174 → 118 px**, soit la fiche d'un jour plus sa vignette. Le
  choix du jour passe par un calque — la fiche porte `content-visibility:
  auto`, qui découpe tout ce qu'on dessine dedans (quatrième fois que ce piège
  frappe ici).
  Le bouton d'assignation porte un **＋ typographique et pas un émoji de
  calendrier** : tous en portent un quantième, et une fiche pas encore assignée
  qui affiche « 17 » se lit comme une fiche déjà posée.

  **L'écran.** 182 px de commandes avant la première idée : un champ de
  recherche pleine largeur, puis une rangée tri + filtres, puis une bande de
  dépôt invisible de 18 px. Deux idées visibles. Maintenant **114 px** et
  quatre idées, par trois gestes :
  · la recherche se replie derrière son 🔍 et reprend toute la largeur quand on
    la demande (règle A5 : ce qui rétrécit en premier, c'est le chrome) ;
  · « coller », « ouvert », « grouper » et le tri tiennent sur la même ligne ;
    « Tout (8) » ne sert qu'à revenir, il est muet tant qu'on n'est parti
    nulle part ;
  · la zone de dépôt, c'est la liste elle-même.

  **Deux pièges rencontrés, à ne pas refaire.**
  1. J'ai donné la classe `reserve-filter__pill` au bouton « Chercher une
     idée ». Le parcours qui filtre par catégorie vise
     `.reserve-filter__pill[aria-label*="idée"]` — il a cliqué sur la
     recherche. Une commande n'est pas un filtre : `.reserve-cmd` porte le même
     dessin sans le même sens.
  2. Les pastilles de catégorie avaient rejoint la rangée des commandes. À cinq
     contrôles devant elles, il fallait faire défiler la rangée pour en
     atteindre une — et le défilement décalait la cible sous le doigt. Elles
     ont retrouvé leur propre rangée, qui n'existe qu'en vue liste.

  **Ce que les deux nouveaux écrans de `/verif-ui` ont trouvé aussitôt** (règle
  E6 : une sonde ne trouve que sur les écrans qu'on lui montre) : « J1 » à
  « J6 » du choix de jour à 2,6:1, et la poignée de réordonnancement à 22 px de
  large — alors que la tâche #21 avait posé 44 px comme règle. Les deux
  préexistaient et n'avaient jamais été mesurés. Pour la poignée, le
  pseudo-élément qui étend les autres cibles ne peut rien : elle est collée au
  bord gauche d'une fiche qui découpe ce qui dépasse. Elle s'élargit donc pour
  de bon, et la gouttière avec elle.

- **Parts inégales, à la manière de Provo** (août 2026) — ⚠️ **en partie
  dépassé par l'entrée ci-dessus** : le pli « Détails » et les pastilles
  `Thomas ×2` n'existent plus, remplacés par le sélecteur de mode et les
  colonnes de valeurs. Ce qui reste vrai et ne doit pas être défait : la règle
  de partage vit dans `helpers.js` seule, et une dépense n'est stockée qu'en
  PARTS. Demandé : « inspire-toi de Tricount ». Provo avait déjà le règlement minimal, les soldes, le
  multi-devise, la lecture de ticket et les catégories ; ce qui manquait, c'est
  que le partage était TOUJOURS égal. Une chambre partagée, un menu que
  quelqu'un n'a pas pris, un billet gratuit : le seul contournement était de
  couper la dépense en deux — c'est-à-dire de faire le calcul soi-même, ce que
  le principe produit interdit explicitement.
  Écarté : la façon de faire de Tricount, un sélecteur à quatre modes (égal /
  parts / montants / pourcentages) sur son propre écran. Trop lourd ici, et il
  fait payer au cas courant une exception que peu utilisent.
  Retenu : le cas courant ne bouge pas d'un pixel — un tap sur la pastille, et
  parts égales. Le réglage n'apparaît qu'à partir de deux personnes, replié,
  DANS le pli « Détails » qui existait déjà. La part se lit sur la pastille de
  la personne (`Thomas ×2`) : il n'y a pas d'autre endroit où l'on cherche
  « combien compte Thomas ». Et chaque ligne montre le résultat EN EUROS —
  c'est lui qu'on vérifie, pas le nombre de parts.
  **La règle de partage vit dans `helpers.js` seule** (`partEnEuros`) : elle
  était écrite trois fois — dettes, soldes, feuille par voyageur — et trois
  copies d'un calcul d'argent finissent par ne plus dire la même chose.
  Compatible en arrière : sans `parts`, ou à parts toutes égales, le calcul est
  exactement l'ancien. Une part absente, nulle ou aberrante vaut 1 — dans un
  carnet de comptes, un partage égal vaut mieux qu'une division par zéro.
  Deux défauts trouvés par `/verif-ui`, que l'œil avait laissés passer :
  `--green` en texte donnait 1,97:1 en thème clair (le jeton `--green-texte`
  existait déjà), et le formulaire rallongé faisait repasser « ✅ Ajouter » sous
  la barre d'onglets — le bug de la tâche #33, revenu parce que son correctif
  reposait sur la position de défilement et ne tenait que tant que le
  formulaire tenait à l'écran. La marge est désormais sur le CONTENEUR :
  mesuré, le bouton dégage la barre de 155 px une fois défilé.
  L'écran « Dépense (parts) » entre dans `/verif-ui` : replié, la moitié des
  contrôles du formulaire échappait à la mesure.
  **Non traité, signalé** : ce même écran révèle trois cibles sous 44 px qui
  préexistaient (pastilles de catégorie à 25 px, « Tout décocher » à 12 px) —
  les agrandir change la densité de tout le formulaire, c'est une décision de
  conception à part.


- **TikTok : un lecteur tiers rend la page, et la légende est dans le texte
  alternatif des images** (9 août 2026). **La conclusion qui tient, et elle
  remplace les deux précédentes.** Coller un lien remplit de nouveau la fiche —
  sur iPhone, sans raccourci ni application installée, et sans rien payer.
  Un service de lecture va chercher la page depuis SON infrastructure, que
  TikTok ne traite pas en centre de données : là où notre serveur reçoit un
  captcha, lui reçoit la page et nous la rend rendue. La légende n'y est pas en
  clair — elle est dans le texte alternatif des images :
  `![Image 1: 835 Likes, 6 Comments. image posted by () on : “📍DEOUN | …”](…)`.
  Mesuré sur la fonction déployée : titre « DEOUN », échelon `lecteur-tiers`,
  adresse « Rue Harispe, Biarritz ». En prime, les images rendues sont les
  vraies photos du post, sans l'incrustation du bouton ▶ — elles remplacent
  donc la vignette de partage, même venant d'un échelon plus bas.
  **Deux pièges, refermés et commentés dans le code :** lui demander le HTML
  brut (`x-return-format: html`) ramène le captcha — c'est le RENDU qui passe,
  pas la récupération ; et il **refuse les navigateurs** (403 en 14 ms sur un
  agent Safari, 200 sans agent). Le canari s'était déguisé en iPhone et avait
  déclaré ROUGE une chaîne qui marchait.
  **Nommer et situer sont séparés** : `extractLocationHint` dit comment ça
  s'appelle, `extractGeoHint` dit où c'est (adresse écrite d'abord, puis
  l'épingle complète avec sa ville). Une seule fonction pour les deux avait
  nommé « DEOUN » et situé la fiche à 30 km.
  L'agent chercheur reste derrière, pour les posts sans légende — sur le modèle
  bon marché, trois recherches au plus, 25 s : un recours devenu rare ne
  justifie plus le modèle le plus cher.
  `scripts/verif-legende-alt.mjs` passe les mêmes cas dans les **deux**
  exemplaires de la lecture — celui de l'app, celui du canari : si l'une est
  corrigée sans l'autre, il casse.

- **TikTok : c'est le téléphone qui lit la page, pas le serveur** (août 2026).
  ⚠️ **Dépassé par l'entrée ci-dessus** — un serveur y arrive, via un lecteur
  tiers. Ce qui reste vrai : la voie native existe et fonctionne. Ce qui est
  faux : « seul un téléphone tranche ».
  La conclusion de la journée, et elle invalide la précédente. Tout ce qui a été
  mesuré depuis un exécuteur — oEmbed 400, captcha sur la page complète,
  vignette de couverture illisible, URL signée refusant toute variante (403 sur
  `sans-bouton`, `haute-def`, `gabarit-image`, `brut`) — était **exact et
  trompeur** : vrai pour un serveur, pour rien d'autre.
  L'utilisateur a signalé une application concurrente qui y arrive. Elle est
  **installée** : elle sort par sa connexion, avec un agent mobile ordinaire, et
  TikTok lui sert la page complète, légende comprise. L'écart n'est pas dans
  l'extracteur, il est dans **qui pose la question** (règle E10 du playbook).
  `src/utils/tiktokNatif.js` : `legendeTikTokNative()` passe par
  `CapacitorHttp`, non soumis aux restrictions d'origine du navigateur — un
  `fetch` échouerait. `legendeDansPage()` est séparée de la requête pour rester
  vérifiable sans téléphone. Dans un onglet, la voie n'existe pas : `null` sans
  bruit, et le collage de la légende reste le recours (iOS reste dans ce cas —
  Provo y est un site installé, pas une application native).
  Un seul `traiterLegende()` sert les deux origines.
  **Non vérifié, et ça ne peut pas l'être depuis ici** : ni le bac à sable ni un
  exécuteur ne peuvent exercer cette voie, ce sont justement les adresses à qui
  TikTok sert un captcha. Seul un téléphone tranche. Le workflow *Build Android
  APK* est **désactivé** sur le dépôt : il faut le réactiver pour produire
  l'application à tester.
  La lecture de couverture est court-circuitée sur la vignette au bouton play
  (motif `vignette_bouton_play`) : elle consommait un appel payant par import
  pour un échec certain.
  Chaque échec de lecture d'image porte désormais son motif, remonté dans la
  réponse sous `couverture`. Deux diagnostics de suite ont été perdus parce que
  la fonction rendait `null` sur sept chemins, puis parce que l'afficheur du
  diagnostic ne montrait pas le champ ajouté pour trouver la cause — d'où la
  règle : **un diagnostic montre la réponse entière, jamais une sélection**.

- **Une échelle d'échelons, et un canari qui prévient** (août 2026). Demandé
  après le premier correctif TikTok : « trouve plutôt des solutions à long
  terme […] des plans B ou plan C. Aussi je veux être prévenu dans ce genre de
  situation. » Le reproche était juste : le correctif réparait le jour même,
  sans rien changer à ce qui avait permis la panne.
  L'extraction TikTok est devenue une **liste ordonnée d'échelons
  indépendants** — `oembed`, `page-embed`, `donnees-page`, `robot-social`, puis
  la lecture de couverture, puis la légende collée. Celui qui tombe ne fait
  plus tomber les suivants, et la réponse porte `etape`, l'échelon qui a
  répondu.
  `scripts/canari-extraction.mjs` mesure ces mêmes échelons **séparément**,
  tous les jours (`.github/workflows/canari-extraction.yml`), et ouvre une
  **alerte GitHub** — une seule à la fois, refermée au retour au vert. Trois
  états : vert (de la marge), **orange (on ne tient plus que sur les échelons
  de secours)**, rouge (plus rien ne nomme le lieu). L'alarme sonne à l'orange :
  c'est le seul moment où il est encore confortable d'agir.
  Mesuré le 9 août 2026 sur un exécuteur, échelon par échelon :
  `oembed` 400 · `page-embed` rend le compte, pas la légende · `donnees-page`
  captcha depuis un centre de données · `robot-social` « TikTok | Make Your
  Day » · couverture JPEG 82 ko. Verdict : **orange**, l'app ne tient que sur
  la lecture d'image.
  Ce que la mesure a rattrapé : le premier correctif était mort-né. La page de
  secours renvoie « TikTok | Make Your Day », que le code prenait pour une
  vraie légende — un titre, même faux, faisait sauter la lecture de couverture,
  qui ne se déclenche que sur un manque. **Le repli existait, il n'était jamais
  atteint.** Filtre du remplissage générique posé au seul endroit qu'aucun
  échelon ne contourne, des deux côtés (fonction Edge et canari) : une alarme
  qui rassure à tort est pire que pas d'alarme.
  La fonction expose enfin une **sonde de santé** (`{ sante: true }`) qui dit
  seulement si la clé du modèle est posée — sans rien consommer. Le canari
  passe au **rouge** si la chaîne dépend de la couverture alors que la clé
  manque : une clé révoquée ou expirée casserait l'ajout par lien en silence,
  exactement comme l'oEmbed.
  **Corrigé le soir même** : le canari ne juge plus « la chaîne serveur est
  morte » — ce serait rouge chaque matin pour une situation connue et assumée.
  Il compare à `ATTENDU` (aucun échelon serveur vivant, couverture illisible) et
  n'alerte que sur l'écart, dans les deux sens : un échelon qui ressuscite
  rouvrirait un chemin sans application installée, et mérite d'être su.
  À faire : remplacer les liens témoins s'ils disparaissent (le canari le
  signale au lieu de crier à la panne), et étendre la même surveillance aux
  autres fournisseurs uniques — Nominatim, Overpass, Open-Meteo, proxys CORS.

- **TikTok ne rend plus la légende à personne — la couverture, puis le
  presse-papier** (août 2026). Signalé par l'utilisateur : « les ajouts TikTok
  (qui sont majoritaires) ne fonctionnent quasiment pas […] cela met "activité
  TikTok" et juste le lien ». Mesuré sur un exécuteur GitHub, pas deviné :
  l'**oEmbed renvoie 400 sur toutes les vidéos**, y compris des comptes publics
  célèbres — ce n'est donc pas une régression de Provo, c'est TikTok qui a
  fermé la porte. La page servie aux robots des messageries
  (`facebookexternalhit`) rend encore `og:title` et `og:image`, mais **plus
  aucune description**. Toute la chaîne reposait sur la légende.
  Reste ce qu'on voit : **la vignette de couverture**. Un carrousel de
  restaurant affiche presque toujours le nom en surimpression.
  `lireCouverture()` la télécharge (≤ 1,5 Mo, JPEG/PNG/WebP seulement) et la
  fait lire par le modèle. Trois garde-fous repris de la légende : origines de
  l'app uniquement, appel en dernier recours seulement, et
  **`confiance: "basse"` ne nomme rien** — une fiche qui porte un faux nom est
  pire qu'une fiche à compléter, parce qu'on ne la vérifie plus.
  Le serveur ne géocode que `vu.location`, **jamais `vu.title` seul** : il
  ignore la destination du voyage, et « Deoun » sans ville ramène n'importe
  quel homonyme du monde. Le client, lui, la connaît et refait la recherche
  située — c'est déjà ce qu'il fait pour un lien partagé.
  Quand la couverture ne suffit pas, la porte de secours est **le texte que la
  personne a sous les yeux** : elle le colle dans le **même champ** que les
  liens et les confirmations (aucun écran, aucun bouton de plus — règle A7), et
  `extract-place` accepte désormais un corps `{ texte }`. Le message le dit au
  lieu du vieux « vérifie le titre ».
  Ordre des branches : **réservation d'abord, légende ensuite**. Les deux sont
  du texte long collé ; la forme la plus précise (dossier, dates, heures)
  tranche, la légende ramasse le reste. Parcours dédié pour l'interdire de
  régresser — il vérifie que le lecteur de légendes n'est *pas* appelé.
  Au passage : `classifyWithLLM` ne part plus sur une **légende vide**, ce qui
  était devenu le cas courant — un appel payant pour classer une chaîne vide.
  Non fait à dessein : lire la vidéo elle-même (coût sans rapport), et
  transformer le champ en `<textarea>` (il reste le champ de recherche
  principal ; les retours à la ligne collés y sont de toute façon aplatis).

- **Le menu ⋯ d'une activité était prisonnier de sa carte** (août 2026).
  Signalé par un enregistrement d'écran : au tap sur ⋯, la fiche disparaissait
  et il ne restait que « Supprimer » et « Annuler ». Diagnostic de
  l'utilisateur — « c'est une question d'ordre de calque » — exact.
  Mesuré : `.act-sheet-overlay` est `position: fixed; inset: 0` mais faisait
  **358 × 174 px au lieu de 390 × 844**. Cause : `.reserve-card` porte
  `content-visibility: auto` (posé pour la fluidité des longues listes), ce qui
  implique le **confinement de peinture** — la carte devient donc le bloc
  conteneur de tout `position: fixed` situé dedans, et son `overflow: hidden`
  découpe le reste. « ✏️ Modifier », dessiné à y201 alors que la boîte commence
  à y314, n'existait tout simplement pas à l'écran.
  Un commentaire du code annonçait pourtant « rendered outside overflow:hidden
  container » : sortir du `<div>` de la fiche ne suffisait pas.
  Corrigé par `createPortal` vers `document.body` (menu + lightbox ;
  `ConfirmDialog` le faisait déjà). **Toute nouvelle modale doit passer par un
  portail** — règle E8 du playbook.
  Sonde ajoutée à `/verif-ui` : tout `position: fixed` dont un ancêtre établit
  un bloc conteneur est signalé, avec le nom du geôlier et la raison. Éprouvée
  contre le code d'avant : elle sort `[act-sheet-overlay] fait 358×174 au lieu
  de 390×844 — enfermé par [reserve-card] (content-visibility: auto)`.
  Écran `Menu d'activité` ajouté — il a aussi révélé le rouge d'iOS (#FF3B30)
  à 3,39:1 sur « Supprimer », invisible depuis toujours.

- **On ne pouvait pas corriger une activité depuis le Planning** (août 2026).
  Signalé à l'usage. La frise n'a **jamais** porté de chemin vers
  « Modifier » (`git log -S onEdit` sur `TimelineView.jsx` : vide) : une
  activité dépliée n'offrait que durée, prix, itinéraire et pastilles de
  déplacement. Corriger une heure fausse demandait d'ouvrir le jour par son
  chevron, taper la fiche, ouvrir le menu ⋯, puis l'entrée — quatre gestes,
  depuis l'écran où l'on passe son temps. L'action rare (déplacer) était là,
  l'action courante ailleurs.
  Règle A7 tenue : aucun élément créé. La ligne « DÉPLACER VERS » existait
  déjà et n'occupait que son libellé ; elle reçoit `✏️ Modifier` à droite.

- **Le soir, la pioche proposait une randonnée de neuf heures** (août 2026).
  `tempsRestant()` rend `0` quand il ne reste plus rien — mais `piocheGuidee`
  lisait ce zéro comme « je ne sais pas » (`if (minutes > 0 && duree >
  minutes)`) et **sautait le filtre de durée précisément au moment où il
  compte**. Zéro minute disponible vaut zéro idée, et le dire est la bonne
  réponse. C'était aussi la dernière « dépendance à l'heure » de `/parcours` :
  ce n'était pas un parcours fragile, c'était un vrai bug qui ne se voyait
  qu'en fin de journée.

- **« Estimé » comptait trois choses qui n'ont rien à y faire** (août 2026).
  Constaté sur un vrai voyage, le dernier soir : **1 111 € dépensés et
  « 1 461 € estimé »** alors qu'il ne restait rien à faire. Le calcul
  additionnait le prix de *toutes* les activités connues plus *toutes* les
  dépenses :
  1. **la Réserve** — un vivier d'idées, pas un programme ; dix-huit idées
     gardées « au cas où » entraient dans le budget ;
  2. **les activités annulées** (`status: 'nogo'`), que `budgetStats()` prend
     pourtant soin d'écarter — deux calculs du même chiffre, deux règles ;
  3. **les activités déjà réglées**, comptées deux fois : leur prix prévu *et*
     la dépense saisie pour elles.

  Et une quatrième, trouvée en mesurant : **l'app insère deux repas par jour à
  20 €**, et ils étaient comptés « à venir » même sur des journées écoulées —
  120 € fantômes sur trois jours passés.

  Règle tenue désormais : `estimé = déjà dépensé + ce qui reste au programme
  des jours qui n'ont pas encore eu lieu`. Une journée passée ne peut plus
  rien coûter : ses activités non cochées ne comptent **ni** comme dépensé
  **ni** comme à venir — ce qui a réellement été payé est dans l'onglet
  Dépenses, et c'est lui qui fait foi. **Quand la dernière activité est
  cochée, l'estimé rejoint le dépensé** — verrouillé par le parcours
  « Le dernier soir, l'estimé rejoint le dépensé ».

- **Une échelle, pas un empilement de décisions ponctuelles** (août 2026).
  Mesuré avant : **32 tailles de texte, 9 graisses, 23 rayons**, avec des
  valeurs comme 9,75 px, 12,5 px ou 16,5 px — des résultats de multiplication,
  pas des choix. Jusqu'à **31 couples taille/graisse sur le seul jour ouvert**.
  Après : sept pas (`--t-xs` … `--t-3xl`, rapport ≈ 1,2), trois graisses
  (400 / 600 / 800), quatre rayons (`--radius-xs/sm/md/lg` + `pill`).
  **Aucune taille ni aucun rayon en dur ne doit réapparaître dans `index.css`.**
  700 a rejoint 600 : la hiérarchie se porte par la taille.

- **Le thème sombre arrondissait plus que le clair, sans que personne l'ait
  décidé** (août 2026). Les jetons `--radius-*` étaient déclarés **quatre
  fois** ; les blocs `[data-theme="dark"]` posaient 12/18/26 là où le clair
  avait 10/14/20. Cinquième occurrence de B5 dans ce fichier. Une seule
  déclaration désormais, en haut, identique pour les deux thèmes.

- **La carte du jour hurlait la date et chuchotait le programme** (août 2026).
  Date à 16,5/800, titre d'activité à 13,5/600. Inversé : titre à 15/600, date
  à 13/600, heure passée de 800 à 600. Et la carte tenait **530 px pour 150 px
  de contenu** — 315 px de blanc, 59 % — parce qu'elle était étirée à toute la
  hauteur disponible. Elle prend maintenant la hauteur de son contenu, entre un
  plancher de 232 px et un plafond de `100dvh - 300px`.

- **Un titre est un nom, jamais une adresse** (août 2026). `nomDeLieu()`
  existait mais n'était appliqué qu'**à l'import** : les fiches déjà
  enregistrées gardaient « Café bel étage, Kärntner Straße 38, 1010 Vienna
  Austria » sur trois lignes, avec la même adresse répétée juste dessous. Le
  nettoyage se fait maintenant **à l'affichage** (`ActivityCard`,
  `TimelineView`) : il répare aussi l'existant, sans réécrire une donnée.

- **Le jour ouvert et la fiche d'activité n'étaient mesurés nulle part**
  (août 2026). Sept cibles sous 44 px y vivaient, dont la pastille « fait » à
  **27 × 27** — l'action la plus répétée du voyage. Pire : le parcours
  « Fiche activité » de `/verif-ui` cherchait `.activity-card` sur le Planning,
  qui n'en contient aucune (la frise est faite de `.tl-activity`) — il cliquait
  dans le vide et remesurait le Planning sous un faux nom. **Neuf écrans
  annoncés, sept distincts.** D'où le champ `repere` : chaque écran affirme
  désormais un sélecteur qui n'existe que là, et l'outil crie quand il n'y est
  pas (règle E6 du playbook). Dix écrans réels aujourd'hui.

- **Un outil ne trouve que sur les écrans qu'on lui montre** (août 2026).
  `/verif-ui` déclarait « rien à signaler » alors que « ✅ Ajouter » passait
  sous la barre d'onglets sur ses 29 derniers pixels : le formulaire d'ajout
  d'une dépense n'était tout simplement jamais ouvert par la sonde. L'écran
  `Dépense (ajout)` a été ajouté — il a immédiatement sorti un contraste à
  3,39:1 sur les pastilles de voyageur en thème sombre, invisible depuis
  toujours. **Avant d'ajouter une sonde, vérifier qu'un écran l'exerce.**

- **Trois nouvelles sondes, nées de trois erreurs de mesure** (août 2026) :
  1. *Recouvert par un calque du bas* — un bouton dans le cadre mais caché
     derrière la barre flottante. Restreinte aux actions principales : passée
     sur tous les éléments cliquables, elle signalait chaque carte qui longe
     la barre au fil du défilement.
  2. *« Ancré en bas » se juge sur le haut du calque* — la barre d'onglets de
     Provo est une pastille flottante dont le bas est à 834 px pour un écran
     de 844. Un test `bottom >= innerHeight` ne l'aurait jamais reconnue.
  3. *Un conteneur qui défile découpe ce qui en sort* — et
     `getBoundingClientRect` l'ignore. « ✓ Remboursé » sortait comme cible
     inatteignable de 105 × 28 px alors qu'il était remonté derrière
     l'en-tête, donc absent de l'écran.

- **Une sonde neuve se prouve contre le code d'avant** (août 2026). La
  première version de la sonde « recouvert » ne trouvait rien — parce que la
  correction livrée dans le même lot avait déjà raccourci le formulaire. Il a
  fallu remiser les changements applicatifs (`git stash`) et rejouer la sonde
  seule sur le code d'origine pour voir qu'elle était muette, puis qu'elle
  parlait. **Une sonde qui n'a jamais rougi n'est pas une sonde vérifiée.**

- **Un glissement de suppression armait aussi la navigation entre onglets**
  (août 2026). `onTabTouchStart` excluait `.activity-card-swipe` mais pas
  `.expense-item-swipe` : parti du bord droit — exactement là où le pouce le
  commence — le glissement supprimait la dépense **et** basculait sur l'onglet
  Carte. Mesuré, pas supposé : `Dépenses` → `Carte`. Toute nouvelle rangée
  glissable doit s'ajouter à cette liste d'exclusion.

- **La ligne EST le bouton** (août 2026, règle A7). Chaque dépense portait un
  crayon et une corbeille, tous deux forcés à 44 × 44 px parce que leurs halos
  se seraient recouverts. Le glissement supprimait déjà, le tap ouvrait déjà.
  Les deux icônes sont parties ; supprimer vit dans la fiche qu'on vient
  d'ouvrir. Une cible qu'on n'a pas à agrandir vaut mieux qu'une cible
  agrandie.

- **Le formulaire de dépense s'ouvre sur le montant** (août 2026). C'est ce
  qu'on a sous les yeux, écrit sur le ticket qu'on tient. Catégorie, partage
  et activité liée sont derrière le même pli « Détails » que la fiche
  d'activité — dont le résumé annonce le contenu, donc rien n'est caché.
  Mesuré : 653 → 432 px de haut, 9 → 6 blocs, 14 → 5 boutons.

- **La feuille Compte est l'angle mort des outils** (août 2026). Ni
  `/verif-ui` ni `/parcours` ne savent l'ouvrir : elle demande une session
  authentifiée. Deux défauts y ont donc échappé et n'ont été vus que sur une
  capture d'iPhone — un interrupteur grisé, puis deux rangées de réglages qui
  se chevauchaient (`display: inline-flex` les posait côte à côte ; sur 390 px
  l'interrupteur des vibrations passait par-dessus le mot « Mode clair »).
  Chaque réglage prend maintenant sa ligne : libellé à gauche, interrupteur à
  droite, 48 px — mesuré dans les deux thèmes.
  **À vérifier à l'œil après toute modification de cet écran.**

- **Un parcours ne doit pas dépendre de l'heure qu'il est** (août 2026). Deux
  d'entre eux rougissaient à midi et passaient le matin : l'un visait la
  pastille « Ouvert » (qui dépend des horaires d'ouverture), l'autre exigeait
  que la pioche ait toujours quelque chose à proposer — faux en fin de
  journée, et c'est la bonne réponse, pas une panne. Une suite qui rougit à
  l'heure du déjeuner cesse d'être lue. Les pastilles de catégorie se visent
  maintenant par leur `aria-label`, seul repère stable puisque la liste se
  reconstruit à chaque clic.

- **67 parcours** (août 2026). Les trois fonctionnalités d'août n'avaient
  aucune couverture : billets du voyage, pré-chargement de la carte,
  confirmations collées. Quatre parcours de plus, et l'un d'eux a trouvé un
  vrai défaut — le pré-chargement s'obstinait onze secondes salve après salve
  même quand aucune tuile n'arrivait. Il s'arrête maintenant après deux salves
  bredouilles, ne marque pas le voyage comme fait, et réessaie six heures plus
  tard. Sans ça, la carte pouvait rester vide pour toujours.

- **Zéro défaut mesuré hors carte** (août 2026). `/verif-ui` couvre maintenant
  **huit** écrans dans les deux thèmes — l'Ajout et les Notes ont été ajoutés,
  et c'est là qu'il a trouvé les derniers : croix de fermeture à 28 px et
  4,22:1, raccourcis de type à 29 px, « Ouvert » en vert vif à 2,18:1.
  `.sheet__close` était déclarée **trois fois** dans la feuille : corriger les
  deux premières ne servait à rien (B5, quatrième occurrence).
  Il reste 26 points, tous sur la carte, tous assumés.

- **La surcharge se voit sans ouvrir le jour** (août 2026). C'était la seule
  friction que `/parcours` signalait encore. Le glyphe ⚠️ / ⚡ se pose dans la
  rangée d'état de la carte du jour, avec la météo et les notes — un glyphe,
  pas un bandeau, et le message complet en `aria-label`. Le détail du jour
  garde l'explication ; la frise donne la raison d'aller la lire.
  **63 parcours : 0 cassé, 0 friction, 0 non joué.**

- **Règle A7 en vigueur ici, sans exception** (août 2026) — « souvent tu ajoutes
  toutes les fonctionnalités, mais juste pour qu'elles y soient ». Dans ce
  projet, toute livraison doit pouvoir répondre à trois questions :
  1. quel élément **déjà à l'écran** porte la nouveauté ?
  2. si un élément est créé, **lequel disparaît** en échange ?
  3. le nombre d'éléments visibles par écran a-t-il **baissé ou stagné** ?

  Provo a une identité épurée : peu d'éléments, gros caractères, action évidente.
  C'est ce qui le distingue de Wanderlog, dont le reproche n°1 en 2026 est d'être
  « chaotique et encombré ». Une fonctionnalité utile mal insérée coûte plus que
  ce qu'elle rapporte.

- **Les rappels du voyage** (août 2026). Le Web Push marche sur iPhone depuis
  iOS 16.4, **mais seulement pour une app ajoutée à l'écran d'accueil** — en
  onglet Safari, `PushManager` n'existe pas. L'interrupteur le dit au lieu de
  rester mort. Un refus précédent fondé sur « bloqué sur iOS » était périmé.

  Chaîne : `useNotifications.js` (abonnement) → table `push_subscriptions`
  → `push-tick` (fonction Edge) → `.github/workflows/push-tick.yml` toutes les
  15 min. Le serveur lit les voyages dans `trips.data`, d'où la nécessité d'un
  compte connecté — sans compte, rien n'est proposé.

  **Trois rappels seulement**, chacun lié à une décision à prendre à cet
  instant : « il est temps de partir » (25 min avant), « ça ferme bientôt »
  (1 h avant), « c'est demain » (la veille à 18 h). Pas de résumé, pas de bonne
  journée : une notification qui n'aide pas fait désactiver toutes les autres.
  Rien entre 22 h et 7 h, **à l'heure du voyageur** (colonne `fuseau`), et un
  seul envoi par activité et par type (colonne `envoyes`).

  **Mise en route : un seul geste.** Actions › « Installer les rappels » ›
  Run workflow. Il crée la table par l'API de gestion Supabase, fabrique la
  paire de clés VAPID, dépose la privée dans les secrets Supabase et commite
  la publique dans `src/lib/vapid.js`. Aucun secret GitHub nouveau : le seul
  utilisé est `SUPABASE_ACCESS_TOKEN`, déjà là pour le déploiement des
  fonctions.

  **La clé privée n'existe jamais ailleurs que dans le runner et Supabase.**
  Ni dépôt, ni journal, ni conversation. La publique, elle, est faite pour être
  dans le bundle : la commiter évite qu'un déploiement l'oublie.

  `scripts/vapid.mjs` (`npm run vapid`) reste disponible pour la faire à la
  main, mais n'est plus nécessaire.

  Le déclencheur `push-tick.yml` ne demande **aucun secret** : l'adresse du
  projet et la clé publiable sont déjà dans le dépôt, et le point d'entrée peut
  rester ouvert — il n'accepte aucune donnée, ne rend que des compteurs, et
  n'envoie chaque rappel qu'une fois.

  **Installé et mesuré le 6 août 2026.** Le workflow a créé la table et déposé
  la clé privée ; son dernier pas a échoué parce que `main` est protégée — il
  ouvre maintenant une PR au lieu de pousser. Vérifié depuis un exécuteur
  GitHub, sur le vrai projet :

  ```
  POST .../functions/v1/push-tick → HTTP 200
  {"ok":true,"abonnes":0,"envoyes":0}
  ```

  Si la table manquait, la réponse serait `abonnements_illisibles` ; si la clé
  privée manquait, `vapid_absent`. Les deux sont donc en place, et la clé
  publique est dans le bundle construit depuis `main`.

  **Reste non prouvé tant qu'aucun appareil n'est abonné** : le chiffrement de
  la charge utile et l'envoi réel. Le premier abonnement fera passer `abonnes`
  à 1 au tour suivant — c'est le contrôle à faire après avoir touché
  l'interrupteur.

  **Le bac à sable de développement ne joint ni `vercel.app` ni le domaine
  Supabase du projet** : toute vérification de la chaîne réelle passe par un
  exécuteur GitHub (voir E2 dans le playbook).

- **La carte se garde toute seule** (août 2026). Ouvrir l'onglet Carte quand le
  départ est à moins de dix jours pré-charge les tuiles autour des lieux du
  voyage — **sans aucune interface** : ni bouton, ni bandeau, ni pop-up. Une
  boîte de dialogue à l'arrivée sur la carte a été écrite puis retirée : elle
  bloquait l'écran et demandait une décision que personne ne peut prendre (qui
  sait ce que pèsent des tuiles ?). Limites tenues dans
  `utils/carteHorsLigne.js` : 300 tuiles maximum (~4,5 Mo), six à la fois avec
  une pause — les CGU d'OpenStreetMap découragent le téléchargement en masse —
  et rien du tout si l'économiseur de données du système est actif.

- **Coller une confirmation remplit la fiche** (août 2026). Le champ de
  recherche de la feuille d'ajout reconnaît un courriel de réservation
  (`ressembleAUneReservation`) et le fait lire par `read-booking`. Même champ,
  même bouton : aucun écran ni bouton « importer une réservation » à côté.

- **Les hooks après le `return` anticipé** — quatrième occurrence dans
  `TripView.jsx`, dont une déjà livrée. Le fichier a une garde `if (!trip)`
  vers la ligne 330 : **tout `useState` / `useEffect` doit être au-dessus**.
  `npx eslint src/pages/TripView.jsx` le dit ; le lancer avant de commiter.

- **Deux jetons de bleu, deux métiers** (août 2026). `--accent` (#35A7DD) est la
  teinte de marque : traits, bordures, surfaces. Elle **ne peut porter aucun
  texte** — 2,72:1 contre le blanc, dans les deux sens. `--accent-deep`
  (#287DA6) reçoit du blanc ; `--accent-texte` (#22719A, clair en thème sombre)
  *est* du texte. Idem `--red-deep` / `--red-texte`, `--green-deep`.
  Trois fois de suite, une correction de couleur a été annulée par une
  redéclaration plus bas dans `index.css` (B5) : chercher `--orange:` et
  `!important` avant de conclure qu'un correctif ne marche pas.

- **Un seul geste par intention** (août 2026). Il existait **quatre** façons de
  déplacer une activité du planning : deux poignées ⠿ identiques côte à côte,
  un appui long, et les pastilles « Déplacer vers ». Il en reste **une**
  (poignée 44 × 44) plus les pastilles, qui sont aussi le seul chemin vers la
  Réserve. `useTouchDnd` supprimé (146 lignes).

- **La barre d'onglets masquait les dépôts** (août 2026). `elementFromPoint`
  renvoyait la barre flottante, la cible passait à « rien », et relâcher là ne
  déplaçait rien — sans un mot. `useReorderDrag` garde maintenant la dernière
  cible connue quand le doigt passe sous un calque `position: fixed`. Le vide
  reste l'échappatoire.

- **Le formulaire d'ajout est derrière un pli** (août 2026). La recherche de
  lieu est passée en tête et cherche à la frappe ; titre, catégorie, durée,
  horaires, prix et notes vivent sous « ▾ Détails ». Onze champs et huit tuiles
  ne s'ouvrent plus à chaque ajout alors que le principe produit dit que l'app
  remplit elle-même.

- **La carte reste à 32 px, sciemment.** Les 26 points restants de `/verif-ui`
  sont tous là : marqueurs Leaflet 32 × 32 et les deux liens d'attribution
  OpenStreetMap, obligatoires par licence. Les élargir à 44 px les ferait se
  chevaucher en zone dense — le doigt toucherait le mauvais lieu, ce qui est
  pire que viser. Tout le reste de l'app est à zéro dans les deux thèmes.

- **`/verif-ui` détecte les plantages et ignore les émojis** (août 2026). Il
  mesurait l'écran d'erreur sans broncher — tout au vert alors que l'app était
  tombée. Il comptait aussi les émojis couleur comme des défauts de contraste
  (1,11:1) alors qu'ils peignent leurs propres pixels. Les glyphes monochromes
  — ⠿, ▼, ＋ — restent mesurés : c'est ainsi qu'une poignée invisible a été
  trouvée.

- **L'onglet « Aujourd'hui » a été retiré** (août 2026). Le planning place déjà
  le jour J au centre à l'ouverture ; un onglet séparé dédoublait la question.
  `TodayMode.jsx` supprimé. Ce qui s'y faisait vit dans le menu ⋯
  (« Que faire maintenant ? ») et sur la fiche d'activité.
- **Les feuilles sont plein écran** (`align-self: stretch; height: 100dvh`).
  Une seule exception assumée : `.sheet--proposition`, un avis de trois lignes
  qui se lirait comme un blocage s'il occupait tout l'écran.
- **`content-visibility: auto`** sur les listes longues plutôt qu'une
  bibliothèque de virtualisation : mesuré à 17 648 px rendus pour un écran de
  844. Là où la propriété n'existe pas, tout se dessine comme avant.
- **Le retour haptique n'a aucun effet sur iPhone** — Safari n'implémente pas
  `navigator.vibrate`. Bonus Android, jamais un canal d'information.
- **Le Web Share Target n'existe pas sur iOS** (WebKit #194593). D'où le
  bouton « Coller un lien » et la voie du raccourci iOS (`?ajout=`).

## Écarté sciemment

- **Google Places** (F3) — carte bancaire obligatoire depuis mars 2025, et CGU
  interdisant d'afficher ces données sur une carte non-Google. Remplacé par
  Nominatim + Overpass.
- **Widget « prochaine activité », bloc-notes vocal, mode journée improvisée,
  modèles de voyage, checklist administrative, export du bilan en image** —
  proposés, non retenus. Ne pas les reproposer.
- **Champ « notes » supplémentaire** — refusé explicitement.
- **Autres fonctionnalités inspirées de Tripsy** (le ＋ à portée du pouce, la
  bande horizontale des jours, et tout ce qui viendrait encore de cette app) —
  refusé explicitement le 30 septembre 2026. Ne pas les reproposer.

## Points ouverts

- Ce dépôt est la **source de référence** du playbook : les autres projets y
  copient `.claude/`. Toute règle ajoutée ici doit atterrir sur `main`, sinon
  elle est invisible pour eux (F2).

- Qualité réelle de la complétion automatique sur les petits commerces
  (couverture OpenStreetMap) — à valider à l'usage.
- **Le canari ne sonne pas quand la fonction n'a plus qu'un géocodeur** (F5,
  « sonner à l'orange »). Nominatim refuse l'hébergeur depuis le 28 sept. 2026,
  Photon est donc le seul, et son silence du 12 nov. au soir n'a prévenu
  personne. Le canari ne passe au rouge que si le lien témoin ressort sans
  point ; l'état « un seul échelon répond » n'a pas d'alarme. À faire : lire
  `geocodeurs` dans la réponse du témoin et alerter à l'orange quand un seul
  géocodeur a répondu.
- **Un arrêt de transport qui porte le nom du lieu passe pour le lieu** (vu en
  production le 14 nov. 2026). Avec Photon seul, « La Cité du Vin » rend l'arrêt
  de tram du même nom, à 180 m du musée : catégorie « trajet », point décalé.
  Le nom est entier, donc la règle du nom entier ne l'écarte pas. À faire : à
  accord égal, préférer ce qui n'est pas un arrêt (`railway`, `highway`,
  `public_transport`) — dans `pickBest`, donc à mesurer sur tout le banc.
- **Le point demandé à Google Maps expire parfois à 6 s depuis l'hébergeur**
  (2 demandes sur 5 le 14 nov. 2026, les 3 autres en moins d'une seconde).
  Cause inconnue ; la fonction retombe alors sur le nom seul, et le téléphone
  situe avec son propre Nominatim. À mesurer sur plusieurs jours avant d'y
  toucher : la trace `point-google muet (0, N ms)` le dit à chaque appel.
  Remesuré le 27 déc. 2026 (A-098) : c'est LA cause des points perdus d'un
  carnet. Les demandes échouent en 5 à 6 s (délai ou 403) tant qu'aucune n'a
  abouti, puis répondent en une demi-seconde tant qu'elles se suivent. Piste,
  NON vérifiée : Google retient les connexions neuves de l'hébergeur et sert
  celles qui restent ouvertes. La trancher demande une sonde déployée chez
  l'hébergeur ; un exécuteur GitHub ne reproduit pas la panne.
- **Les chemins légende, TikTok et site générique d'`extract-place`** écrivent
  encore un lieu retenu sur un seul mot en commun près du voyage (corrigé pour
  les liens Google et les noms tapés seulement, journal A-092).
- **La copie d'un PDF sur iPhone (Fichiers, Aperçu) n'a pas été mesurée.**
  Le carnet a été lu sous trois extractions (pdftotext deux fois, pdf.js) ;
  ni Safari, ni l'app Fichiers, ni Chrome (PDFium) n'ont pu être rejoués ici.
  Un carnet illisible ne casse rien : le texte retombe dans le champ comme
  avant. À vérifier au premier collage réel.
- **Les noms doubles d'un carnet se situent mal** (« Palais des Doges & Pont
  des Soupirs », « Pont du Rialto & Grand Canal ») : la recherche par le nom
  entier ne trouve ni l'un ni l'autre. L'adresse du carnet, elle, est juste ;
  elle ne sert pas encore à situer la fiche.
- Vercel Deployment Protection à passer sur « Only Preview Deployments » pour
  que la preview soit accessible sans compte (F2).

## Vérification standard de ce projet

```bash
npm run build
npx vite preview --port 4173      # en arrière-plan
```

Puis Playwright, thèmes clair **et** sombre, en amorçant `localStorage`
(`provo_trips`, `provo_settings`, `provo_theme`) :

```js
chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' })
browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
```

Le thème se bascule **par le bouton lune/soleil de l'accueil**
(`aria-label` « Passer en mode… » ; il n'est plus dans le menu `⋯` du voyage
depuis le 30 septembre 2026), pas par `localStorage` :
`addInitScript` réécrit la clé à chaque rechargement, sauf si le script
l'amorce une seule fois (drapeau `sessionStorage`, comme `verif-ui` le fait
désormais pour les écrans qui préparent leur propre stockage).

Puis, **avant toute livraison qui touche l'interface** :

```bash
npm run verif-ui
```

`/verif-ui` mesure ce qu'un coup d'œil ne tranche pas : contraste WCAG, cibles
de 44 px, débordement horizontal (y compris un panneau qui défile de côté),
action passée sous la ligne de flottaison, boutons sans nom accessible, erreurs
JS. Sur 30 écrans, dans les deux thèmes. `npm run verif-jetons` tient le
design system (aussi lancé par `npm run verif`). Il complète `/audit`, qui juge et propose ; lui ne fait que
compter. Le jeu de données de référence est `scripts/ui-fixture.mjs` : le même
voyage à chaque exécution, pour que deux mesures soient comparables.

Sur fond **uni**, le contraste se calcule depuis les couleurs. Sur un dégradé
ou une photo, il se **mesure au pixel** (octobre 2026) : deux captures, la
seconde avec ces textes rendus transparents, puis la valeur médiane du fond
réellement peint sous chaque lettre. Avant, ces textes partaient « à l'œil,
non compté », 989 d'entre eux, dont l'onglet actif à 2,66:1. Seuls un émoji
seul ou un texte caché sous un voile restent hors mesure.

Puis, **avant une livraison importante ou après une modification qui touche
plusieurs écrans** :

```bash
npm run parcours              # 87 parcours : hors ligne + services rejoués
npm run parcours:hors-ligne   # seulement ce qui doit marcher sans réseau
npm run parcours:reseau       # seulement les chaînes distantes
npm run verif-carte           # la carte : cadrage, zoom, position, bulles
npm run verif-demarrage       # la synchro au démarrage, Supabase simulé
```

`/parcours` est le seul des trois outils qui **appuie sur les boutons**. Il
rejoue des intentions d'utilisateur et vérifie à la fois l'écran et ce qui est
réellement enregistré — un écran peut avoir l'air juste pendant que les données
s'abîment derrière. Il détecte aussi les **plantages** : quand l'app tombe,
l'état fautif n'est jamais enregistré, donc aucun contrôle sur le stockage ne
peut le voir.

Les services distants sont **rejoués** (`scripts/reseau-stubs.mjs`), avec la
panne au choix : 500, 429 qui répond du HTML, 200 au corps tronqué, injoignable,
ou « a répondu mais n'a rien trouvé ». On ne peut pas demander à un vrai service
de tomber en panne, et c'est là que sont les bugs. Chaque parcours réseau a un
jumeau à l'attente inverse : les deux au vert prouvent que le stub pilote
vraiment le comportement.

Reste hors de portée : la **disponibilité réelle** des services et la forme
actuelle de leurs réponses — voir `scripts/diag-*.mjs`, sur réseau réel.

Devant un ✗ : **regarder le DOM réel avant de toucher au code de l'app.** À la
mise au point, sept constats sur huit venaient du script lui-même (mauvais
sélecteurs), pas de l'application.

## Contrôle des lieux (`verifyPlaces.js`)

Un géocodeur se trompe : « Vienna state opera » est déjà ressorti à Opera, en
Italie. L'erreur ne se voit pas dans une liste — elle se découvre sur la carte,
ou sur place. Deux temps **volontairement séparés** :

- `analyserVoyage(trip, ancre)` — pure géométrie, aucune requête. Tourne en
  continu, même hors ligne. Seuil : 150 km de la destination. En road trip,
  la distance à la destination ne veut plus rien dire : c'est l'**isolement**
  qui compte (loin de la destination *et* de toutes les autres activités).
- `chercherCorrections(...)` — en ligne, lent, seulement sur demande.

Rien n'est jamais appliqué d'office (principe produit). Le bandeau se referme,
chaque proposition se laisse, et une correction n'écrase que ce qui est faux :
pour un lieu écarté la position, pour une fiche incomplète les seuls trous.

**Jamais d'abandon silencieux.** Quand la recherche ne trouve rien d'utilisable,
la fiche s'affiche quand même avec la raison (`aucun`, `loin`, `identique`) et
deux issues : « C'est correct » ou « Corriger à la main ». Un lieu signalé puis
laissé sans un mot est le pire des deux mondes — l'erreur persiste et on ne sait
pas pourquoi. C'est le cas « Casa de Mozart » : le géocodeur ne connaît que la
maison de Salzbourg, aucune correction automatique n'est possible, il faut le
dire.

**Mémoire des vérifications.** `signaturePlace(a)` = `titre|lat|lon` arrondis,
stockée dans `a.placeCheckSig`. Une fiche déjà examinée n'est plus recherchée en
ligne (une seconde par lieu, c'est cher) ni comptée dans le bandeau. Modifier le
titre ou la position invalide l'empreinte et remet la fiche dans le circuit.
`analyse.nouveaux` alerte, `analyse.total` sert au bouton « Tout revérifier ».

Fausses alertes vérifiées comme telles : excursion à 55 km, road trip étalé,
repas, voyage sans ancre géocodée — aucun n'est signalé.

## Mesurer ce que le bac à sable ne peut pas joindre

La politique réseau de l'environnement de développement **bloque `share.google`
et le domaine Supabase du projet** (403 sur le CONNECT du proxy). Impossible d'y
tester la résolution d'un lien ou la fonction Edge en local.

Ne pas en conclure une cause : lancer `.github/workflows/diagnose-link.yml`
(Actions › Run workflow, le lien en paramètre). Un exécuteur GitHub sort par une
IP de centre de données, comme la fonction Edge, et mesure la chaîne complète —
redirections, réponse de la fonction, préflight CORS, santé des proxys de
secours (E2).

Le déploiement de la fonction Edge est automatique :
`.github/workflows/deploy-edge-functions.yml` se déclenche sur `main` dès que
`supabase/functions/**` change. Un correctif de l'extracteur poussé sur une
branche n'est donc **pas** en ligne tant qu'il n'est pas fusionné.

Une fusion ne vaut pas déploiement : ce workflow a déjà échoué deux fois sans
bruit suffisant (jeton refusé du 31 août au 28 septembre 2026 ; CLI Supabase 3
et sa confirmation obligatoire le 13 novembre 2026). Après toute fusion qui
touche `supabase/functions/`, **lire le résultat du workflow**, puis mesurer la
production (`diagnose-link`, canari). Le CLI y est figé (3.1.0) : le monter se
fait exprès, en relisant `supabase functions deploy --help` et en lançant le
workflow à la main. Il se lance aussi depuis une branche (Actions › Run
workflow › choisir la branche) : c'est ainsi qu'un correctif du workflow
lui-même se vérifie avant d'être fusionné.

## Enrichissement par le site du lieu (`enrich-place` + `deepEnrich.js`)

OpenStreetMap connaît bien les monuments, mal les commerces : un café y aura
rarement ses horaires et jamais son ticket moyen. Or c'est justement ce qu'on
veut savoir avant d'y aller. Le site de l'établissement, lui, le dit — mais le
navigateur ne peut pas le lire (CORS), d'où la fonction Edge.

Chaîne : site officiel via le tag OSM `website` → téléchargement de la page →
extraction par le modèle (horaires, fourchette de prix, description en deux
phrases) → **pop-up de confirmation**, jamais d'écriture directe.

Déclenchement **automatique à l'ajout** d'une activité, en arrière-plan, une à
la fois. La pop-up s'ouvre quand il y a quelque chose à proposer.

Points de conception à ne pas défaire :

- **La provenance est affichée** (« D'après cafe-example.at »). Une information
  dont on ignore la source se fait accepter les yeux fermés.
- **Un prix deviné est refusé.** `confiance: "basse"` vide les champs prix et
  description : une fourchette fausse finit dans le budget de quelqu'un.
- **Seuls les trous sont remplis** : ce que l'utilisateur a saisi n'est jamais
  écrasé, même par une source plus récente.
- **Garde-fou SSRF** dans la fonction : la fonction télécharge une URL qu'elle
  n'a pas choisie. Protocoles limités à http/https, adresses privées et noms
  sans point refusés.
- Sans clé Anthropic configurée, la réponse retombe sur OSM avec
  `raison: "modele_non_configure"` — jamais un échec silencieux.

La clé se pose côté Supabase (`Edge Functions → Secrets`), sous
`ANTHROPIC_API_KEY` ou `ANTHROPIC_API_KEY_TB` : les deux noms sont acceptés.
