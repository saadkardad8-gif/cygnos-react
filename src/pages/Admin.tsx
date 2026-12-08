import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ConnexionAdmin from '@/components/admin/ConnexionAdmin';
import AdminApp from '@/components/admin/AdminApp';
import { appel, apiDisponible, SERVEUR_CLUB } from '@/lib/client';
import type { Moi } from '@/lib/roles';

type Etat = { phase: 'chargement' } | { phase: 'demo' } | { phase: 'connexion' } | { phase: 'admin'; moi: Moi };

/** Espace d'administration : même interface que sur le site Next.js, reliée au même serveur (/api/admin/...). */
export default function Admin() {
  const [etat, setEtat] = useState<Etat>({ phase: 'chargement' });

  const actualiser = useCallback(async () => {
    if (!(await apiDisponible())) {
      // Sans serveur ici (GitHub Pages) : l'administration se trouve sur le serveur du club.
      if (SERVEUR_CLUB) window.location.replace(`${SERVEUR_CLUB}/admin`);
      return setEtat({ phase: 'demo' });
    }
    const r = await appel<{ moi: Moi }>('/api/admin/moi');
    setEtat(r.ok && r.data.moi ? { phase: 'admin', moi: r.data.moi } : { phase: 'connexion' });
  }, []);

  useEffect(() => {
    document.title = 'Espace administration – CYGNOS';
    const meta = document.createElement('meta'); meta.name = 'robots'; meta.content = 'noindex, nofollow'; document.head.appendChild(meta);
    void actualiser();
    return () => { meta.remove(); document.title = 'CYGNOS – Club de cybersécurité de l’ISGA'; };
  }, [actualiser]);

  if (etat.phase === 'chargement') return <main id="contenu" className="bo-log"><div className="carte"><p role="status">Chargement…</p></div></main>;
  if (etat.phase === 'demo' && SERVEUR_CLUB) return (
    <main id="contenu" className="bo-log">
      <div className="carte">
        <h1>Espace administration</h1>
        <p role="status">Ouverture de l’administration sur le serveur du club…</p>
        <a className="btn btn-primary btn-facette" href={`${SERVEUR_CLUB}/admin`}>Ouvrir l’administration</a>
      </div>
    </main>
  );
  if (etat.phase === 'demo') return (
    <main id="contenu" className="bo-log">
      <div className="carte">
        <h1>Administration indisponible</h1>
        <p>Ce site n’est pas relié au serveur du club (mode démonstration) : la connexion et les données de l’administration ne sont pas accessibles. Voir LISEZMOI.md pour le brancher.</p>
        <Link className="btn btn-primary btn-facette" to="/">Retour à l’accueil</Link>
      </div>
    </main>
  );
  if (etat.phase === 'connexion') return <ConnexionAdmin configure individuel actualiser={actualiser} />;
  return <AdminApp key="admin" moiInitial={etat.moi} actualiser={actualiser} />;
}
