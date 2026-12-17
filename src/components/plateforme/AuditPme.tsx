import { useMemo, useState } from 'react';
import { useStockage } from '@/lib/stockage';
import Module from './Module';

type Q = { id: string; domaine: string; fr: string; ar: string; action: string };
const D = { acces: ['Accès et mots de passe', 'الوصول وكلمات المرور'], postes: ['Postes et mises à jour', 'الأجهزة والتحديثات'], donnees: ['Données et sauvegardes', 'البيانات والنسخ الاحتياطي'], reseau: ['Réseau et site web', 'الشبكة والموقع'], humain: ['Équipe et incidents', 'الفريق والحوادث'] } as const;
const QUESTIONS: Q[] = [
  { id: 'a1', domaine: 'acces', fr: 'Chaque employé a-t-il son propre compte (pas de compte partagé) ?', ar: 'هل لكل موظف حساب خاص به (دون حسابات مشتركة)؟', action: 'Créer un compte nommé par personne et supprimer les comptes partagés.' },
  { id: 'a2', domaine: 'acces', fr: 'Les mots de passe font-ils au moins 12 caractères, et sont-ils différents d’un service à l’autre ?', ar: 'هل تتكون كلمات المرور من 12 حرفًا على الأقل وتختلف من خدمة لأخرى؟', action: 'Imposer 12 caractères minimum et proposer un gestionnaire de mots de passe.' },
  { id: 'a3', domaine: 'acces', fr: 'La double authentification est-elle active sur la messagerie et les comptes d’administration ?', ar: 'هل المصادقة الثنائية مفعلة على البريد وحسابات الإدارة؟', action: 'Activer la double authentification en priorité sur la messagerie et les comptes admin.' },
  { id: 'a4', domaine: 'acces', fr: 'Retirez-vous les accès d’un employé le jour de son départ ?', ar: 'هل تُلغون صلاحيات الموظف يوم مغادرته؟', action: 'Écrire une liste de départ : comptes, clés, badges, appareils.' },
  { id: 'p1', domaine: 'postes', fr: 'Les mises à jour de Windows, des navigateurs et des logiciels sont-elles installées chaque mois ?', ar: 'هل تُثبَّت تحديثات النظام والمتصفحات والبرامج شهريًا؟', action: 'Activer les mises à jour automatiques et vérifier une fois par mois.' },
  { id: 'p2', domaine: 'postes', fr: 'Un antivirus ou une protection des postes est-il actif partout ?', ar: 'هل توجد حماية (مضاد فيروسات) مفعلة على كل الأجهزة؟', action: 'Déployer une protection sur tous les postes, y compris les portables.' },
  { id: 'p3', domaine: 'postes', fr: 'Les disques des ordinateurs portables sont-ils chiffrés ?', ar: 'هل أقراص الحواسيب المحمولة مشفرة؟', action: 'Activer BitLocker (Windows) ou FileVault (Mac) sur les portables.' },
  { id: 'p4', domaine: 'postes', fr: 'Les employés travaillent-ils sans droits administrateur au quotidien ?', ar: 'هل يعمل الموظفون يوميًا دون صلاحيات المسؤول؟', action: 'Retirer les droits administrateur des comptes du quotidien.' },
  { id: 'd1', domaine: 'donnees', fr: 'Faites-vous une sauvegarde régulière des données importantes ?', ar: 'هل تجرون نسخًا احتياطيًا منتظمًا للبيانات المهمة؟', action: 'Mettre en place une sauvegarde automatique, au moins hebdomadaire.' },
  { id: 'd2', domaine: 'donnees', fr: 'Une copie de sauvegarde est-elle gardée hors du bureau ou hors ligne ?', ar: 'هل تُحفظ نسخة احتياطية خارج المكتب أو دون اتصال؟', action: 'Garder une copie hors site ou déconnectée : c’est ce qui protège d’un rançongiciel.' },
  { id: 'd3', domaine: 'donnees', fr: 'Avez-vous déjà essayé de restaurer une sauvegarde pour vérifier qu’elle fonctionne ?', ar: 'هل جرّبتم استعادة نسخة احتياطية للتأكد من سلامتها؟', action: 'Tester une restauration deux fois par an.' },
  { id: 'd4', domaine: 'donnees', fr: 'Savez-vous quelles données personnelles vous gardez et pourquoi (loi 09-08) ?', ar: 'هل تعرفون البيانات الشخصية التي تحتفظون بها ولماذا (القانون 09-08)؟', action: 'Dresser le registre des traitements (module 8 de la plateforme).' },
  { id: 'r1', domaine: 'reseau', fr: 'Le Wi-Fi des employés est-il séparé de celui des visiteurs ?', ar: 'هل شبكة الواي فاي للموظفين منفصلة عن شبكة الزوار؟', action: 'Créer un réseau invités isolé du réseau interne.' },
  { id: 'r2', domaine: 'reseau', fr: 'Le routeur a-t-il un mot de passe d’administration changé et un micrologiciel à jour ?', ar: 'هل غُيّرت كلمة مرور إدارة الراوتر وهل برنامجه محدّث؟', action: 'Changer le mot de passe par défaut du routeur et le mettre à jour.' },
  { id: 'r3', domaine: 'reseau', fr: 'Votre site web utilise-t-il HTTPS et son logiciel (CMS, plugins) est-il à jour ?', ar: 'هل يستخدم موقعكم HTTPS وهل نظام إدارته وإضافاته محدّثة؟', action: 'Activer HTTPS partout et mettre à jour le CMS et les extensions.' },
  { id: 'r4', domaine: 'reseau', fr: 'Les accès à distance (VPN, bureau à distance) sont-ils protégés et limités ?', ar: 'هل الوصول عن بُعد (VPN، سطح المكتب البعيد) محمي ومحدود؟', action: 'Fermer les accès à distance inutiles et exiger une double authentification.' },
  { id: 'h1', domaine: 'humain', fr: 'Vos employés ont-ils été sensibilisés à l’hameçonnage dans les 12 derniers mois ?', ar: 'هل تم توعية الموظفين بالتصيّد الاحتيالي خلال آخر 12 شهرًا؟', action: 'Organiser une séance de sensibilisation (le club CYGNOS en propose : module 10).' },
  { id: 'h2', domaine: 'humain', fr: 'Existe-t-il une personne désignée à prévenir en cas d’incident de sécurité ?', ar: 'هل يوجد شخص مُحدَّد يُبلَّغ عند حدوث حادث أمني؟', action: 'Désigner un responsable et afficher son contact.' },
  { id: 'h3', domaine: 'humain', fr: 'Avez-vous une procédure écrite en cas de piratage ou de perte de données ?', ar: 'هل لديكم إجراء مكتوب في حال الاختراق أو فقدان البيانات؟', action: 'Rédiger une page : qui appeler, quoi couper, quoi sauvegarder, qui informer.' },
  { id: 'h4', domaine: 'humain', fr: 'Les employés savent-ils vérifier une demande de virement ou de changement de RIB par téléphone ?', ar: 'هل يعرف الموظفون التحقق من طلب تحويل أو تغيير رقم الحساب عبر الهاتف؟', action: 'Imposer une double vérification par un autre canal pour tout virement inhabituel.' }
];
const REPONSES = [{ v: 2, fr: 'Oui', ar: 'نعم' }, { v: 1, fr: 'En partie', ar: 'جزئيًا' }, { v: 0, fr: 'Non', ar: 'لا' }] as const;
const niveau = (p: number) => p >= 80 ? ['Solide', 'قوي'] : p >= 55 ? ['Correct, à renforcer', 'مقبول ويحتاج تعزيزًا'] : p >= 30 ? ['Fragile', 'هش'] : ['Très exposé', 'معرّض جدًا'];

/** Module 7 : questionnaire de 20 questions en français ou en arabe. Le score est calculé ici, les réponses restent dans le navigateur. */
export default function AuditPme() {
  const [rep, setRep] = useStockage<Record<string, number>>('audit', {});
  const [ar, setAr] = useState(false);
  const [fini, setFini] = useState(false);
  const t = (fr: string, a: string) => (ar ? a : fr);
  const repondues = QUESTIONS.filter(q => rep[q.id] !== undefined).length;
  const resultat = useMemo(() => {
    const par = Object.keys(D).map(k => { const qs = QUESTIONS.filter(q => q.domaine === k); const s = qs.reduce((a, q) => a + (rep[q.id] ?? 0), 0); return { k, pct: Math.round((s / (qs.length * 2)) * 100) }; });
    const total = Math.round((QUESTIONS.reduce((a, q) => a + (rep[q.id] ?? 0), 0) / (QUESTIONS.length * 2)) * 100);
    const plan = QUESTIONS.filter(q => (rep[q.id] ?? 0) < 2).sort((x, y) => (rep[x.id] ?? 0) - (rep[y.id] ?? 0));
    return { par, total, plan };
  }, [rep]);
  const lvl = niveau(resultat.total);
  return (
    <Module id="audit">
      <div dir={ar ? 'rtl' : 'ltr'} lang={ar ? 'ar' : 'fr'} className="audit">
        <div className="actions">
          <button type="button" className="btn btn-ligne btn-sm" onClick={() => setAr(a => !a)} aria-pressed={ar}>{ar ? 'Français' : 'العربية'}</button>
          <span role="status">{repondues}/{QUESTIONS.length} {t('réponses', 'إجابة')}</span>
        </div>
        {!fini ? (
          <form onSubmit={e => { e.preventDefault(); setFini(true); window.scrollTo({ top: 0 }); }}>
            {Object.entries(D).map(([k, [fr, a]]) => (
              <fieldset key={k} className="audit-groupe"><legend>{t(fr, a)}</legend>
                {QUESTIONS.filter(q => q.domaine === k).map(q => (
                  <div key={q.id} className="audit-q" role="radiogroup" aria-label={t(q.fr, q.ar)}>
                    <p>{t(q.fr, q.ar)}</p>
                    <div className="audit-choix">{REPONSES.map(r => <label key={r.v} className={rep[q.id] === r.v ? 'actif' : ''}><input type="radio" name={q.id} checked={rep[q.id] === r.v} onChange={() => setRep(p => ({ ...p, [q.id]: r.v }))} />{t(r.fr, r.ar)}</label>)}</div>
                  </div>))}
              </fieldset>))}
            <div className="actions"><button type="submit" className="btn btn-primary btn-facette" disabled={repondues < QUESTIONS.length}>{t('Voir mon score', 'عرض النتيجة')}</button>
              <button type="button" className="btn btn-ligne" onClick={() => setRep({})}>{t('Tout effacer', 'مسح الكل')}</button></div>
            {repondues < QUESTIONS.length && <p className="module-note">{t('Réponds aux 20 questions pour voir le score.', 'أجب عن الأسئلة العشرين لعرض النتيجة.')}</p>}
          </form>
        ) : (
          <div className="audit-resultat">
            <h2 className="h3">{t('Ton score', 'نتيجتك')} : {resultat.total} % : {t(lvl[0], lvl[1])}</h2>
            <ul className="audit-barres">{resultat.par.map(p => <li key={p.k}><span>{t(D[p.k as keyof typeof D][0], D[p.k as keyof typeof D][1])}</span><progress max={100} value={p.pct} aria-label={`${p.pct} %`} /><b>{p.pct} %</b></li>)}</ul>
            <h3 className="h4">{t('Plan d’action, du plus urgent au moins urgent', 'خطة العمل، من الأكثر إلحاحًا')}</h3>
            {resultat.plan.length ? <ol className="audit-plan">{resultat.plan.map(q => <li key={q.id}>{t(q.action, q.ar)}<small>{(rep[q.id] ?? 0) === 0 ? t(' (non fait)', ' (غير منجز)') : t(' (en partie)', ' (جزئيًا)')}</small></li>)}</ol> : <p>{t('Rien à corriger : bravo.', 'لا شيء لتصحيحه، أحسنتم.')}</p>}
            <div className="actions"><button type="button" className="btn btn-primary btn-facette" onClick={() => window.print()}>{t('Imprimer ou enregistrer en PDF', 'طباعة أو حفظ PDF')}</button>
              <button type="button" className="btn btn-ligne" onClick={() => setFini(false)}>{t('Modifier mes réponses', 'تعديل الإجابات')}</button></div>
            <p className="module-note">{t('Cet outil donne une première idée. Il ne remplace pas un audit réalisé par un professionnel.', 'تعطي هذه الأداة فكرة أولية ولا تغني عن تدقيق يجريه مختص.')}</p>
          </div>
        )}
      </div>
    </Module>
  );
}
