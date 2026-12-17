import { Link } from 'react-router-dom';
import { Container } from 'react-bootstrap';
import { MODULES, OFFRES } from '@/lib/plateforme';

/** Page d'accueil de la plateforme : les 12 modules et les trois offres. */
export default function Plateforme() {
  return (
    <section className="sec plateforme" aria-labelledby="t-plateforme">
      <Container>
        <div className="tete">
          <h1 className="h2" id="t-plateforme">La plateforme CYGNOS</h1>
          <p className="chapo">Un seul espace pour apprendre, s’entraîner, trouver un stage et faire vivre un club ou une école. Douze modules, que tu peux essayer dès maintenant.</p>
        </div>
        <ul className="modules-grille">
          {MODULES.map(m => (
            <li key={m.id}>
              <Link to={m.chemin} className="module-carte">
                <span className="module-num">{String(m.n).padStart(2, '0')}</span>
                <b>{m.titre}</b>
                <span>{m.accroche}</span>
                <em className={`badge-offre offre-${m.offre === 'Gratuit' ? 'g' : m.offre === 'Pro' ? 'p' : 'e'}`}>{m.offre}</em>
              </Link>
            </li>
          ))}
        </ul>
        <h2 className="h3" id="offres">Les offres</h2>
        <div className="offres">
          {OFFRES.map(o => (
            <article key={o.nom} className={`offre${o.nom === 'Pro' ? ' offre-vedette' : ''}`}>
              <h3>{o.nom}</h3>
              <p className="offre-prix">{o.prix}</p>
              <p className="offre-pour">{o.pour}</p>
              <ul>{o.inclus.map(i => <li key={i}>{i}</li>)}</ul>
            </article>
          ))}
        </div>
        <p className="module-note">Les modules fonctionnent ici en mode découverte, dans ton navigateur. La version hébergée, avec comptes et données partagées entre les membres d’une organisation, arrive avec le serveur du club.</p>
      </Container>
    </section>
  );
}
