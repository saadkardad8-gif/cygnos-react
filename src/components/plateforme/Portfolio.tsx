import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DRAPEAUX, surChangement, trouves } from '@/lib/chasse';
import { base64url, lienSur, useStockage } from '@/lib/stockage';
import { useToast } from '../ToastProvider';
import Module from './Module';

type Profil = { pseudo: string; titre: string; bio: string; competences: string; github: string; linkedin: string; certificats: string; montrerDrapeaux: boolean };
const VIDE: Profil = { pseudo: '', titre: '', bio: '', competences: '', github: '', linkedin: '', certificats: '', montrerDrapeaux: true };
type Public = Omit<Profil, 'montrerDrapeaux'> & { drapeaux: number };

function Carte({ p }: { p: Public }) {
  const tags = p.competences.split(',').map(t => t.trim()).filter(Boolean).slice(0, 15);
  const certs = p.certificats.split('\n').map(t => t.trim()).filter(Boolean).slice(0, 10);
  const gh = lienSur(p.github), li = lienSur(p.linkedin);
  return (
    <article className="portfolio-carte" aria-label={`Portfolio de ${p.pseudo}`}>
      <h2>{p.pseudo || 'Ton pseudo'}</h2>
      <p className="portfolio-titre">{p.titre || 'Étudiant en cybersécurité'}</p>
      {p.bio && <p>{p.bio}</p>}
      {tags.length > 0 && <ul className="portfolio-tags">{tags.map(t => <li key={t}>{t}</li>)}</ul>}
      {p.drapeaux >= 0 && <p className="portfolio-flags"><b>{p.drapeaux}/{DRAPEAUX.length}</b> drapeaux de la chasse CYGNOS</p>}
      {certs.length > 0 && <><h3>Certificats</h3><ul>{certs.map(c => <li key={c}>{c}</li>)}</ul></>}
      {(gh || li) && <p className="portfolio-liens">{gh && <a href={gh} target="_blank" rel="noopener noreferrer nofollow">GitHub</a>}{li && <a href={li} target="_blank" rel="noopener noreferrer nofollow">LinkedIn</a>}</p>}
    </article>
  );
}

/** Module 1 : portfolio cyber. Le profil est encodé dans l'adresse du lien partagé : aucun serveur, rien n'est stocké ailleurs. */
export default function Portfolio() {
  const [profil, setProfil] = useStockage<Profil>('portfolio', VIDE);
  const [faits, setFaits] = useState(() => trouves().length);
  const notifier = useToast();
  useEffect(() => surChangement(() => setFaits(trouves().length)), []);
  const [partage, setPartage] = useState<Public | null>(() => {
    const m = location.hash.match(/^#p=(.+)$/); return m ? base64url.decoder<Public>(m[1]) : null;
  });
  useEffect(() => {
    const f = () => { const m = location.hash.match(/^#p=(.+)$/); setPartage(m ? base64url.decoder<Public>(m[1]) : null); };
    window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f);
  }, []);

  const publicProfil = useMemo<Public>(() => ({ pseudo: profil.pseudo.trim().slice(0, 40), titre: profil.titre.trim().slice(0, 80), bio: profil.bio.trim().slice(0, 400), competences: profil.competences.slice(0, 300),
    github: profil.github.trim().slice(0, 200), linkedin: profil.linkedin.trim().slice(0, 200), certificats: profil.certificats.slice(0, 600), drapeaux: profil.montrerDrapeaux ? faits : -1 }), [profil, faits]);
  const lien = `${location.origin}${location.pathname}#p=${base64url.encoder(publicProfil)}`;
  const champ = (k: keyof Profil) => ({ value: profil[k] as string, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setProfil({ ...profil, [k]: e.target.value }) });
  const copier = async () => { try { await navigator.clipboard.writeText(lien); notifier('Lien copié : envoie-le à qui tu veux.'); } catch { notifier(lien, 'alerte'); } };

  if (partage && typeof partage.pseudo === 'string') return (
    <Module id="portfolio" note={false}>
      <Carte p={{ ...partage, pseudo: String(partage.pseudo).slice(0, 40), titre: String(partage.titre ?? '').slice(0, 80), bio: String(partage.bio ?? '').slice(0, 400), competences: String(partage.competences ?? '').slice(0, 300), github: String(partage.github ?? ''), linkedin: String(partage.linkedin ?? ''), certificats: String(partage.certificats ?? '').slice(0, 600), drapeaux: Number(partage.drapeaux ?? -1) }} />
      <p className="module-note">Ce portfolio est contenu dans le lien : il n’est stocké nulle part. <Link to="/portfolio" onClick={() => setPartage(null)}>Créer le mien</Link></p>
    </Module>
  );

  return (
    <Module id="portfolio">
      <div className="portfolio-grille">
        <form className="formulaire-plateforme" onSubmit={e => e.preventDefault()} aria-label="Mon profil">
          <label>Pseudo<input className="form-control" maxLength={40} {...champ('pseudo')} /></label>
          <label>Titre<input className="form-control" maxLength={80} placeholder="Étudiant en réseaux, passionné de CTF" {...champ('titre')} /></label>
          <label>Présentation<textarea className="form-control" rows={3} maxLength={400} {...champ('bio')} /></label>
          <label>Compétences (séparées par des virgules)<input className="form-control" maxLength={300} placeholder="Linux, Wireshark, SQL, Python" {...champ('competences')} /></label>
          <label>Certificats et réussites (un par ligne)<textarea className="form-control" rows={3} maxLength={600} {...champ('certificats')} /></label>
          <label>Lien GitHub<input className="form-control" type="url" placeholder="https://github.com/…" {...champ('github')} /></label>
          <label>Lien LinkedIn<input className="form-control" type="url" placeholder="https://www.linkedin.com/in/…" {...champ('linkedin')} /></label>
          <label className="case"><input type="checkbox" checked={profil.montrerDrapeaux} onChange={e => setProfil({ ...profil, montrerDrapeaux: e.target.checked })} /> Afficher mes drapeaux de la chasse ({faits}/{DRAPEAUX.length})</label>
          <div className="actions">
            <button type="button" className="btn btn-primary btn-facette" onClick={copier} disabled={!profil.pseudo.trim()}>Copier mon lien public</button>
            <button type="button" className="btn btn-ligne" onClick={() => window.print()}>Imprimer / PDF</button>
          </div>
        </form>
        <div><h2 className="h5">Aperçu public</h2><Carte p={publicProfil} /></div>
      </div>
    </Module>
  );
}
