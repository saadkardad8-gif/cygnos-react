import Image from './Img';
import { Col, Container, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { PAGES } from '@/lib/pages';
import BoutonInstaller from './BoutonInstaller';

export default function PiedDePage() {
  const annee = new Date().getFullYear();
  return (
    <footer className="pied">
      <Container>
        <Row className="gx-lg-5 gy-5">
          <Col lg={5}>
            <div className="pied-logos">
              <span className="logo-cygnos">
                <Image src="/images/cygnos-loup-logo.webp" alt="" width={300} height={292} loading="eager" />
                <b>CYGNOS</b>
              </span>
            </div>
            <p>CYGNOS, le club de cybersécurité de l’Institut supérieur d’ingénierie et des affaires.</p>
            <ul className="pied-reperes" aria-label="Le club en bref">
              <li>Club d’étudiants</li>
              <li>Ateliers et CTF</li>
              <li>Éthique et légalité</li>
            </ul>
          </Col>
          <Col sm={6} lg={4}>
            <h3>Navigation</h3>
            <ul>
              {(['accueil', 'apropos', 'domaines', 'evenements', 'cyberlab', 'equipe', 'rejoindre'] as const)
                .map(id => <li key={id}><Link to={PAGES[id][0]}>{PAGES[id][1]}</Link></li>)}
            </ul>
          </Col>
          <Col sm={6} lg={3}>
            <h3>Le club</h3>
            <ul>
              <li><Link to={PAGES.actualites[0]}>Actualités</Link></li>
              <li><Link to={`${PAGES.evenements[0]}#arene`}>Cyber Arena</Link></li>
              <li><Link to={PAGES.ressources[0]}>Ressources pour apprendre</Link></li>
              <li><Link to={PAGES.rejoindre[0]}>Nous contacter</Link></li>
              <li><Link to={PAGES.cyberlab[0]}>Laboratoire de cybersécurité</Link></li>
              <li><Link to={PAGES.rejoindre[0]}>Envoyer ma candidature</Link></li>
              <li><Link to={PAGES.chasse[0]}>Chasse au flag</Link></li>
              <li><Link to={PAGES.plateforme[0]}>Plateforme CYGNOS</Link></li>
              <li><Link to="/admin" rel="nofollow">Administration</Link></li>
            </ul>
          </Col>
        </Row>
        <div className="pied-bas">
          <span>© {annee} CYGNOS – Club de cybersécurité de l’ISGA. Tous droits réservés.</span>
          <nav className="pied-bas-liens" aria-label="Informations">
            <a href="#contenu">Retour en haut</a>
            <BoutonInstaller />
          </nav>
          <span className="pied-charte">Pratiquez la cybersécurité de façon éthique et légale.</span>
        </div>
        </Container>
    </footer>
  );
}
