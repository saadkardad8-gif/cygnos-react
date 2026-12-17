import { useEffect, useState } from 'react';
import { DRAPEAUX, surChangement, trouves } from '@/lib/chasse';
import { lire } from '@/lib/stockage';
import Module from './Module';

const AUTRES = [
  { club: 'Club d’exemple Rabat', ecole: 'École d’exemple A', points: 4820 }, { club: 'Club d’exemple Fès', ecole: 'École d’exemple B', points: 3975 },
  { club: 'Club d’exemple Marrakech', ecole: 'École d’exemple C', points: 3310 }, { club: 'Club d’exemple Tanger', ecole: 'École d’exemple D', points: 2740 }, { club: 'Club d’exemple Agadir', ecole: 'École d’exemple E', points: 1860 }
];
const BASE_CYGNOS = 3600;

/** Module 6 : classement des clubs. Les clubs d'exemple sont fictifs ; ta contribution vient de ta progression réelle dans ce navigateur. */
export default function Competition() {
  const [drapeaux, setDrapeaux] = useState(() => trouves().length);
  useEffect(() => surChangement(() => setDrapeaux(trouves().length)), []);
  const labs = lire<string[]>('labs', []).length;
  const defis = lire<{ faits: number[] } | null>('parcours', null)?.faits.length ?? 0;
  const contribution = drapeaux * 100 + labs * 150 + defis * 10;
  const lignes = [...AUTRES, { club: 'CYGNOS (ISGA)', ecole: 'ISGA', points: BASE_CYGNOS + contribution, moi: true }].sort((a, b) => b.points - a.points);
  return (
    <Module id="competition">
      <p><b>Saison 2026-2027.</b> Chaque membre rapporte des points à son club : 100 par drapeau de la chasse, 150 par lab réussi, 10 par défi du parcours.</p>
      <div className="parcours-score" role="group" aria-label="Ma contribution">
        <div><b>{contribution}</b><span>mes points</span></div><div><b>{drapeaux}/{DRAPEAUX.length}</b><span>drapeaux</span></div><div><b>{labs}</b><span>labs</span></div><div><b>{defis}</b><span>défis</span></div>
      </div>
      <div className="table-wrap"><table className="table table-cyber">
        <caption>Classement des clubs (les autres clubs sont fictifs)</caption>
        <thead><tr><th scope="col">Rang</th><th scope="col">Club</th><th scope="col">École</th><th scope="col">Points</th></tr></thead>
        <tbody>{lignes.map((l, i) => <tr key={l.club} className={'moi' in l ? 'ligne-moi' : ''}><td>{i + 1}</td><th scope="row">{l.club}</th><td>{l.ecole}</td><td>{l.points}</td></tr>)}</tbody>
      </table></div>
      <p className="module-note">Le score de base de CYGNOS (3 600 points) est une valeur de départ d’exemple. Dans la version hébergée, les points de tous les membres s’additionnent sur le serveur.</p>
    </Module>
  );
}
