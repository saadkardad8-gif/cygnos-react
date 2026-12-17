import Image from './Img';
import { useEffect, useState } from 'react';
import { Container, Nav, NavDropdown, Navbar } from 'react-bootstrap';
import BoutonTheme from './BoutonTheme';
import BoutonRecherche from './BoutonRecherche';
import { Link, useLocation } from 'react-router-dom';
import { PAGES, type Page } from '@/lib/pages';

const LIENS: Page[] = ['accueil', 'apropos', 'domaines', 'evenements', 'cyberlab', 'equipe'];
const PLUS: Page[] = ['actualites', 'ressources', 'quiz', 'chasse', 'plateforme'];

export default function BarreNavigation() {
  const [ouvert, setOuvert] = useState(false);
  const { pathname, key } = useLocation();
  const actif = (id: Page) => pathname.replace(/(.)\/$/, '$1') === PAGES[id][0];
  // Le menu mobile se referme dès qu'on change de page (et reste ouvert quand on déplie « Plus »).
  useEffect(() => setOuvert(false), [key]);
  const lien = (id: Page) => ({ as: Link, to: PAGES[id][0], className: actif(id) ? 'actif' : '', 'aria-current': actif(id) ? 'page' as const : undefined });

  return (
    <Navbar expand="xl" fixed="top" variant="dark" className="barre-haut" expanded={ouvert} onToggle={setOuvert} aria-label="Navigation principale">
      <Container>
        <div className="d-flex align-items-center">
          <Link className="marque" to="/" aria-label="CYGNOS – retour à l’accueil">
            <Image src="/images/cygnos-loup-logo.webp" alt="" width={300} height={292} priority /><span>CYGNOS</span>
          </Link>
        </div>
        <div className="d-flex align-items-center gap-2 ms-auto order-xl-last d-xl-none">
          <BoutonRecherche />
          <BoutonTheme />
          <Navbar.Toggle aria-controls="menu-principal" aria-label={ouvert ? 'Fermer le menu' : 'Ouvrir le menu'} />
        </div>
        <Navbar.Collapse id="menu-principal" className="justify-content-end">
          <Nav>
            {LIENS.map(id => <Nav.Link key={id} {...lien(id)}>{PAGES[id][1]}</Nav.Link>)}
            <NavDropdown title="Plus" id="menu-plus" menuVariant="dark" className={PLUS.some(actif) ? 'actif' : ''}>
              {PLUS.map(id => <NavDropdown.Item key={id} as={Link} to={PAGES[id][0]} active={actif(id)}>{PAGES[id][1]}</NavDropdown.Item>)}
            </NavDropdown>
            <Nav.Item className="nav-cta"><Nav.Link {...lien('rejoindre')}>{PAGES.rejoindre[1]}</Nav.Link></Nav.Item>
          </Nav>
          <BoutonRecherche className="d-none d-xl-inline-flex" />
          <BoutonTheme className="d-none d-xl-inline-flex" />
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}
