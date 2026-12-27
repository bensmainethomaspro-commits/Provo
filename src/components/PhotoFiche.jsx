import { useState } from 'react';
import ImagePiece from './ImagePiece';
import { vignetteDe } from '../utils/taillePhoto';

/**
 * La photo d'une fiche : petite dans la liste, grande une fois ouverte.
 *
 * Quand la taille voulue ne vient pas (hors ligne, on n'a peut-être gardé que
 * la petite), l'autre prend sa place ; quand aucune ne vient, rien ne
 * s'affiche plutôt qu'une icône cassée.
 */
export default function PhotoFiche({ valeur, grande }) {
  const [ratees, setRatees] = useState([]);
  const tailles = grande ? [valeur, vignetteDe(valeur)] : [vignetteDe(valeur), valeur];
  const choisie = tailles.find(t => !ratees.includes(t));
  if (!choisie) return null;
  return (
    <ImagePiece
      loading="lazy"
      decoding="async"
      valeur={choisie}
      className="activity-card__photo"
      alt=""
      onError={() => setRatees(r => (r.includes(choisie) ? r : [...r, choisie]))}
    />
  );
}
