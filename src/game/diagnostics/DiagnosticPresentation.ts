import type { SupportedLang } from '../../core/SaveManager';
import type { FaultFamily } from './DiagnosticModel';

interface EvidenceCopy { action: string; result: string; }
interface CaseCopy {
  title: string;
  symptom: string;
  evidence: Record<string, EvidenceCopy>;
}
interface DiagnosticDictionary {
  eyebrow: string;
  title: string;
  intro: string;
  symptomLabel: string;
  evidenceLabel: string;
  hypothesisLabel: string;
  interventionLabel: string;
  runTest: string;
  observed: string;
  continueDiagnosis: string;
  submitDiagnosis: string;
  submitPlan: string;
  selected: string;
  locked: string;
  progress: string;
  feedback: Record<string, string>;
  hypotheses: Record<FaultFamily, string>;
  interventions: Record<string, string>;
  cases: Record<string, CaseCopy>;
}

const COPY: Record<SupportedLang, DiagnosticDictionary> = {
  fr: {
    eyebrow: 'PROTOCOLE DE RESTAURATION · PHASE 01',
    title: 'Établir le diagnostic',
    intro: 'Avant toute intervention, examinez le mécanisme et confrontez les indices. Une réparation pertinente commence par une observation rigoureuse.',
    symptomLabel: 'SYMPTÔME SIGNALÉ',
    evidenceLabel: 'EXAMEN DU MÉCANISME',
    hypothesisLabel: 'HYPOTHÈSE DE PANNE',
    interventionLabel: 'PLAN D’INTERVENTION',
    runTest: 'Effectuer le contrôle',
    observed: 'Indice relevé',
    continueDiagnosis: 'Tous les contrôles sont terminés. Formulez votre diagnostic.',
    submitDiagnosis: 'Valider le diagnostic',
    submitPlan: 'Valider le plan',
    selected: 'Sélectionné',
    locked: 'À débloquer après le diagnostic',
    progress: 'Contrôles réalisés',
    feedback: {
      'evidence-recorded': 'Observation consignée dans le carnet technique.',
      'diagnosis-incomplete': 'Le diagnostic ne repose pas encore sur tous les indices requis.',
      'diagnosis-incorrect': 'Cette hypothèse ne concorde pas avec les observations. Réexaminez les indices.',
      'diagnosis-accepted': 'Diagnostic confirmé. Définissez maintenant une intervention ciblée.',
      'plan-incorrect': 'Le plan est incomplet ou contient une opération superflue. Ajustez votre sélection.',
      'plan-accepted': 'Plan validé. Le mécanisme peut passer à la restauration.',
    },
    hypotheses: {
      alignment: 'Désalignement de l’axe',
      friction: 'Frottement excessif',
      transmission: 'Défaillance de transmission',
      regulation: 'Dérive de régulation',
    },
    interventions: {
      'clean-bearing': 'Nettoyer le palier',
      'lubricate-bearing': 'Lubrifier le palier',
      'realign-axis': 'Réaligner l’axe',
      'replace-worn-gear': 'Remplacer l’engrenage usé',
      'verify-mesh': 'Vérifier l’engrènement',
      'adjust-regulator': 'Régler le régulateur',
      'realign-concentric-axis': 'Réaligner l’axe concentrique',
      'clean-ring-track': 'Nettoyer la piste des anneaux',
      'calibrate-rings': 'Calibrer les anneaux',
      'lubricate-ring-bearing': 'Lubrifier le palier des anneaux',
    },
    cases: {
      'compass-bearing-friction': {
        title: 'Boussole · résistance du pivot',
        symptom: 'L’aiguille s’immobilise par intermittence et revient difficilement à sa position stable.',
        evidence: {
          'needle-resistance': { action: 'Mesurer la liberté de rotation de l’aiguille', result: 'La rotation présente une résistance irrégulière au passage du point bas.' },
          'bearing-deposit': { action: 'Examiner le palier à la loupe', result: 'Un dépôt sombre est visible autour de la portée du pivot.' },
        },
      },
      'compass-axis-alignment': {
        title: 'Boussole · instabilité de l’axe',
        symptom: 'L’aiguille oscille latéralement et ne conserve pas un plan de rotation régulier.',
        evidence: {
          'needle-wobble': { action: 'Observer le mouvement de l’aiguille', result: 'Une oscillation latérale persiste pendant la rotation.' },
          'pivot-offset': { action: 'Contrôler la concentricité du pivot', result: 'Le centre du pivot présente un décalage par rapport à son logement.' },
        },
      },
      'pocket-watch-transmission-wear': {
        title: 'Montre de poche · transmission irrégulière',
        symptom: 'Le train d’engrenages transmet le mouvement de façon discontinue.',
        evidence: {
          'tooth-wear': { action: 'Inspecter les profils de dents', result: 'Une usure localisée est visible sur plusieurs dents de la roue motrice.' },
          'train-interruption': { action: 'Effectuer un test de continuité du train', result: 'La transmission se bloque au même point du cycle.' },
        },
      },
      'pocket-watch-regulation-drift': {
        title: 'Montre de poche · dérive de cadence',
        symptom: 'La montre fonctionne, mais sa cadence s’écarte progressivement de la référence.',
        evidence: {
          'rate-drift': { action: 'Mesurer la cadence sur un cycle', result: 'L’écart de cadence est régulier et dépasse la tolérance de réglage.' },
          'spring-contact': { action: 'Examiner le ressort régulateur', result: 'Le ressort présente un contact anormal près de son point de repos.' },
        },
      },
      'astrolabe-axis-alignment': {
        title: 'Astrolabe · désaxage concentrique',
        symptom: 'Les anneaux ne conservent pas une trajectoire concentrique lors de leur rotation.',
        evidence: {
          'ring-wobble': { action: 'Observer la trajectoire des anneaux', result: 'Le mouvement présente une oscillation visible sur l’anneau intérieur.' },
          'central-axis-offset': { action: 'Contrôler l’axe central au comparateur', result: 'Le relevé confirme un décalage de l’axe central.' },
        },
      },
      'astrolabe-ring-friction': {
        title: 'Astrolabe · friction des anneaux',
        symptom: 'Un ou plusieurs anneaux ralentissent et accrochent pendant leur rotation.',
        evidence: {
          'ring-binding': { action: 'Tester la rotation de chaque anneau', result: 'Un point dur récurrent apparaît sur la course de l’anneau extérieur.' },
          'track-residue': { action: 'Examiner les pistes de guidage', result: 'Des résidus sont présents dans la gorge de guidage.' },
        },
      },
    },
  },
  en: {
    eyebrow: 'RESTORATION PROTOCOL · PHASE 01',
    title: 'Establish the diagnosis',
    intro: 'Before intervening, examine the mechanism and compare the evidence. A sound repair begins with disciplined observation.',
    symptomLabel: 'REPORTED SYMPTOM',
    evidenceLabel: 'MECHANISM INSPECTION',
    hypothesisLabel: 'FAULT HYPOTHESIS',
    interventionLabel: 'INTERVENTION PLAN',
    runTest: 'Run inspection',
    observed: 'Evidence recorded',
    continueDiagnosis: 'All inspections are complete. Form your diagnosis.',
    submitDiagnosis: 'Submit diagnosis',
    submitPlan: 'Validate plan',
    selected: 'Selected',
    locked: 'Available after diagnosis',
    progress: 'Inspections completed',
    feedback: {
      'evidence-recorded': 'Observation added to the technical log.',
      'diagnosis-incomplete': 'The diagnosis is not yet supported by all required evidence.',
      'diagnosis-incorrect': 'This hypothesis does not match the observations. Reconsider the evidence.',
      'diagnosis-accepted': 'Diagnosis confirmed. Define a targeted intervention.',
      'plan-incorrect': 'The plan is incomplete or includes an unnecessary operation. Refine your selection.',
      'plan-accepted': 'Plan validated. The mechanism is ready for restoration.',
    },
    hypotheses: {
      alignment: 'Axis misalignment',
      friction: 'Excessive friction',
      transmission: 'Transmission failure',
      regulation: 'Regulation drift',
    },
    interventions: {
      'clean-bearing': 'Clean the bearing',
      'lubricate-bearing': 'Lubricate the bearing',
      'realign-axis': 'Realign the axis',
      'replace-worn-gear': 'Replace the worn gear',
      'verify-mesh': 'Verify gear meshing',
      'adjust-regulator': 'Adjust the regulator',
      'realign-concentric-axis': 'Realign the concentric axis',
      'clean-ring-track': 'Clean the ring track',
      'calibrate-rings': 'Calibrate the rings',
      'lubricate-ring-bearing': 'Lubricate the ring bearing',
    },
    cases: {
      'compass-bearing-friction': {
        title: 'Compass · bearing resistance',
        symptom: 'The needle intermittently stalls and struggles to return to a stable position.',
        evidence: {
          'needle-resistance': { action: 'Measure needle rotational freedom', result: 'Rotation shows irregular resistance near the lower pivot.' },
          'bearing-deposit': { action: 'Inspect the bearing under magnification', result: 'Dark residue is visible around the pivot contact surface.' },
        },
      },
      'compass-axis-alignment': {
        title: 'Compass · axis instability',
        symptom: 'The needle wobbles laterally and fails to maintain a consistent rotational plane.',
        evidence: {
          'needle-wobble': { action: 'Observe needle movement', result: 'Lateral oscillation persists throughout rotation.' },
          'pivot-offset': { action: 'Check pivot concentricity', result: 'The pivot centre is offset from its housing.' },
        },
      },
      'pocket-watch-transmission-wear': {
        title: 'Pocket watch · irregular transmission',
        symptom: 'The gear train transmits motion intermittently.',
        evidence: {
          'tooth-wear': { action: 'Inspect tooth profiles', result: 'Localized wear is visible across several driving-wheel teeth.' },
          'train-interruption': { action: 'Run a gear-train continuity test', result: 'Transmission stalls at the same point in the cycle.' },
        },
      },
      'pocket-watch-regulation-drift': {
        title: 'Pocket watch · rate drift',
        symptom: 'The watch runs, but its rate gradually deviates from the reference.',
        evidence: {
          'rate-drift': { action: 'Measure rate over one cycle', result: 'Rate deviation is consistent and exceeds adjustment tolerance.' },
          'spring-contact': { action: 'Inspect the regulating spring', result: 'The spring shows abnormal contact near its rest position.' },
        },
      },
      'astrolabe-axis-alignment': {
        title: 'Astrolabe · concentric-axis offset',
        symptom: 'The rings do not maintain a concentric path while rotating.',
        evidence: {
          'ring-wobble': { action: 'Observe ring trajectories', result: 'Visible oscillation occurs on the inner ring.' },
          'central-axis-offset': { action: 'Check the central axis with a dial indicator', result: 'The measurement confirms a central-axis offset.' },
        },
      },
      'astrolabe-ring-friction': {
        title: 'Astrolabe · ring friction',
        symptom: 'One or more rings slow down and bind during rotation.',
        evidence: {
          'ring-binding': { action: 'Test each ring through its travel', result: 'A recurring hard spot appears along the outer ring path.' },
          'track-residue': { action: 'Inspect the guide tracks', result: 'Residue is present in the guide groove.' },
        },
      },
    },
  },
  ar: {
    eyebrow: 'بروتوكول الترميم · المرحلة 01',
    title: 'تحديد التشخيص',
    intro: 'قبل التدخل، افحص الآلية وقارن الأدلة. يبدأ الإصلاح الصحيح بالملاحظة الدقيقة.',
    symptomLabel: 'العَرَض المُبلّغ عنه',
    evidenceLabel: 'فحص الآلية',
    hypothesisLabel: 'فرضية العطل',
    interventionLabel: 'خطة التدخل',
    runTest: 'تنفيذ الفحص',
    observed: 'تم تسجيل الدليل',
    continueDiagnosis: 'اكتملت الفحوصات. حدّد تشخيصك.',
    submitDiagnosis: 'تأكيد التشخيص',
    submitPlan: 'اعتماد الخطة',
    selected: 'محدد',
    locked: 'يتاح بعد التشخيص',
    progress: 'الفحوصات المنجزة',
    feedback: {
      'evidence-recorded': 'تمت إضافة الملاحظة إلى السجل التقني.',
      'diagnosis-incomplete': 'لا يستند التشخيص بعد إلى جميع الأدلة المطلوبة.',
      'diagnosis-incorrect': 'لا تتوافق هذه الفرضية مع الملاحظات. أعد تقييم الأدلة.',
      'diagnosis-accepted': 'تم تأكيد التشخيص. حدّد الآن التدخل المناسب.',
      'plan-incorrect': 'الخطة غير مكتملة أو تتضمن إجراءً غير ضروري. عدّل اختيارك.',
      'plan-accepted': 'تم اعتماد الخطة. الآلية جاهزة للترميم.',
    },
    hypotheses: {
      alignment: 'عدم محاذاة المحور',
      friction: 'احتكاك مفرط',
      transmission: 'خلل في نقل الحركة',
      regulation: 'انحراف في التنظيم',
    },
    interventions: {
      'clean-bearing': 'تنظيف المحمل',
      'lubricate-bearing': 'تشحيم المحمل',
      'realign-axis': 'إعادة محاذاة المحور',
      'replace-worn-gear': 'استبدال الترس المتآكل',
      'verify-mesh': 'فحص تعشيق التروس',
      'adjust-regulator': 'ضبط المنظّم',
      'realign-concentric-axis': 'إعادة محاذاة المحور المركزي',
      'clean-ring-track': 'تنظيف مسار الحلقات',
      'calibrate-rings': 'معايرة الحلقات',
      'lubricate-ring-bearing': 'تشحيم محمل الحلقات',
    },
    cases: {
      'compass-bearing-friction': {
        title: 'البوصلة · مقاومة المحمل',
        symptom: 'تتوقف الإبرة بشكل متقطع وتواجه صعوبة في العودة إلى وضع مستقر.',
        evidence: {
          'needle-resistance': { action: 'قياس حرية دوران الإبرة', result: 'تظهر مقاومة غير منتظمة قرب المحور السفلي.' },
          'bearing-deposit': { action: 'فحص المحمل بالتكبير', result: 'تظهر رواسب داكنة حول سطح تماس المحور.' },
        },
      },
      'compass-axis-alignment': {
        title: 'البوصلة · عدم استقرار المحور',
        symptom: 'تتذبذب الإبرة جانبياً ولا تحافظ على مستوى دوران منتظم.',
        evidence: {
          'needle-wobble': { action: 'مراقبة حركة الإبرة', result: 'يستمر التذبذب الجانبي أثناء الدوران.' },
          'pivot-offset': { action: 'فحص تمركز المحور', result: 'يوجد انحراف بين مركز المحور ومقعده.' },
        },
      },
      'pocket-watch-transmission-wear': {
        title: 'ساعة الجيب · اضطراب نقل الحركة',
        symptom: 'تنقل مجموعة التروس الحركة بشكل متقطع.',
        evidence: {
          'tooth-wear': { action: 'فحص أشكال أسنان التروس', result: 'يظهر تآكل موضعي على عدة أسنان من عجلة القيادة.' },
          'train-interruption': { action: 'اختبار استمرارية مجموعة التروس', result: 'يتوقف نقل الحركة عند النقطة نفسها من الدورة.' },
        },
      },
      'pocket-watch-regulation-drift': {
        title: 'ساعة الجيب · انحراف الإيقاع',
        symptom: 'تعمل الساعة، لكن إيقاعها ينحرف تدريجياً عن القيمة المرجعية.',
        evidence: {
          'rate-drift': { action: 'قياس الإيقاع خلال دورة واحدة', result: 'الانحراف منتظم ويتجاوز هامش الضبط.' },
          'spring-contact': { action: 'فحص نابض التنظيم', result: 'يظهر تماس غير طبيعي قرب وضع السكون.' },
        },
      },
      'astrolabe-axis-alignment': {
        title: 'الأسطرلاب · انحراف المحور المركزي',
        symptom: 'لا تحافظ الحلقات على مسار متراكز أثناء الدوران.',
        evidence: {
          'ring-wobble': { action: 'مراقبة مسارات الحلقات', result: 'يظهر تذبذب واضح في الحلقة الداخلية.' },
          'central-axis-offset': { action: 'فحص المحور المركزي بمؤشر قياس', result: 'يؤكد القياس وجود انحراف في المحور المركزي.' },
        },
      },
      'astrolabe-ring-friction': {
        title: 'الأسطرلاب · احتكاك الحلقات',
        symptom: 'تتباطأ حلقة أو أكثر وتعلق أثناء الدوران.',
        evidence: {
          'ring-binding': { action: 'اختبار حركة كل حلقة', result: 'تظهر نقطة مقاومة متكررة على مسار الحلقة الخارجية.' },
          'track-residue': { action: 'فحص مسارات التوجيه', result: 'توجد رواسب داخل مجرى التوجيه.' },
        },
      },
    },
  },
};

export function getDiagnosticCopy(lang: SupportedLang): DiagnosticDictionary {
  return COPY[lang];
}
