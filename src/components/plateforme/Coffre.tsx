import { useCallback, useEffect, useRef, useState } from 'react';
import { telecharger } from '@/lib/stockage';
import { useToast } from '../ToastProvider';
import Module from './Module';

type Entree = { id: string; site: string; identifiant: string; mdp: string; note: string };
type Blob = { v: 1; sel: string; iv: string; data: string };
const CLE = 'cygnos-coffre';
const ITER = 600_000;
const b64 = (u: Uint8Array) => { let s = ''; u.forEach(c => (s += String.fromCharCode(c))); return btoa(s); };
const deb64 = (t: string) => Uint8Array.from(atob(t), c => c.charCodeAt(0));
const cryptoOk = typeof crypto !== 'undefined' && !!crypto.subtle;
const lireBlob = (): Blob | null => { try { const v = JSON.parse(localStorage.getItem(CLE) ?? 'null'); return v && v.v === 1 && typeof v.sel === 'string' && typeof v.iv === 'string' && typeof v.data === 'string' ? v : null; } catch { return null; } };
async function deriver(mdp: string, sel: Uint8Array) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(mdp), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sel as BufferSource, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function chiffrer(cle: CryptoKey, sel: Uint8Array, entrees: Entree[]): Promise<Blob> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cle, new TextEncoder().encode(JSON.stringify(entrees))));
  return { v: 1, sel: b64(sel), iv: b64(iv), data: b64(data) };
}
function generer(n = 20) {
  const jeu = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!#$%&*+-=?@';
  const lim = 256 - (256 % jeu.length); let out = '';
  while (out.length < n) { const b = crypto.getRandomValues(new Uint8Array(32)); for (const x of b) { if (x < lim && out.length < n) out += jeu[x % jeu.length]; } }
  return out;
}

/** Module 9 : coffre de mots de passe. Tout est chiffré (AES-256-GCM, clé dérivée par PBKDF2) avant d'être écrit dans ce navigateur ; le mot de passe maître n'est jamais enregistré. */
export default function Coffre() {
  const [etat, setEtat] = useState<'absent' | 'verrouille' | 'ouvert'>(() => (lireBlob() ? 'verrouille' : 'absent'));
  const [mdp, setMdp] = useState(''); const [mdp2, setMdp2] = useState(''); const [erreur, setErreur] = useState(''); const [occupe, setOccupe] = useState(false);
  const [entrees, setEntrees] = useState<Entree[]>([]);
  const [f, setF] = useState({ site: '', identifiant: '', mdp: '', note: '' });
  const [visible, setVisible] = useState<string | null>(null);
  const cle = useRef<CryptoKey | null>(null); const sel = useRef<Uint8Array | null>(null); const minuteur = useRef<number>(0);
  const notifier = useToast();

  const verrouiller = useCallback(() => { cle.current = null; sel.current = null; setEntrees([]); setVisible(null); setMdp(''); setMdp2(''); setEtat(lireBlob() ? 'verrouille' : 'absent'); }, []);
  const armer = useCallback(() => { window.clearTimeout(minuteur.current); minuteur.current = window.setTimeout(() => { verrouiller(); notifier('Coffre verrouillé après 5 minutes d’inactivité.', 'alerte'); }, 5 * 60_000); }, [verrouiller, notifier]);
  useEffect(() => { if (etat !== 'ouvert') return; armer(); const ev = ['pointerdown', 'keydown']; ev.forEach(e => window.addEventListener(e, armer)); return () => { window.clearTimeout(minuteur.current); ev.forEach(e => window.removeEventListener(e, armer)); }; }, [etat, armer]);
  useEffect(() => () => { cle.current = null; }, []);

  const sauver = async (liste: Entree[]) => { if (!cle.current || !sel.current) return; try { localStorage.setItem(CLE, JSON.stringify(await chiffrer(cle.current, sel.current, liste))); } catch { notifier('Enregistrement impossible : stockage plein ou interdit.', 'erreur'); } };
  const creer = async (e: React.FormEvent) => {
    e.preventDefault(); setErreur('');
    if (mdp.length < 12) { setErreur('Le mot de passe maître doit faire au moins 12 caractères.'); return; }
    if (mdp !== mdp2) { setErreur('Les deux mots de passe ne sont pas identiques.'); return; }
    setOccupe(true);
    try { sel.current = crypto.getRandomValues(new Uint8Array(16)); cle.current = await deriver(mdp, sel.current); await sauver([]); setEntrees([]); setMdp(''); setMdp2(''); setEtat('ouvert'); }
    catch { setErreur('Le chiffrement a échoué sur ce navigateur.'); } finally { setOccupe(false); }
  };
  const ouvrir = async (e: React.FormEvent) => {
    e.preventDefault(); setErreur(''); const b = lireBlob(); if (!b) { verrouiller(); return; } setOccupe(true);
    try { const s = deb64(b.sel); const k = await deriver(mdp, s); const clair = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64(b.iv) as BufferSource }, k, deb64(b.data) as BufferSource);
      const liste = JSON.parse(new TextDecoder().decode(clair)) as Entree[]; sel.current = s; cle.current = k; setEntrees(liste); setMdp(''); setEtat('ouvert'); }
    catch { setErreur('Mot de passe maître incorrect, ou coffre abîmé.'); } finally { setOccupe(false); }
  };
  const ajouter = async (e: React.FormEvent) => {
    e.preventDefault(); if (!f.site.trim() || !f.mdp) { notifier('Le site et le mot de passe sont obligatoires.', 'alerte'); return; }
    const liste = [...entrees, { ...f, id: `e${Date.now()}` }]; setEntrees(liste); setF({ site: '', identifiant: '', mdp: '', note: '' }); await sauver(liste); notifier('Entrée enregistrée et chiffrée.');
  };
  const supprimer = async (id: string) => { const liste = entrees.filter(x => x.id !== id); setEntrees(liste); await sauver(liste); };
  const copier = async (t: string) => { try { await navigator.clipboard.writeText(t); notifier('Copié. Le presse-papiers sera vidé dans 20 secondes.'); window.setTimeout(() => { void navigator.clipboard.writeText('').catch(() => {}); }, 20_000); } catch { notifier('Copie impossible sur ce navigateur.', 'erreur'); } };
  const importer = async (fichier: File | undefined) => {
    if (!fichier) return; try { if (fichier.size > 2_000_000) throw new Error(); const v = JSON.parse(await fichier.text());
      if (!(v && v.v === 1 && typeof v.sel === 'string' && typeof v.iv === 'string' && typeof v.data === 'string')) throw new Error();
      if (lireBlob() && !confirm('Remplacer le coffre actuel par ce fichier ?')) return; localStorage.setItem(CLE, JSON.stringify({ v: 1, sel: v.sel, iv: v.iv, data: v.data })); verrouiller(); setEtat('verrouille'); notifier('Coffre importé. Déverrouille-le avec son mot de passe maître.'); }
    catch { notifier('Ce fichier n’est pas un coffre CYGNOS valide.', 'erreur'); }
  };

  if (!cryptoOk) return <Module id="coffre" note={false}><p className="alerte-info" role="alert">Ton navigateur bloque le chiffrement sur cette adresse. Ouvre le site en HTTPS (ou sur localhost) pour utiliser le coffre.</p></Module>;
  return (
    <Module id="coffre" note={false}>
      <p className="alerte-info" role="note">Le coffre est chiffré dans <b>ce navigateur</b> : si tu perds le mot de passe maître, personne ne peut récupérer tes données. Exporte une copie chiffrée de temps en temps.</p>
      {etat === 'absent' && (
        <form className="formulaire-plateforme" onSubmit={creer}><h2 className="h4">Créer ton coffre</h2>
          <label>Mot de passe maître (12 caractères minimum)<input className="form-control" type="password" autoComplete="new-password" value={mdp} onChange={e => setMdp(e.target.value)} /></label>
          <label>Confirme-le<input className="form-control" type="password" autoComplete="new-password" value={mdp2} onChange={e => setMdp2(e.target.value)} /></label>
          {erreur && <p className="erreur-champ" role="alert">{erreur}</p>}
          <div className="actions"><button className="btn btn-primary btn-facette" type="submit" disabled={occupe}>{occupe ? 'Chiffrement…' : 'Créer le coffre'}</button>
            <label className="btn btn-ligne">Importer un coffre<input type="file" accept="application/json,.json" hidden onChange={e => { void importer(e.target.files?.[0]); e.target.value = ''; }} /></label></div>
        </form>)}
      {etat === 'verrouille' && (
        <form className="formulaire-plateforme" onSubmit={ouvrir}><h2 className="h4">Coffre verrouillé</h2>
          <label>Mot de passe maître<input className="form-control" type="password" autoComplete="current-password" value={mdp} onChange={e => setMdp(e.target.value)} /></label>
          {erreur && <p className="erreur-champ" role="alert">{erreur}</p>}
          <div className="actions"><button className="btn btn-primary btn-facette" type="submit" disabled={occupe || !mdp}>{occupe ? 'Déverrouillage…' : 'Déverrouiller'}</button>
            <label className="btn btn-ligne">Importer un coffre<input type="file" accept="application/json,.json" hidden onChange={e => { void importer(e.target.files?.[0]); e.target.value = ''; }} /></label></div>
        </form>)}
      {etat === 'ouvert' && <>
        <div className="actions"><button type="button" className="btn btn-primary btn-sm" onClick={verrouiller}>Verrouiller</button>
          <button type="button" className="btn btn-ligne btn-sm" onClick={() => { const b = lireBlob(); if (b) telecharger('coffre-cygnos-chiffre.json', JSON.stringify(b), 'application/json'); }}>Exporter (chiffré)</button></div>
        <h2 className="h4">Ajouter une entrée</h2>
        <form className="formulaire-plateforme" onSubmit={ajouter}>
          <label>Site ou service<input className="form-control" maxLength={80} value={f.site} onChange={e => setF({ ...f, site: e.target.value })} /></label>
          <label>Identifiant<input className="form-control" maxLength={80} autoComplete="off" value={f.identifiant} onChange={e => setF({ ...f, identifiant: e.target.value })} /></label>
          <label>Mot de passe<span className="champ-ligne"><input className="form-control" maxLength={200} autoComplete="off" value={f.mdp} onChange={e => setF({ ...f, mdp: e.target.value })} /><button type="button" className="btn btn-ligne btn-sm" onClick={() => setF({ ...f, mdp: generer() })}>Générer</button></span></label>
          <label>Note<input className="form-control" maxLength={200} value={f.note} onChange={e => setF({ ...f, note: e.target.value })} /></label>
          <div className="actions"><button className="btn btn-primary btn-facette" type="submit">Enregistrer</button></div>
        </form>
        <h2 className="h4">Mes entrées ({entrees.length})</h2>
        {entrees.length === 0 ? <p className="module-note">Le coffre est vide.</p> : <ul className="cartes-liste">{entrees.map(x => (
          <li key={x.id} className="carte-simple"><h3 className="h6">{x.site}</h3><p className="meta">{x.identifiant || 'Sans identifiant'}{x.note ? ` · ${x.note}` : ''}</p>
            <p><code>{visible === x.id ? x.mdp : '••••••••••••'}</code></p>
            <div className="actions"><button type="button" className="btn btn-ligne btn-sm" onClick={() => setVisible(v => (v === x.id ? null : x.id))}>{visible === x.id ? 'Masquer' : 'Afficher'}</button>
              <button type="button" className="btn btn-ligne btn-sm" onClick={() => void copier(x.mdp)}>Copier le mot de passe</button>
              <button type="button" className="btn btn-ligne btn-sm" onClick={() => void supprimer(x.id)}>Supprimer</button></div></li>))}</ul>}
      </>}
    </Module>
  );
}
