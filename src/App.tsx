import { Route, Routes } from 'react-router-dom';
import { ToastProvider } from './components/ToastProvider';
import CurseurCyber from './components/CurseurCyber';
import Accueil from './pages/Accueil';
import Admin from './pages/Admin';
import Introuvable from './pages/Introuvable';

export default function App() {
  return (
    <>
      <a className="passer-au-contenu" href="#contenu">Aller au contenu principal</a>
      <ToastProvider>
        <Routes>
          <Route path="/" element={<Accueil />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Introuvable />} />
        </Routes>
        <CurseurCyber />
      </ToastProvider>
    </>
  );
}
