import { useEffect, useState } from 'react';
import { sha256 } from '@/lib/chasse';
import { chemin } from '@/lib/base';
import Module from './Module';

type Registre = Record<string, { cours: string; date: string }>;
const norme = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
/** Empreinte d'une attestation : code + nom normalisé. Le registre public ne contient que ces empreintes, jamais les noms. */
export const empreinte = (code: string, nom: string) => sha256(`${code.trim().toUpperCase()}|${norme(nom)}`);
const nouveauCode = () => { const a = new Uint8Array(4); crypto.getRandomValues(a); return 'CYG-' + new Date().getFullYear() + '-' + Array.from(a, x => x.toString(16).padStart(2, '0')).join('').toUpperCase(); };

/** Module 12 : vérification publique d'attestations + émission pour le bureau (génère l'empreinte à ajouter au registre). */
export default function Certificats() {
  const [onglet, setOnglet] = useState<'verifier' | 'emettre'>('verifier');
  const [reg, setReg] = useState<Registre | null>(null); const [panne, setPanne] = useState(false);
  const [code, setCode] = useState(''); const [nom, setNom] = useState(''); const [res, setRes] = useState<{ ok: boolean; texte: string } | null>(null);
  const [e, setE] = useState({ nom: '', cours: '', date: new Date().toISOString().slice(0, 10), code: '' });
  useEffect(() => { fetch(chemin('certificats.json')).then(r => (r.ok ? r.json() : Promise.reject())).then((j: Registre) => setReg(j)).catch(() => setPanne(true)); }, []);
  const verifier = (ev: React.FormEvent) => {
    ev.preventDefault(); if (!reg) return;
    const f = reg[empreinte(code, nom)];
    setRes(f ? { ok: true, texte: `Attestation authentique : ${f.cours}, délivrée le ${new Date(f.date).toLocaleDateString('fr-FR')}.` } : { ok: false, texte: 'Aucune attestation ne correspond à ce code et à ce nom. Vérifie l’orthographe, ou demande-la au club.' });
  };
  const valide = e.nom.trim().length >= 3 && e.cours.trim().length >= 3 && !!e.code;
  const ligne = valide ? `"${empreinte(e.code, e.nom)}": { "cours": ${JSON.stringify(e.cours.trim())}, "date": "${e.date}" }` : '';
  return (
    <Module id="certificats" note={false}>
      <div className="labs-onglets" role="tablist">
        <button role="tab" type="button" aria-selected={onglet === 'verifier'} className={onglet === 'verifier' ? 'actif' : ''} onClick={() => setOnglet('verifier')}>Vérifier une attestation</button>
        <button role="tab" type="button" aria-selected={onglet === 'emettre'} className={onglet === 'emettre' ? 'actif' : ''} onClick={() => setOnglet('emettre')}>Délivrer (bureau)</button>
      </div>
      {onglet === 'verifier' ? (
        <form className="formulaire-plateforme" onSubmit={verifier} role="tabpanel">
          <p>Saisis le code écrit sur l’attestation et le nom de la personne. Pour essayer : code <code>CYG-DEMO-0001</code>, nom <code>Exemple Étudiant</code>.</p>
          <label>Code de l’attestation<input className="form-control" value={code} onChange={e2 => setCode(e2.target.value)} maxLength={30} autoComplete="off" spellCheck={false} /></label>
          <label>Nom complet<input className="form-control" value={nom} onChange={e2 => setNom(e2.target.value)} maxLength={80} autoComplete="off" /></label>
          {panne && <p className="erreur-champ" role="alert">Le registre n’a pas pu être chargé. Vérifie ta connexion.</p>}
          <div className="actions"><button className="btn btn-primary btn-facette" type="submit" disabled={!reg || code.trim().length < 6 || nom.trim().length < 3}>Vérifier</button></div>
          {res && <p className={`chasse-retour ${res.ok ? 'ok' : 'non'}`} role="status">{res.texte}</p>}
          <p className="module-note">Le registre public ne contient que des empreintes : il ne révèle ni les noms ni les cours de personne.</p>
        </form>
      ) : (
        <div role="tabpanel" className="formulaire-plateforme">
          <p>Réservé au bureau. Tu génères le code et l’empreinte, puis tu ajoutes la ligne au fichier <code>public/certificats.json</code> du dépôt : l’attestation devient alors vérifiable par tous.</p>
          <label>Nom complet de la personne<input className="form-control" maxLength={80} value={e.nom} onChange={ev => setE({ ...e, nom: ev.target.value })} /></label>
          <label>Formation ou événement<input className="form-control" maxLength={100} value={e.cours} onChange={ev => setE({ ...e, cours: ev.target.value })} /></label>
          <label>Date<input className="form-control" type="date" value={e.date} onChange={ev => setE({ ...e, date: ev.target.value })} /></label>
          <div className="actions"><button type="button" className="btn btn-ligne" onClick={() => setE({ ...e, code: nouveauCode() })}>Générer un code</button></div>
          {valide && <>
            <div className="attestation" id="attestation"><p>Club CYGNOS · ISGA</p><h2>Attestation</h2><p>décernée à</p><p className="att-nom">{e.nom.trim()}</p><p>pour : {e.cours.trim()}</p><p>le {new Date(e.date).toLocaleDateString('fr-FR')}</p><p>Code de vérification : <b>{e.code}</b></p><p className="att-verif">Vérifier sur le site du club, page Certificats.</p></div>
            <p>Ligne à ajouter au registre :</p><pre className="lab-code">{ligne}</pre>
            <div className="actions"><button type="button" className="btn btn-primary btn-facette" onClick={() => window.print()}>Imprimer l’attestation</button>
              <button type="button" className="btn btn-ligne" onClick={() => { void navigator.clipboard?.writeText(ligne); }}>Copier la ligne</button></div></>}
        </div>
      )}
    </Module>
  );
}
