import { Link } from 'react-router-dom';

export default function Introuvable() {
  return (
    <main id="contenu" className="bo-log">
      <div className="carte">
        <h1>Page introuvable</h1>
        <p>Cette adresse n’existe pas ou a été déplacée.</p>
        <Link className="btn btn-primary btn-facette" to="/">Retour à l’accueil</Link>
      </div>
    </main>
  );
}
