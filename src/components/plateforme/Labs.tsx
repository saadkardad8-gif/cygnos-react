import { useState } from 'react';
import { sha256 } from '@/lib/chasse';
import { useStockage } from '@/lib/stockage';
import Module from './Module';

type Lab = { id: string; titre: string; niveau: string; objectif: string; indices: string[]; empreinte: string };
const LABS: Lab[] = [
  { id: 'sql', titre: 'Le formulaire trop confiant', niveau: 'Facile', objectif: 'Connecte-toi en tant qu’admin sans connaître son mot de passe.', indices: ['Regarde la requête construite sous le formulaire : tes mots y sont collés tels quels.', 'Une apostrophe ferme le texte. Que se passe-t-il après ?', 'Essaie  admin\'--  ou  \' OR \'1\'=\'1  dans le champ identifiant.'], empreinte: 'b09eaf640dcc279e1fadf16a0cb684a4964139ac7b02771804ec2126f86d638d' },
  { id: 'xss', titre: 'La recherche qui répète tout', niveau: 'Facile', objectif: 'Fais « exécuter » un script par la page de résultats.', indices: ['La page recopie ta recherche dans son HTML sans la filtrer.', 'Une balise script ou un attribut onerror suffisent.', 'Essaie  <img src=x onerror=alert(1)>  ou  <script>alert(1)</script>.'], empreinte: 'b295c383569a87459b2585066fee1188a0919e57e38e37726305f59094476948' },
  { id: 'crypto', titre: 'Le message de César', niveau: 'Moyen', objectif: 'Déchiffre le message pour trouver le drapeau.', indices: ['C’est un chiffre par décalage : chaque lettre est remplacée par une autre, toujours du même nombre de rangs.', 'Le décalage est petit, inférieur à 10.', 'Essaie de décaler les lettres de 3 rangs en arrière.'], empreinte: '46ae7371e1199bc382e00cb83c3137cc89bde4dc3fb0dea3abe62411e5717b68' },
  { id: 'idor', titre: 'Le profil des autres', niveau: 'Moyen', objectif: 'Consulte le profil d’un autre utilisateur, celui qui détient le drapeau.', indices: ['Ton profil porte un numéro dans l’adresse.', 'Le serveur ne vérifie pas que ce numéro est bien le tien.', 'Essaie les numéros 1, 2, 3… Le compte « admin » est le premier.'], empreinte: '0a07af7a757987dd90e7381e77dcfcebead0e18b204bd9b1ba5428433787bf01' }
];
// Les labs sont de petites simulations : rien n'est envoyé, rien n'attaque quoi que ce soit.
function LabSql() {
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [rep, setRep] = useState<string | null>(null);
  const requete = `SELECT * FROM utilisateurs WHERE nom = '${u}' AND mdp = '${p}'`;
  const envoyer = (e: React.FormEvent) => { e.preventDefault(); const contourne = /'\s*or\s*'?1'?\s*=\s*'?1/i.test(u + p) || /^\s*admin\s*'\s*(--|#)/i.test(u); setRep(contourne ? 'Connecté en tant que admin. Drapeau : CYGNOS{sql_injection_ok}' : 'Identifiants incorrects.'); };
  return (<form onSubmit={envoyer} className="lab-zone"><label>Identifiant<input className="form-control" value={u} onChange={e => setU(e.target.value)} autoComplete="off" spellCheck={false} /></label>
    <label>Mot de passe<input className="form-control" value={p} onChange={e => setP(e.target.value)} autoComplete="off" spellCheck={false} /></label>
    <pre className="lab-code" aria-label="Requête exécutée par le serveur">{requete}</pre>
    <button className="btn btn-primary btn-sm" type="submit">Se connecter</button>{rep && <p className="lab-rep" role="status">{rep}</p>}</form>);
}
function LabXss() {
  const [q, setQ] = useState(''); const [fait, setFait] = useState<string | null>(null);
  const declenche = /<\s*script[\s>]|on(error|load|mouseover|focus)\s*=/i.test(q);
  const chercher = (e: React.FormEvent) => { e.preventDefault(); setFait(q); };
  return (<form onSubmit={chercher} className="lab-zone"><label>Recherche<input className="form-control" value={q} onChange={e => { setQ(e.target.value); setFait(null); }} autoComplete="off" spellCheck={false} /></label>
    <button className="btn btn-primary btn-sm" type="submit">Chercher</button>
    {fait !== null && <><pre className="lab-code" aria-label="HTML renvoyé par le serveur">{`<h2>Résultats pour : ${fait}</h2>`}</pre>
      {declenche ? <p className="lab-rep" role="status">Une fenêtre « 1 » aurait été affichée : ton code s’est exécuté. Drapeau : CYGNOS{'{xss_reflechi_ok}'}</p> : <p className="lab-rep" role="status">Aucun résultat.</p>}</>}</form>);
}
function LabCrypto() { return (<div className="lab-zone"><pre className="lab-code" aria-label="Message chiffré">Eudyr, oh gudshdx hvw FBJQRV{'{fhvdu_ghfrgh}'}</pre><p>Le message est chiffré par décalage. Décode-le, puis recopie le drapeau en clair ci-dessous.</p></div>); }
function LabIdor() {
  const [id, setId] = useState('7');
  const profils: Record<string, string> = { '1': 'admin : Drapeau CYGNOS{idor_decouvert}', '2': 'sara : étudiante, aucun secret ici', '7': 'toi : étudiant, profil personnel' };
  return (<div className="lab-zone"><label>Adresse simulée<div className="lab-url"><span>/api/profil?id=</span><input className="form-control" value={id} onChange={e => setId(e.target.value.replace(/\D/g, '').slice(0, 3))} inputMode="numeric" aria-label="Numéro de profil" /></div></label>
    <pre className="lab-code" aria-label="Réponse du serveur">{profils[id] ?? 'Profil introuvable.'}</pre></div>);
}
const ZONES: Record<string, () => React.ReactElement> = { sql: LabSql, xss: LabXss, crypto: LabCrypto, idor: LabIdor };

/** Module 4 : quatre mini-labs. On attaque une simulation dans la page, on récupère un drapeau, on le valide (comparé par empreinte). */
export default function Labs() {
  const [faits, setFaits] = useStockage<string[]>('labs', []);
  const [ouvert, setOuvert] = useState(LABS[0].id);
  const [saisie, setSaisie] = useState(''); const [retour, setRetour] = useState<{ ok: boolean; texte: string } | null>(null);
  const [nbIndices, setNbIndices] = useState(0);
  const lab = LABS.find(l => l.id === ouvert)!; const Zone = ZONES[lab.id];
  const choisir = (id: string) => { setOuvert(id); setSaisie(''); setRetour(null); setNbIndices(0); };
  const valider = (e: React.FormEvent) => {
    e.preventDefault();
    if (sha256(saisie.trim()) === lab.empreinte) { setFaits(f => f.includes(lab.id) ? f : [...f, lab.id]); setRetour({ ok: true, texte: 'Drapeau validé, lab réussi !' }); setSaisie(''); }
    else setRetour({ ok: false, texte: 'Ce n’est pas le bon drapeau. Il a la forme CYGNOS{…}.' });
  };
  return (
    <Module id="labs">
      <p className="module-note">Ce sont des simulations : tu t’entraînes sans attaquer aucun vrai système. N’essaie jamais ces techniques sur un site sans autorisation écrite.</p>
      <div className="labs-onglets" role="tablist" aria-label="Labs">
        {LABS.map(l => <button key={l.id} role="tab" type="button" aria-selected={l.id === ouvert} className={l.id === ouvert ? 'actif' : ''} onClick={() => choisir(l.id)}>{faits.includes(l.id) ? '✓ ' : ''}{l.titre}</button>)}
      </div>
      <div role="tabpanel" className="lab">
        <h2 className="h4">{lab.titre} <span className="etiquette">{lab.niveau}</span></h2>
        <p><b>Objectif :</b> {lab.objectif}</p>
        <Zone />
        <div className="lab-indices">{lab.indices.slice(0, nbIndices).map((t, i) => <p key={i} className="indice">Indice {i + 1} : {t}</p>)}
          {nbIndices < lab.indices.length && <button type="button" className="btn btn-ligne btn-sm" onClick={() => setNbIndices(n => n + 1)}>Un indice ({nbIndices}/{lab.indices.length})</button>}</div>
        <form onSubmit={valider} className="chasse-champ" aria-label="Valider le drapeau"><input className="form-control" value={saisie} onChange={e => setSaisie(e.target.value)} placeholder="CYGNOS{…}" aria-label="Drapeau" autoComplete="off" autoCapitalize="none" spellCheck={false} /><button className="btn btn-primary btn-facette" type="submit">Valider</button></form>
        <p className={`chasse-retour${retour ? (retour.ok ? ' ok' : ' non') : ''}`} role="status">{retour?.texte}</p>
      </div>
      <p>{faits.length}/{LABS.length} labs réussis.</p>
    </Module>
  );
}
