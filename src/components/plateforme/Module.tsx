import { Link } from 'react-router-dom';
import { Container } from 'react-bootstrap';
import { parId } from '@/lib/plateforme';

/** Cadre commun des 12 modules : fil d'Ariane, titre, offre, et rappel que les données restent dans ce navigateur. */
export default function Module({ id, children, note = true }: { id: string; children: React.ReactNode; note?: boolean }) {
  const m = parId(id);
  return (
    <section className="sec module" aria-labelledby={`t-${id}`}>
      <Container>
        <p className="module-fil"><Link to="/plateforme">Plateforme</Link> › Module {m.n}</p>
        <div className="tete">
          <h1 className="h2" id={`t-${id}`}>{m.titre}</h1>
          <p className="chapo">{m.accroche}</p>
          <span className={`badge-offre offre-${m.offre === 'Gratuit' ? 'g' : m.offre === 'Pro' ? 'p' : 'e'}`}>Offre {m.offre}</span>
        </div>
        {children}
        {note && <p className="module-note">Mode découverte : tes saisies restent dans ce navigateur et ne sont envoyées à aucun serveur.</p>}
      </Container>
    </section>
  );
}
