import { useState } from 'react';
import { CONTACT_CLUB } from '@/lib/plateforme';
import { lienGmail } from '@/lib/gmail';
import Module from './Module';

type Atelier = { id: string; titre: string; duree: string; niveau: string; public: string; contenu: string; base: number };
const ATELIERS: Atelier[] = [
  { id: 'phishing', titre: 'Reconnaître l’hameçonnage', duree: '1 h 30', niveau: 'Débutant', public: 'Tout public, employés', contenu: 'Faux e-mails, faux sites, faux appels : les repérer et réagir. Simulation en groupe.', base: 1200 },
  { id: 'mdp', titre: 'Mots de passe et double authentification', duree: '1 h', niveau: 'Débutant', public: 'Tout public', contenu: 'Créer des mots de passe solides, utiliser un gestionnaire, activer la double authentification.', base: 900 },
  { id: 'web', titre: 'Sécurité des applications web', duree: '3 h', niveau: 'Intermédiaire', public: 'Étudiants en informatique', contenu: 'Injection SQL, XSS, accès non contrôlés : comprendre, reproduire dans un lab, corriger.', base: 2400 },
  { id: 'ctf', titre: 'Initiation au CTF', duree: '3 h', niveau: 'Débutant', public: 'Étudiants', contenu: 'Une compétition d’équipe guidée : cryptographie, réseau, web, avec des drapeaux à trouver.', base: 2600 },
  { id: 'pme', titre: 'Sécuriser sa PME', duree: '2 h', niveau: 'Débutant', public: 'Dirigeants et équipes de PME', contenu: 'Les 10 gestes essentiels, les sauvegardes, la réaction en cas d’incident, la loi 09-08.', base: 1800 },
  { id: 'linux', titre: 'Linux et ligne de commande', duree: '3 h', niveau: 'Débutant', public: 'Étudiants', contenu: 'Se déplacer, lire des journaux, gérer des droits, premiers scripts de sécurité.', base: 2000 }
];
const PAR_PERS = 40; const INCLUS = 20;

/** Module 10 : catalogue d'ateliers et demande de réservation. L'estimation est indicative ; la demande part par e-mail au club. */
export default function Formations() {
  const [choix, setChoix] = useState<string[]>([]);
  const [n, setN] = useState(20);
  const [d, setD] = useState({ nom: '', structure: '', email: '', date: '', lieu: '' });
  const [erreur, setErreur] = useState('');
  const sel = ATELIERS.filter(a => choix.includes(a.id));
  const total = sel.reduce((s, a) => s + a.base + Math.max(0, n - INCLUS) * PAR_PERS, 0);
  const basculer = (id: string) => setChoix(c => (c.includes(id) ? c.filter(x => x !== id) : [...c, id]));
  const envoyer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sel.length) { setErreur('Choisis au moins un atelier.'); return; }
    if (d.nom.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) { setErreur('Indique ton nom et un e-mail valide.'); return; }
    setErreur('');
    const corps = `Bonjour,\n\nNous souhaitons réserver : ${sel.map(a => a.titre).join(', ')}.\nParticipants : ${n}\nStructure : ${d.structure || 'non précisée'}\nDate souhaitée : ${d.date || 'à convenir'}\nLieu : ${d.lieu || 'à convenir'}\nEstimation indicative : ${total} MAD\n\nContact : ${d.nom}, ${d.email}`;
    window.open(lienGmail(CONTACT_CLUB, `Demande de formation CYGNOS (${n} participants)`, corps), '_blank', 'noopener,noreferrer');
  };
  return (
    <Module id="formations" note={false}>
      <ul className="cartes-liste ateliers">{ATELIERS.map(a => (
        <li key={a.id} className={`carte-simple${choix.includes(a.id) ? ' choisi' : ''}`}>
          <label className="case"><input type="checkbox" checked={choix.includes(a.id)} onChange={() => basculer(a.id)} /><span><b>{a.titre}</b></span></label>
          <p className="meta">{a.duree} · {a.niveau} · {a.public}</p><p>{a.contenu}</p><p className="meta">À partir de {a.base} MAD (jusqu’à {INCLUS} personnes)</p></li>))}</ul>
      <form className="formulaire-plateforme" onSubmit={envoyer} noValidate>
        <h2 className="h4">Ta demande</h2>
        <label>Nombre de participants<input className="form-control" type="number" min={5} max={200} value={n} onChange={e => setN(Math.min(200, Math.max(5, Number(e.target.value) || 5)))} /></label>
        <label>Ton nom<input className="form-control" maxLength={80} value={d.nom} onChange={e => setD({ ...d, nom: e.target.value })} /></label>
        <label>École ou entreprise<input className="form-control" maxLength={100} value={d.structure} onChange={e => setD({ ...d, structure: e.target.value })} /></label>
        <label>Ton e-mail<input className="form-control" type="email" maxLength={120} value={d.email} onChange={e => setD({ ...d, email: e.target.value })} /></label>
        <label>Date souhaitée<input className="form-control" maxLength={60} placeholder="mars 2027, un samedi" value={d.date} onChange={e => setD({ ...d, date: e.target.value })} /></label>
        <label>Lieu<input className="form-control" maxLength={100} value={d.lieu} onChange={e => setD({ ...d, lieu: e.target.value })} /></label>
        <p className="estimation" role="status">Estimation indicative : <b>{total} MAD</b> pour {sel.length} atelier{sel.length > 1 ? 's' : ''} ({PAR_PERS} MAD par personne au-delà de {INCLUS}). Le tarif final est confirmé par le club.</p>
        {erreur && <p className="erreur-champ" role="alert">{erreur}</p>}
        <div className="actions"><button className="btn btn-primary btn-facette" type="submit">Envoyer la demande par Gmail</button></div>
        <p className="module-note">La demande s’ouvre dans ton Gmail : rien n’est envoyé tant que tu n’appuies pas sur « Envoyer » là-bas.</p>
      </form>
    </Module>
  );
}
