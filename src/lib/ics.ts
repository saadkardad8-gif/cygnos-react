import type { Evenement } from './types';

const echapper = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
const jour = (iso: string) => iso.replace(/-/g, '');
const lendemain = (iso: string) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10).replace(/-/g, ''); };
/** Les lignes d'un fichier .ics sont coupées à 75 caractères (RFC 5545) ; la suite commence par une espace. */
const plier = (l: string) => l.length <= 73 ? l : l.match(/.{1,73}/g)!.join('\r\n ');

/** Contenu d'un fichier calendrier (.ics) pour un événement daté : journée entière, à ouvrir dans Google Agenda, Outlook, Apple Calendrier. */
export function contenuIcs(e: Pick<Evenement, 'id' | 'titre' | 'date' | 'lieu' | 'description'>): string {
  const maintenant = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CYGNOS//Club de cybersécurité ISGA//FR', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', `UID:${e.id}@cygnos`, `DTSTAMP:${maintenant}`,
    `DTSTART;VALUE=DATE:${jour(e.date)}`, `DTEND;VALUE=DATE:${lendemain(e.date)}`,
    plier(`SUMMARY:${echapper('CYGNOS : ' + e.titre)}`),
    ...(e.lieu ? [plier(`LOCATION:${echapper(e.lieu)}`)] : []),
    ...(e.description ? [plier(`DESCRIPTION:${echapper(e.description)}`)] : []),
    'END:VEVENT', 'END:VCALENDAR'
  ].join('\r\n') + '\r\n';
}

/** Télécharge le fichier calendrier de l'événement. */
export function telechargerIcs(e: Pick<Evenement, 'id' | 'titre' | 'date' | 'lieu' | 'description'>) {
  const blob = new Blob([contenuIcs(e)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `cygnos-${e.titre.normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 40) || 'evenement'}.ics`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
