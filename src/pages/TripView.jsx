import { useState, useEffect, useRef, useCallback, useMemo, lazy, Suspense } from 'react';
import { useTripsContext } from '../context/TripsContext';
import DayDetailModal from '../components/DayDetailModal';
import ActivityCard from '../components/ActivityCard';
import AddActivitySheet from '../components/AddActivitySheet';
import ShareModal from '../components/ShareModal';
import ConfirmDialog from '../components/ConfirmDialog';
import CompareModal from '../components/CompareModal';
import TimelineView from '../components/TimelineView';
import AgendaView from '../components/AgendaView';
import PackingList from '../components/PackingList';
import ExpensesTab from '../components/ExpensesTab';
import TripSearch from '../components/TripSearch';
import ReserveAssign from '../components/ReserveAssign';
import Icone from '../components/Icone';
import { ChevronLeft, ChevronDown, Plus, Ellipsis, Search, NotebookPen, Luggage, Scale, Dices, Sparkles, MapPinCheck, UserPlus, ChartColumn, Settings, Trash2, CalendarDays, Wallet, Lightbulb, Map as MapIcone, ClipboardPaste, X, LayoutGrid, List, GripVertical, MapPin } from 'lucide-react';
import { useWeather } from '../hooks/useWeather';
import { useTripAnchor } from '../hooks/useTripAnchor';
import { useEtatRetenu } from '../hooks/useEtatRetenu';
import { toucher } from '../utils/toucher';
import { piocheGuidee } from '../utils/piocheGuidee';
import PiocheSheet from '../components/PiocheSheet';
import { useSettings } from '../hooks/useSettings';
import { useLocalNews } from '../hooks/useLocalNews';
import TripSettingsSheet from '../components/TripSettingsSheet';
import { completerLeCarnet } from '../utils/fileCarnet';
import { budgetStats, repasEnAttente, destinationUtile, dateLocale, formatPrice, CATEGORIES, detectCountryTheme, haversineKm, premierLien, voyageSansVoyageur, enEuros, regrouperConflits, restaurerConflit, situerParLeServeur } from '../utils/helpers';
import { loinDuVoyage } from '../utils/situer';
import { useCurrencyRates } from '../hooks/useCurrencyRates';
import { lookupPlace, missingFieldsFrom, RAYON_FICHE_KM } from '../utils/enrich';
import { illustrer, resteAIllustrer, aIllustrer, empreinte, fichierDe } from '../utils/illustrer';
import { choisirNiveau, quartierDe, rangerParQuartier, rangementPossible } from '../utils/quartiers';
import { lireCarnet } from '../utils/carnet';
import { analyserVoyage } from '../utils/verifyPlaces';
import { ouvertMaintenant, dejaPlanifiee, manques } from '../utils/reserveView';
import { signauxAjout } from '../utils/propositions';
import { preparerFeries, feriesEnCache, anneesDuVoyage } from '../utils/joursFeries';
import PropositionSheet from '../components/PropositionSheet';
import TripDocuments from '../components/TripDocuments';
import { usePiece } from '../hooks/usePiece';
import { aProposer as carteAProposer, telecharger as telechargerCarte } from '../utils/carteHorsLigne';
import { useLiveLocation, formatDistance } from '../hooks/useLiveLocation';
import { useReorderDrag } from '../hooks/useReorderDrag';
import { enrichirEnProfondeur, aEnrichir, fouillerLesFiches, dejaFouillee } from '../utils/deepEnrich';

// Leaflet (~150 KB) is only fetched when the Carte tab is actually opened.
const MapView = lazy(() => import('../components/MapView'));
// Le bilan ne sert qu'aux voyages terminés, et il embarque Leaflet (sa carte
// du vécu) : importé d'office, il faisait précharger 149 ko de carte, le
// sixième du JavaScript, à chaque ouverture de l'app.
const TripRecap = lazy(() => import('../components/TripRecap'));
// Le contrôle des lieux ne sert qu'à la demande : inutile de l'embarquer
// dans le paquet principal.
const PlaceCheckSheet = lazy(() => import('../components/PlaceCheckSheet'));
// La pop-up d'enrichissement n'apparaît qu'après une recherche réussie :
// inutile de l'embarquer dans le paquet principal.
const EnrichSheet = lazy(() => import('../components/EnrichSheet'));
const ConflitsSheet = lazy(() => import('../components/ConflitsSheet'));

export default function TripView({ tripId, onBack, lienAImporter, onLienConsomme, ongletInitial, onShowAuth }) {
  const {
    getTripById, setActivityStatus, updateActivity, deleteActivity,
    moveToReserve, moveFromReserveToDay, moveDayToDay, moveToNextDay,
    addToReserve, addToDay, reorderActivity, reorderInReserve, moveInReserve,
    setDayStartTime, deleteTrip, duplicateToDay, updateTrip,
    setDayNotes, addPackingItem, togglePackingItem, deletePackingItem,
    setPackingOrder, sweepDayToReserve,
    restoreTrip, setDayActivitiesOrder,
    reorderDay, addToAllDays,
    addExpense, updateExpense, deleteExpense,
    addDailyTemplate, removeDailyTemplate,
    userId,
    fetchTripMembers, removeTripMember,
    conflits, oublierConflits,
  } = useTripsContext();

  const trip = getTripById(tripId);
  const couverture = usePiece(trip?.coverPhoto);

  // Ce qui a changé ailleurs en même temps qu'ici (voir ConflitsSheet). Les
  // conflits qui ne portent que sur des champs techniques ne donnent aucun
  // groupe : ils se règlent seuls, et on les oublie.
  const conflitsBruts = conflits?.[tripId];
  const groupesConflits = useMemo(
    () => (trip && conflitsBruts?.length ? regrouperConflits(trip, conflitsBruts) : []),
    [trip, conflitsBruts]);
  useEffect(() => {
    if (conflitsBruts?.length && !groupesConflits.length) oublierConflits(tripId, conflitsBruts);
  }, [conflitsBruts, groupesConflits, oublierConflits, tripId]);
  const remettreSaVersion = (groupes) => {
    restoreTrip(tripId, v => groupes.reduce(restaurerConflit, v));
    oublierConflits(tripId, groupes.flatMap(g => g.conflits));
  };
  const weather = useWeather(trip);
  // Les recherches de lieu se situent sur la DESTINATION, jamais sur la
  // première activité géolocalisée : un vol au départ ancrerait tout le
  // voyage sur la ville de départ.
  const anchor = useTripAnchor(trip?.destination);

  // Une dépense notée sans taux de change connu (hors ligne dans une devise
  // jamais vue, ou devise que la source ne publie pas) attend le sien : elle
  // se convertit dès qu'il arrive, au taux de ce jour-là. Plutôt ça que
  // 1 € = 1 ¥, qui s'enregistrait pour toujours (audit A-003).
  const { convertToEur } = useCurrencyRates();
  useEffect(() => {
    for (const e of trip?.expenses || []) {
      if (!e.tauxManquant) continue;
      const eur = convertToEur(Math.abs(Number(e.amount) || 0), e.currency);
      if (eur == null) continue;
      const signe = Number(e.amount) < 0 ? -1 : 1;
      updateExpense(tripId, e.id, { eurAmount: signe * Math.round(eur * 100) / 100, tauxManquant: undefined });
    }
  }, [trip?.expenses, convertToEur, updateExpense, tripId]);

  // Repère les fiches douteuses. Purement géométrique : aucune requête, donc
  // ça tourne en continu, même hors ligne. Un lieu à 800 km de la destination
  // est presque toujours une erreur de géocodage — mais on le signale, on ne
  // le corrige pas : c'est la recherche en ligne, à la demande, qui propose.
  const ficheseIncompletes = useMemo(
    () => (trip ? aEnrichir(trip).length : 0),
    [trip]
  );

  const analysePlaces = useMemo(
    () => (trip ? analyserVoyage(trip, anchor) : { ecartes: [], incompletes: [], total: 0 }),
    [trip, anchor]
  );

  // Déplacer une activité devant une autre, dans la même journée.
  const reordonnerJour = useCallback((dayId, id, cibleId) => {
    const jour = tripRef.current?.days.find(d => d.id === dayId);
    if (!jour || id === cibleId) return;
    // `setDayActivitiesOrder` attend les activités elles-mêmes, pas leurs
    // identifiants : lui passer des chaînes remplaçait la journée par une
    // liste de textes — toutes les activités perdues.
    const arr = [...jour.activities];
    const from = arr.findIndex(a => a.id === id);
    if (from < 0) return;
    const [item] = arr.splice(from, 1);
    const to = cibleId ? arr.findIndex(a => a.id === cibleId) : arr.length;
    arr.splice(to < 0 ? arr.length : to, 0, item);
    setDayActivitiesOrder(tripId, dayId, arr);
  }, [tripId, setDayActivitiesOrder]);

  const { settings, setSetting } = useSettings();
  const { news: localNews } = useLocalNews(trip?.destination, !!trip?.destination);
  const [showTripSettings, setShowTripSettings] = useState(false);
  const [swUpdateReady, setSwUpdateReady] = useState(false);
  // Un lien de notification peut demander un onglet précis. Lu au montage
  // seulement : ensuite, c'est la barre du bas qui commande.
  const [tab, setTab] = useState(() => ongletInitial || 'planning');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetDefaultDayId, setSheetDefaultDayId] = useState(null);
  const [editingActivity, setEditingActivity] = useState(null);
  const [showShare, setShowShare] = useState(false);
  const [showDeleteTrip, setShowDeleteTrip] = useState(false);
  const [showRecap, setShowRecap] = useState(false);
  const [detailDay, setDetailDay] = useState(null);
  const [showPlaceCheck, setShowPlaceCheck] = useState(false);
  // Propositions issues de la lecture du site des lieux, en attente d'accord.
  const [enrichProps, setEnrichProps] = useState([]);
  const [fouilleEnCours, setFouilleEnCours] = useState(null);
  const [checkBannerDismissed, setCheckBannerDismissed] = useState(false);
  const [showOptimConfirm, setShowOptimConfirm] = useState(false);
  const [reserveDragOver, setReserveDragOver] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [compareSelectedIds, setCompareSelectedIds] = useState(new Set());
  const [showCompare, setShowCompare] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [viewMode, setViewMode] = useState(() => {
    const stored = localStorage.getItem('provo_viewMode');
    return stored === 'agenda' ? 'agenda' : 'timeline'; // 'list' removed → fallback timeline
  });
  // La vue de la Réserve se retient d'un passage à l'autre : la refaire à
  // chaque aller-retour est un impôt sur l'écran le plus utilisé.
  const [reserveFilter, setReserveFilter] = useEtatRetenu(`${tripId}_filtre`, 'all');
  const [reserveSearch, setReserveSearch] = useState('');
  // La recherche est repliée derrière son 🔍 : sur l'écran qui EST le produit,
  // un champ pleine largeur en permanence coûtait 56 px avant la première idée
  // pour un geste qu'on ne fait pas à chaque visite.
  const [rechercheOuverte, setRechercheOuverte] = useState(false);
  const [reserveSort, setReserveSort] = useEtatRetenu(`${tripId}_tri`, 'default');
  // Sur place, la question est « qu'est-ce qui est ouvert, près de moi ».
  const [ouvertSeul, setOuvertSeul] = useEtatRetenu(`${tripId}_ouvert`, false);
  // Le regroupement par catégorie masque l'ordre manuel : les deux ne peuvent
  // pas cohabiter. On le rend donc débrayable, et c'est en liste à plat que le
  // glisser-déposer prend son sens.
  const [grouper, setGrouper] = useEtatRetenu(`${tripId}_groupe`, true);
  const reorder = useReorderDrag(
    useCallback((id, cibleId) => moveInReserve(tripId, id, cibleId), [moveInReserve, tripId])
  );
  const geoReserve = useLiveLocation();
  // L'hébergement, tel qu'il a été localisé à la saisie. Jamais re-géocodé
  // ici : la Réserve doit se trier hors ligne comme le reste.
  const hotelReserve = Number.isFinite(trip?.accommodationLat) && Number.isFinite(trip?.accommodationLon)
    ? { lat: trip.accommodationLat, lon: trip.accommodationLon } : null;
  // Le repère des distances, commun à la Carte et à la Réserve : l'hôtel, ou
  // n'importe quel lieu du voyage qui a des coordonnées. Sur la Carte il trace
  // les cercles de 1, 2 et 3 km ; dans la Réserve il trie les idées.
  const [depuisId, setDepuisId] = useEtatRetenu(`${tripId}_depuis`, null);
  const lieuxRepere = useMemo(() => {
    const vus = new Set();
    const l = [];
    if (hotelReserve) l.push({ id: 'hotel', title: '🏠 Hébergement', ...hotelReserve });
    const tous = [...(trip?.days || []).flatMap(d => d.activities || []), ...(trip?.reserve || [])];
    for (const a of tous) {
      if (!Number.isFinite(a.lat) || !Number.isFinite(a.lon) || vus.has(a.id)) continue;
      vus.add(a.id);
      l.push({ id: a.id, title: a.title || 'Lieu', lat: a.lat, lon: a.lon });
    }
    return l;
  }, [hotelReserve?.lat, hotelReserve?.lon, trip?.days, trip?.reserve]); // eslint-disable-line react-hooks/exhaustive-deps
  const repere = lieuxRepere.find(l => l.id === depuisId) || null;
  // Les quartiers de la Réserve, comme le sommaire d'un carnet (« San Marco »,
  // « Cannaregio »…). Ils viennent de la carte ouverte quand la fiche est
  // située, ou du carnet collé ; le niveau qui découpe le voyage se choisit
  // sur le voyage entier (`quartiers.js`). Le rangement n'est proposé qu'à
  // partir de deux quartiers : un seul groupe n'apprendrait rien.
  const contexteQuartier = useMemo(() => choisirNiveau(trip?.reserve || []), [trip?.reserve]);
  const parQuartierPossible = useMemo(
    () => rangementPossible(trip?.reserve || [], contexteQuartier), [trip?.reserve, contexteQuartier]);
  // Un tri retenu dont la référence a disparu (hôtel retiré, position
  // éteinte, lieu supprimé) retombe sur l'ordre d'ajout au lieu d'un menu
  // sans option choisie.
  const tri = (reserveSort === 'hotel' && !hotelReserve) || (reserveSort === 'proche' && !geoReserve.position)
    || (reserveSort === 'depuis' && !repere) || (reserveSort === 'quartier' && !parQuartierPossible)
    ? 'default' : reserveSort;
  const parQuartier = tri === 'quartier';
  const choisirTri = (v) => {
    // Choisir « depuis un lieu » sans repère : on part de l'hôtel s'il existe,
    // sinon du premier lieu situé. Le sélecteur juste dessous permet d'en
    // changer.
    if (v === 'depuis' && !repere && lieuxRepere.length) setDepuisId(lieuxRepere[0].id);
    setReserveSort(v);
  };
  const [undoVisible, setUndoVisible] = useState(false);
  const [undoMsg, setUndoMsg] = useState('');
  const [undoDone, setUndoDone] = useState(false);
  // Un message sans action à annuler (« demande le réseau »…), avec au besoin
  // un geste à proposer (« Voir »).
  const [undoInfo, setUndoInfo] = useState(false);
  const [infoAction, setInfoAction] = useState(null);
  const [showSearch, setShowSearch] = useState(false);
  const [tripMenuOpen, setTripMenuOpen] = useState(false);
  // Ce que l'app a remarqué en posant une activité : dit après coup, jamais
  // avant — elle ne bloque pas le geste.
  const [proposition, setProposition] = useState(null);
  // Le calendrier des jours fériés du pays visité, préchargé pendant qu'on a du
  // réseau : sur place, c'est justement là qu'on n'en a pas.
  const [feriesReseau, setFeriesReseau] = useState(null);
  // Le lien qu'on est en train d'ajouter : collé depuis le presse-papier, ou
  // reçu du menu Partager. Un lien reçu ouvre la feuille par déduction — pas
  // par un effet qui pousserait un état déjà contenu dans les props.
  const [lienColle, setLienColle] = useState(null);
  const [pioche, setPioche] = useState(null);
  const lienEnCours = lienColle || lienAImporter || null;

  // Préchargé tant qu'on a du réseau : sur place, c'est justement là qu'on n'en
  // a pas. Ce hook doit rester AVANT le retour anticipé sur `!trip`, sinon son
  // rang change d'un rendu à l'autre.
  useEffect(() => {
    const pays = anchor?.pays;
    if (!pays || !trip) return undefined;
    let annule = false;
    preparerFeries(pays, trip).then(f => {
      if (!annule && Object.keys(f).length) setFeriesReseau(f);
    });
    return () => { annule = true; };
  }, [anchor?.pays, trip?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ce qui est déjà en cache s'applique sans attendre le réseau — et reste vrai
  // hors ligne. L'état ne porte que ce que la requête a ajouté.
  const feries = useMemo(
    () => ({ ...feriesEnCache(anchor?.pays, anneesDuVoyage(trip)), ...(feriesReseau || {}) }),
    [anchor?.pays, trip?.id, feriesReseau]); // eslint-disable-line react-hooks/exhaustive-deps
  const [tripMembers, setTripMembers] = useState([]);
  const [slideClass, setSlideClass] = useState('');
  const undoRef = useRef(null);
  const undoTimerRef = useRef(null);
  const tabContentRef = useRef(null);
  const tabsRef = useRef(null);
  const tabSwipeRef = useRef({ startX: null, startY: null, startTime: null });
  const tripRef = useRef(trip);
  const tripMenuRef = useRef(null);
  useEffect(() => { tripRef.current = trip; }, [trip]);
  useEffect(() => { localStorage.setItem('provo_viewMode', viewMode); }, [viewMode]);

  // Service worker update notification
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const handler = (e) => {
      if (e.data?.type === 'SW_UPDATED') setSwUpdateReady(true);
    };
    navigator.serviceWorker.addEventListener('message', handler);
    return () => navigator.serviceWorker.removeEventListener('message', handler);
  }, []);

  useEffect(() => {
    if (!tripMenuOpen) return;
    const handle = (e) => { if (tripMenuRef.current && !tripMenuRef.current.contains(e.target)) setTripMenuOpen(false); };
    document.addEventListener('mousedown', handle);
    document.addEventListener('touchstart', handle, { passive: true });
    return () => { document.removeEventListener('mousedown', handle); document.removeEventListener('touchstart', handle); };
  }, [tripMenuOpen]);

  // Auto-scroll active tab into view
  useEffect(() => {
    const el = tabsRef.current;
    if (!el) return;
    const active = el.querySelector('.tab-btn--active');
    if (active) active.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  }, [tab]);

  // Fetch trip members when settings sheet opens
  useEffect(() => {
    if (!showTripSettings || !userId) return;
    fetchTripMembers(tripId).then(members => setTripMembers(members || []));
  }, [showTripSettings, tripId, userId, fetchTripMembers]);

  // ─── Annuler la dernière action ───────────────────────────────────────────
  // Toute action qui supprime ou réorganise prend d'abord un instantané complet
  // du voyage. `restoreTrip` le repose tel quel : une seule mécanique couvre
  // suppressions, déplacements, balayages et réorganisations.
  // Stable (useCallback) : le hook de glisser-déposer la garde en dépendance et
  // ne doit pas réinstaller ses écouteurs à chaque rendu.
  const pushUndo = useCallback((snapshot, msg = 'Action annulée') => {
    undoRef.current = snapshot;
    setUndoMsg(msg);
    setUndoDone(false);
    setUndoInfo(false);
    setUndoVisible(true);
    clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => { setUndoVisible(false); undoRef.current = null; }, 6000);
  }, []);

  // Enrobe n'importe quelle action pour la rendre annulable.
  // `tripRef` plutôt que `trip` : utilisable avant le retour anticipé et jamais
  // périmé dans un gestionnaire d'événement.
  // L'instantané pris pour l'annulation est exactement « l'état d'avant » : on
  // le passe en dernier argument plutôt que de laisser chaque action relire la
  // ref. Les callbacks qui n'en ont pas besoin l'ignorent.
  const withUndo = useCallback((msg, fn) => (...args) => {
    const snapshot = tripRef.current;
    if (snapshot) pushUndo(snapshot, msg);
    return fn(...args, snapshot);
  }, [pushUndo]);

  const handleUndo = () => {
    if (undoRef.current) restoreTrip(tripId, undoRef.current);
    undoRef.current = null;
    // On confirme brièvement au lieu de faire disparaître la barre : sans retour,
    // on ne sait pas si l'annulation a bien eu lieu.
    setUndoDone(true);
    setUndoMsg('Action annulée');
    clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => setUndoVisible(false), 1800);
  };

  const informer = (msg, action = null) => {
    undoRef.current = null;
    setUndoMsg(msg);
    setUndoDone(true);
    setUndoInfo(true);
    setInfoAction(action);
    setUndoVisible(true);
    clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => setUndoVisible(false), action ? 9000 : 3500);
  };

  // ── Complétion automatique ─────────────────────────────────────────────────
  // Le principe produit dit que l'app complète elle-même ; elle ne le faisait
  // qu'à l'ajout d'une fiche, ou sur le bouton « Compléter les fiches (12) »
  // du menu. Une fiche ajoutée hors ligne, ou dont les horaires ont changé,
  // restait donc incomplète tant qu'on n'y pensait pas.
  // Elle tourne maintenant EN SILENCE à l'ouverture du voyage et au retour du
  // réseau, et ce qu'elle trouve se PROPOSE (règle D1) : une ligne dans la
  // barre de messages, « Voir », puis la feuille où chaque proposition
  // s'accepte ou se refuse. Rien ne s'écrit sans un geste, et aucune feuille
  // ne s'ouvre d'office sous les doigts.
  const [propsAuto, setPropsAuto] = useState(null);
  const fouilleAutoRef = useRef({ enCours: false, derniere: 0 });
  const voirPropsAuto = (propositions) => {
    setEnrichProps(propositions);
    setPropsAuto(null);
    setUndoVisible(false);
  };
  /**
   * Ce que les sources libres savent du lieu, écrit sans rien demander :
   * adresse, horaires, point, quartier — puis sa photo et deux phrases de
   * présentation quand la carte ouverte le relie à Wikidata (les monuments,
   * presque toujours ; les restaurants, presque jamais : `diag-carnet.mjs`).
   * Rend la fiche telle qu'elle est après. `relance` : redemander au serveur un
   * nom qu'il vient de ne pas situer (second essai d'un carnet).
   */
  const completerDepuisLaCarte = async (activity, activityId, location, { relance = false } = {}) => {
    const complete = activity.address && activity.openingHours && activity.lat;
    const aVoir = resteAIllustrer(activity);
    let aJour = activity;
    if (!complete || aVoir) {
      // Une fiche qui a son point se complète autour D'ELLE, pas autour du
      // voyage : un restaurant de Rome gardé dans un voyage à Biarritz était
      // cherché « à Biarritz », et restait sans adresse ni horaires alors que
      // la carte ouverte le connaît, là où il est (11 novembre 2026).
      const situee = Number.isFinite(activity.lat) && Number.isFinite(activity.lon);
      const suivi = { repondu: false };
      let found = situee
        ? await lookupPlace(activity.title, '', { lat: activity.lat, lon: activity.lon },
          { rayonKm: RAYON_FICHE_KM, nomEntier: true, suivi })
        : await lookupPlace(activity.title, trip?.destination || '', { lat: anchor?.lat, lon: anchor?.lon });
      // La carte ouverte ne situe pas ce nom (dit dans une autre langue, ou
      // lieu qu'elle ne connaît pas) : le serveur demande son point à Google
      // Maps. Écrit sans rien demander, donc seulement s'il tombe DANS le
      // voyage — un point lointain, c'est à la personne de le confirmer, et
      // l'écran d'ajout le lui montre.
      if (!found?.lat && !situee && anchor) {
        const s = await situerParLeServeur(activity.title, trip?.destination || '', { memoire: !relance });
        // … et jamais un lieu qui ne fait que ressembler (`ressemble`).
        if (s && !s.ressemble && loinDuVoyage(s, anchor) == null) found = { ...s, ...(found || {}), lat: s.lat, lon: s.lon };
      }
      const patch = missingFieldsFrom(activity, found) || {};
      // La photo et la présentation ne se cherchent que pour une fiche déjà
      // située : le lieu retenu porte alors son nom ENTIER, à deux pas d'elle.
      // Une fiche située à l'instant passera au prochain tour.
      if (aVoir) {
        const lien = found?.wikidata || found?.wikipedia;
        const ill = (lien || fichierDe(activity.photoUrl))
          ? await illustrer({ wikidata: found?.wikidata, wikipedia: found?.wikipedia, photoUrl: activity.photoUrl || '' })
          : null;
        if (ill?.photoUrl && !activity.photoUrl) {
          Object.assign(patch, { photoUrl: ill.photoUrl, photoCredit: ill.photoCredit || '' },
            ill.photoPage ? { photoPage: ill.photoPage } : {});
        } else if (ill?.photoCredit && activity.photoUrl && !activity.photoCredit) {
          Object.assign(patch, { photoCredit: ill.photoCredit }, ill.photoPage ? { photoPage: ill.photoPage } : {});
        }
        if (ill?.description && !(activity.description || '').trim()) patch.description = ill.description;
        // Cherché : on s'en souvient, pour ne pas redemander demain. Si aucun
        // service n'a répondu (hors ligne, portail d'hôtel), on n'a rien
        // cherché du tout — la fiche repassera.
        if (suivi.repondu) {
          Object.assign(patch, {
            illustreSig: empreinte({ ...activity, ...patch }),
            illustreAt: new Date().toISOString(),
            // La carte ouverte ne connaît pas ce lieu : on y reviendra.
            illustreVide: !found,
          });
        }
      }
      if (Object.keys(patch).length) {
        updateActivity(tripId, location, activityId, patch);
        aJour = { ...activity, ...patch };
      }
    }
    return aJour;
  };

  /**
   * Situer la fiche, puis — si elle vient de l'être — chercher sa photo et sa
   * présentation autour de son point, tout de suite plutôt qu'au prochain
   * passage de la fouille silencieuse.
   */
  const situerPuisIllustrer = async (activity, activityId, location, options) => {
    let aJour = await completerDepuisLaCarte(activity, activityId, location, options);
    const situee = (a) => Number.isFinite(a.lat) && Number.isFinite(a.lon);
    if (!situee(activity) && situee(aJour) && resteAIllustrer(aJour)) {
      aJour = await completerDepuisLaCarte(aJour, activityId, location);
    }
    return aJour;
  };

  // Un carnet collé ajoute des dizaines de fiches d'un coup. Elles se
  // complètent l'une après l'autre — la carte ouverte demande une seconde
  // entre deux recherches — et sans proposer d'aller lire leurs sites : le
  // carnet a déjà dit horaires et prix, la fouille silencieuse fera le reste.
  const fileDuCarnet = useRef(Promise.resolve());
  const ajouterLeCarnet = (lieux) => {
    const avant = tripRef.current;
    const ajouts = lieux.map(a => ({ a, id: addToReserve(tripId, a) }));
    const n = ajouts.length;
    // Trente fiches d'un geste se retirent d'un geste.
    if (avant) pushUndo(avant, `📦 ${n} lieu${n > 1 ? 'x' : ''} mis en réserve`);
    navigateTab('reserve');
    // Un temps pour annuler — et pour que `tripRef` voie les nouvelles fiches —
    // avant la première recherche.
    fileDuCarnet.current = fileDuCarnet.current.then(() => new Promise(r => setTimeout(r, 1500)));
    // Annulé entre-temps : rien à compléter. Hors ligne : la fouille
    // silencieuse s'en chargera au retour du réseau.
    const ficheDe = (id) => (navigator.onLine && tripRef.current?.reserve?.find(r => r.id === id)) || null;
    fileDuCarnet.current = fileDuCarnet.current.then(() => completerLeCarnet(ajouts, ficheDe,
      (fiche, id, relance) => situerPuisIllustrer(fiche, id, { type: 'reserve' }, { relance }))).catch(() => {});
  };

  const fouillerEnSilence = async () => {
    const f = fouilleAutoRef.current;
    if (f.enCours || propsAuto?.length) return;
    if (!navigator.onLine || navigator.connection?.saveData) return;
    // Une fois par demi-heure au plus : le retour du réseau peut se répéter
    // dix fois dans le métro.
    if (Date.now() - f.derniere < 30 * 60 * 1000) return;
    const liste = aEnrichir(tripRef.current);
    // Les fiches d'avant : photo, présentation et quartier viennent des sources
    // libres et s'écrivent sans rien demander. Douze par passage — la carte
    // ouverte demande une seconde entre deux recherches.
    const sansImage = aIllustrer(tripRef.current).slice(0, 12);
    if (!liste.length && !sansImage.length) return;
    f.enCours = true;
    f.derniere = Date.now();
    try {
      for (const { activite, emplacement } of sansImage) {
        if (!navigator.onLine) break;
        await completerDepuisLaCarte(activite, activite.id, emplacement);
      }
      if (!liste.length) return;
      const { propositions, marques } = await fouillerLesFiches(liste, {});
      marques.forEach(m => updateActivity(tripId, m.emplacement, m.id, m.patch));
      if (propositions.length) {
        setPropsAuto(propositions);
        const n = propositions.length;
        informer(`✨ ${n} fiche${n > 1 ? 's' : ''} complétée${n > 1 ? 's' : ''} en ligne`,
          { label: 'Voir', onClick: () => voirPropsAuto(propositions) });
      }
    } catch { /* hors ligne en cours de route : on réessaiera */ } finally {
      f.enCours = false;
    }
  };
  const fouillerEnSilenceRef = useRef(null);
  useEffect(() => { fouillerEnSilenceRef.current = fouillerEnSilence; });
  useEffect(() => {
    if (!trip?.id) return undefined;
    const lancer = () => fouillerEnSilenceRef.current?.();
    const minuteur = setTimeout(lancer, 10000);
    window.addEventListener('online', lancer);
    return () => { clearTimeout(minuteur); window.removeEventListener('online', lancer); };
  }, [trip?.id]);

  const dismissUndo = () => {
    clearTimeout(undoTimerRef.current);
    setUndoVisible(false);
    undoRef.current = null;
  };

  const handleRemoveMember = async (memberUserId) => {
    const retire = await removeTripMember(tripId, memberUserId);
    // Rien retiré : surtout ne pas délier le voyageur de son compte, il est
    // toujours du voyage. La croix n'est offerte qu'au propriétaire, donc on
    // n'arrive ici qu'en cas de refus inattendu.
    if (retire?.error) return;
    const travelers = trip.tripTravelers || [];
    if (travelers.some(t => t.profileId === memberUserId)) {
      updateTrip(tripId, {
        tripTravelers: travelers.map(t =>
          t.profileId === memberUserId ? { ...t, profileId: null } : t
        ),
      });
    }
    fetchTripMembers(tripId).then(members => setTripMembers(members || []));
  };

  // Auto-scroll during HTML5 (mouse / touch-PC) drag near the edges — vertically
  // for Liste/Agenda and horizontally for the Timeline (days laid out left→right).
  useEffect(() => {
    let animFrame;
    let dy = 0, dx = 0;
    let tlWrap = null;
    const EDGE = 90, MAX = 14;
    const HEDGE = 96, HMAX = 24;
    const onDragStart = () => { document.body.classList.add('dnd-active'); };
    const onDragOver = (e) => {
      const y = e.clientY, x = e.clientX, h = window.innerHeight;
      if (y < EDGE) dy = -Math.round(MAX * Math.pow(1 - y / EDGE, 1.5));
      else if (y > h - EDGE) dy = Math.round(MAX * Math.pow(1 - (h - y) / EDGE, 1.5));
      else dy = 0;
      tlWrap = tlWrap || document.querySelector('.timeline-view-wrap');
      if (tlWrap) {
        const r = tlWrap.getBoundingClientRect();
        if (x < r.left + HEDGE) dx = -Math.round(HMAX * Math.min(1, (r.left + HEDGE - x) / HEDGE));
        else if (x > r.right - HEDGE) dx = Math.round(HMAX * Math.min(1, (x - (r.right - HEDGE)) / HEDGE));
        else dx = 0;
      } else dx = 0;
    };
    const stop = () => { dy = 0; dx = 0; tlWrap = null; document.body.classList.remove('dnd-active'); };
    const tick = () => {
      if (dy !== 0 && tabContentRef.current) tabContentRef.current.scrollTop += dy;
      if (dx !== 0 && tlWrap) tlWrap.scrollLeft += dx;
      animFrame = requestAnimationFrame(tick);
    };
    animFrame = requestAnimationFrame(tick);
    window.addEventListener('dragstart', onDragStart);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragend', stop);
    window.addEventListener('drop', stop);
    return () => {
      cancelAnimationFrame(animFrame);
      window.removeEventListener('dragstart', onDragStart);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragend', stop);
      window.removeEventListener('drop', stop);
    };
  }, []);

  // Auto-open compare panel when 2+ activities are selected.
  // These hooks must stay ABOVE the `!trip` early return — a hook below it
  // changes the hook count when a trip is deleted mid-view and crashes the app.
  useEffect(() => {
    if (compareSelectedIds.size >= 2) setShowCompare(true);
  }, [compareSelectedIds.size]);

  const [completionEnCours, setCompletionEnCours] = useState(() => new Set());

  // La carte du voyage, gardée pour le jour où il n'y aura pas de réseau.
  //
  // Sans interface : ni bouton, ni bandeau, ni pop-up. Ouvrir l'onglet Carte
  // télécharge déjà des tuiles ; on continue simplement autour des lieux du
  // voyage, une fois, à débit modeste. Une boîte de dialogue à l'arrivée sur
  // la carte serait exactement le clic réflexe que le playbook interdit (D3),
  // et elle demanderait une décision que l'utilisateur n'a pas de quoi
  // prendre — il ne sait pas ce que pèsent des tuiles.
  useEffect(() => {
    if (tab !== 'map' || !trip) return undefined;
    const ctrl = new AbortController();
    (async () => {
      const offre = await carteAProposer(trip);
      if (!offre || ctrl.signal.aborted) return;
      const obtenues = await telechargerCarte(offre.urls, { arret: ctrl.signal });
      if (ctrl.signal.aborted) return;
      // Rien n'a pu être rangé : on ne marque pas le voyage comme fait, sinon
      // la carte resterait vide pour toujours sans jamais réessayer.
      updateTrip(tripId, {
        carteHorsLigne: obtenues > 0
          ? { le: new Date().toISOString(), tuiles: obtenues }
          : { echec: new Date().toISOString() },
      });
    })();
    return () => ctrl.abort();
  }, [tab, trip?.id, trip?.carteHorsLigne]); // eslint-disable-line react-hooks/exhaustive-deps

  // Le moteur de lecture des tickets, gardé avant d'en avoir besoin. Même
  // règle que la carte ci-dessus, et comme elle sans aucune interface : huit
  // secondes après l'ouverture du voyage, quand l'écran a fini de se dessiner.
  // Au premier ticket photographié hors ligne, il est là (audit A-040).
  useEffect(() => {
    if (!trip?.id) return undefined;
    let annule = false;
    const minuteur = setTimeout(() => {
      import('../utils/ocrTicket')
        .then(({ prechargerMoteur }) => { if (!annule) return prechargerMoteur(tripRef.current); })
        .catch(() => {});
    }, 8000);
    return () => { annule = true; clearTimeout(minuteur); };
  }, [trip?.id]);

  if (!trip) return (
    <div className="trip-view">
      <div className="header">
        <button className="header__back" onClick={onBack} aria-label="Retour au tableau de bord">←</button>
        <div className="header__title"><h1>Voyage introuvable</h1></div>
      </div>
      <div className="tab-content" style={{ textAlign: 'center', paddingTop: 40, color: 'var(--text-muted)' }}>
        Ce voyage n'existe plus.
        <br /><button className="btn btn--primary" style={{ marginTop: 16 }} onClick={onBack}>Retour</button>
      </div>
    </div>
  );

  const isPast = (() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const [y, m, d] = trip.endDate.split('-').map(Number);
    return new Date(y, m - 1, d) < today;
  })();

  // La journée en cours, quand on est effectivement en voyage. Elle ne sert
  // plus à afficher un onglet — le planning place déjà le jour J au centre —
  // mais à savoir où poser ce qu'on pioche, et quoi proposer maintenant.
  const todayDay = (() => {
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const start = new Date(trip.startDate + 'T00:00:00');
    const end = new Date(trip.endDate + 'T00:00:00');
    if (isPast || start > now || now > end) return null;
    const todayStr = dateLocale(now);
    return trip.days.find(d => d.date === todayStr) || null;
  })();

  // « Que faire maintenant ? » : du menu ⋯, et de la carte du jour quand il
  // reste du temps libre (TimelineView). Une seule fonction pour les deux.
  const piocherMaintenant = () => {
    if (!todayDay) return;
    setPioche(piocheGuidee(trip, todayDay, {
      position: geoReserve.position,
      meteoCode: weather?.byDate?.[todayDay.date]?.code,
    }));
  };

  // Compte à rebours avant le départ, et brief de la veille pour la journée
  // de demain (activités, heure de départ, pluie éventuelle).
  const { daysUntil, tomorrow } = (() => {
    const maintenant = new Date();
    const now = new Date(maintenant); now.setHours(0, 0, 0, 0);
    const start = new Date(trip.startDate + 'T00:00:00');
    const diff = Math.round((start - now) / 86400000);
    const nextDay = new Date(now); nextDay.setDate(nextDay.getDate() + 1);
    const nextStr = dateLocale(nextDay);
    const day = isPast ? null : trip.days.find(d => d.date === nextStr) || null;
    // Le brief de demain occupait le haut du Planning TOUTE la journée : au
    // jour 1 à 11 h, le premier bloc de l'écran qui doit répondre « qu'est-ce
    // que je fais maintenant ? » parlait du lendemain. Il revient le soir (le
    // rappel « c'est demain » part à 18 h), ou toute la veille du départ,
    // quand aujourd'hui n'est pas encore un jour du voyage.
    const veille = !todayDay || maintenant.getHours() >= 17;
    return { daysUntil: isPast ? -1 : diff, tomorrow: veille ? day : null };
  })();

  // ─── Itinéraire optimisé ──────────────────────────────────────────────────
  // On ne réorganise JAMAIS tout seul : on calcule un ordre plus court (plus
  // proche voisin, en gardant les activités à heure fixe à leur place) et on
  // le propose. L'utilisateur accepte ou ignore.
  const routeGain = (() => {
    if (!detailDay) return null;
    const day = trip.days.find(d => d.id === detailDay.id);
    if (!day) return null;
    const movable = day.activities.filter(a => a.status !== 'nogo' && a.lat && a.lon && !a.fixedStart);
    if (movable.length < 3) return null;

    const dist = (a, b) => haversineKm(a.lat, a.lon, b.lat, b.lon);
    const total = (list) => list.reduce((s, a, i) => i === 0 ? 0 : s + dist(list[i - 1], a), 0);

    // Plus proche voisin depuis le premier lieu (on garde le point de départ).
    const remaining = movable.slice(1);
    const ordered = [movable[0]];
    while (remaining.length) {
      const last = ordered[ordered.length - 1];
      let best = 0;
      for (let i = 1; i < remaining.length; i++) {
        if (dist(last, remaining[i]) < dist(last, remaining[best])) best = i;
      }
      ordered.push(remaining.splice(best, 1)[0]);
    }

    const before = total(movable);
    const after = total(ordered);
    if (before - after < 0.5) return null; // gain négligeable : on ne propose rien

    // On réinjecte l'ordre optimisé aux emplacements des activités déplaçables,
    // les autres (heure fixe, annulées, sans coordonnées) ne bougent pas.
    const movableIds = new Set(movable.map(a => a.id));
    let k = 0;
    const newOrder = day.activities.map(a => movableIds.has(a.id) ? ordered[k++] : a);
    return { dayId: day.id, saved: before - after, newOrder };
  })();

  const allActivities = [...trip.days.flatMap(d => d.activities), ...trip.reserve];
  const stats = budgetStats(allActivities);

  const initBudget = parseFloat(trip.initialBudget) || 0;
  const showBudget = initBudget > 0 || stats.total > 0;

  // ─── Tab order + swipe navigation ───────────────────────
  // L'onglet « Aujourd'hui » a été retiré : le planning place déjà le jour J
  // au centre, et tout ce qu'on y faisait s'y fait directement.
  const orderedTabs = ['planning', 'reserve', 'depenses', 'map', 'notes', 'valise'];

  const navigateTab = (newTab) => {
    if (newTab === tab) return;
    const fromIdx = orderedTabs.indexOf(tab);
    const toIdx = orderedTabs.indexOf(newTab);
    const dir = toIdx > fromIdx ? 1 : -1;
    setSlideClass(dir > 0 ? 'tab-slide-right' : 'tab-slide-left');
    setTab(newTab);
    setTimeout(() => setSlideClass(''), 250);
  };

  const onTabTouchStart = (e) => {
    if (
      e.target.closest('.activity-card-swipe') ||
      // Une dépense se supprime en la faisant glisser vers la gauche. Ce
      // geste-là n'était pas exclu : parti du bord droit — c'est-à-dire
      // exactement là où le pouce le commence — il supprimait la dépense ET
      // faisait basculer sur l'onglet suivant. Mesuré : « Dépenses » → « Carte »
      // sur un simple glissement.
      e.target.closest('.expense-item-swipe') ||
      e.target.closest('.day-section__header') ||
      e.target.closest('.leaflet-container') ||
      e.target.closest('input') ||
      e.target.closest('select') ||
      e.target.closest('textarea')
    ) return;
    const t = e.touches[0];
    // Edge-only detection (iOS-style): only trigger from within 60px of screen edges
    if (t.clientX > 60 && t.clientX < window.innerWidth - 60) return;
    tabSwipeRef.current = { startX: t.clientX, startY: t.clientY, startTime: Date.now() };
  };

  const onTabTouchEnd = (e) => {
    const s = tabSwipeRef.current;
    if (s.startX === null) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - s.startX;
    const dy = Math.abs(t.clientY - s.startY);
    const dt = Date.now() - s.startTime;
    tabSwipeRef.current = { startX: null, startY: null, startTime: null };
    if (Math.abs(dx) < 55 || dy > Math.abs(dx) * 0.65 || dt > 500) return;
    const idx = orderedTabs.indexOf(tab);
    if (dx < 0 && idx < orderedTabs.length - 1) navigateTab(orderedTabs[idx + 1]);
    else if (dx > 0 && idx > 0) navigateTab(orderedTabs[idx - 1]);
  };

  // ─── Day swipe navigation ─────────────────────────────
  // ─── Compare helpers ──────────────────────────────────
  const toggleCompare = (id) => {
    setCompareSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const compareActivities = allActivities.filter(a => compareSelectedIds.has(a.id));

  const VIEW_MODES = [
    { id: 'timeline', label: 'Frise' },
    { id: 'agenda',   label: 'Grille' },
  ];

  // ─── Handlers ────────────────────────────────────────
  const handleStatusChange = (dayId, activityId, status) => {
    // Marquer « fait » se re-bascule d'un tap ; annuler une activité, non.
    if (status === 'nogo') pushUndo(trip, 'Activité annulée');
    setActivityStatus(tripId, { type: 'day', dayId }, activityId, status);
  };

  const handleDeleteFromDay = (dayId, activityId) => {
    pushUndo(trip, 'Activité supprimée');
    deleteActivity(tripId, { type: 'day', dayId }, activityId);
  };

  const handleDeleteFromReserve = (activityId) => {
    pushUndo(trip, 'Activité supprimée');
    deleteActivity(tripId, { type: 'reserve' }, activityId);
  };

  // Actions annulables : chaque déplacement ou balayage est réversible d'un tap.
  const undoableMoveToReserve = withUndo('Activité renvoyée en réserve',
    (dayId, actId) => moveToReserve(tripId, dayId, actId));
  const undoableMoveToNextDay = withUndo('Activité reportée au lendemain',
    (dayId, actId) => moveToNextDay(tripId, dayId, actId));
  const undoableMoveDayToDay = withUndo('Activité déplacée',
    (srcDayId, tgtDayId, actId) => moveDayToDay(tripId, srcDayId, tgtDayId, actId));
  // Lire le presse-papier demande un geste explicite de l'utilisateur : Safari
  // affiche sa propre confirmation, et c'est très bien — personne ne veut
  // qu'une page lise ce qu'il a copié sans le savoir.
  // Le prénom derrière un identifiant de compte. Les voyageurs liés à un
  // compte le portent dans `profileId` ; sinon on ne sait pas, et on se tait.
  const auteurDe = (uid) => {
    const v = (trip?.tripTravelers || []).find(t => t.profileId === uid);
    return v ? `${v.emoji || '👤'} ${v.name}` : null;
  };

  const collerUnLien = async () => {
    let texte = '';
    // Refus de l'utilisateur, ou API absente : on ouvre quand même la feuille.
    try { texte = await navigator.clipboard.readText(); } catch { /* rien à coller */ }
    // Un carnet entier passe tel quel : la feuille propose ses lieux.
    const lien = texte.includes('\n') && lireCarnet(texte) ? texte : premierLien(texte);
    // Rien d'exploitable : on ouvre quand même la feuille, prête à recevoir.
    setLienColle(lien || null);
    setSheetDefaultDayId(null);
    setSheetOpen(true);
  };

  // Glisser une activité d'un jour vers un autre. `moveDayToDay` l'ajoute à la
  // fin ; si le doigt visait une fiche précise, on la replace devant elle —
  // sinon déposer en haut d'une journée la ferait atterrir en bas.
  const deplacerEntreJours = withUndo('Activité déplacée',
    (jourSource, jourCible, actId, cibleId, avant) => {
      moveDayToDay(tripId, jourSource, jourCible, actId);
      if (!cibleId) return;
      // L'état d'AVANT suffit : la journée d'accueil n'y contient pas encore
      // l'activité, on la range donc simplement à la place visée. Écrire
      // l'ordre complet remplace l'ajout en fin de liste.
      const dest = (avant?.days || []).find(d => d.id === jourCible);
      const act = (avant?.days || []).find(d => d.id === jourSource)
        ?.activities.find(a => a.id === actId);
      if (!dest || !act) return;
      const arr = dest.activities.filter(a => a.id !== actId);
      const to = arr.findIndex(a => a.id === cibleId);
      arr.splice(to < 0 ? arr.length : to, 0, act);
      setDayActivitiesOrder(tripId, jourCible, arr);
    });

  const undoableAssignFromReserve = withUndo('Idée placée dans la journée',
    (dayId, actId, avant) => {
      // Les signaux se lisent sur l'état d'AVANT : après le déplacement, l'idée
      // a quitté la réserve et la journée n'est plus la même. On les affiche
      // une fois l'idée posée — l'app signale, elle n'empêche pas.
      const idee = (avant?.reserve || []).find(a => a.id === actId);
      const jour = (avant?.days || []).find(d => d.id === dayId);
      moveFromReserveToDay(tripId, dayId, actId);
      toucher('valide');
      if (!idee || !jour) return;
      const signaux = signauxAjout(idee, jour, { feries });
      if (!signaux.length) return;
      const idx = avant.days.findIndex(d => d.id === dayId);
      setProposition({ titre: idee.title, jour: `Jour ${idx + 1}`, signaux });
    });
  const undoableSweep = withUndo('Journée renvoyée en réserve',
    (dayId) => sweepDayToReserve(tripId, dayId));
  const undoableReorderDay = withUndo('Jour déplacé',
    (dayId, dir) => reorderDay(tripId, dayId, dir));
  const undoableDeleteExpense = withUndo('Dépense supprimée',
    (expId) => deleteExpense(tripId, expId));
  const undoableDeleteTraveler = withUndo('Voyageur supprimé',
    // Même règle qu'ailleurs, au même endroit : sa part ne doit plus être
    // comptée dans les dépenses une fois qu'il n'est plus du voyage.
    (id) => updateTrip(tripId, voyageSansVoyageur(trip, id)));

  const handleEditSave = (updates) => {
    if (!editingActivity) return;
    updateActivity(tripId, editingActivity.location, editingActivity.activity.id, updates);
    setEditingActivity(null);
  };

  // L'agent ne travaillait qu'à l'ajout. Or une information se périme : un
  // restaurant change ses horaires, un musée ses tarifs. On repasse donc sur
  // l'existant — à la demande, et jamais sans montrer ce qu'on a trouvé.
  // Compléter les fiches et vérifier les lieux interrogent des services en
  // ligne. Lancés hors ligne, ils affichaient une progression normale
  // (« Vérification de… 2/8 ») pendant que chaque recherche échouait. La
  // raison, d'une phrase, dans la barre de messages qui existe déjà (A8).
  const demandeLeReseau = (quoi) => {
    if (navigator.onLine) return false;
    informer(`📡 ${quoi} demande le réseau : réessaie une fois connecté.`);
    return true;
  };

  const ouvrirControleLieux = () => {
    if (demandeLeReseau('Vérifier les lieux')) return;
    setShowPlaceCheck(true);
  };

  const fouiller = async () => {
    // Déjà trouvées en silence : les montrer, pas les rechercher.
    if (propsAuto?.length) { voirPropsAuto(propsAuto); return; }
    if (demandeLeReseau('Compléter les fiches')) return;
    const liste = aEnrichir(tripRef.current);
    if (!liste.length) return;
    // Une recherche à la main compte : l'automatique ne la refait pas derrière.
    fouilleAutoRef.current.derniere = Date.now();
    const ctrl = new AbortController();
    setFouilleEnCours({ fait: 0, total: liste.length, titre: null, ctrl });
    const { propositions, marques } = await fouillerLesFiches(liste, {
      arret: ctrl.signal,
      onProgres: (p) => setFouilleEnCours(e => (e ? { ...e, ...p } : e)),
    });
    marques.forEach(m => updateActivity(tripId, m.emplacement, m.id, m.patch));
    setFouilleEnCours(null);
    if (propositions.length) setEnrichProps(propositions);
  };

  // « 2 infos à compléter » ne disait que le problème. Le même élément lance
  // maintenant la recherche pour cette fiche-là : c'est un bouton, pas un
  // constat. Le principe produit dit que l'app complète elle-même — afficher
  // un décompte sans l'offrir, c'était le contraire.
  const completerUneFiche = async (activite) => {
    if (completionEnCours.has(activite.id)) return;
    setCompletionEnCours(s => new Set(s).add(activite.id));
    const emplacement = { type: 'reserve' };
    try {
      const { propositions, marques } = await fouillerLesFiches(
        [{ activite, emplacement, ou: 'Réserve' }], {});
      marques.forEach(m => updateActivity(tripId, m.emplacement, m.id, m.patch));
      if (propositions.length) setEnrichProps(propositions);
      else await autoEnrich(activite, activite.id, emplacement);
    } finally {
      setCompletionEnCours(s => { const n = new Set(s); n.delete(activite.id); return n; });
    }
  };

  const openAddSheet = (dayId = null) => {
    setSheetDefaultDayId(dayId);
    setSheetOpen(true);
  };

  // Une épingle qu'on ne peut que regarder oblige à refermer la carte et à
  // retrouver l'activité dans la bonne liste pour corriger une adresse. La
  // bulle ouvre directement la fiche, où qu'elle soit rangée.
  const openActivityFromMap = (actId) => {
    for (const d of trip.days) {
      const activity = d.activities.find(a => a.id === actId);
      if (activity) {
        setEditingActivity({ activity, location: { type: 'day', dayId: d.id } });
        return;
      }
    }
    const inReserve = (trip.reserve || []).find(a => a.id === actId);
    if (inReserve) setEditingActivity({ activity: inReserve, location: { type: 'reserve' } });
  };

  const handleDuplicate = (activityId, targetDayId) =>
    duplicateToDay(tripId, activityId, targetDayId);

  // Complète en arrière-plan les informations qu'on n'a pas saisies (adresse,
  // horaires, prix, coordonnées). L'activité est déjà enregistrée : on
  // n'attend pas le réseau, et un échec ne casse rien.
  const autoEnrich = async (activity, activityId, location) => {
    if (!activityId || activity.isMeal) return;
    const aJour = await situerPuisIllustrer(activity, activityId, location);

    // Les bases ouvertes s'arrêtent là. Le site du lieu, lui, donne les
    // horaires réels, une gamme de prix et de quoi décrire l'endroit — c'est
    // ce qui évite d'avoir à chercher sur place. La recherche part en fond ;
    // rien n'est écrit sans accord.
    const trouve = await enrichirEnProfondeur({ ...aJour, id: activityId });
    if (!trouve) return;
    // Cherché sans rien trouver : on le retient quand même, sinon la fiche
    // repasserait dans le circuit à la prochaine ouverture.
    if (!trouve.patch) { updateActivity(tripId, location, activityId, trouve.marque); return; }
    setEnrichProps(list => (
      list.some(p => p.id === activityId) ? list : [...list, {
        id: activityId,
        emplacement: location,
        titre: aJour.title,
        ou: location.type === 'reserve'
          ? 'Réserve'
          : `Jour ${trip.days.findIndex(d => d.id === location.dayId) + 1}`,
        ...trouve,
      }]
    ));
  };

  // ─── Drag & Drop ─────────────────────────────────────
  const handleDropOnDay = (targetDayId, activityId) => {
    if (!activityId) return;
    const isInReserve = trip.reserve.some(a => a.id === activityId);
    if (isInReserve) { undoableAssignFromReserve(targetDayId, activityId); return; }
    const srcDay = trip.days.find(d => d.activities.some(a => a.id === activityId));
    if (srcDay && srcDay.id !== targetDayId) undoableMoveDayToDay(srcDay.id, targetDayId, activityId);
  };

  const handleDropOnReserve = (e) => {
    e.preventDefault();
    const activityId = e.dataTransfer.getData('text/plain');
    const srcDay = trip.days.find(d => d.activities.some(a => a.id === activityId));
    if (srcDay) undoableMoveToReserve(srcDay.id, activityId);
    setReserveDragOver(false);
  };

  const detailDay_ = detailDay ? trip.days.find(d => d.id === detailDay.id) : null;

  // À pied, sauf en road trip. Le voyage porte déjà l'information : demander le
  // mode à chaque itinéraire serait un choix de plus à faire sur le trottoir.
  const enVoiture = !!trip.roadTripMode;

  const sharedDayProps = {
    days: trip.days,
    enVoiture,
    onDuplicate: handleDuplicate,
    compareMode,
    compareSelectedIds,
    onToggleCompare: toggleCompare,
  };

  const tripAccent = trip.color || detectCountryTheme(trip.destination) || '#35A7DD';
  const expenses = trip.expenses || [];
  // Settlements (remboursements entre voyageurs) are transfers, not spending.
  const totalExpenses = expenses.filter(e => !e.isSettlement).reduce((s, e) => s + enEuros(e), 0);
  /* ─── Budget ────────────────────────────────────────────────────────────
     « Estimé » veut dire : ce que ce voyage aura coûté en tout. Il additionnait
     en réalité le prix de TOUTES les activités connues plus TOUTES les
     dépenses — ce qui gonflait le chiffre de trois façons à la fois :

     1. **La Réserve était comptée.** C'est un vivier d'idées, pas un
        programme : dix-huit idées gardées « au cas où » ajoutaient leur prix à
        un voyage qui ne les ferait jamais. C'est l'écart principal.
     2. **Les activités annulées aussi** (`status: 'nogo'`), alors que
        `budgetStats()` prend soin de les écarter — deux calculs du même
        chiffre, avec deux règles différentes.
     3. **Une activité réglée comptait deux fois** : son prix prévu, et la
        dépense saisie pour elle. Un dîner à 40 € en pesait 80.

     Résultat mesuré sur un vrai voyage, le dernier soir : 1 111 € dépensés,
     « 1 461 € estimé » — alors qu'il ne restait plus rien à faire.

     Un estimé se lit comme une prévision : déjà déboursé + ce qui reste à
     débourser. Quand la dernière activité est cochée, il rejoint le dépensé.
     C'est ce qui rend le chiffre digne de confiance en fin de séjour. */

  // Une dépense rattachée à une activité REMPLACE son prix prévu.
  const activitesReglees = new Set(expenses.filter(e => e.activityId).map(e => e.activityId));
  const prixDe = (liste) => liste.reduce((s, a) => s + (parseFloat(a.price) || 0), 0);
  // Le programme, c'est ce qui est posé dans les jours — la Réserve n'en est pas.
  const auProgramme = trip.days.flatMap(d => d.activities).filter(a => a.status !== 'nogo');

  const doneActivitiesCost = prixDe(
    auProgramme.filter(a => a.status === 'done' && !activitesReglees.has(a.id)));
  const alreadySpent = doneActivitiesCost + totalExpenses;

  /* Ce qui reste à débourser — et « reste » se juge sur la date, pas sur la
     case à cocher. Une journée passée ne peut plus rien coûter : ses activités
     non cochées sont un programme périmé, pas une dépense à venir. Sans cette
     règle, l'app insère deux repas par jour à 20 € et les compte jusqu'au bout
     — six repas oubliés sur trois jours écoulés, et l'estimation gonfle de
     120 € sur un voyage terminé.

     Ces activités-là ne comptent donc NI comme dépensé (on ne sait pas ce qui
     a réellement été payé) NI comme à venir. Ce qui a vraiment été payé est
     dans l'onglet Dépenses ; c'est lui qui fait foi. */
  const aujourdhui = dateLocale();
  const aVenir = trip.days
    .filter(d => !d.date || d.date >= aujourdhui)
    .flatMap(d => d.activities)
    .filter(a => a.status !== 'nogo' && a.status !== 'done' && !activitesReglees.has(a.id));
  const resteADebourser = prixDe(aVenir);
  /* Les repas posés d'office restent dans la prévision : c'est leur seule
     raison d'avoir un prix (helpers.js, budgetStats). Mais un chiffre que
     l'utilisateur n'a jamais saisi doit dire d'où il vient : un voyage tout
     juste créé annonçait « 200 € estimé » sans un mot (critique design du
     1er octobre 2026). */
  const repasPrevus = prixDe(aVenir.filter(repasEnAttente));
  const totalTripCost = alreadySpent + resteADebourser;
  const budgetExceeded = initBudget > 0 && alreadySpent > initBudget;

  // Budget « dépliant » : le chiffre principal (restant / dépassé, sinon estimé)
  // reste visible ; les autres n'apparaissent qu'une fois déplié.
  const budgetItems = [];
  const queDesRepas = repasPrevus > 0 && totalTripCost === repasPrevus;
  if (initBudget > 0) {
    budgetItems.push(budgetExceeded
      ? { key: 'over', cls: 'budget-inline__item--over', txt: `${formatPrice(alreadySpent - initBudget)} de dépassement` }
      : { key: 'left', cls: 'budget-inline__item--ok', txt: `${formatPrice(initBudget - alreadySpent)} restants` });
    budgetItems.push({ key: 'init', cls: '', txt: `budget ${formatPrice(initBudget)}` });
  }
  if (totalTripCost > 0) {
    budgetItems.push({ key: 'est', cls: 'budget-inline__item--est',
      txt: queDesRepas ? `≈ ${formatPrice(totalTripCost)} de repas prévus` : `${formatPrice(totalTripCost)} estimé` });
    if (repasPrevus > 0 && !queDesRepas) {
      budgetItems.push({ key: 'repas', cls: '', txt: `dont ${formatPrice(repasPrevus)} de repas` });
    }
  }
  const destination = destinationUtile(trip);

  return (
    <div className="trip-view" style={{ '--trip-accent': tripAccent }}>
      {swUpdateReady && (
        <div className="sw-update-banner">
          🆕 Nouvelle version disponible !
          <button className="sw-update-btn" onClick={() => window.location.reload()}>Mettre à jour</button>
        </div>
      )}
      {/* Header */}
      <div className="header">
        <button className="header__back" onClick={onBack} aria-label="Retour au tableau de bord">
          <Icone de={ChevronLeft} taille={24} />
        </button>
        <div className="header__title">
          <h1>{trip.emoji || '✈️'} {trip.name}</h1>
          {/* Une seule ligne sous le nom : la destination (si elle dit autre
              chose que le nom) et le budget. Le budget occupait une rangée
              entière, seul, sur trois onglets sur quatre : 56 px de chrome
              au-dessus du contenu (règle A5). */}
          {(destination || (showBudget && budgetItems.length > 0)) && (
            <div className="header__sous-titre">
              {destination && <span className="header__dest">{destination}</span>}
              {/* Un seul chiffre : du texte. Un bouton qui ne déplie rien se
                  lirait comme une panne (règle A8). */}
              {showBudget && budgetItems.length === 1 && (
                <span className="budget-inline budget-inline--seul">
                  <span className={`budget-inline__item ${budgetItems[0].cls}`}>{budgetItems[0].txt}</span>
                </span>
              )}
              {showBudget && budgetItems.length > 1 && (
                <button
                  type="button"
                  className={`budget-inline${budgetOpen ? ' budget-inline--open' : ''}`}
                  onClick={() => setBudgetOpen(o => !o)}
                  aria-expanded={budgetOpen}
                  title="Détail du budget"
                >
                  {(budgetOpen ? budgetItems : budgetItems.slice(0, 1)).map(it => (
                    <span key={it.key} className={`budget-inline__item ${it.cls}`}>{it.txt}</span>
                  ))}
                  <Icone de={ChevronDown} taille={14} className={`budget-inline__chevron${budgetOpen ? ' budget-inline__chevron--ouvert' : ''}`} />
                </button>
              )}
            </div>
          )}
        </div>
        <div className="header__action">
          <button className="header__add-btn" onClick={() => openAddSheet(null)} title="Ajouter une activité" aria-label="Ajouter une activité">
            <Icone de={Plus} taille={24} />
          </button>
          <div className="trip-header-menu-wrap" ref={tripMenuRef}>
            <button className="header__menu-btn" onClick={() => setTripMenuOpen(o => !o)} title="Options" aria-label="Options du voyage" aria-expanded={tripMenuOpen} aria-haspopup="menu">
              <Icone de={Ellipsis} taille={22} />
            </button>
            {tripMenuOpen && (
              <div className="trip-header-menu">
                <button className="trip-header-menu__item" onClick={() => { setShowSearch(true); setTripMenuOpen(false); }}>
                  <Icone de={Search} /> Rechercher dans le voyage
                </button>
                {/* « Mode sombre » et « Recharger l'app » vivent sur l'accueil, à
                    un geste d'ici : les répéter dans le menu du voyage en faisait
                    13 entrées pour un menu qu'on ouvre en marchant (règle A2). */}
                <div className="trip-header-menu__divider" />
                <button className="trip-header-menu__item" onClick={() => { navigateTab('notes'); setTripMenuOpen(false); }}>
                  <Icone de={NotebookPen} /> Notes et documents{trip.tripNotes?.trim() || trip.documents?.length ? ' •' : ''}
                </button>
                <button className="trip-header-menu__item" onClick={() => { navigateTab('valise'); setTripMenuOpen(false); }}>
                  <Icone de={Luggage} /> Valise{(trip.packingList?.length || 0) > 0
                    ? ` · ${trip.packingList.filter(i => i.checked).length}/${trip.packingList.length}`
                    : ''}
                </button>
                <div className="trip-header-menu__divider" />
                {tab === 'planning' && (
                  <button className="trip-header-menu__item" onClick={() => { setCompareMode(true); setTripMenuOpen(false); }}>
                    <Icone de={Scale} /> Comparer des activités
                  </button>
                )}
                {todayDay && (
                  <button className="trip-header-menu__item" onClick={() => {
                    setTripMenuOpen(false);
                    piocherMaintenant();
                  }}>
                    <Icone de={Dices} /> Que faire maintenant ?
                  </button>
                )}
                <button className="trip-header-menu__item" onClick={() => { setTripMenuOpen(false); fouiller(); }}>
                  <Icone de={Sparkles} /> Compléter les fiches
                  {ficheseIncompletes > 0 && (
                    <span className="trip-header-menu__count">{ficheseIncompletes}</span>
                  )}
                </button>
                <button className="trip-header-menu__item" onClick={() => { setTripMenuOpen(false); ouvrirControleLieux(); }}>
                  <Icone de={MapPinCheck} /> Vérifier les lieux
                  {analysePlaces.nouveaux > 0 && (
                    <span className="trip-header-menu__count">{analysePlaces.nouveaux}</span>
                  )}
                </button>
                <button className="trip-header-menu__item" onClick={() => { setShowShare(true); setTripMenuOpen(false); }}>
                  <Icone de={UserPlus} /> Partager
                </button>
                <button className="trip-header-menu__item" onClick={() => { setShowRecap(true); setTripMenuOpen(false); }}>
                  <Icone de={ChartColumn} /> Bilan du voyage
                </button>
                <button className="trip-header-menu__item" onClick={() => { setShowTripSettings(true); setTripMenuOpen(false); }}>
                  <Icone de={Settings} /> Paramètres du voyage
                </button>
                <div className="trip-header-menu__divider" />
                <button className="trip-header-menu__item trip-header-menu__item--danger" onClick={() => { setShowDeleteTrip(true); setTripMenuOpen(false); }}>
                  <Icone de={Trash2} /> Supprimer le voyage
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Cover photo */}
      {/* Le cadre attend la photo : rangée à part, elle peut ne pas être
          encore arrivée sur ce téléphone (utils/pieces.js). */}
      {couverture && (
        <div className="trip-cover-photo">
          <img src={couverture} alt="" className="trip-cover-photo__img" />
        </div>
      )}

      {/* La rangée de contrôles n'existe plus que là où elle sert : le choix de
          la vue sur le Planning, ou la comparaison en cours. */}
      {(compareMode || tab === 'planning') && (
        <div className="trip-controls">
          {compareMode ? (
            <>
              <span className="compare-toolbar__count">
                {compareSelectedIds.size === 0 ? 'Touche des activités' : `${compareSelectedIds.size} sélectionné${compareSelectedIds.size > 1 ? 's' : ''}`}
              </span>
              <button className="btn btn--xs btn--secondary" onClick={() => { setCompareMode(false); setCompareSelectedIds(new Set()); setShowCompare(false); }}>
                Quitter
              </button>
            </>
          ) : (
            /* Deux vues, un contrôle segmenté. Le bouton « Timeline › »
               affichait la vue EN COURS mais basculait vers l'autre : on ne
               savait pas si on lisait un état ou une action. */
            <div className="segmente" role="group" aria-label="Vue du planning">
              {VIEW_MODES.map(v => (
                <button
                  key={v.id}
                  type="button"
                  className={`segmente__choix${viewMode === v.id ? ' segmente__choix--actif' : ''}`}
                  aria-pressed={viewMode === v.id}
                  onClick={() => setViewMode(v.id)}
                >{v.label}</button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tabs */}
      {/* Pas de compteur sur les onglets : ils avaient la forme d'une
          notification non lue (16, 2, 8) pour de simples totaux, que l'onglet
          lui-même donne déjà (règle A6). Un nouveau voyage affichait « 10 »
          sans qu'on y ait rien mis. */}
      <div className="tabs" ref={tabsRef} role="tablist" aria-label="Sections du voyage">
        <button role="tab" aria-selected={tab === 'planning'} className={`tab-btn${tab === 'planning' ? ' tab-btn--active' : ''}`} onClick={() => navigateTab('planning')}>
          <Icone de={CalendarDays} taille={22} className="tab-btn__icon" />
          <span className="tab-btn__label">Planning</span>
        </button>
        <button role="tab" aria-selected={tab === 'depenses'} className={`tab-btn${tab === 'depenses' ? ' tab-btn--active' : ''}`} onClick={() => navigateTab('depenses')}>
          <Icone de={Wallet} taille={22} className="tab-btn__icon" />
          <span className="tab-btn__label">Dépenses</span>
        </button>
        <button role="tab" aria-selected={tab === 'reserve'} className={`tab-btn${tab === 'reserve' ? ' tab-btn--active' : ''}`} onClick={() => navigateTab('reserve')}>
          <Icone de={Lightbulb} taille={22} className="tab-btn__icon" />
          <span className="tab-btn__label">Réserve</span>
        </button>
        <button role="tab" aria-selected={tab === 'map'} className={`tab-btn${tab === 'map' ? ' tab-btn--active' : ''}`} onClick={() => navigateTab('map')}>
          <Icone de={MapIcone} taille={22} className="tab-btn__icon" />
          <span className="tab-btn__label">Carte</span>
        </button>
        {/* Notes et Valise sont rarement utilisés → sortis de la barre du bas et
            accessibles depuis le menu ⋯. Ils restent des onglets à part entière :
            l'onglet actif reste visible ici quand on y navigue depuis le menu. */}
        {tab === 'notes' && (
          <button role="tab" aria-selected className="tab-btn tab-btn--active" onClick={() => navigateTab('notes')}>
            <Icone de={NotebookPen} taille={22} className="tab-btn__icon" />
            <span className="tab-btn__label">Notes</span>
          </button>
        )}
        {tab === 'valise' && (
          <button role="tab" aria-selected className="tab-btn tab-btn--active" onClick={() => navigateTab('valise')}>
            <Icone de={Luggage} taille={22} className="tab-btn__icon" />
            <span className="tab-btn__label">Valise</span>
          </button>
        )}
      </div>

      {/* Tab content */}
      <div ref={tabContentRef} role="tabpanel" aria-label={tab} className={`tab-content${slideClass ? ` ${slideClass}` : ''}`} onTouchStart={onTabTouchStart} onTouchEnd={onTabTouchEnd}>

        {/* ── PLANNING TAB ── */}
        {tab === 'planning' && (
          <>
            {/* Un lieu mal situé ne se voit pas dans une liste : on le dit.
                Discret, refermable, et sans rien changer tant qu'on n'a pas
                demandé — l'app propose, elle ne réorganise jamais d'office. */}
            {analysePlaces.ecartesNeufs > 0 && !checkBannerDismissed && (
              <div className="place-alert">
                <span className="place-alert__icon" aria-hidden="true">📍</span>
                <div className="place-alert__text">
                  <strong>
                    {analysePlaces.ecartesNeufs === 1
                      ? '1 lieu semble mal situé'
                      : `${analysePlaces.ecartesNeufs} lieux semblent mal situés`}
                  </strong>
                  <span>Loin de {trip.destination || 'la destination'} — sans doute une erreur d'import.</span>
                </div>
                <button className="place-alert__cta" onClick={ouvrirControleLieux}>
                  Vérifier
                </button>
                <button
                  className="place-alert__close"
                  onClick={() => setCheckBannerDismissed(true)}
                  aria-label="Masquer cet avertissement"
                >✕</button>
              </div>
            )}

            {/* Avant le départ : compte à rebours */}
            {daysUntil > 0 && (
              <div className="countdown-banner">
                <span className="countdown-banner__num">J−{daysUntil}</span>
                <span className="countdown-banner__text">
                  {daysUntil === 1 ? 'Départ demain !' : `Plus que ${daysUntil} jours avant le départ`}
                </span>
              </div>
            )}
            {/* La veille : brief de la journée de demain */}
            {tomorrow && (() => {
              const todo = tomorrow.activities.filter(a => a.status !== 'nogo');
              const w = weather?.byDate?.[tomorrow.date];
              const rainy = w && ((w.code >= 51 && w.code <= 67) || (w.code >= 80 && w.code <= 82) || (w.code >= 95 && w.code <= 99));
              return (
                <div className="tomorrow-banner">
                  <div className="tomorrow-banner__title">🌙 Demain</div>
                  <div className="tomorrow-banner__body">
                    {todo.length === 0
                      ? 'Rien de planifié — journée libre.'
                      : `${todo.length} activité${todo.length > 1 ? 's' : ''} · départ à ${tomorrow.startTime || '09:00'}`}
                    {w && ` · ${w.icon} ${w.max}°/${w.min}°`}
                    {rainy && ' · pense au parapluie ☔'}
                  </div>
                </div>
              );
            })()}
            {isPast && trip.days.some(d => d.activities.length > 0) && (
              <button className="recap-banner" onClick={() => setShowRecap(true)}>
                <span className="recap-banner__emoji">🎉</span>
                <span className="recap-banner__text">
                  <strong>Voyage terminé !</strong>
                  <small>Découvre ton bilan : budget, activités, km…</small>
                </span>
                <span className="recap-banner__cta">Voir →</span>
              </button>
            )}
            {viewMode === 'agenda' ? (
              <AgendaView
                days={trip.days}
                onOpenDetail={(day) => setDetailDay(day)}
                compareMode={compareMode}
                onReorderDay={undoableReorderDay}
                weatherByDate={weather?.byDate}
                onReordonner={reordonnerJour}
              />
            ) : (
              <TimelineView
                days={trip.days}
                onOpenDetail={(day) => setDetailDay(day)}
                onDrop={handleDropOnDay}
                onMoveToDay={undoableMoveDayToDay}
                onMoveToReserve={undoableMoveToReserve}
                onEdit={(dayId, activity) =>
                  setEditingActivity({ activity, location: { type: 'day', dayId } })}
                enVoiture={enVoiture}
                compareMode={compareMode}
                compareSelectedIds={compareSelectedIds}
                onToggleCompare={toggleCompare}
                weatherByDate={weather?.byDate}
                onReordonner={reordonnerJour}
                onDeplacerEntreJours={deplacerEntreJours}
                onPiocher={todayDay ? piocherMaintenant : null}
                ideesEnReserve={trip.reserve.length}
              />
            )}

          </>
        )}

        {/* ── RESERVE TAB ── */}
        {tab === 'reserve' && (
          <>
            {localNews.length > 0 && (
              <div className="local-news">
                <div className="local-news__title">📰 Actualité · {trip.destination}</div>
                {localNews.map((item, i) => (
                  <a key={i} href={item.link} target="_blank" rel="noopener noreferrer" className="news-card">
                    <div className="news-card__body">
                      <div className="news-card__headline">{item.title}</div>
                      <div className="news-card__meta">
                        {item.source && <span className="news-card__source">{item.source}</span>}
                        {item.relDate && <span className="news-card__date">{item.relDate}</span>}
                      </div>
                    </div>
                    <span className="news-card__arrow">›</span>
                  </a>
                ))}
              </div>
            )}
            {trip.reserve.length === 0 ? (
              <div
                className={`reserve-section__empty day-section__body${reserveDragOver ? ' day-section__body--drop-target' : ''}`}
                style={{ minHeight: 120 }}
                onDragOver={(e) => { e.preventDefault(); setReserveDragOver(true); }}
                onDragLeave={() => setReserveDragOver(false)}
                onDrop={handleDropOnReserve}
              >
                {/* L'écran qui EST le produit avait l'état vide le plus pauvre :
                    aucun bouton, « clique » sur un téléphone, un autre nom que
                    l'onglet, et pas un mot sur le geste qui fait la force de
                    Provo. La commande « Coller » existait déjà dans la rangée
                    de la Réserve : c'est elle qu'on montre ici (règle A7). */}
                <Icone de={Lightbulb} taille={32} className="reserve-section__empty-icon" />
                <p className="reserve-vide__titre">Ta Réserve est vide</p>
                <p className="reserve-vide__texte">Avant de partir, garde ici les lieux qui te tentent. Sur place, tu n'auras plus qu'à piocher.</p>
                <button type="button" className="btn btn--primary reserve-vide__coller" onClick={collerUnLien}>
                  <Icone de={ClipboardPaste} /> Coller un lien
                </button>
                <p className="reserve-vide__aide">Un lien TikTok, Google Maps ou d’un site, ou une confirmation de réservation.</p>
              </div>
            ) : (
              <>
                {/* Remplir le vivier est le geste le plus fréquent avant le
                    départ. Sur iPhone, le menu Partager ne peut pas viser une
                    app web (WebKit n'implémente pas le Web Share Target) :
                    coller reste le chemin le plus court, et il marche partout.

                    Il occupait un bloc pleine largeur à lui seul, au-dessus de
                    la première idée. Il vit maintenant DANS le champ de
                    recherche, comme la croix d'effacement : une rangée de moins
                    avant le contenu, et toujours un seul tap. */}
                {/* UNE rangée de commandes, pas deux.
                    L'écran qui EST le produit s'ouvrait sur 182 px de réglages :
                    un champ de recherche pleine largeur, puis un tri, puis trois
                    filtres — deux idées visibles sur un écran de 844 px. La
                    recherche se replie derrière son 🔍 et reprend toute la
                    largeur quand on la demande ; tout le reste tient sur la même
                    ligne. C'est la règle A5 : ce qui rétrécit en premier, c'est
                    le chrome, jamais le contenu. */}
                <div className="reserve-barre">
                  {rechercheOuverte ? (
                    <div className="reserve-search-field">
                      <input
                        className="reserve-search-input"
                        placeholder="Chercher une idée"
                        autoFocus
                        value={reserveSearch}
                        onChange={e => setReserveSearch(e.target.value)}
                      />
                      <button
                        type="button"
                        className="reserve-search-coller"
                        onClick={collerUnLien}
                        title="Coller un lien ou un carnet depuis le presse-papier"
                        aria-label="Coller un lien ou un carnet depuis le presse-papier"
                      ><Icone de={ClipboardPaste} /></button>
                      <button
                        type="button"
                        className="reserve-cmd"
                        onClick={() => { setRechercheOuverte(false); setReserveSearch(''); }}
                        aria-label="Fermer la recherche"
                      ><Icone de={X} /></button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        className={`reserve-cmd${reserveSearch ? ' reserve-cmd--on' : ''}`}
                        onClick={() => setRechercheOuverte(true)}
                        aria-label="Chercher une idée"
                      ><Icone de={Search} /></button>
                      {/* Remplir le vivier est le geste le plus fréquent avant le
                          départ. Sur iPhone, le menu Partager ne peut pas viser
                          une app web (WebKit n'implémente pas le Web Share
                          Target) : coller reste le chemin le plus court, et il
                          marche partout. Il garde donc sa place au premier rang,
                          recherche ouverte comme fermée. */}
                      <button
                        type="button"
                        className="reserve-cmd reserve-search-coller"
                        onClick={collerUnLien}
                        title="Coller un lien ou un carnet depuis le presse-papier"
                        aria-label="Coller un lien ou un carnet depuis le presse-papier"
                      ><Icone de={ClipboardPaste} /></button>
                      {/* Un lieu dont on ignore les horaires n'est jamais masqué :
                          le filtre écarte ce qui est fermé, pas ce qu'on ne sait pas. */}
                      <button
                        className={`reserve-filter__pill reserve-filter__pill--ouvert${ouvertSeul ? ' reserve-filter__pill--active' : ''}`}
                        onClick={() => setOuvertSeul(v => !v)}
                        aria-pressed={ouvertSeul}
                      ><span className="point-ouvert" aria-hidden="true" />Ouvert</button>
                      {!parQuartier && <button
                        className={`reserve-cmd${grouper ? ' reserve-cmd--on' : ''}`}
                        onClick={() => setGrouper(v => !v)}
                        aria-pressed={grouper}
                        aria-label={grouper ? 'Afficher en liste, réordonnable' : 'Grouper par catégorie'}
                        title={grouper ? 'Afficher en liste, réordonnable' : 'Grouper par catégorie'}
                      ><Icone de={grouper ? LayoutGrid : List} /></button>}
                      {/* « Ordre d'ajout » est l'état par défaut : l'écrire en
                          toutes lettres prenait 130 px pour ne rien apprendre. */}
                      <select className="reserve-sort-select" value={tri} aria-label="Trier les idées"
                        onChange={e => choisirTri(e.target.value)}>
                        {/* L'ordre de la liste, celui qu'on règle au doigt. « Ajout »
                            se lisait comme le bouton « ajouter ». */}
                        <option value="default">Mon ordre</option>
                        <option value="alpha">A–Z</option>
                        <option value="duration">Durée</option>
                        <option value="price">Prix</option>
                        {geoReserve.position && <option value="proche">Le plus proche</option>}
                        {parQuartierPossible && <option value="quartier">Par quartier</option>}
                        {hotelReserve && <option value="hotel">Depuis l'hôtel</option>}
                        {lieuxRepere.length > 0 && <option value="depuis">Depuis un lieu…</option>}
                      </select>
                    </>
                  )}
                </div>
                {/* Les pastilles de catégorie ont leur propre rangée, et ne
                    servent qu'en vue liste : en vue groupée — la vue par défaut
                    — chaque en-tête porte déjà « 🍽 RESTO · 3 ».
                    Elles avaient rejoint la rangée des commandes ; à cinq
                    contrôles devant elles, il fallait faire défiler la rangée
                    pour en atteindre une, et le défilement décalait la cible
                    sous le doigt. Mesuré : le parcours qui filtre par catégorie
                    ouvrait la recherche à la place. */}
                {tri === 'depuis' && repere && (
                  <label className="reserve-depuis">
                    <span className="reserve-depuis__label">Distances depuis</span>
                    <select className="reserve-sort-select reserve-depuis__select" value={repere.id}
                      onChange={e => setDepuisId(e.target.value)}>
                      {lieuxRepere.map(l => <option key={l.id} value={l.id}>{l.title}</option>)}
                    </select>
                  </label>
                )}
                {(!grouper || parQuartier) && !rechercheOuverte && (
                  <div className="reserve-filter">
                    {/* « Tout » ne sert qu'à revenir : muet tant qu'on n'est
                        parti nulle part. */}
                    {reserveFilter !== 'all' && (
                      <button
                        className="reserve-filter__pill"
                        onClick={() => setReserveFilter('all')}
                      >Tout ({trip.reserve.length})</button>
                    )}
                    {CATEGORIES.filter(cat => trip.reserve.some(a => a.category === cat.id)).map(cat => {
                      const count = trip.reserve.filter(a => a.category === cat.id).length;
                      return (
                        <button key={cat.id}
                          className={`reserve-filter__pill${reserveFilter === cat.id ? ' reserve-filter__pill--active' : ''}`}
                          onClick={() => setReserveFilter(cat.id)}
                          aria-label={`${cat.label} — ${count} idée${count > 1 ? 's' : ''}`}
                          aria-pressed={reserveFilter === cat.id}
                        >{cat.emoji} {count}</button>
                      );
                    })}
                  </div>
                )}
                {/* Déposer ici une activité venue d'un jour. C'était une bande
                    vide de 18 px, posée avant la première idée, pour un geste
                    qui n'existe qu'à la souris : la zone est maintenant la
                    liste elle-même, et elle ne se signale que pendant le
                    glissement. */}
                <div
                  className={`reserve-liste${reserveDragOver ? ' reserve-liste--depot' : ''}`}
                  onDragOver={(e) => { e.preventDefault(); setReserveDragOver(true); }}
                  onDragLeave={() => setReserveDragOver(false)}
                  onDrop={handleDropOnReserve}
                >
                {(() => {
                  const q = reserveSearch.toLowerCase();
                  // Trier « près de l'hôtel » sert AVANT le départ, quand on
                  // n'est pas encore sur place : la référence devient
                  // l'hébergement, et la distance affichée sur chaque fiche
                  // aussi — sinon l'ordre ne se lirait pas.
                  const parHotel = tri === 'hotel';
                  const parRepere = tri === 'depuis';
                  const pos = parHotel ? hotelReserve : parRepere ? repere : geoReserve.position;
                  const dist = (a) => (pos && a.lat != null && a.lon != null)
                    ? haversineKm(pos.lat, pos.lon, a.lat, a.lon) : null;

                  const retenues = trip.reserve
                    .filter(a => {
                      if (reserveFilter !== 'all' && a.category !== reserveFilter) return false;
                      if (ouvertSeul && ouvertMaintenant(a.openingHours) === false) return false;
                      if (q) return a.title.toLowerCase().includes(q) || (a.address || '').toLowerCase().includes(q) || (a.notes || '').toLowerCase().includes(q);
                      return true;
                    })
                    .sort((a, b) => {
                      if (tri === 'alpha') return a.title.localeCompare(b.title, 'fr');
                      if (tri === 'duration') return ((a.durationHours||0)*60+(a.durationMinutes||0)) - ((b.durationHours||0)*60+(b.durationMinutes||0));
                      if (tri === 'price') return (parseFloat(a.price)||0) - (parseFloat(b.price)||0);
                      if (tri === 'proche' || tri === 'hotel' || tri === 'depuis') {
                        // Sans coordonnées, on ne peut pas classer : ces idées
                        // vont en fin de liste plutôt que de fausser l'ordre.
                        const da = dist(a), db = dist(b);
                        if (da == null) return db == null ? 0 : 1;
                        if (db == null) return -1;
                        return da - db;
                      }
                      return 0;
                    });

                  // Regroupement par catégorie : c'est le premier tri de l'œil.
                  // Il ne s'applique que quand on regarde TOUT — filtrer sur une
                  // seule catégorie rendrait les en-têtes absurdes.
                  // Par quartier : un groupe par quartier, dans l'ordre alphabétique
                  // — on y cherche celui où l'on est —, les fiches sans quartier
                  // à la fin. Le filtre de catégorie s'y applique (« les restos,
                  // quartier par quartier »).
                  const groupes = parQuartier ? rangerParQuartier(retenues, contexteQuartier)
                    : (grouper && reserveFilter === 'all')
                    ? CATEGORIES
                        .map(cat => ({ cat, items: retenues.filter(a => a.category === cat.id) }))
                        .filter(g => g.items.length)
                    : [{ cat: null, items: retenues }];
                  const sansCat = retenues.filter(a => !CATEGORIES.some(c => c.id === a.category));
                  if (!parQuartier && grouper && reserveFilter === 'all' && sansCat.length) groupes.push({ cat: null, items: sansCat });
                  // Réordonner n'a de sens que sur une liste à plat, dans son
                  // ordre propre : groupée ou triée, la position manuelle ne se
                  // voit plus, donc la déplacer ne veut rien dire.
                  const reordonnable = !grouper && tri === 'default' && reserveFilter === 'all' && !q;

                  if (!retenues.length) {
                    return (
                      <p className="reserve-vide">
                        {ouvertSeul
                          ? "Rien d'ouvert en ce moment parmi tes idées."
                          : 'Aucune idée ne correspond.'}
                      </p>
                    );
                  }

                  return groupes.map(g => (
                    <div key={g.cle ? `q-${g.cle}` : g.cat?.id || 'autres'} className="reserve-groupe">
                      {g.cat && (
                        <div className="reserve-groupe__titre">
                          {g.cat.emoji} {g.cat.label}
                          <span className="reserve-groupe__n">{g.items.length}</span>
                        </div>
                      )}
                      {g.quartier && (
                        <div className="reserve-groupe__titre reserve-groupe__titre--quartier">
                          <Icone de={MapPin} taille={14} /> {g.quartier}
                          <span className="reserve-groupe__n">{g.items.length}</span>
                        </div>
                      )}
                      {g.items.map((activity, i, arr) => (
                  <div
                    key={activity.id}
                    data-reorder-id={reordonnable ? activity.id : undefined}
                    className={`reserve-card${dejaPlanifiee(activity, trip.days) ? ' reserve-card--planifiee' : ''}`
                      + (reorder.dragId === activity.id ? ' reserve-card--drag' : '')
                      + (reorder.surId === activity.id && reorder.dragId !== activity.id ? ' reserve-card--cible' : '')}
                  >
                    {reordonnable && (
                      <button
                        className="reserve-card__grip"
                        onPointerDown={(e) => reorder.demarrer(activity.id, e)}
                        aria-label={`Déplacer ${activity.title}`}
                      ><Icone de={GripVertical} taille={18} /></button>
                    )}
                    <ActivityCard
                      quartier={quartierDe(activity, contexteQuartier) || null}
                      activity={activity}
                      enVoiture={enVoiture}
                      /* Ce qu'il faut savoir avant de piocher : ouvert ou non,
                         à quelle distance, et ce qui manquera sur place. Ces
                         mentions avaient leur propre rangée AU-DESSUS de la
                         fiche — 21 px pour trois mots, et une fiche de Réserve
                         qui ne ressemblait plus à celle d'un jour. Elles se
                         rangent maintenant dans la ligne de méta, avec la
                         durée, le prix et l'adresse : une seule ligne de
                         faits, le même dessin partout. */
                      etat={(() => {
                        const ouv = ouvertMaintenant(activity.openingHours);
                        const km = dist(activity);
                        const m = manques(activity);
                        const planifiee = dejaPlanifiee(activity, trip.days);
                        if (ouv === null && km == null && !m.length && !planifiee) return null;
                        return (
                          <>
                            {ouv === true && <span className="reserve-etat__ouvert">Ouvert</span>}
                            {ouv === false && <span className="reserve-etat__ferme">Fermé</span>}
                            {km != null && (
                              <span className="reserve-etat__km">
                                {parRepere && repere?.id === activity.id ? '📍 repère'
                                  : parHotel ? `🏠 ${formatDistance(km)}`
                                  : parRepere ? `📍 ${formatDistance(km)}`
                                  : formatDistance(km)}
                              </span>
                            )}
                            {planifiee && <span className="reserve-etat__plan">déjà au programme</span>}
                            {/* Qui l'a proposée. Muet quand on voyage seul, et
                                muet pour ses propres idées : « proposé par moi »
                                sur chaque fiche n'apprendrait rien. */}
                            {activity.proposePar && activity.proposePar !== userId && (
                              <span className="reserve-etat__auteur">
                                {auteurDe(activity.proposePar)}
                              </span>
                            )}
                            {/* Déjà cherché, rien trouvé : relancer la
                                recherche retrouverait le même vide. On le
                                dit, et le geste ouvre la fiche pour remplir
                                à la main. */}
                            {m.length > 0 && dejaFouillee(activity) && !completionEnCours.has(activity.id) && (
                              <button
                                type="button"
                                className="reserve-etat__manque reserve-etat__manque--introuvable"
                                title="Déjà cherché en ligne sans résultat — toucher pour compléter à la main"
                                onClick={(e) => { e.stopPropagation(); setEditingActivity({ activity, location: { type: 'reserve' } }); }}
                              >
                                {`${m.join(', ')} introuvable${m.length > 1 ? 's' : ''} en ligne`}
                              </button>
                            )}
                            {m.length > 0 && (!dejaFouillee(activity) || completionEnCours.has(activity.id)) && (
                              <button
                                type="button"
                                className="reserve-etat__manque"
                                title={`Manque : ${m.join(', ')} — toucher pour chercher`}
                                disabled={completionEnCours.has(activity.id)}
                                onClick={(e) => { e.stopPropagation(); completerUneFiche(activity); }}
                              >
                                {completionEnCours.has(activity.id)
                                  ? 'Recherche…'
                                  : `${m.length} info${m.length > 1 ? 's' : ''} à compléter`}
                              </button>
                            )}
                          </>
                        );
                      })()}
                      action={(
                        <ReserveAssign
                          days={trip.days}
                          titre={activity.title}
                          onAssign={(dayId) => undoableAssignFromReserve(dayId, activity.id)}
                        />
                      )}
                      context="reserve"
                      isPastTrip={isPast}
                      onStatusChange={(s) => setActivityStatus(tripId, { type: 'reserve' }, activity.id, s)}
                      onDelete={() => handleDeleteFromReserve(activity.id)}
                      onEdit={() => setEditingActivity({ activity, location: { type: 'reserve' } })}
                      onReorderUp={() => reorderInReserve(tripId, activity.id, 'up')}
                      onReorderDown={() => reorderInReserve(tripId, activity.id, 'down')}
                      isFirst={i === 0}
                      isLast={i === arr.length - 1}
                      onDragStart={() => {}}
                      onDragEnd={() => {}}
                      compareMode={compareMode}
                      compareSelected={compareSelectedIds.has(activity.id)}
                      onToggleCompare={() => toggleCompare(activity.id)}
                    />
                  </div>
                      ))}
                    </div>
                  ));
                })()}
                </div>
              </>
            )}
          </>
        )}

        {/* ── VALISE TAB ── */}
        {tab === 'valise' && (
          <PackingList
            items={trip.packingList || []}
            onAdd={(text, category) => addPackingItem(tripId, text, category)}
            onToggle={(itemId) => togglePackingItem(tripId, itemId)}
            onDelete={(itemId) => deletePackingItem(tripId, itemId)}
            onReorder={(newList) => setPackingOrder(tripId, newList)}
            trip={trip}
            weatherByDate={weather?.byDate}
          />
        )}

        {/* ── DÉPENSES TAB ── */}
        {tab === 'depenses' && (
          <ExpensesTab
            trip={trip}
            onAddExpense={(exp) => addExpense(tripId, exp)}
            onUpdateExpense={(expId, patch) => updateExpense(tripId, expId, patch)}
            currentUserId={userId}
            paysDestination={anchor?.pays}
            onDeleteExpense={undoableDeleteExpense}
            onDeleteTraveler={undoableDeleteTraveler}
          />
        )}

        {/* ── NOTES TAB ── */}
        {tab === 'notes' && (
          <div className="notes-tab">
            <p className="notes-tab__hint">
              Numéros de vol, adresses d'hôtels, contacts, check-list de départ…
            </p>
            <textarea
              className="notes-textarea"
              placeholder={'Ex:\n✈️ Vol: AB1234 — départ 14h30 Terminal 2\n🏨 Hôtel Le Palais — 5 rue Victor Hugo\n📞 Urgence: +33 6 12 34 56 78\n\n☐ Passeport\n☐ Assurance voyage\n☐ Adaptateur prise'}
              value={trip.tripNotes || ''}
              onChange={e => updateTrip(tripId, { tripNotes: e.target.value })}
            />
            {/* Un billet de train n'appartient à aucune activité : il vit ici,
                avec le reste de ce qu'on veut sous la main. Pas d'onglet ni
                d'entrée de menu en plus — c'est la même intention. */}
            <TripDocuments
              documents={trip.documents}
              onChange={docs => updateTrip(tripId, { documents: docs })}
            />
          </div>
        )}

        {/* ── MAP TAB ── */}
        {tab === 'map' && (
          <Suspense fallback={<div className="map-empty"><div className="map-empty__icon">🗺️</div><p>Chargement de la carte…</p></div>}>
            <MapView days={trip.days} reserve={trip.reserve} roadTripMode={trip.roadTripMode} tripColor={trip.color} accommodationAddress={trip.accommodationAddress} accommodationLat={trip.accommodationLat} accommodationLon={trip.accommodationLon} onOpenActivity={openActivityFromMap}
              depuisId={repere?.id ?? null} onDepuis={setDepuisId}
              onPiocher={todayDay ? (actId) => undoableAssignFromReserve(todayDay.id, actId) : null} />
          </Suspense>
        )}
      </div>


      {/* Modals & sheets */}
      <AddActivitySheet
        isOpen={(sheetOpen || !!lienAImporter) && !editingActivity}
        onClose={() => { setSheetOpen(false); setSheetDefaultDayId(null); setLienColle(null); onLienConsomme?.(); }}
        days={trip.days}
        defaultDayId={sheetDefaultDayId}
        onAddToReserve={(a) => { const id = addToReserve(tripId, a); autoEnrich(a, id, { type: 'reserve' }); }}
        onAddToDay={(dayId, a) => { const id = addToDay(tripId, dayId, a); autoEnrich(a, id, { type: 'day', dayId }); }}
        reserveActivities={trip.reserve}
        onMoveFromReserve={(actId) => { if (sheetDefaultDayId) undoableAssignFromReserve(sheetDefaultDayId, actId); }}
        tripTravelers={trip.tripTravelers || []}
        onAddToAllDays={(a) => addToAllDays(tripId, a)}
        tripLat={anchor?.lat}
        tripLon={anchor?.lon}
        tripDestination={trip.destination}
        lienInitial={lienEnCours}
        onAjouterCarnet={ajouterLeCarnet}
      />

      {fouilleEnCours && (
        <div className="fouille-toast">
          <span className="fouille-toast__bar">
            <span style={{ width: `${fouilleEnCours.total ? (fouilleEnCours.fait / fouilleEnCours.total) * 100 : 0}%` }} />
          </span>
          <span className="fouille-toast__txt">
            {fouilleEnCours.titre ? `Recherche · ${fouilleEnCours.titre}` : 'Recherche…'}
            {' '}({fouilleEnCours.fait}/{fouilleEnCours.total})
          </span>
          <button className="fouille-toast__stop" onClick={() => { fouilleEnCours.ctrl.abort(); setFouilleEnCours(null); }}>
            Arrêter
          </button>
        </div>
      )}

      {enrichProps.length > 0 && (
        <Suspense fallback={null}>
          <EnrichSheet
            propositions={enrichProps}
            onAppliquer={(location, actId, patch) => updateActivity(tripId, location, actId, patch)}
            onIgnorer={(actId) => {
              // Refusée, elle ne revient pas demain : l'empreinte « cherché »
              // se pose aussi quand on laisse (deepEnrich le prévoyait, rien
              // ne le faisait). Sans ça, la complétion automatique la
              // reproposerait à chaque ouverture.
              const p = enrichProps.find(x => x.id === actId);
              if (p?.marque) updateActivity(tripId, p.emplacement, actId, p.marque);
              setEnrichProps(l => l.filter(x => x.id !== actId));
            }}
            onClose={() => setEnrichProps([])}
          />
        </Suspense>
      )}

      {groupesConflits.length > 0 && (
        <Suspense fallback={null}>
          <ConflitsSheet
            groupes={groupesConflits}
            onRemettre={remettreSaVersion}
            onLaisser={(g) => oublierConflits(tripId, g.conflits)}
            onClose={() => oublierConflits(tripId, conflitsBruts || [])}
          />
        </Suspense>
      )}

      {pioche && (
        <PiocheSheet
          resultat={pioche}
          onClose={() => setPioche(null)}
          onPiocher={(actId) => {
            setPioche(null);
            if (todayDay) undoableAssignFromReserve(todayDay.id, actId);
          }}
        />
      )}

      {proposition && (
        <PropositionSheet
          titre={proposition.titre}
          jour={proposition.jour}
          signaux={proposition.signaux}
          onGarder={() => setProposition(null)}
          onAnnuler={() => { setProposition(null); handleUndo(); }}
        />
      )}

      {showPlaceCheck && (
        <Suspense fallback={null}>
          <PlaceCheckSheet
            analyse={analysePlaces}
            destination={trip.destination}
            ancre={anchor}
            onAppliquer={(location, actId, patch) => updateActivity(tripId, location, actId, patch)}
            onOuvrirFiche={openActivityFromMap}
            onClose={() => setShowPlaceCheck(false)}
          />
        </Suspense>
      )}

      {editingActivity && (
        <AddActivitySheet
          isOpen={true}
          onClose={() => setEditingActivity(null)}
          days={trip.days}
          editActivity={editingActivity.activity}
          onAddToReserve={() => {}}
          onAddToDay={() => {}}
          onEditSave={handleEditSave}
        />
      )}

      {detailDay_ && (
        <DayDetailModal
          day={detailDay_}
          dayIndex={trip.days.findIndex(d => d.id === detailDay_.id)}
          totalDays={trip.days.length}
          isPastTrip={isPast}
          onClose={() => setDetailDay(null)}
          onStatusChange={handleStatusChange}
          onDelete={handleDeleteFromDay}
          onMoveToReserve={undoableMoveToReserve}
          onMoveToNextDay={undoableMoveToNextDay}
          onReorder={(dayId, actId, dir) => reorderActivity(tripId, dayId, actId, dir)}
          onStartTimeChange={(dayId, time) => setDayStartTime(tripId, dayId, time)}
          onEdit={(activity, location) => { setDetailDay(null); setEditingActivity({ activity, location }); }}
          onAddActivity={(dayId) => { setDetailDay(null); openAddSheet(dayId); }}
          onNotesChange={(dayId, notes) => setDayNotes(tripId, dayId, notes)}
          onSweep={undoableSweep}
          routeGain={routeGain}
          onOptimizeRoute={() => setShowOptimConfirm(true)}
          {...sharedDayProps}
        />
      )}

      {showOptimConfirm && routeGain && (
        <ConfirmDialog
          icon="🗺"
          title="Réorganiser cette journée ?"
          message={`En changeant l'ordre des activités, tu économises environ ${
            routeGain.saved < 1 ? `${Math.round(routeGain.saved * 1000)} m` : `${routeGain.saved.toFixed(1)} km`
          } de trajet. Les activités à heure fixe ne bougent pas.`}
          confirmLabel="Réorganiser"
          cancelLabel="Laisser comme ça"
          onConfirm={() => {
            pushUndo(trip, 'Journée réorganisée');
            setDayActivitiesOrder(tripId, routeGain.dayId, routeGain.newOrder);
            setShowOptimConfirm(false);
          }}
          onCancel={() => setShowOptimConfirm(false)}
        />
      )}

      {showShare && <ShareModal trip={trip} onClose={() => setShowShare(false)} onShowAuth={onShowAuth} />}

      {showRecap && (
        <Suspense fallback={null}>
          <TripRecap trip={trip} onClose={() => setShowRecap(false)} />
        </Suspense>
      )}

      {showDeleteTrip && (
        <ConfirmDialog
          icon="🗑️"
          title="Supprimer ce voyage ?"
          message={`"${trip.name}" et toutes ses activités seront supprimés définitivement.`}
          confirmLabel="Supprimer"
          danger
          onConfirm={() => { deleteTrip(tripId); onBack(); }}
          onCancel={() => setShowDeleteTrip(false)}
        />
      )}

      {showCompare && compareActivities.length >= 2 && (
        <CompareModal
          activities={compareActivities}
          onClose={() => setShowCompare(false)}
          onChoose={(chosen) => {
            // Mark chosen as todo, others as nogo — find each in their day or reserve
            compareActivities.forEach(a => {
              const status = a.id === chosen.id ? 'todo' : 'nogo';
              const day = trip.days.find(d => d.activities.some(x => x.id === a.id));
              if (day) setActivityStatus(tripId, { type: 'day', dayId: day.id }, a.id, status);
              else setActivityStatus(tripId, { type: 'reserve' }, a.id, status);
            });
            setCompareMode(false);
            setCompareSelectedIds(new Set());
          }}
        />
      )}

      <TripSettingsSheet
        trip={trip}
        isOpen={showTripSettings}
        onClose={() => setShowTripSettings(false)}
        onUpdateTrip={updateTrip}
        settings={settings}
        setSetting={setSetting}
        onAddDailyTemplate={addDailyTemplate}
        onRemoveDailyTemplate={removeDailyTemplate}
        userId={userId}
        tripMembers={tripMembers}
        currentUserId={userId}
        onRemoveMember={handleRemoveMember}
      />

      {showSearch && (
        <TripSearch
          trip={trip}
          onClose={() => setShowSearch(false)}
          onOpenDay={(day) => { setShowSearch(false); navigateTab('planning'); setDetailDay(day); }}
          onOpenReserve={(query) => { setShowSearch(false); setReserveSearch(query); setReserveFilter('all'); navigateTab('reserve'); }}
          onOpenTab={(t) => { setShowSearch(false); navigateTab(t); }}
        />
      )}

      {/* Le pop-up de proposition porte déjà « Annuler l'ajout » : laisser le
          bandeau derrière afficherait deux fois la même sortie. */}
      <div className={`undo-toast${undoVisible && !proposition ? ' undo-toast--visible' : ''}${undoDone ? ' undo-toast--done' : ''}${undoInfo ? ' undo-toast--info' : ''}`} role="status">
        <span className="undo-toast__msg">{undoDone && !undoInfo ? '↩ ' : ''}{undoMsg}</span>
        {undoInfo && infoAction && (
          <button className="undo-toast__btn" onClick={infoAction.onClick}>{infoAction.label}</button>
        )}
        {!undoDone && (
          <>
            <button className="undo-toast__btn" onClick={handleUndo}>↩ Annuler</button>
            <button className="undo-toast__close" onClick={dismissUndo} aria-label="Masquer">✕</button>
          </>
        )}
      </div>
    </div>
  );
}
