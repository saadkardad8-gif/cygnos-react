import { lazy, Suspense } from 'react';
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

export default function App() {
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
