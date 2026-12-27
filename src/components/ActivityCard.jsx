import { memo, useState, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Icone from './Icone';
import { Check, X, Clock, Ellipsis, Pencil, ArrowUp, ArrowDown, Sunrise, Copy, Share, Trash2, GripVertical, MapPin, Info, Euro } from 'lucide-react';
import { getCategoryMeta, formatDuration, formatPrice, STATUS_CONFIG, getDayLabel, lienItineraire, nomDeLieu } from '../utils/helpers';
import { vibrate } from '../hooks/useSettings';
import ConfirmDialog from './ConfirmDialog';
import ImagePiece from './ImagePiece';
import { ouvrirPiece, messagePiece } from '../utils/pieces';
import { creditPhoto, pageDeFiche } from '../utils/pageFiche';

function ActivityCard({
  activity, context, isLastDay, slot, isPastTrip,
  onStatusChange, onDelete, onMoveToReserve, onMoveToNextDay,
  onEdit, onReorderUp, onReorderDown, isFirst, isLast,
  onDragStart, onDragEnd, isDragging,
  days, currentDayId, onDuplicate,
  compareMode, compareSelected, onToggleCompare,
  onTouchDragStart, enVoiture,
  // Deux fentes, pour que la Réserve n'ait pas son propre dessin de fiche.
  // Elle empilait sa ligne d'état au-dessus et son bouton « Assigner » en
  // dessous : 73 px de rangées à moitié vides, et une fiche qui ne ressemblait
  // plus à celle d'un jour. `etat` se range dans la ligne de méta, où vivent
  // déjà durée, prix et adresse ; `action` se range dans la rangée du haut, à
  // côté du ⋯, qui a de la hauteur à revendre.
  etat, action,
  // Le quartier tel que la Réserve range le voyage : le même mot dans l'en-tête
  // du groupe et sur la fiche ouverte.
  quartier = null,
}) {
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState(null);
  // Ce qui a empêché d'ouvrir le dernier billet touché, pas un simple « absent » :
  // une fenêtre refusée par le navigateur ne se dit pas comme un fichier qui
  // n'est pas encore arrivé (audit A-080).
  const [soucisPdf, setSoucisPdf] = useState(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const swipeRef = useRef({ startX: null, startY: null, isDragging: false });
  const SWIPE_MAX = 90;
  const SWIPE_THRESHOLD = 50;
  const [swipeDir, setSwipeDir] = useState(null);

  // L'adresse affichée EST le lien vers l'itinéraire : pas de bouton en plus,
  // et la navigation ne demande plus de déplier la fiche.
  const itineraire = lienItineraire(activity, { enVoiture });

  const handleSwipeTouchStart = useCallback((e) => {
    if (compareMode || e.target.closest('.activity-card__drag-handle')) return;
    swipeRef.current = { startX: e.touches[0].clientX, startY: e.touches[0].clientY, isDragging: false };
    setSwipeDir(null);
  }, [compareMode]);

  const handleSwipeTouchMove = useCallback((e) => {
    const s = swipeRef.current;
    if (s.startX === null) return;
    const dx = e.touches[0].clientX - s.startX;
    const dy = Math.abs(e.touches[0].clientY - s.startY);
    if (!s.isDragging) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > dy) s.isDragging = true;
      else if (dy > 8) { s.startX = null; return; }
      else return;
    }
    e.stopPropagation();
    const clamped = Math.max(-SWIPE_MAX, Math.min(SWIPE_MAX, dx));
    setSwipeOffset(clamped);
    setSwipeDir(dx > 0 ? 'right' : 'left');
  }, []);

  const handleSwipeTouchEnd = useCallback(() => {
    swipeRef.current.startX = null;
    setSwipeOffset(prev => {
      if (prev > SWIPE_THRESHOLD) {
        onStatusChange?.('done');
        vibrate([15, 10, 30]);
        setSwipeDir(null);
        return 0;
      }
      if (prev < -SWIPE_THRESHOLD) {
        onStatusChange?.('nogo');
        vibrate([5, 5, 5]);
        setSwipeDir(null);
        return 0;
      }
      setSwipeDir(null);
      return 0;
    });
  }, [onStatusChange]);

  const meta = getCategoryMeta(activity.category);
  const dur = (activity.durationHours || 0) * 60 + (activity.durationMinutes || 0);
  const showPolaroid = isPastTrip && activity.status === 'done';
  const otherDays = days?.filter(d => d.id !== currentDayId) || [];
  // Pastille de statut : uniquement là où « fait » a du sens (activités d'un jour),
  // pas dans la réserve (boîte à idées) ni sur les polaroids des voyages passés.
  const showCheck = !compareMode && context !== 'reserve' && !showPolaroid;
  const checkLabel = activity.status === 'done' ? 'Marquer comme à faire'
    : activity.status === 'nogo' ? 'Remettre à faire'
    : 'Marquer comme fait';

  const handleDragStart = (e) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', activity.id);
    onDragStart?.();
  };

  const handleTap = useCallback(() => {
    if (compareMode) return;
    // Un tap = déplier/replier les détails. Marquer « fait » se fait désormais
    // via la pastille visible (ou le swipe) — plus de double-tap caché qui
    // entrait en conflit avec l'ouverture des détails.
    setExpanded(e => !e);
    vibrate([8]);
  }, [compareMode]);

  const toggleDone = useCallback((e) => {
    e.stopPropagation();
    // done → à faire · à faire → fait · skippé → remis à faire
    const next = activity.status === 'done' ? 'todo'
      : activity.status === 'nogo' ? 'todo'
      : 'done';
    onStatusChange?.(next);
    vibrate(next === 'done' ? [15, 10, 30] : [8]);
  }, [activity.status, onStatusChange]);

  const handleShareActivity = useCallback(() => {
    const parts = [`📌 ${activity.title}`];
    if (activity.address) parts.push(`📍 ${activity.address}`);
    if (activity.link) parts.push(`🔗 ${activity.link}`);
    const text = parts.join('\n');
    if (navigator.share) {
      navigator.share({ text }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(text).catch(() => {});
    }
    setMenuOpen(false);
  }, [activity]);

  const isExpandedOrPast = expanded || showPolaroid;
  // Ouverte, la fiche se lit comme une page de carnet : la photo en grand, ce
  // qu'est le lieu, ses horaires et son prix en clair, et ce qu'il faut savoir
  // avant d'y aller. C'est la même fiche, pas un écran de plus (14 nov. 2026).
  // Le souvenir d'un voyage passé garde son dessin de polaroid.
  const lue = expanded && !showPolaroid
    ? pageDeFiche(activity, { libelle: meta.label, prix: (n) => formatPrice(n), quartier })
    : null;
  // Suit la photo, pas la page : le polaroid n'a pas de page, mais il a la photo.
  const credit = creditPhoto(activity);

  return (
    <>
      <div
        className="activity-card-swipe"
        onTouchStart={handleSwipeTouchStart}
        onTouchMove={handleSwipeTouchMove}
        onTouchEnd={handleSwipeTouchEnd}
      >
        <div
          className={[
            'activity-card',
            `activity-card--${activity.status}`,
            isDragging ? 'activity-card--dragging' : '',
            showPolaroid ? 'activity-card--polaroid' : '',
            compareSelected ? 'activity-card--compare-selected' : '',
            isExpandedOrPast ? 'activity-card--expanded' : '',
            lue ? 'activity-card--page' : '',
            activity.mustDo ? 'activity-card--mustdo' : '',
          ].filter(Boolean).join(' ')}
          style={{ transform: `translateX(${swipeOffset}px)`, transition: swipeRef.current.isDragging ? 'none' : 'transform 0.2s ease' }}
          data-category={activity.category}
          draggable={!compareMode}
          onDragStart={handleDragStart}
          onDragEnd={() => onDragEnd?.()}
          onClick={handleTap}
        >
          {activity.photoUrl && (
            <ImagePiece
              valeur={activity.photoUrl}
              className="activity-card__photo"
              alt=""
              onError={e => { e.currentTarget.style.display = 'none'; }}
            />
          )}

          {compareMode && (
            <label className="activity-card__compare-check" onClick={e => e.stopPropagation()}>
              <input type="checkbox" checked={!!compareSelected} onChange={onToggleCompare} />
              <span>{compareSelected ? '✓' : ''}</span>
            </label>
          )}

          <div className="activity-card__top">
            {showCheck && (
              <button
                className={`activity-card__check activity-card__check--${activity.status}`}
                onClick={toggleDone}
                title={checkLabel}
                aria-label={checkLabel}
                aria-pressed={activity.status === 'done'}
              >
                {activity.status === 'done' ? <Icone de={Check} taille={18} /> : activity.status === 'nogo' ? <Icone de={X} taille={18} /> : null}
              </button>
            )}
            {/* Ouverte, la catégorie s'écrit au-dessus du nom, avec le quartier :
                le pictogramme rend sa place au titre. */}
            {!lue && <div className="activity-card__emoji">{meta.emoji}</div>}
            <div className="activity-card__main">
              {lue?.surtitre && <div className="activity-card__surtitre">{lue.surtitre}</div>}
              <div className="activity-card__title">
                {/* Plus de point de couleur devant le titre : la catégorie se
                    disait trois fois (émoji, point, titre de section). L'émoji
                    de gauche suffit à trier d'un coup d'œil (octobre 2026). */}
                {/* Un titre est un nom, jamais une adresse. « Café bel étage,
                    Kärntner Straße 38, 1010 Vienna Austria » tenait sur trois
                    lignes ici, avec la même adresse répétée juste dessous. Le
                    nettoyage existait déjà — mais seulement à l'import : les
                    fiches déjà enregistrées, elles, restaient illisibles. Le
                    faire à l'affichage les répare toutes, sans rien réécrire. */}
                {nomDeLieu(activity.title)}
              </div>
              <div className="activity-card__meta">
                {/* Les métadonnées se lisent, elles ne se décorent pas : l'émoji
                    devant chaque valeur ajoutait quatre pictogrammes colorés par
                    ligne, là où la position et la graisse suffisent à distinguer
                    une heure d'un prix. */}
                {slot && <span className={`time-slot${slot.fixed ? ' time-slot--fixed' : ''}`}>{slot.start} – {slot.end}</span>}
                {dur > 0 && <span className="activity-card__duration">{formatDuration(dur)}</span>}
                {/* Ouverte, le prix a sa tuile : il ne se dit pas deux fois. */}
                {!lue && activity.price > 0 && <span className="activity-card__price">{formatPrice(parseFloat(activity.price))}</span>}
                {etat}
                {activity.address && (itineraire
                  ? (
                    <a
                      className="activity-card__address activity-card__address--nav"
                      href={itineraire}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={e => e.stopPropagation()}
                      aria-label={`Itinéraire vers ${nomDeLieu(activity.title)}`}
                    >{lue && <Icone de={MapPin} taille={14} />}{activity.address}</a>
                  )
                  : <span className="activity-card__address">{lue && <Icone de={MapPin} taille={14} />}{activity.address}</span>
                )}
              </div>
            </div>
            {!compareMode && onTouchDragStart && (
              <div
                className="activity-card__drag-handle"
                title="Glisser pour déplacer"
                onTouchStart={(e) => {
                  e.preventDefault();
                  onTouchDragStart(activity.id, e.touches[0], e.currentTarget.closest('.activity-card'));
                }}
              ><Icone de={GripVertical} taille={18} /></div>
            )}
            {!compareMode && action}
            {!compareMode && (
              <button
                className="activity-card__dots-btn"
                onClick={e => { e.stopPropagation(); setMenuOpen(true); vibrate([8]); }}
                title="Options"
                aria-label="Options de l'activité"
              >
                <Icone de={Ellipsis} taille={20} />
              </button>
            )}
          </div>

          {/* Expanded content */}
          {isExpandedOrPast && (
            <div className="activity-card__expand" onClick={e => e.stopPropagation()}>
              {lue ? (
                <>
                  {lue.presentation && <p className="fiche-page__texte">{lue.presentation}</p>}
                  {/* Une tuile n'existe que si elle a quelque chose à dire : pas
                      de cadre « Prix » vide sur une fiche qui n'en a pas. */}
                  {(lue.horaires.length > 0 || lue.prix) && (
                    <div className={`fiche-page__tuiles${lue.larges ? ' fiche-page__tuiles--larges' : ''}`}>
                      {lue.horaires.length > 0 && (
                        <div className="fiche-page__tuile">
                          <div className="fiche-page__label"><Icone de={Clock} taille={14} /> Horaires</div>
                          {/* Chaque créneau d'un seul tenant : la tuile coupe
                              entre deux services, jamais dans « 9h30–17h15 ».
                              Le texte d'un carnet, lui, revient à la ligne. */}
                          {lue.horaires.map((b, i) => (
                            <div key={i} className="fiche-page__valeur">
                              {b.quand && <span className="fiche-page__quand">{b.quand} </span>}
                              {b.texte ? b.creneaux[0] : b.creneaux.map((c, k) => (
                                <span key={k} className="fiche-page__creneau">{c}{k < b.creneaux.length - 1 ? ', ' : ''}</span>
                              ))}
                            </div>
                          ))}
                        </div>
                      )}
                      {lue.prix && (
                        <div className="fiche-page__tuile">
                          <div className="fiche-page__label"><Icone de={Euro} taille={14} /> Prix</div>
                          <div className="fiche-page__valeur fiche-page__valeur--lignes">{lue.prix}</div>
                        </div>
                      )}
                    </div>
                  )}
                  {lue.bon.length > 0 && (
                    <p className="fiche-page__bon">
                      <Icone de={Info} taille={16} />
                      <span><strong>Bon à savoir</strong> · {lue.bon.join(' · ')}</span>
                    </p>
                  )}
                </>
              ) : (
                activity.openingHours && <div className="activity-card__hours">🕐 {activity.openingHours}</div>
              )}
              {activity.link && (
                <div className="activity-card__link">
                  <a href={activity.link} target="_blank" rel="noopener noreferrer">
                    🔗 {(() => { try { return new URL(activity.link).hostname; } catch { return activity.link.slice(0, 30); } })()}
                  </a>
                </div>
              )}
              {(lue ? lue.notes : activity.notes) && <div className="activity-card__notes">{lue ? lue.notes : activity.notes}</div>}
              {activity.screenshots?.length > 0 && (
                <div className="activity-card__screenshots">
                  {activity.screenshots.map((src, i) => (
                    <ImagePiece key={i} valeur={src} className="screenshot-thumb" alt="" loading="lazy" decoding="async"
                      onClick={() => setLightboxSrc(src)} />
                  ))}
                </div>
              )}

              <div className="activity-card__actions">
                <div className="activity-card__status-row">
                  {Object.entries(STATUS_CONFIG).map(([s, cfg]) => (
                    <button key={s}
                      className={`status-btn status-btn--${s}${activity.status === s ? ' active' : ''}`}
                      onClick={() => { onStatusChange(s); vibrate([10]); }}>
                      <Icone de={{ todo: Clock, done: Check, nogo: X }[s]} taille={16} /> {cfg.label}
                    </button>
                  ))}
                </div>
                {(activity.pdfs || []).length > 0 && (
                  <div className="pdf-list" style={{ marginTop: 6 }}>
                    {activity.pdfs.map((p, i) => (
                      // Un bouton, plus un lien : la pièce peut être rangée à
                      // part (utils/pieces.js), et un `data:` n'est de toute
                      // façon pas navigable sur tous les téléphones.
                      <button key={i} type="button" className="pdf-chip"
                        onClick={async () => setSoucisPdf(await ouvrirPiece(p.data))}>
                        <span className="pdf-chip__icon">📄</span>
                        <span className="pdf-chip__name">{p.name}</span>
                      </button>
                    ))}
                    {soucisPdf && (
                      <p className="pdf-list__absent" role="status">
                        {/* Le nom est déjà sur la pastille juste au-dessus : le
                            répéter ici allongerait la phrase pour rien. */}
                        {messagePiece(soucisPdf)}
                      </p>
                    )}
                  </div>
                )}
              </div>
              {/* Une photo libre se crédite : son auteur et sa licence, avec le
                  lien vers la page de l'image quand on l'a. */}
              {credit && (
                <p className="fiche-page__credit">
                  Photo : {activity.photoPage
                    ? <a href={activity.photoPage} target="_blank" rel="noopener noreferrer">{credit}</a>
                    : credit}
                </p>
              )}
            </div>
          )}
        </div>

        {Math.abs(swipeOffset) > 12 && (
          <div className={`swipe-hint swipe-hint--${swipeDir}`}>
            {swipeDir === 'right' ? (
              <><span className="swipe-hint__icon">✅</span><span className="swipe-hint__label">Fait</span></>
            ) : (
              <><span className="swipe-hint__label">Annulée</span><span className="swipe-hint__icon">❌</span></>
            )}
          </div>
        )}
      </div>

      {/* Un calque plein écran doit être posé sur le document, pas dans la
          carte. Sortir du `<div>` de la fiche ne suffisait pas : la carte de la
          Réserve porte `content-visibility: auto` — posé pour la fluidité des
          longues listes — et cette propriété implique le CONFINEMENT DE
          PEINTURE, ce qui fait de la carte le bloc conteneur de tout
          `position: fixed` situé dedans. Mesuré : le voile faisait 356 × 174 px
          au lieu de 390 × 844, et l'`overflow: hidden` de la carte découpait le
          reste. « ✏️ Modifier », dessiné plus haut que la boîte, n'existait
          simplement pas à l'écran — seuls « Supprimer » et « Annuler » y
          tombaient. Le portail règle les trois calques d'un coup. */}
      {menuOpen && createPortal(
        <div className="act-sheet-overlay" onClick={() => setMenuOpen(false)}>
          <div className="act-sheet" onClick={e => e.stopPropagation()}>
            <div className="act-sheet__title">{activity.title}</div>
            <div className="act-sheet__actions">
              <button className="act-sheet__item" onClick={() => { onEdit(); setMenuOpen(false); }}>
                <Icone de={Pencil} /> Modifier
              </button>
              {!isFirst && onReorderUp && (
                <button className="act-sheet__item" onClick={() => { onReorderUp(); setMenuOpen(false); }}>
                  <Icone de={ArrowUp} /> Plus haut dans la liste
                </button>
              )}
              {!isLast && onReorderDown && (
                <button className="act-sheet__item" onClick={() => { onReorderDown(); setMenuOpen(false); }}>
                  <Icone de={ArrowDown} /> Plus bas dans la liste
                </button>
              )}
              {context === 'day' && onMoveToNextDay && (
                <button className="act-sheet__item" onClick={() => { onMoveToNextDay(); setMenuOpen(false); }}>
                  <Icone de={Sunrise} /> On verra plus tard
                </button>
              )}
              {onDuplicate && otherDays.length > 0 && (
                <>
                  <div className="act-sheet__sep" />
                  <div className="act-sheet__label">Copier vers :</div>
                  {otherDays.map(d => {
                    const idx = days.findIndex(x => x.id === d.id);
                    return (
                      <button key={d.id} className="act-sheet__item" onClick={() => { onDuplicate(d.id); setMenuOpen(false); }}>
                        <Icone de={Copy} /> {getDayLabel(idx, days.length)}
                      </button>
                    );
                  })}
                </>
              )}
              <div className="act-sheet__sep" />
              <button className="act-sheet__item" onClick={handleShareActivity}>
                <Icone de={Share} /> Partager
              </button>
              <button className="act-sheet__item act-sheet__item--danger" onClick={() => { setDeleteConfirm(true); setMenuOpen(false); }}>
                <Icone de={Trash2} /> Supprimer
              </button>
            </div>
            <button className="act-sheet__cancel" onClick={() => setMenuOpen(false)}>
              Annuler
            </button>
          </div>
        </div>,
        document.body
      )}

      {deleteConfirm && (
        <ConfirmDialog
          icon="🗑️"
          title="Supprimer cette activité ?"
          message={`"${activity.title}" sera supprimée définitivement.`}
          confirmLabel="Supprimer"
          danger
          onConfirm={() => { setDeleteConfirm(false); onDelete(); }}
          onCancel={() => setDeleteConfirm(false)}
        />
      )}

      {lightboxSrc && createPortal(
        <div className="lightbox-overlay" onClick={() => setLightboxSrc(null)}>
          <ImagePiece valeur={lightboxSrc} className="lightbox-img" alt="" />
          <button className="lightbox-close" onClick={() => setLightboxSrc(null)}>✕</button>
        </div>,
        document.body
      )}
    </>
  );
}

/**
 * Mémoïsé : c'est le composant le plus instancié de l'app. Sans lui, allumer
 * « Me situer » redessine toutes les fiches de la liste à chaque relevé GPS,
 * alors qu'aucune n'a changé.
 */
export default memo(ActivityCard);
