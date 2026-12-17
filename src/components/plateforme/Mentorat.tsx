import { useMemo, useState } from 'react';
import { nomFichier, telecharger, useStockage } from '@/lib/stockage';
import { useToast } from '../ToastProvider';
import Module from './Module';

type Mentor = { id: string; nom: string; poste: string; themes: string[]; bio: string };
const MENTORS: Mentor[] = [
  { id: 'm1', nom: 'Mentor d’exemple 1', poste: 'Analyste SOC', themes: ['Carrière', 'Réseau', 'Blue team'], bio: 'Ancien membre du club, travaille en centre de supervision.' },
  { id: 'm2', nom: 'Mentor d’exemple 2', poste: 'Pentester', themes: ['Pentest', 'Web', 'CTF'], bio: 'Teste des applications web pour des clients au Maroc et en Europe.' },
  { id: 'm3', nom: 'Mentor d’exemple 3', poste: 'RSSI', themes: ['Gouvernance', 'Loi 09-08', 'Management'], bio: 'Responsable sécurité dans une PME industrielle.' }
];
type Resa = { id: string; mentor: string; nomMentor: string; debut: string; sujet: string };
const cle = (d: Date) => d.toISOString().slice(0, 16);

/** Fichier calendrier avec heure : l'heure est « flottante » (celle de l'agenda de la personne), sans fuseau imposé. */
function ics(r: Resa) {
  const f = (iso: string) => iso.replace(/[-:]/g, '').slice(0, 13) + '00';
  const fin = new Date(new Date(r.debut).getTime() + 45 * 60000);
  const e = (s: string) => s.replace(/[\\,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CYGNOS//Mentorat//FR', 'BEGIN:VEVENT', `UID:${r.id}@cygnos`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')}`,
    `DTSTART:${f(r.debut)}`, `DTEND:${f(fin.toISOString().slice(0, 16))}`, `SUMMARY:${e('Mentorat CYGNOS avec ' + r.nomMentor)}`, `DESCRIPTION:${e('Sujet : ' + r.sujet)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n') + '\r\n';
}

/** Module 3 : mentorat. Créneaux de 45 minutes les jours ouvrés des deux prochaines semaines ; la réservation produit un fichier calendrier. */
export default function Mentorat() {
  const [resas, setResas] = useStockage<Resa[]>('mentorat', []);
  const [mentor, setMentor] = useState(MENTORS[0].id);
  const [sujet, setSujet] = useState('');
  const [choix, setChoix] = useState('');
  const notifier = useToast();
  const creneaux = useMemo(() => {
    const out: string[] = []; const d = new Date(); d.setHours(0, 0, 0, 0);
    for (let j = 1; j <= 14; j++) { const x = new Date(d); x.setDate(d.getDate() + j); if (x.getDay() === 0 || x.getDay() === 6) continue; for (const h of [18, 19]) { const y = new Date(x); y.setHours(h, 0, 0, 0); out.push(cle(new Date(y.getTime() - y.getTimezoneOffset() * 60000))); } }
    return out;
  }, []);
  const pris = new Set(resas.filter(r => r.mentor === mentor).map(r => r.debut));
  const m = MENTORS.find(x => x.id === mentor)!;
  const libelle = (iso: string) => new Date(iso).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const reserver = (e: React.FormEvent) => {
    e.preventDefault();
    if (!choix || sujet.trim().length < 5) { notifier('Choisis un créneau et décris ton sujet (5 caractères).', 'alerte'); return; }
    const r: Resa = { id: `r${Date.now()}`, mentor, nomMentor: m.nom, debut: choix, sujet: sujet.trim().slice(0, 200) };
    setResas(p => [...p, r]); setChoix(''); setSujet(''); telecharger(`mentorat-${nomFichier(m.nom)}.ics`, ics(r), 'text/calendar;charset=utf-8'); notifier('Créneau réservé : le fichier calendrier est téléchargé.');
  };
  return (
    <Module id="mentorat">
      <p className="module-note">Les mentors affichés sont des exemples : dans la version hébergée, chaque mentor valide ses disponibilités.</p>
      <div className="mentors">
        {MENTORS.map(x => (
          <button key={x.id} type="button" className={`mentor${x.id === mentor ? ' actif' : ''}`} aria-pressed={x.id === mentor} onClick={() => { setMentor(x.id); setChoix(''); }}>
            <b>{x.nom}</b><span>{x.poste}</span><small>{x.themes.join(' · ')}</small>
          </button>
        ))}
      </div>
      <p>{m.bio}</p>
      <form className="formulaire-plateforme" onSubmit={reserver}>
        <fieldset><legend>Créneaux disponibles (45 minutes)</legend>
          <div className="creneaux">
            {creneaux.map(c => <button key={c} type="button" disabled={pris.has(c)} aria-pressed={choix === c} className={choix === c ? 'actif' : ''} onClick={() => setChoix(c)}>{libelle(c)}</button>)}
          </div>
        </fieldset>
        <label>Ton sujet<input className="form-control" maxLength={200} placeholder="Par où commencer en pentest ?" value={sujet} onChange={e => setSujet(e.target.value)} /></label>
        <div className="actions"><button type="submit" className="btn btn-primary btn-facette">Réserver et télécharger l’invitation</button></div>
      </form>
      {resas.length > 0 && <>
        <h2 className="h5">Mes réservations</h2>
        <ul className="cartes-liste">{resas.map(r => <li key={r.id} className="carte-simple"><b>{r.nomMentor}</b> · {libelle(r.debut)}<br />{r.sujet}
          <div className="actions"><button type="button" className="btn btn-ligne btn-sm" onClick={() => telecharger(`mentorat-${nomFichier(r.nomMentor)}.ics`, ics(r), 'text/calendar;charset=utf-8')}>Invitation .ics</button>
            <button type="button" className="btn btn-ligne btn-sm" onClick={() => setResas(p => p.filter(x => x.id !== r.id))}>Annuler</button></div></li>)}</ul></>}
    </Module>
  );
}
