import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './fonts/fonts.css';
import './styles/main.scss';
import App from './App';

// Cinquième drapeau de la chasse (page /chasse) : un mot laissé aux curieux qui ouvrent la console.
console.info('%cCYGNOS%c Tu as ouvert la console : bravo.\nDrapeau n°5 → CYGNOS{console_ouverte}\nIl y en a quatre autres. Commence par taper « ls -a » dans le terminal de l’accueil.',
  'background:#94e04c;color:#070c18;font-weight:700;padding:2px 8px', 'color:#94e04c');

createRoot(document.getElementById('racine')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <App />
    </BrowserRouter>
  </StrictMode>
);
