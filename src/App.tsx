import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ToastProvider } from './components/ToastProvider';
import CurseurCyber from './components/CurseurCyber';
import SansWifi from './components/SansWifi';
import EnregistrerHorsLigne from './components/EnregistrerHorsLigne';
import SectionTerminal from './components/SectionTerminal';
import Gabarit from './pages/Gabarit';
import Heros from './components/Heros';
import APropos from './components/APropos';
import Domaines from './components/Domaines';
import Actualites from './components/Actualites';
import Evenements from './components/Evenements';
const Arene = lazy(() => import('./components/Arene'));
const Quiz = lazy(() => import('./components/Quiz'));
import Ressources from './components/Ressources';
const CyberLab = lazy(() => import('./components/CyberLab'));
import Equipe from './components/Equipe';
const Candidature = lazy(() => import('./components/Candidature'));
import AvecContenu from './components/AvecContenu';
import { QUESTIONS_FAQ } from './lib/contenu';
import { PAGES } from './lib/pages';
const Admin = lazy(() => import('./pages/Admin'));
import Introuvable from './pages/Introuvable';
import ProchainEvenement from './components/ProchainEvenement';
import Palette from './components/Palette';
import PluieMatrix from './components/PluieMatrix';
const Chasse = lazy(() => import('./components/Chasse'));
const ArchivesDuLoup = lazy(() => import('./pages/ArchivesDuLoup'));
const Plateforme = lazy(() => import('./components/plateforme/Plateforme'));
const Portfolio = lazy(() => import('./components/plateforme/Portfolio'));
const Stages = lazy(() => import('./components/plateforme/Stages'));
const Mentorat = lazy(() => import('./components/plateforme/Mentorat'));
const Labs = lazy(() => import('./components/plateforme/Labs'));
const Parcours = lazy(() => import('./components/plateforme/Parcours'));
const Competition = lazy(() => import('./components/plateforme/Competition'));
const AuditPme = lazy(() => import('./components/plateforme/AuditPme'));
const Registre = lazy(() => import('./components/plateforme/Registre'));
const Coffre = lazy(() => import('./components/plateforme/Coffre'));
const Formations = lazy(() => import('./components/plateforme/Formations'));
const MarqueBlanche = lazy(() => import('./components/plateforme/MarqueBlanche'));
const Certificats = lazy(() => import('./components/plateforme/Certificats'));
import { appliquerMarque } from './lib/marque';

export default function App() {
  useEffect(() => { appliquerMarque(); }, []);
  return (
    <>
      <a className="passer-au-contenu" href="#contenu">Aller au contenu principal</a>
      <ToastProvider>
        <Suspense fallback={<p className="chargement-page" role="status">Chargement…</p>}>
        <Routes>
          <Route element={<Gabarit />}>
            <Route path={PAGES.accueil[0]} element={<><Heros /><AvecContenu>{(c, actualiser) => <><ProchainEvenement evenements={c.evenements} /><SectionTerminal equipe={c.equipe.map(m => ({ nom: m.nom, role: m.role }))} evenements={c.evenements.map(e => ({ titre: e.titre, type: e.type, date: e.date, lieu: e.lieu }))} nbRessources={c.ressources.length} actualiser={actualiser} /></>}</AvecContenu></>} />
            <Route path={PAGES.apropos[0]} element={<APropos />} />
            <Route path={PAGES.domaines[0]} element={<Domaines />} />
            <Route path={PAGES.evenements[0]} element={<AvecContenu>{c => <><Evenements evenements={c.evenements} /><Arene /></>}</AvecContenu>} />
            <Route path={PAGES.cyberlab[0]} element={<CyberLab />} />
            <Route path={PAGES.equipe[0]} element={<AvecContenu>{c => <Equipe equipe={c.equipe} />}</AvecContenu>} />
            <Route path={PAGES.actualites[0]} element={<AvecContenu>{c => <Actualites actualites={c.actualites} />}</AvecContenu>} />
            <Route path={PAGES.ressources[0]} element={<AvecContenu>{c => <Ressources ressources={c.ressources} />}</AvecContenu>} />
            <Route path={PAGES.quiz[0]} element={<Quiz />} />
            <Route path={PAGES.chasse[0]} element={<Chasse />} />
            <Route path={PAGES.plateforme[0]} element={<Plateforme />} />
            <Route path={PAGES.portfolio[0]} element={<Portfolio />} />
            <Route path={PAGES.stages[0]} element={<Stages />} />
            <Route path={PAGES.mentorat[0]} element={<Mentorat />} />
            <Route path={PAGES.labs[0]} element={<Labs />} />
            <Route path={PAGES.parcours[0]} element={<Parcours />} />
            <Route path={PAGES.competition[0]} element={<Competition />} />
            <Route path={PAGES.audit[0]} element={<AuditPme />} />
            <Route path={PAGES.registre[0]} element={<Registre />} />
            <Route path={PAGES.coffre[0]} element={<Coffre />} />
            <Route path={PAGES.formations[0]} element={<Formations />} />
            <Route path={PAGES.marque[0]} element={<MarqueBlanche />} />
            <Route path={PAGES.certificats[0]} element={<Certificats />} />
            <Route path={PAGES.rejoindre[0]} element={<Candidature questions={QUESTIONS_FAQ} />} />
          </Route>
          <Route path="/archives-du-loup" element={<ArchivesDuLoup />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Introuvable />} />
        </Routes>
        </Suspense>
        <CurseurCyber />
        <Palette />
        <PluieMatrix />
        <EnregistrerHorsLigne />
        <SansWifi />
      </ToastProvider>
    </>
  );
}
