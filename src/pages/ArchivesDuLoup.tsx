import { Container } from 'react-bootstrap';

/** Page volontairement absente du menu : elle n'est mentionnée que dans robots.txt (troisième drapeau de la chasse). */
export default function ArchivesDuLoup() {
  return (
    <section className="sec chasse" aria-labelledby="t-archives">
      <Container>
        <div className="tete">
          <h1 className="h2" id="t-archives">Archives du loup</h1>
          <p className="chapo">Cette page n’est pas indexée : les moteurs de recherche ne devraient pas la voir. Vous, vous avez lu <code>robots.txt</code>.</p>
        </div>
        <p className="chasse-secret">Drapeau : <code>CYGNOS{'{'}robots_ne_gardent_rien{'}'}</code></p>
        <p className="chasse-bas">Rendez-vous sur la page « Chasse au flag » pour le valider. Un fichier robots.txt n’est pas une protection : n’y cachez jamais rien de sensible.</p>
      </Container>
    </section>
  );
}
