import BarreNavigation from '@/components/Navbar';
import Heros from '@/components/Heros';
import APropos from '@/components/APropos';
import Domaines from '@/components/Domaines';
import Actualites from '@/components/Actualites';
import Evenements from '@/components/Evenements';
import Quiz from '@/components/Quiz';
import Arene from '@/components/Arene';
import Ressources from '@/components/Ressources';
import CyberLab from '@/components/CyberLab';
import Equipe from '@/components/Equipe';
import Candidature from '@/components/Candidature';
import PiedDePage from '@/components/Footer';
import Inclinaison from '@/components/Inclinaison';
import { ACTUALITES, EQUIPE, EVENEMENTS, QUESTIONS_FAQ, RESSOURCES } from '@/lib/contenu';

export default function Accueil() {
  return (
    <>
      <BarreNavigation />
      <main id="contenu">
        <Heros />
        <APropos />
        <Domaines />
        <Actualites actualites={ACTUALITES} />
        <Evenements evenements={EVENEMENTS} />
        <Arene />
        <Quiz />
        <Ressources ressources={RESSOURCES} />
        <CyberLab />
        <Equipe equipe={EQUIPE} />
        <Candidature questions={QUESTIONS_FAQ} />
      </main>
      <PiedDePage />
      <Inclinaison />
    </>
  );
}
