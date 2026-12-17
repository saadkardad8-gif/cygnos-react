import { useMemo, useState } from 'react';
import { DOMAINES, nomDomaine } from '@/lib/data';
import { lienSur, nomFichier, telecharger, useStockage } from '@/lib/stockage';
import { useToast } from '../ToastProvider';
import Module from './Module';

type Offre = { id: string; titre: string; entreprise: string; ville: string; type: 'Stage' | 'Alternance' | 'PFE'; domaine: string; duree: string; description: string; lien: string; exemple?: boolean };
const EXEMPLES: Offre[] = [
  { id: 'ex1', titre: 'Stagiaire analyste SOC', entreprise: 'Entreprise d’exemple A', ville: 'Casablanca', type: 'Stage', domaine: 'reseau', duree: '3 mois', description: 'Surveillance des alertes, tri des incidents, rédaction de fiches de réponse.', lien: '', exemple: true },
  { id: 'ex2', titre: 'Test d’intrusion web (PFE)', entreprise: 'Entreprise d’exemple B', ville: 'Rabat', type: 'PFE', domaine: 'web', duree: '6 mois', description: 'Audit d’une application web : méthodologie OWASP, rapport et recommandations.', lien: '', exemple: true },
  { id: 'ex3', titre: 'Alternance administrateur sécurité', entreprise: 'Entreprise d’exemple C', ville: 'Marrakech', type: 'Alternance', domaine: 'pentest', duree: '12 mois', description: 'Durcissement des postes, gestion des accès, sensibilisation des équipes.', lien: '', exemple: true }
];

/** Module 2 : bourse de stages. Les offres d'exemple sont fictives ; celles que tu ajoutes restent dans ton navigateur. */
export default function Stages() {
  const [propres, setPropres] = useStockage<Offre[]>('stages', []);
  const [type, setType] = useState(''); const [domaine, setDomaine] = useState(''); const [q, setQ] = useState('');
  const [f, setF] = useState({ titre: '', entreprise: '', ville: '', type: 'Stage' as Offre['type'], domaine: 'web', duree: '', description: '', lien: '' });
  const [erreur, setErreur] = useState('');
  const notifier = useToast();
  const toutes = useMemo(() => [...propres, ...EXEMPLES], [propres]);
  const sansAccent = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const liste = toutes.filter(o => (!type || o.type === type) && (!domaine || o.domaine === domaine) && (!q || sansAccent(`${o.titre} ${o.entreprise} ${o.ville}`).includes(sansAccent(q))));

  const publier = (e: React.FormEvent) => {
    e.preventDefault();
    if (f.titre.trim().length < 5 || f.entreprise.trim().length < 2 || f.description.trim().length < 20) { setErreur('Renseigne un titre (5 caractères), l’entreprise et une description d’au moins 20 caractères.'); return; }
    if (f.lien && !lienSur(f.lien)) { setErreur('Le lien doit commencer par https://'); return; }
    setErreur('');
    setPropres(p => [{ ...f, id: `o${Date.now()}`, lien: lienSur(f.lien) }, ...p]);
    setF({ ...f, titre: '', description: '', lien: '', duree: '' });
    notifier('Offre ajoutée à ta liste.');
  };
  const recommander = (o: Offre) => {
    const t = `Bonjour,\n\nJe recommande [Prénom Nom], membre du club CYGNOS (ISGA), pour l’offre « ${o.titre} » chez ${o.entreprise}.\nIl ou elle s’est investi(e) dans les ateliers et les CTF du club et fait preuve de sérieux et de curiosité.\n\nCordialement,\n[Ton nom], bureau du club CYGNOS`;
    telecharger(`recommandation-${nomFichier(o.titre)}.txt`, t); notifier('Modèle de recommandation téléchargé : complète les crochets.');
  };

  return (
    <Module id="stages">
      <div className="filtres" role="search">
        <input className="form-control" type="search" placeholder="Rechercher (titre, entreprise, ville)" aria-label="Rechercher une offre" value={q} onChange={e => setQ(e.target.value)} />
        <select className="form-select" aria-label="Type d’offre" value={type} onChange={e => setType(e.target.value)}><option value="">Tous les types</option><option>Stage</option><option>Alternance</option><option>PFE</option></select>
        <select className="form-select" aria-label="Domaine" value={domaine} onChange={e => setDomaine(e.target.value)}><option value="">Tous les domaines</option>{DOMAINES.map(d => <option key={d.id} value={d.id}>{d.court}</option>)}</select>
      </div>
      <p className="module-note" role="status">{liste.length} offre{liste.length > 1 ? 's' : ''}. Les offres marquées « exemple » sont fictives.</p>
      <ul className="cartes-liste">
        {liste.map(o => (
          <li key={o.id} className="carte-simple">
            <h2 className="h5">{o.titre} {o.exemple && <span className="etiquette">exemple</span>}</h2>
            <p className="meta">{o.entreprise} · {o.ville} · {o.type}{o.duree ? ` · ${o.duree}` : ''} · {nomDomaine(o.domaine)}</p>
            <p>{o.description}</p>
            <div className="actions">
              {o.lien && <a className="btn btn-primary btn-sm" href={o.lien} target="_blank" rel="noopener noreferrer nofollow">Voir l’offre</a>}
              <button type="button" className="btn btn-ligne btn-sm" onClick={() => recommander(o)}>Modèle de recommandation</button>
              {!o.exemple && <button type="button" className="btn btn-ligne btn-sm" onClick={() => setPropres(p => p.filter(x => x.id !== o.id))}>Supprimer</button>}
            </div>
          </li>
        ))}
      </ul>
      <h2 className="h4">Publier une offre</h2>
      <form className="formulaire-plateforme" onSubmit={publier} noValidate>
        <label>Intitulé<input className="form-control" maxLength={100} value={f.titre} onChange={e => setF({ ...f, titre: e.target.value })} /></label>
        <label>Entreprise<input className="form-control" maxLength={80} value={f.entreprise} onChange={e => setF({ ...f, entreprise: e.target.value })} /></label>
        <label>Ville<input className="form-control" maxLength={60} value={f.ville} onChange={e => setF({ ...f, ville: e.target.value })} /></label>
        <label>Type<select className="form-select" value={f.type} onChange={e => setF({ ...f, type: e.target.value as Offre['type'] })}><option>Stage</option><option>Alternance</option><option>PFE</option></select></label>
        <label>Domaine<select className="form-select" value={f.domaine} onChange={e => setF({ ...f, domaine: e.target.value })}>{DOMAINES.map(d => <option key={d.id} value={d.id}>{d.court}</option>)}</select></label>
        <label>Durée<input className="form-control" maxLength={30} placeholder="3 mois" value={f.duree} onChange={e => setF({ ...f, duree: e.target.value })} /></label>
        <label>Description<textarea className="form-control" rows={3} maxLength={500} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></label>
        <label>Lien pour postuler (facultatif)<input className="form-control" type="url" placeholder="https://…" value={f.lien} onChange={e => setF({ ...f, lien: e.target.value })} /></label>
        {erreur && <p className="erreur-champ" role="alert">{erreur}</p>}
        <div className="actions"><button type="submit" className="btn btn-primary btn-facette">Ajouter l’offre</button></div>
      </form>
    </Module>
  );
}
