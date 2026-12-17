import { appliquerMarque, contraste, couleurValide, MARQUE_DEFAUT, type Marque } from '@/lib/marque';
import { nomFichier, telecharger, useStockage } from '@/lib/stockage';
import { useToast } from '../ToastProvider';
import Module from './Module';

/** Module 11 : marque blanche. La couleur choisie s'applique à tout le site sur cet appareil ; le logo reste dans l'aperçu et l'export. */
export default function MarqueBlanche() {
  const [m, setM] = useStockage<Marque>('marque', MARQUE_DEFAUT);
  const notifier = useToast();
  const maj = (p: Partial<Marque>) => { const n = { ...m, ...p }; setM(n); appliquerMarque(n); };
  const cNuit = contraste(couleurValide(m.couleur) ? m.couleur : '#94e04c', '#070c18');
  const cBlanc = contraste(couleurValide(m.couleur) ? m.couleur : '#94e04c', '#ffffff');
  const logo = (f: File | undefined) => {
    if (!f) return;
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { notifier('Le logo doit être une image PNG, JPEG ou WebP.', 'erreur'); return; }
    if (f.size > 200_000) { notifier('Le logo pèse plus de 200 Ko : réduis-le.', 'erreur'); return; }
    const r = new FileReader(); r.onload = () => maj({ logo: String(r.result) }); r.readAsDataURL(f);
  };
  return (
    <Module id="marque">
      <div className="marque-grille">
        <form className="formulaire-plateforme" onSubmit={e => e.preventDefault()}>
          <label className="case"><input type="checkbox" checked={m.actif} onChange={e => maj({ actif: e.target.checked })} /><span>Appliquer ma couleur à tout le site (sur cet appareil)</span></label>
          <label>Nom de l’école ou du club<input className="form-control" maxLength={60} value={m.nom} onChange={e => maj({ nom: e.target.value })} /></label>
          <label>Slogan<input className="form-control" maxLength={90} value={m.slogan} onChange={e => maj({ slogan: e.target.value })} /></label>
          <label>Couleur principale<span className="champ-ligne"><input type="color" value={couleurValide(m.couleur) ? m.couleur : '#94e04c'} onChange={e => maj({ couleur: e.target.value })} aria-label="Couleur principale" /><input className="form-control" value={m.couleur} maxLength={7} onChange={e => { const v = e.target.value; setM({ ...m, couleur: v }); if (couleurValide(v)) appliquerMarque({ ...m, couleur: v }); }} aria-label="Code couleur" /></span></label>
          <label>Logo (PNG, JPEG ou WebP, 200 Ko maximum)<input className="form-control" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => logo(e.target.files?.[0])} /></label>
          {!couleurValide(m.couleur) && <p className="erreur-champ" role="alert">Entre une couleur au format #rrggbb.</p>}
          {cNuit < 4.5 && couleurValide(m.couleur) && <p className="alerte-info" role="alert">Cette couleur est trop sombre pour le thème sombre (contraste {cNuit.toFixed(1)} : il faut au moins 4,5). Les textes seraient difficiles à lire.</p>}
          {cBlanc < 3 && couleurValide(m.couleur) && <p className="module-note">Sur le thème clair, cette couleur sera claire sur fond blanc (contraste {cBlanc.toFixed(1)}) : vérifie les liens.</p>}
          <div className="actions">
            <button type="button" className="btn btn-ligne" onClick={() => { setM(MARQUE_DEFAUT); appliquerMarque(MARQUE_DEFAUT); notifier('Marque réinitialisée.'); }}>Réinitialiser</button>
            <button type="button" className="btn btn-ligne" onClick={() => telecharger(`marque-${nomFichier(m.nom || 'club')}.json`, JSON.stringify({ ...m, logo: m.logo ? '(image intégrée)' : '' }, null, 2), 'application/json')}>Exporter la configuration</button></div>
        </form>
        <div className="marque-apercu" style={{ ['--marque' as string]: couleurValide(m.couleur) ? m.couleur : '#94e04c' }} aria-label="Aperçu">
          <div className="marque-barre">{m.logo ? <img src={m.logo} alt="" width={36} height={36} /> : <span className="marque-logo-vide" aria-hidden="true" />}<b>{m.nom || 'Nom de ton école'}</b></div>
          <h2 className="h3">{m.slogan || 'Ton slogan ici'}</h2><p>Voici l’apparence des boutons et des liens aux couleurs de ton école.</p>
          <span className="marque-bouton">Rejoindre le club</span> <a href="#apercu" onClick={e => e.preventDefault()}>Un lien d’exemple</a>
        </div>
      </div>
    </Module>
  );
}
