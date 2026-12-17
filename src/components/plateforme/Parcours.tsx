import { useMemo, useState } from 'react';
import { sha256 } from '@/lib/chasse';
import { DEFIS, normaliser } from '@/lib/defis';
import { useStockage } from '@/lib/stockage';
import Module from './Module';

type Etat = { debut: string; faits: number[] };
const aujourdhui = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const jours = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const BADGES = [{ n: 1, nom: 'Premier pas' }, { n: 7, nom: 'Semaine 1' }, { n: 14, nom: 'Deux semaines' }, { n: 21, nom: 'Trois semaines' }, { n: 30, nom: 'Parcours terminé' }];

/** Module 5 : un défi par jour pendant 30 jours. Le jour J ne s'ouvre qu'à sa date ; la série compte les jours consécutifs réussis. */
export default function Parcours() {
  const [etat, setEtat] = useStockage<Etat | null>('parcours', null);
  const [reponse, setReponse] = useState(''); const [retour, setRetour] = useState<{ ok: boolean; texte: string } | null>(null);
  const [indice, setIndice] = useState(false);
  const today = aujourdhui();
  const jourActuel = etat ? Math.min(30, Math.max(1, jours(etat.debut, today) + 1)) : 0;
  const prochain = etat ? ([...Array(jourActuel).keys()].map(i => i + 1).find(n => !etat.faits.includes(n)) ?? null) : null;
  const serie = useMemo(() => { if (!etat) return 0; let s = 0; for (let n = jourActuel; n >= 1; n--) { if (etat.faits.includes(n)) s++; else if (n !== jourActuel) break; } return s; }, [etat, jourActuel]);
  const total = etat?.faits.length ?? 0;

  if (!etat) return (
    <Module id="parcours">
      <p>Un défi par jour, 30 jours : réseau, cryptographie, web, Linux. Chaque défi est une petite question à réponse courte. Le défi du jour s’ouvre à minuit.</p>
      <button type="button" className="btn btn-primary btn-facette" onClick={() => setEtat({ debut: today, faits: [] })}>Commencer aujourd’hui</button>
    </Module>
  );
  const envoyer = (e: React.FormEvent) => {
    e.preventDefault(); if (!prochain) return;
    const h = sha256(normaliser(reponse));
    if (DEFIS[prochain - 1].empreintes.includes(h)) { setEtat({ ...etat, faits: [...etat.faits, prochain] }); setRetour({ ok: true, texte: 'Bonne réponse !' }); setReponse(''); setIndice(false); }
    else setRetour({ ok: false, texte: 'Pas tout à fait. Relis la question ou prends l’indice.' });
  };
  const d = prochain ? DEFIS[prochain - 1] : null;
  return (
    <Module id="parcours">
      <div className="parcours-score" role="group" aria-label="Progression">
        <div><b>{total}/30</b><span>défis réussis</span></div>
        <div><b>{serie}</b><span>jour{serie > 1 ? 's' : ''} de suite</span></div>
        <div><b>{total * 10}</b><span>points</span></div>
      </div>
      <ul className="badges" aria-label="Badges">{BADGES.map(b => <li key={b.n} className={total >= b.n ? 'obtenu' : ''}>{total >= b.n ? '★' : '☆'} {b.nom}</li>)}</ul>
      {d && prochain ? (
        <form className="formulaire-plateforme" onSubmit={envoyer}>
          <h2 className="h4">Jour {prochain}{prochain < jourActuel ? ' (en retard : rattrape-le)' : ''}</h2>
          <p>{d.question}</p>
          <label>Ta réponse<input className="form-control" value={reponse} onChange={e => setReponse(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} /></label>
          {indice && <p className="indice">Indice : {d.indice}</p>}
          <div className="actions"><button type="submit" className="btn btn-primary btn-facette">Valider</button>
            <button type="button" className="btn btn-ligne" onClick={() => setIndice(true)}>Un indice</button></div>
        </form>
      ) : total >= 30 ? <p className="chasse-bravo">Bravo, les 30 défis sont réussis ! Parle de ton parcours au bureau du club.</p>
        : <p className="module-note">Tu es à jour. Le défi du jour {jourActuel + 1} s’ouvre demain.</p>}
      <p className={`chasse-retour${retour ? (retour.ok ? ' ok' : ' non') : ''}`} role="status">{retour?.texte}</p>
      <ol className="calendrier-30" aria-label="Calendrier des 30 jours">
        {Array.from({ length: 30 }, (_, i) => i + 1).map(n => <li key={n} className={etat.faits.includes(n) ? 'fait' : n <= jourActuel ? 'ouvert' : 'ferme'} aria-label={`Jour ${n} : ${etat.faits.includes(n) ? 'réussi' : n <= jourActuel ? 'ouvert' : 'verrouillé'}`}>{n}</li>)}
      </ol>
      <button type="button" className="btn btn-ligne btn-sm" onClick={() => { if (confirm('Recommencer le parcours à zéro ?')) setEtat(null); }}>Recommencer</button>
    </Module>
  );
}
