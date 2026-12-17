import { useState } from 'react';
import { nomFichier, telecharger, useStockage } from '@/lib/stockage';
import { useToast } from '../ToastProvider';
import Module from './Module';

type Ligne = { id: string; activite: string; finalite: string; donnees: string; personnes: string; duree: string; destinataires: string; securite: string };
const VIDE = { activite: '', finalite: '', donnees: '', personnes: '', duree: '', destinataires: '', securite: '' };
const EXEMPLE: Omit<Ligne, 'id'> = { activite: 'Inscription des membres', finalite: 'Gérer les adhésions et contacter les membres', donnees: 'Nom, e-mail, campus, année', personnes: 'Étudiants candidats', duree: '2 ans après le départ', destinataires: 'Bureau du club', securite: 'Accès restreint, chiffrement, double authentification' };
const COLONNES: [keyof typeof VIDE, string][] = [['activite', 'Activité'], ['finalite', 'Finalité'], ['donnees', 'Données collectées'], ['personnes', 'Personnes concernées'], ['duree', 'Durée de conservation'], ['destinataires', 'Destinataires'], ['securite', 'Mesures de sécurité']];
const csv = (s: string) => `"${s.replace(/"/g, '""').replace(/^([=+\-@\t\r])/, "'$1")}"`;

/** Module 8 : registre des traitements (loi marocaine 09-08) et générateur de mentions légales. Pas de conseil juridique. */
export default function Registre() {
  const [lignes, setLignes] = useStockage<Ligne[]>('registre', []);
  const [f, setF] = useState(VIDE);
  const [org, setOrg] = useStockage('registre-org', { nom: '', adresse: '', contact: '' });
  const notifier = useToast();
  const ajouter = (e: React.FormEvent) => {
    e.preventDefault();
    if (f.activite.trim().length < 3 || f.finalite.trim().length < 3 || f.donnees.trim().length < 3) { notifier('Renseigne au moins l’activité, la finalité et les données.', 'alerte'); return; }
    setLignes(p => [...p, { ...f, id: `l${Date.now()}` }]); setF(VIDE); notifier('Traitement ajouté au registre.');
  };
  const exporter = () => telecharger('registre-traitements.csv', '\ufeff' + [COLONNES.map(([, t]) => csv(t)).join(';'), ...lignes.map(l => COLONNES.map(([k]) => csv(l[k])).join(';'))].join('\r\n'), 'text/csv;charset=utf-8');
  const mentions = `Mentions légales et protection des données

Responsable du traitement : ${org.nom || '[nom de l’organisme]'}
Adresse : ${org.adresse || '[adresse]'}
Contact pour exercer vos droits : ${org.contact || '[e-mail]'}

Conformément à la loi n° 09-08 relative à la protection des personnes physiques à l’égard du traitement des données à caractère personnel, vous disposez d’un droit d’accès, de rectification et d’opposition pour motifs légitimes sur les données qui vous concernent. Pour l’exercer, écrivez à l’adresse ci-dessus.

Les données collectées sont utilisées uniquement pour les finalités indiquées dans notre registre et conservées pour la durée nécessaire à ces finalités.${lignes.length ? '\n\nTraitements : ' + lignes.map(l => l.activite).join(' ; ') + '.' : ''}`;
  return (
    <Module id="registre">
      <p className="alerte-info" role="note"><b>À savoir :</b> cet outil aide à tenir ta documentation. Ce n’est pas un conseil juridique, et la déclaration ou l’autorisation auprès de la CNDP reste à faire par ton organisme quand la loi l’exige.</p>
      <h2 className="h4">Ajouter un traitement</h2>
      <form className="formulaire-plateforme" onSubmit={ajouter} noValidate>
        {COLONNES.map(([k, t]) => <label key={k}>{t}<input className="form-control" maxLength={160} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} /></label>)}
        <div className="actions"><button type="submit" className="btn btn-primary btn-facette">Ajouter</button>
          <button type="button" className="btn btn-ligne" onClick={() => setF({ ...EXEMPLE })}>Remplir avec un exemple</button></div>
      </form>
      <h2 className="h4">Mon registre ({lignes.length})</h2>
      {lignes.length === 0 ? <p className="module-note">Aucun traitement pour l’instant. Ajoute le premier ci-dessus.</p> : (
        <div className="table-wrap"><table className="table table-cyber"><thead><tr>{COLONNES.map(([, t]) => <th key={t} scope="col">{t}</th>)}<th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead>
          <tbody>{lignes.map(l => <tr key={l.id}>{COLONNES.map(([k]) => <td key={k}>{l[k]}</td>)}<td><button type="button" className="btn btn-ligne btn-sm" onClick={() => setLignes(p => p.filter(x => x.id !== l.id))}>Supprimer</button></td></tr>)}</tbody></table></div>)}
      <div className="actions"><button type="button" className="btn btn-primary btn-facette" disabled={!lignes.length} onClick={exporter}>Exporter en CSV</button>
        <button type="button" className="btn btn-ligne" disabled={!lignes.length} onClick={() => window.print()}>Imprimer</button></div>
      <h2 className="h4">Mentions légales</h2>
      <div className="formulaire-plateforme">
        <label>Nom de l’organisme<input className="form-control" maxLength={100} value={org.nom} onChange={e => setOrg({ ...org, nom: e.target.value })} /></label>
        <label>Adresse<input className="form-control" maxLength={160} value={org.adresse} onChange={e => setOrg({ ...org, adresse: e.target.value })} /></label>
        <label>E-mail de contact<input className="form-control" type="email" maxLength={100} value={org.contact} onChange={e => setOrg({ ...org, contact: e.target.value })} /></label>
      </div>
      <pre className="mentions" aria-label="Texte des mentions légales">{mentions}</pre>
      <div className="actions"><button type="button" className="btn btn-ligne" onClick={() => { void navigator.clipboard?.writeText(mentions).then(() => notifier('Texte copié.')).catch(() => notifier('Copie impossible : sélectionne le texte à la main.', 'alerte')); }}>Copier le texte</button>
        <button type="button" className="btn btn-ligne" onClick={() => telecharger(`mentions-${nomFichier(org.nom || 'organisme')}.txt`, mentions)}>Télécharger</button></div>
    </Module>
  );
}
