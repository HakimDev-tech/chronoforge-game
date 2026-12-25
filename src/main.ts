/// <reference types="vite/client" />
import './style.css';
import { AudioFoley } from './core/AudioFoley';
import { SaveManager, type SupportedLang } from './core/SaveManager';
import { EconomySystem } from './core/EconomySystem';
import { UpgradeSystem } from './game/UpgradeSystem';
import { UPGRADE_DEFINITIONS } from './game/UpgradeDefinitions';
import { AutomationSystem } from './game/AutomationSystem';
import { MACHINE_DEFINITIONS, type MachineId } from './game/AutomationDefinitions';
import type { ChronoforgeScene, DiagnosticInspectionMeasurement, GameSnapshot, ToolType } from './game/ChronoforgeScene';
import { getArtifactKindForOrder } from './game/ArtifactBlueprints';
import { getDiagnosticCaseForOrder, type DiagnosticInstrument } from './game/diagnostics/DiagnosticModel';
import { getDiagnosticCopy } from './game/diagnostics/DiagnosticPresentation';
import { createDiagnosticComponentSnapshot, recordDiagnosticComponentEvidence, applyDiagnosticComponentIntervention, projectDiagnosticMechanicalStateToComponents } from './game/diagnostics/DiagnosticComponentBridge';
import { isValidInstrumentComponentSnapshot, type InstrumentComponentStateSnapshot } from './domain/instruments/InstrumentComponentState';
import { RELEASE_INSTRUMENTS } from './game/instruments/InstrumentDefinitions';
import { createTestBenchSession, restoreTestBenchSession, isTestBenchPassed, runTestBenchStep, type TestBenchSession } from './game/diagnostics/DiagnosticTestBench';
import { createRestorationCertificationSession, restoreRestorationCertificationSession, isRestorationCertificationPassed, runRestorationTestStep, type RestorationCertificationSession } from './game/diagnostics/RestorationCertification';
import { isRuntimeRestorationStep } from './game/diagnostics/RuntimeMechanicalMeasurements';
import { createDiagnosticMechanicalState, type DiagnosticMechanicalState } from './game/diagnostics/DiagnosticMechanics';
import { applyDiagnosticRepairIntervention, createDiagnosticRepairSession, restoreDiagnosticRepairSession, getDiagnosticRepairBlockReason, type DiagnosticRepairSession } from './game/diagnostics/DiagnosticRepairEngine';
import {
  createDiagnosticSession, restoreDiagnosticSession, recordEvidence, selectHypothesis, submitDiagnosis,
  toggleIntervention, submitInterventionPlan, type DiagnosticSession,
} from './game/diagnostics/DiagnosticSession';

const I18N: Record<SupportedLang, Record<string, string>> = {
  fr: {
    subtitle: 'Atelier de précision • 3D',
    runtimeErrorTitle: 'Atelier 3D indisponible',
    runtimeErrorMessage: 'L’environnement 3D n’a pas pu être initialisé. Vérifiez la prise en charge WebGL de votre navigateur, puis réessayez.',
    retryLabel: 'Réessayer',
    storageUnavailable: 'Sauvegarde locale indisponible. La progression de cette session ne sera pas conservée.',
    storageWriteFailed: 'Écriture impossible dans le stockage local. Vérifiez l’espace disponible ; la progression de cette session risque de ne pas être conservée.',
    storageCorrupt: 'La sauvegarde actuelle est illisible. Une ancienne copie peut être utilisée ; les données originales restent protégées.',
    storageUnsupported: 'Cette sauvegarde provient d’une version plus récente. Elle est protégée ; utilisez cette version du jeu pour la retrouver.',
    creditsLabel: 'Crédits',
    ordersLabel: 'Certifiées',
    artifactCompass: 'Boussole Laiton',
    artifactPocketWatch: 'Montre de Poche',
    artifactChronograph: 'Chronographe',
    artifactAstrolabe: 'Astrolabe scientifique',
    artifactWaterClock: 'Horloge hydraulique',
    workshopBtn: 'Atelier', workshopTitle: 'Gestion de l’atelier', upgradesTitle: 'Améliorations',
    automationTitle: 'Automatisation', stockLabel: 'Pièces prêtes', cleanedPartsLabel: 'Pièces nettoyées',
    lubricatedPivotsLabel: 'Pivots lubrifiés', buyLabel: 'Débloquer', upgradeLabel: 'Améliorer',
    maxLabel: 'MAX', lockedLabel: 'Verrouillée', levelLabel: 'Niveau',
    brushUpgradeLabel: 'Brosse de précision', brushUpgradeDesc: 'Augmente la zone et la vitesse de nettoyage.',
    ratchetUpgradeLabel: 'Cliquet optimisé', ratchetUpgradeDesc: 'Accélère le déplacement des vis.',
    autoScrewUpgradeLabel: 'Auto-visseur', autoScrewUpgradeDesc: 'Après la première vis, retire automatiquement les suivantes.',
    bonusUpgradeLabel: 'Certification supérieure', bonusUpgradeDesc: 'Augmente les crédits par réparation.',
    bathMachineLabel: 'Bac ultrasonique', bathMachineDesc: 'Prépare des pièces nettoyées automatiquement.',
    oilerMachineLabel: 'Bras huileur', oilerMachineDesc: 'Prépare des pivots lubrifiés automatiquement.',
    benchMachineLabel: 'Établi secondaire', benchMachineDesc: 'Génère des crédits CF en continu.', closeLabel: 'Fermer',
    stepScrews: 'Dévisser le boîtier',
    stepRust: "Brosser l'oxydation",
    stepGear: "Remplacer l'engrenage",
    stepOil: 'Huiler les pivots',
    stepCalibrate: 'Calibrer la cadence',
    stepTest: 'Remonter & certifier',
    toolScrewdriver: 'Tournevis',
    toolBrush: 'Brosse',
    toolTweezers: 'Pince',
    toolOil: 'Burette',
    toolWind: 'Certifier',
    hintScrews: 'Tournevis (1) : cliquez sur toutes les vis périphériques.',
    hintRust: 'Brosse (2) : frottez la rouille sur le cadran 3D.',
    hintGearRemove: "Pince (3) : retirez l'engrenage rouillé.",
    hintGearPlace: "Pince (3) : cliquez sur l'engrenage neuf à droite.",
    hintCalibrate: 'Pince (3) : cliquez 3 fois sur le levier rouge pour atteindre le repère vert.',
    hintAstrolabe: 'Pince (3) : alignez les trois anneaux sur les graduations.',
    hintWaterClock: 'Pince (3) : réglez les trois valves dans le bon ordre.',
    hintOil: 'Burette (4) : huilez chaque pivot rubis.',
    hintReady: 'Prêt ! Cliquez sur Certifier (5) pour valider.',
    certifiedStamp: 'CERTIFIÉ',
    certifiedDesc: 'Mécanisme nettoyé, lubrifié et calibré avec précision.',
    nextOrderBtn: 'Commande suivante →',
    tasksToggle: 'Étapes',
  },
  en: {
    subtitle: 'Precision Workshop • 3D',
    runtimeErrorTitle: '3D workshop unavailable',
    runtimeErrorMessage: 'The 3D environment could not be initialized. Check WebGL support in your browser, then try again.',
    retryLabel: 'Retry',
    storageUnavailable: 'Local storage is unavailable. Progress from this session cannot be saved.',
    storageWriteFailed: 'The local save could not be written. Check available storage; progress from this session may not be preserved.',
    storageCorrupt: 'The current save is unreadable. An older copy may be used; original data remains protected.',
    storageUnsupported: 'This save belongs to a newer game version. It is protected; use that version to access it.',
    creditsLabel: 'Credits',
    ordersLabel: 'Certified',
    artifactCompass: 'Brass Compass',
    artifactPocketWatch: 'Pocket Watch',
    artifactChronograph: 'Chronograph',
    artifactAstrolabe: 'Scientific Astrolabe',
    artifactWaterClock: 'Hydraulic Clock',
    workshopBtn: 'Workshop', workshopTitle: 'Workshop management', upgradesTitle: 'Upgrades',
    automationTitle: 'Automation', stockLabel: 'Prepared parts', cleanedPartsLabel: 'Cleaned parts',
    lubricatedPivotsLabel: 'Lubricated pivots', buyLabel: 'Unlock', upgradeLabel: 'Upgrade',
    maxLabel: 'MAX', lockedLabel: 'Locked', levelLabel: 'Level',
    brushUpgradeLabel: 'Precision brush', brushUpgradeDesc: 'Increases cleaning area and speed.',
    ratchetUpgradeLabel: 'Optimized ratchet', ratchetUpgradeDesc: 'Speeds up screw removal animation.',
    autoScrewUpgradeLabel: 'Automatic screwdriver', autoScrewUpgradeDesc: 'After the first screw, removes the remaining screws automatically.',
    bonusUpgradeLabel: 'Premium certification', bonusUpgradeDesc: 'Increases credits earned per repair.',
    bathMachineLabel: 'Ultrasonic bath', bathMachineDesc: 'Automatically prepares cleaned parts.',
    oilerMachineLabel: 'Automatic oiler', oilerMachineDesc: 'Automatically prepares lubricated pivots.',
    benchMachineLabel: 'Secondary workbench', benchMachineDesc: 'Generates CF credits continuously.', closeLabel: 'Close',
    stepScrews: 'Unscrew bezel',
    stepRust: 'Brush oxidation',
    stepGear: 'Replace gear',
    stepOil: 'Oil the pivots',
    stepCalibrate: 'Calibrate cadence',
    stepTest: 'Wind & certify',
    toolScrewdriver: 'Driver',
    toolBrush: 'Brush',
    toolTweezers: 'Tweezers',
    toolOil: 'Oil Can',
    toolWind: 'Certify',
    hintScrews: 'Driver (1): click all perimeter screws.',
    hintRust: 'Brush (2): scrub oxidation off the 3D dial.',
    hintGearRemove: 'Tweezers (3): pull out the rusted gear.',
    hintGearPlace: 'Tweezers (3): click the spare brass gear on the right.',
    hintCalibrate: 'Tweezers (3): click the red regulator lever 3 times until it reaches the green mark.',
    hintAstrolabe: 'Tweezers (3): align all three rings with the degree marks.',
    hintWaterClock: 'Tweezers (3): set the three valves to their calibrated positions.',
    hintOil: 'Oil Can (4): lubricate every ruby pivot.',
    hintReady: 'Ready! Click Certify (5) to validate.',
    certifiedStamp: 'CERTIFIED',
    certifiedDesc: 'Mechanism cleaned, oiled and calibrated with precision.',
    nextOrderBtn: 'Next Order →',
    tasksToggle: 'Tasks',
  },
  ar: {
    subtitle: 'ورشة الدقة • ثلاثي الأبعاد',
    runtimeErrorTitle: 'الورشة ثلاثية الأبعاد غير متاحة',
    runtimeErrorMessage: 'تعذر تهيئة البيئة ثلاثية الأبعاد. تحقق من دعم WebGL في المتصفح ثم أعد المحاولة.',
    retryLabel: 'إعادة المحاولة',
    storageUnavailable: 'التخزين المحلي غير متاح. لن يتم حفظ التقدم في هذه الجلسة.',
    storageWriteFailed: 'تعذرت كتابة ملف الحفظ المحلي. تحقق من المساحة المتاحة؛ قد لا يتم الاحتفاظ بتقدم هذه الجلسة.',
    storageCorrupt: 'تعذرت قراءة ملف الحفظ الحالي. قد تُستخدم نسخة أقدم؛ وتبقى البيانات الأصلية محمية.',
    storageUnsupported: 'ملف الحفظ هذا من إصدار أحدث. تمت حمايته؛ استخدم ذلك الإصدار لاستعادته.',
    creditsLabel: 'الرصيد',
    ordersLabel: 'المعتمدة',
    artifactCompass: 'بوصلة نحاسية',
    artifactPocketWatch: 'ساعة جيب',
    artifactChronograph: 'كرونوغراف صناعي',
    artifactAstrolabe: 'أسطرلاب علمي',
    artifactWaterClock: 'ساعة مائية',
    workshopBtn: 'الورشة', workshopTitle: 'إدارة الورشة', upgradesTitle: 'التحسينات',
    automationTitle: 'الأتمتة', stockLabel: 'المكونات الجاهزة', cleanedPartsLabel: 'قطع منظفة',
    lubricatedPivotsLabel: 'محاور مشحمة', buyLabel: 'فتح', upgradeLabel: 'ترقية',
    maxLabel: 'الحد الأقصى', lockedLabel: 'مقفلة', levelLabel: 'المستوى',
    brushUpgradeLabel: 'فرشاة دقيقة', brushUpgradeDesc: 'زيادة مساحة وسرعة التنظيف.',
    ratchetUpgradeLabel: 'آلية سقاطة محسنة', ratchetUpgradeDesc: 'تسريع حركة إزالة البراغي.',
    autoScrewUpgradeLabel: 'مفك آلي', autoScrewUpgradeDesc: 'بعد البرغي الأول، يزيل البراغي المتبقية تلقائياً.',
    bonusUpgradeLabel: 'اعتماد متقدم', bonusUpgradeDesc: 'زيادة الرصيد المكتسب من الإصلاح.',
    bathMachineLabel: 'حوض تنظيف بالموجات فوق الصوتية', bathMachineDesc: 'تحضير القطع المنظفة تلقائياً.',
    oilerMachineLabel: 'ذراع تشحيم آلي', oilerMachineDesc: 'تحضير المحاور المشحمة تلقائياً.',
    benchMachineLabel: 'منضدة عمل ثانوية', benchMachineDesc: 'توليد رصيد CF بشكل مستمر.', closeLabel: 'إغلاق',
    stepScrews: 'فك براغي الغطاء',
    stepRust: 'تنظيف الصدأ بالفرشاة',
    stepGear: 'استبدال الترس التالف',
    stepOil: 'تزييت المحاور',
    stepCalibrate: 'معايرة الإيقاع',
    stepTest: 'تدوير واعتماد',
    toolScrewdriver: 'مفك',
    toolBrush: 'فرشاة',
    toolTweezers: 'ملقط',
    toolOil: 'زياتة',
    toolWind: 'اعتماد',
    hintScrews: 'المفك (1): اضغط على جميع البراغي الجانبية.',
    hintRust: 'الفرشاة (2): افرك الصدأ على الميناء ثلاثي الأبعاد.',
    hintGearRemove: 'الملقط (3): أزل الترس الصدئ.',
    hintGearPlace: 'الملقط (3): اضغط على الترس الجديد على اليمين.',
    hintCalibrate: 'الملقط (3): اضغط على الرافعة الحمراء 3 مرات حتى تصل إلى العلامة الخضراء.',
    hintAstrolabe: 'الملقط (3): حاذِ الحلقات الثلاث مع علامات الدرجات.',
    hintWaterClock: 'الملقط (3): اضبط الصمامات الثلاثة على المواضع الصحيحة.',
    hintOil: 'الزياتة (4): زيّت جميع المحاور الياقوتية.',
    hintReady: 'جاهز! اضغط على اعتماد (5) للإتمام.',
    certifiedStamp: 'معتمد',
    certifiedDesc: 'تم تنظيف وتزييت ومعايرة الآلية بدقة عالية.',
    nextOrderBtn: 'الطلب التالي ←',
    tasksToggle: 'المهام',
  },
};

const saveState = SaveManager.load();
const economy = new EconomySystem(() => saveState.credits, (value) => { saveState.credits = value; });
const upgrades = new UpgradeSystem(saveState, economy);
const automation = new AutomationSystem(saveState, economy);
const foley = new AudioFoley();
foley.setMuted(saveState.muted);

const creditsEl = document.getElementById('credits-value')!;
const ordersEl = document.getElementById('orders-value')!;
const orderIdEl = document.getElementById('order-id')!;
const artifactNameEl = document.getElementById('artifact-name')!;
const muteBtn = document.getElementById('mute-btn')!;
const langBtn = document.getElementById('lang-btn')!;
const workshopBtn = document.getElementById('workshop-btn') as HTMLButtonElement;
const workshopPanel = document.getElementById('workshop-panel') as HTMLElement;
const hintEl = document.getElementById('hint-text')!;
const progressBar = document.getElementById('overall-progress')!;
const certifiedOverlay = document.getElementById('certified-overlay')!;
const rewardText = document.getElementById('reward-text')!;
const nextOrderBtn = document.getElementById('next-order-btn')!;
const tasksToggle = document.getElementById('tasks-toggle') as HTMLButtonElement;
const toolButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.tool-btn'));
const runtimeErrorEl = document.getElementById('runtime-error') as HTMLElement;
const runtimeRetryBtn = document.getElementById('runtime-retry') as HTMLButtonElement;
const persistenceWarningEl = document.getElementById('persistence-warning') as HTMLElement;
const diagnosticPanel = document.getElementById('diagnostic-panel') as HTMLElement;
const certificationPanel = document.getElementById('certification-panel') as HTMLElement;

let lastSnapshot: GameSnapshot | null = null;

function applyTranslations(): void {
  const dict = I18N[saveState.lang];
  document.documentElement.dir = saveState.lang === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = saveState.lang;
  langBtn.textContent = saveState.lang.toUpperCase();
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (key && dict[key]) el.textContent = dict[key];
  });
  if (lastSnapshot) updateChecklist(lastSnapshot);
  updatePersistenceStatus();
  renderDiagnosticPanel();
}

function updatePersistenceStatus(): void {
  const issue = SaveManager.getIssue();
  if (!issue) {
    persistenceWarningEl.hidden = true;
    persistenceWarningEl.textContent = '';
    return;
  }
  const dict = I18N[saveState.lang];
  const messages = {
    unavailable: dict.storageUnavailable,
    corrupt: dict.storageCorrupt,
    'unsupported-version': dict.storageUnsupported,
    'write-failed': dict.storageWriteFailed,
  } as const;
  persistenceWarningEl.textContent = messages[issue];
  persistenceWarningEl.hidden = false;
}

function updateStats(): void {
  creditsEl.textContent = `${saveState.credits} CF`;
  ordersEl.textContent = `${saveState.ordersCompleted}`;
  const muteIcon = saveState.muted ? 'icon-volume-muted' : 'icon-volume';
  const muteLabel = saveState.lang === 'fr'
    ? (saveState.muted ? 'Activer le son' : 'Couper le son')
    : saveState.lang === 'ar'
      ? (saveState.muted ? 'تشغيل الصوت' : 'كتم الصوت')
      : (saveState.muted ? 'Unmute sound' : 'Mute sound');
  muteBtn.innerHTML = `<svg class="ui-icon" aria-hidden="true"><use href="#${muteIcon}"></use></svg>`;
  muteBtn.setAttribute('aria-label', muteLabel);
  muteBtn.title = muteLabel;
  muteBtn.setAttribute('aria-pressed', String(saveState.muted));
  updatePersistenceStatus();
}

function updateStepRow(step: string, done: boolean): void {
  const li = document.querySelector<HTMLLIElement>(`[data-step="${step}"]`);
  if (!li) return;
  li.classList.toggle('done', done);
  const chk = li.querySelector('.chk');
  if (chk) chk.textContent = done ? '●' : '○';
}

function updateChecklist(snap: GameSnapshot): void {
  lastSnapshot = snap;
  const dict = I18N[saveState.lang];
  orderIdEl.textContent = `CMD #${String(snap.orderNumber).padStart(3, '0')}`;

  const nameMap = {
    compass: dict.artifactCompass,
    pocket_watch: dict.artifactPocketWatch,
    chronograph: dict.artifactChronograph,
    astrolabe: dict.artifactAstrolabe,
    water_clock: dict.artifactWaterClock,
  };
  artifactNameEl.textContent = nameMap[snap.artifactKind];

  document.getElementById('screws-count')!.textContent = `${snap.screwsRemoved}/${snap.screwsTotal}`;
  document.getElementById('rust-count')!.textContent = `${snap.rustCleanPercent}%`;
  document.getElementById('gear-count')!.textContent = snap.gearReplaced ? '1/1' : '0/1';
  document.getElementById('oil-count')!.textContent = `${snap.oiledCount}/${snap.oiledTotal}`;
  document.getElementById('calibrate-count')!.textContent = snap.calibrated ? '1/1' : '0/1';

  const calRow = document.querySelector<HTMLLIElement>('[data-step="calibrate"]');
  calRow?.classList.toggle('hidden-row', !snap.requiresCalibration);

  const screwsDone = snap.screwsRemoved === snap.screwsTotal;
  const rustDone = snap.rustCleanPercent >= 100;
  const oilDone = snap.oiledCount === snap.oiledTotal;

  updateStepRow('screws', screwsDone);
  updateStepRow('rust', rustDone);
  updateStepRow('gear', snap.gearReplaced);
  updateStepRow('oil', oilDone);
  updateStepRow('calibrate', snap.calibrated);
  updateStepRow('test', snap.isCertified);

  const pct =
    (snap.screwsRemoved / snap.screwsTotal) * 20 +
    (snap.rustCleanPercent / 100) * 20 +
    (snap.gearReplaced ? 20 : snap.hasBrokenGearRemoved ? 10 : 0) +
    (snap.oiledCount / snap.oiledTotal) * 15 +
    (snap.calibrated ? 10 : 0) +
    (snap.isCertified ? 15 : 0);
  progressBar.style.width = `${Math.min(100, Math.round(pct))}%`;

  const windBtn = document.querySelector<HTMLButtonElement>('[data-tool="wind"]');
  windBtn?.classList.toggle('ready', snap.readyToCertify);

  if (!screwsDone) hintEl.textContent = dict.hintScrews;
  else if (!rustDone) hintEl.textContent = dict.hintRust;
  else if (!snap.hasBrokenGearRemoved) hintEl.textContent = dict.hintGearRemove;
  else if (!snap.gearReplaced) hintEl.textContent = dict.hintGearPlace;
  else if (snap.requiresCalibration && !snap.calibrated) hintEl.textContent = snap.artifactKind === 'astrolabe' ? dict.hintAstrolabe : snap.artifactKind === 'water_clock' ? dict.hintWaterClock : dict.hintCalibrate;
  else if (!oilDone) hintEl.textContent = dict.hintOil;
  else if (snap.readyToTest && snap.requiresRestorationTest && !snap.readyToCertify) hintEl.textContent = saveState.lang === 'fr'
    ? 'Assemblage terminé. Effectuez les essais finaux propres à cet instrument.'
    : saveState.lang === 'ar' ? 'اكتمل التجميع. نفّذ الاختبارات النهائية الخاصة بالأداة.' : 'Assembly complete. Run this instrument’s final tests.';
  else if (snap.readyToCertify) hintEl.textContent = dict.hintReady;
  if (import.meta.env.DEV) {
    const canvas = document.querySelector<HTMLCanvasElement>('#canvas-container canvas');
    const workshopPoint = scene?.getWorkshopInteractionPoint();
    const rustBrushPoints = scene?.getWorkshopRustBrushPoints() ?? [];
    if (canvas && rustBrushPoints.length > 0) canvas.dataset.workshopRustPoints = JSON.stringify(rustBrushPoints);
    if (workshopPoint && canvas) {
      canvas.dataset.workshopTargetX = String(workshopPoint.x);
      canvas.dataset.workshopTargetY = String(workshopPoint.y);
    } else {
      canvas?.removeAttribute('data-workshop-target-x');
      canvas?.removeAttribute('data-workshop-target-y');
    }
  }
  renderRestorationCertificationPanel(snap);
}


let activeDiagnosticCase: ReturnType<typeof getDiagnosticCaseForOrder> | null = null;
let diagnosticSession: DiagnosticSession | null = null;
let diagnosticRepairSession: DiagnosticRepairSession | null = null;
let diagnosticComponentState: InstrumentComponentStateSnapshot | null = null;
let diagnosticTestBench: TestBenchSession | null = null;
let certificationMechanicalState: DiagnosticMechanicalState | null = null;
let restorationCertification: RestorationCertificationSession | null = null;
let isInCertificationPhase = false;
let activeRestorationTestStep: string | null = null;
let diagnosticRepairArmed: string | null = null;
let diagnosticInspectionPending: string | null = null;
const diagnosticMeasurements = new Map<string, DiagnosticInspectionMeasurement>();
function persistActiveCommission(): void {
  if (!activeDiagnosticCase || !diagnosticSession) {
    saveState.commission = null;
    SaveManager.save(saveState);
    return;
  }
  const payload = {
    orderNumber: saveState.ordersCompleted + 1,
    instrumentId: activeDiagnosticCase.instrument,
    caseId: activeDiagnosticCase.id,
    commissionPhase: isInCertificationPhase ? 'certification' : 'diagnostic',
    diagnosticSession,
    componentState: diagnosticComponentState,
    repairAppliedInterventionIds: diagnosticRepairSession?.appliedInterventionIds ?? [],
    diagnosticRepairSession,
    diagnosticTestBench,
    certificationMechanicalState,
    restorationCertification,
    workshopProgress: scene?.getWorkshopProgress() ?? saveState.commission?.workshopProgress ?? null,
    diagnosticMeasurements: Object.fromEntries(diagnosticMeasurements),
  };
  saveState.commission = JSON.parse(JSON.stringify(payload));
  SaveManager.save(saveState);
}

function restoreActiveCommission(orderNumber: number): boolean {
  const saved = saveState.commission;
  if (!saved || saved.orderNumber !== orderNumber || saved.instrumentId !== activeDiagnosticCase?.instrument
    || saved.caseId !== activeDiagnosticCase?.id || !activeDiagnosticCase) return false;
  const restoredSession = restoreDiagnosticSession(saved.diagnosticSession, activeDiagnosticCase);
  if (!restoredSession) return false;
  diagnosticSession = restoredSession;
  isInCertificationPhase = saved.commissionPhase === 'certification';
  // The final mechanical state is a first-class part of the certification save.
  // Restore it independently of the diagnostic UI phase: a completed diagnostic
  // session can already be in certification while its repair session is no longer active.
  const savedMechanicalState = saved.certificationMechanicalState;
  if (savedMechanicalState !== null && savedMechanicalState !== undefined) {
    const mechanicalKeys = [
      'pivotBreakawayTorque', 'bearingContamination', 'needleRadialRunout',
      'pivotEccentricity', 'toothProfileLoss', 'transmissionContinuity',
      'rateDeviation', 'regulatorClearance', 'ringRadialRunout',
      'concentricityDeviation', 'ringBreakawayTorque', 'trackContamination',
    ] as const;
    if (!savedMechanicalState || typeof savedMechanicalState !== 'object' || Array.isArray(savedMechanicalState)) return false;
    const mechanicalRecord = savedMechanicalState as unknown as Record<string, unknown>;
    if (mechanicalRecord.caseId !== activeDiagnosticCase.id
      || !mechanicalKeys.every((key) => typeof mechanicalRecord[key] === 'number' && Number.isFinite(mechanicalRecord[key]))) return false;
    certificationMechanicalState = mechanicalRecord as unknown as DiagnosticMechanicalState;
  }
  const definition = RELEASE_INSTRUMENTS[activeDiagnosticCase.instrument];
  if (saved.componentState !== null && saved.componentState !== undefined) {
    if (!isValidInstrumentComponentSnapshot(saved.componentState, definition)) return false;
    diagnosticComponentState = saved.componentState;
  }
  const applied = Array.isArray(saved.repairAppliedInterventionIds)
    ? saved.repairAppliedInterventionIds.filter((id): id is string => typeof id === 'string')
    : [];
  if (restoredSession.phase === 'repair') {
    diagnosticRepairSession = restoreDiagnosticRepairSession(activeDiagnosticCase.id, applied);
    if (!diagnosticRepairSession) return false;
    if (!diagnosticComponentState) return false;
    diagnosticComponentState = projectDiagnosticMechanicalStateToComponents(
      diagnosticComponentState,
      diagnosticRepairSession.mechanicalState,
    );
    diagnosticTestBench = saved.diagnosticTestBench === null || saved.diagnosticTestBench === undefined
      ? createTestBenchSession(diagnosticRepairSession.mechanicalState)
      : restoreTestBenchSession(saved.diagnosticTestBench, diagnosticRepairSession.mechanicalState);
    if (!diagnosticTestBench) return false;
    certificationMechanicalState = diagnosticRepairSession.mechanicalState;
  } else if (diagnosticComponentState) {
    const baseline = createDiagnosticMechanicalState(activeDiagnosticCase.id);
    if (!baseline) return false;
    diagnosticComponentState = projectDiagnosticMechanicalStateToComponents(diagnosticComponentState, baseline);
  }
  if (saved.diagnosticMeasurements && typeof saved.diagnosticMeasurements === 'object' && !Array.isArray(saved.diagnosticMeasurements)) {
    for (const [id, value] of Object.entries(saved.diagnosticMeasurements)) {
      if (!activeDiagnosticCase.evidence.some((evidence) => evidence.id === id) || !value || typeof value !== 'object') continue;
      const measurement = value as unknown as DiagnosticInspectionMeasurement;
      if (typeof measurement.target === 'string' && Array.isArray(measurement.position)
        && Array.isArray(measurement.dimensions) && measurement.reading && Number.isFinite(measurement.reading.value)) {
        diagnosticMeasurements.set(id, measurement);
      }
    }
  }
  if (saved.restorationCertification !== null && saved.restorationCertification !== undefined) {
    if (!certificationMechanicalState) return false;
    restorationCertification = restoreRestorationCertificationSession(saved.restorationCertification, certificationMechanicalState, true);
    if (!restorationCertification) return false;
  }
  const restoredMechanicalState = diagnosticRepairSession?.mechanicalState ?? certificationMechanicalState;
  if (restoredMechanicalState) scene?.setDiagnosticMechanicalState(restoredMechanicalState);
  scene?.setRestorationCertificationPassed(
    restorationCertification !== null && isRestorationCertificationPassed(restorationCertification),
  );
  if (saved.workshopProgress !== null && saved.workshopProgress !== undefined
    && !scene?.restoreWorkshopProgress(saved.workshopProgress)) return false;
  return true;
}

const DIAGNOSTIC_REPAIR_TOOLS: Record<string, ToolType> = {
  'clean-bearing': 'brush', 'lubricate-bearing': 'oil', 'realign-axis': 'tweezers',
  'replace-worn-gear': 'tweezers', 'verify-mesh': 'screwdriver', 'adjust-regulator': 'tweezers',
  'realign-concentric-axis': 'tweezers', 'calibrate-rings': 'tweezers',
  'clean-ring-track': 'brush', 'lubricate-ring-bearing': 'oil',
};

function escapeDiagnosticText(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character] ?? character);
}

function formatDiagnosticReading(measurement: DiagnosticInspectionMeasurement): string {
  const labels: Record<string, Record<SupportedLang, string>> = {
    'Pivot breakaway torque': { fr: 'Couple de démarrage du pivot', en: 'Pivot breakaway torque', ar: 'عزم بدء حركة المحور' },
    'Bearing contamination': { fr: 'Contamination du palier', en: 'Bearing contamination', ar: 'تلوث المحمل' },
    'Needle radial runout': { fr: 'Faux-rond radial de l’aiguille', en: 'Needle radial runout', ar: 'الانحراف الشعاعي للإبرة' },
    'Pivot eccentricity': { fr: 'Excentricité du pivot', en: 'Pivot eccentricity', ar: 'لامركزية المحور' },
    'Effective tooth profile loss': { fr: 'Perte du profil de denture', en: 'Effective tooth profile loss', ar: 'فقدان شكل السن' },
    'Transmission continuity': { fr: 'Continuité de transmission', en: 'Transmission continuity', ar: 'استمرارية نقل الحركة' },
    'Rate deviation': { fr: 'Écart de marche', en: 'Rate deviation', ar: 'انحراف معدل الحركة' },
    'Regulator clearance': { fr: 'Jeu du régulateur', en: 'Regulator clearance', ar: 'خلوص المنظم' },
    'Ring radial runout': { fr: 'Faux-rond radial de l’anneau', en: 'Ring radial runout', ar: 'الانحراف الشعاعي للحلقة' },
    'Concentricity deviation': { fr: 'Défaut de concentricité', en: 'Concentricity deviation', ar: 'انحراف المركزية' },
    'Ring breakaway torque': { fr: 'Couple de démarrage de l’anneau', en: 'Ring breakaway torque', ar: 'عزم بدء حركة الحلقة' },
    'Track contamination': { fr: 'Contamination de la piste', en: 'Track contamination', ar: 'تلوث المسار' },
  };
  const reading = measurement.reading;
  const label = labels[reading.label]?.[saveState.lang] ?? reading.label;
  const status = saveState.lang === 'fr' ? 'hors tolérance' : saveState.lang === 'ar' ? 'خارج النطاق' : 'out of tolerance';
  const reference = saveState.lang === 'fr' ? 'réf.' : saveState.lang === 'ar' ? 'المرجع' : 'ref.';
  return `${label} : ${reading.value} ${reading.unit} · ${reference} ${reading.reference} · ${status}`;
}

function beginDiagnosticForOrder(orderNumber: number): void {
  const kind = getArtifactKindForOrder(orderNumber);
  if (kind !== 'compass' && kind !== 'pocket_watch' && kind !== 'astrolabe') {
    isInCertificationPhase = false;
    activeDiagnosticCase = null;
    diagnosticComponentState = null;
    diagnosticSession = null;
    diagnosticRepairSession = null;
    diagnosticTestBench = null;
    certificationMechanicalState = null;
    restorationCertification = null;
    activeRestorationTestStep = null;
    scene?.cancelRestorationMeasurement();
    certificationPanel.hidden = true;
    diagnosticRepairArmed = null;
    scene?.cancelDiagnosticRepair();
    diagnosticPanel.hidden = true;
    document.body.classList.remove('diagnostic-active');
    scene?.setDiagnosticCase(null);
    return;
  }

  activeDiagnosticCase = getDiagnosticCaseForOrder(kind as DiagnosticInstrument, orderNumber);
  isInCertificationPhase = false;
  diagnosticComponentState = createDiagnosticComponentSnapshot(kind, activeDiagnosticCase.id);
  scene?.setDiagnosticCase(activeDiagnosticCase.id);
  diagnosticSession = createDiagnosticSession(activeDiagnosticCase);
  diagnosticRepairSession = null;
  diagnosticTestBench = null;
  certificationMechanicalState = null;
  restorationCertification = null;
  activeRestorationTestStep = null;
  scene?.cancelRestorationMeasurement();
  certificationPanel.hidden = true;
  diagnosticRepairArmed = null;
  diagnosticInspectionPending = null;
  scene?.cancelDiagnosticRepair();
  diagnosticMeasurements.clear();
  scene?.cancelDiagnosticInspection();
  const resumed = restoreActiveCommission(orderNumber);
  if (resumed && restorationCertification && isRestorationCertificationPassed(restorationCertification)) {
    scene?.setRestorationCertificationPassed(true);
  }
  if (!resumed) {
    isInCertificationPhase = false;
    diagnosticSession = createDiagnosticSession(activeDiagnosticCase);
    diagnosticComponentState = createDiagnosticComponentSnapshot(kind, activeDiagnosticCase.id);
    diagnosticRepairSession = null;
    diagnosticTestBench = null;
    certificationMechanicalState = null;
    restorationCertification = null;
    diagnosticMeasurements.clear();
  }
  if (isInCertificationPhase) {
    diagnosticPanel.hidden = true;
    document.body.classList.remove('diagnostic-active');
    diagnosticRepairArmed = null;
    scene?.cancelDiagnosticRepair();
    scene?.cancelDiagnosticInspection();
    scene?.clearDiagnosticCasePresentation();
    scene?.refreshSnapshot();
    return;
  }
  document.body.classList.add('diagnostic-active');
  renderDiagnosticPanel();
}

function renderDiagnosticPanel(): void {
  if (isInCertificationPhase) {
    diagnosticPanel.hidden = true;
    return;
  }
  if (!diagnosticSession || !activeDiagnosticCase) {
    diagnosticPanel.hidden = true;
    return;
  }

  persistActiveCommission();
  const copy = getDiagnosticCopy(saveState.lang);
  const caseCopy = copy.cases[activeDiagnosticCase.id];
  const session = diagnosticSession;
  const observedCount = session.observedEvidenceIds.length;
  const totalEvidence = activeDiagnosticCase.evidence.length;
  const feedback = session.feedback ? copy.feedback[session.feedback] : '';
  const feedbackTone = session.feedback === 'diagnosis-accepted' || session.feedback === 'plan-accepted'
    ? 'success'
    : session.feedback === 'diagnosis-incorrect' || session.feedback === 'plan-incorrect' || session.feedback === 'diagnosis-incomplete'
      ? 'warning'
      : 'neutral';

  let stageMarkup = '';
  if (session.phase === 'inspection') {
    stageMarkup = `
      <div class="diagnostic-stage-heading"><span>01</span><div><small>${copy.evidenceLabel}</small><p>${observedCount} / ${totalEvidence}</p></div></div>
      <div class="diagnostic-evidence-list">
        ${activeDiagnosticCase.evidence.map((evidence, index) => {
          const itemCopy = caseCopy.evidence[evidence.id];
          const observed = session.observedEvidenceIds.includes(evidence.id);
          const measurement = diagnosticMeasurements.get(evidence.id);
          const isPending = diagnosticInspectionPending === evidence.id;
          const measurementText = measurement
            ? `${saveState.lang === 'fr' ? 'SIMULÉ' : saveState.lang === 'ar' ? 'محاكاة' : 'SIMULATED'} · ${formatDiagnosticReading(measurement)} · 3D XYZ ${measurement.position.join(', ')} · ${measurement.dimensions.join(' × ')}`
            : '';
          return `<article class="diagnostic-evidence ${observed ? 'is-observed' : ''} ${isPending ? 'is-inspecting' : ''}">
            <div class="diagnostic-evidence-index">${String(index + 1).padStart(2, '0')}</div>
            <div class="diagnostic-evidence-copy">
              <strong>${escapeDiagnosticText(itemCopy.action)}</strong>
              ${observed ? `<p>${escapeDiagnosticText(measurementText)}</p>` : isPending ? '<small>Inspectez la pièce correspondante dans la scène 3D.</small>' : '<small>—</small>'}
            </div>
            <button type="button" data-evidence="${evidence.id}" ${observed || isPending ? 'disabled' : ''}>${observed ? copy.observed : isPending ? 'Inspection…' : copy.runTest}</button>
          </article>`;
        }).join('')}
      </div>
      ${observedCount === totalEvidence ? `<p class="diagnostic-guidance">${copy.continueDiagnosis}</p>` : ''}
    `;
  } else if (session.phase === 'diagnosis') {
    stageMarkup = `
      <div class="diagnostic-stage-heading"><span>02</span><div><small>${copy.hypothesisLabel}</small><p>${observedCount} / ${totalEvidence}</p></div></div>
      <div class="diagnostic-choice-list">
        ${activeDiagnosticCase.hypotheses.map((hypothesis) => `
          <button type="button" class="diagnostic-choice ${session.selectedHypothesisId === hypothesis.id ? 'is-selected' : ''}" data-hypothesis="${hypothesis.id}" aria-pressed="${session.selectedHypothesisId === hypothesis.id}">
            <span class="diagnostic-choice-mark"></span><span>${escapeDiagnosticText(copy.hypotheses[hypothesis.faultFamily])}</span>
          </button>`).join('')}
      </div>
      <button type="button" class="diagnostic-submit" data-action="submit-diagnosis" ${session.selectedHypothesisId ? '' : 'disabled'}>${copy.submitDiagnosis}</button>
    `;
  } else if (session.phase === 'intervention') {
    stageMarkup = `
      <div class="diagnostic-stage-heading"><span>03</span><div><small>${copy.interventionLabel}</small><p>${session.selectedInterventionIds.length} ${copy.selected.toLowerCase()}</p></div></div>
      <div class="diagnostic-choice-list">
        ${activeDiagnosticCase.interventions.map((intervention) => `
          <button type="button" class="diagnostic-choice diagnostic-intervention ${session.selectedInterventionIds.includes(intervention.id) ? 'is-selected' : ''}" data-intervention="${intervention.id}" aria-pressed="${session.selectedInterventionIds.includes(intervention.id)}">
            <span class="diagnostic-choice-mark"></span><span>${escapeDiagnosticText(copy.interventions[intervention.id] ?? intervention.id)}</span>
          </button>`).join('')}
      </div>
      <button type="button" class="diagnostic-submit" data-action="submit-plan">${copy.submitPlan}</button>
    `;
  } else {
    const repair = diagnosticRepairSession;
    const applied = new Set(repair?.appliedInterventionIds ?? []);
    const repairStatus = saveState.lang === 'fr' ? 'Dans la tolérance' : saveState.lang === 'ar' ? 'ضمن الحدود' : 'Within tolerance';
    const pendingStatus = saveState.lang === 'fr' ? 'À corriger' : saveState.lang === 'ar' ? 'يحتاج إلى إصلاح' : 'Needs repair';
    stageMarkup = `
      <div class="diagnostic-stage-heading"><span>04</span><div><small>${saveState.lang === 'fr' ? 'Réparation mécanique' : saveState.lang === 'ar' ? 'الإصلاح الميكانيكي' : 'Mechanical repair'}</small><p>${applied.size} / ${repair?.requiredInterventionIds.length ?? 0}</p></div></div>
      <p class="diagnostic-guidance">${diagnosticRepairArmed
        ? (saveState.lang === 'fr' ? 'Outil sélectionné : utilisez-le sur le composant correspondant dans la scène 3D.' : saveState.lang === 'ar' ? 'الأداة محددة: استخدمها على الجزء المناسب في المشهد ثلاثي الأبعاد.' : 'Tool selected: use it on the matching component in the 3D scene.')
        : (saveState.lang === 'fr' ? 'Sélectionnez une opération, puis effectuez-la directement sur le mécanisme.' : saveState.lang === 'ar' ? 'حدد عملية ثم نفذها مباشرة على الآلية.' : 'Select an operation, then perform it directly on the mechanism.')}</p>
      <div class="diagnostic-choice-list">
        ${(repair?.requiredInterventionIds ?? []).map((id) => {
          const blocked = repair ? getDiagnosticRepairBlockReason(repair, id) : 'unknown-case';
          const selected = diagnosticRepairArmed === id;
          return `
          <button type="button" class="diagnostic-choice diagnostic-intervention ${applied.has(id) ? 'is-selected' : ''} ${selected ? 'is-armed' : ''}" data-repair-action="${id}" ${applied.has(id) || blocked !== null || diagnosticRepairArmed !== null ? 'disabled' : ''}>
            <span class="diagnostic-choice-mark"></span><span>${escapeDiagnosticText(copy.interventions[id] ?? id)} ${applied.has(id) ? '✓' : selected ? ' · ' + (saveState.lang === 'fr' ? 'En cours' : saveState.lang === 'ar' ? 'قيد التنفيذ' : 'Armed') : ''}</span>
          </button>`;
        }).join('')}
      </div>
      <div class="diagnostic-evidence-list">
        ${Object.entries(repair?.readings ?? {}).map(([, reading]) => `
          <article class="diagnostic-evidence ${reading.status === 'in-tolerance' ? 'is-observed' : ''}">
            <div class="diagnostic-evidence-copy"><strong>${escapeDiagnosticText(reading.label)}</strong><p>${reading.value} ${escapeDiagnosticText(reading.unit)} · ${escapeDiagnosticText(reading.reference)}</p></div>
            <small>${reading.status === 'in-tolerance' ? repairStatus : pendingStatus}</small>
          </article>`).join('')}
      </div>
      ${repair && repair.appliedInterventionIds.length > 0 && diagnosticTestBench ? `
        <section class="diagnostic-test-bench">
          <div class="diagnostic-stage-heading"><span>05</span><div><small>${saveState.lang === 'fr' ? 'Banc de contrôle instrument' : saveState.lang === 'ar' ? 'منضدة اختبار الأداة' : 'Instrument test bench'}</small><p>${Object.keys(diagnosticTestBench.results).length} / ${diagnosticTestBench.protocol.length}</p></div></div>
          <p class="diagnostic-guidance">${Object.values(diagnosticTestBench.results).some((result) => !result.passed)
            ? saveState.lang === 'fr' ? 'Mesure hors tolérance : corrigez les réparations restantes, puis relancez le contrôle.' : saveState.lang === 'ar' ? 'القياس خارج النطاق: أكمل الإصلاحات ثم أعد الاختبار.' : 'A measurement is out of tolerance. Complete the remaining repairs, then retest.'
            : saveState.lang === 'fr' ? 'Contrôle simulé fondé sur les paramètres mécaniques du scénario. Chaque mesure doit être conforme.' : saveState.lang === 'ar' ? 'اختبار محاكى يعتمد على المعلمات الميكانيكية للسيناريو. يجب أن تكون جميع القياسات مطابقة.' : 'Simulated test based on the scenario mechanical state. Every measurement must be within tolerance.'}</p>
          <div class="diagnostic-evidence-list">
            ${diagnosticTestBench.protocol.map((step) => {
              const result = diagnosticTestBench!.results[step.id];
              const label = ({
                'pivot-freedom': ['Liberté du pivot', 'Pivot freedom', 'حرية المحور'],
                'bearing-cleanliness': ['Propreté du palier', 'Bearing cleanliness', 'نظافة المحمل'],
                'needle-stability': ['Stabilité de l’aiguille', 'Needle stability', 'ثبات الإبرة'],
                'pivot-concentricity': ['Concentricité du pivot', 'Pivot concentricity', 'مركزية المحور'],
                'tooth-condition': ['État du profil de denture', 'Tooth profile condition', 'حالة شكل الأسنان'],
                'train-continuity': ['Continuité du rouage', 'Train continuity', 'استمرارية مجموعة التروس'],
                'rate-accuracy': ['Précision de marche', 'Rate accuracy', 'دقة معدل الحركة'],
                'regulator-clearance': ['Jeu du régulateur', 'Regulator clearance', 'خلوص المنظم'],
                'ring-runout': ['Faux-rond des anneaux', 'Ring radial runout', 'الانحراف الشعاعي للحلقات'],
                'axis-concentricity': ['Concentricité des axes', 'Axis concentricity', 'مركزية المحاور'],
                'ring-freedom': ['Liberté des anneaux', 'Ring freedom', 'حرية الحلقات'],
                'track-cleanliness': ['Propreté des pistes', 'Track cleanliness', 'نظافة المسارات'],
              } as Record<string, string[]>)[step.id] ?? [step.label, step.label, step.label];
              return `<article class="diagnostic-evidence ${result?.passed ? 'is-observed' : ''}">
                <div class="diagnostic-evidence-copy"><strong>${label[saveState.lang === 'fr' ? 0 : saveState.lang === 'ar' ? 2 : 1]}</strong>
                  ${result ? `<p>${result.reading.value} ${escapeDiagnosticText(result.reading.unit)} · ${escapeDiagnosticText(result.reading.reference)}</p>` : '<small>—</small>'}
                </div>
                ${result ? `<small>${result.passed ? repairStatus : pendingStatus}</small>` : `<button type="button" data-bench-step="${step.id}">${saveState.lang === 'fr' ? 'Mesurer' : saveState.lang === 'ar' ? 'قياس' : 'Measure'}</button>`}
              </article>`;
            }).join('')}
          </div>
          ${isTestBenchPassed(diagnosticTestBench) ? `<p class="diagnostic-guidance">${saveState.lang === 'fr' ? 'Tous les contrôles sont conformes. Vous pouvez poursuivre la restauration.' : saveState.lang === 'ar' ? 'جميع الاختبارات مطابقة. يمكنك متابعة الترميم.' : 'All checks pass. You can continue restoration.'}</p>` : ''}
        </section>` : ''}
      ${repair?.status === 'verified' && diagnosticTestBench && isTestBenchPassed(diagnosticTestBench) ? `<button type="button" class="diagnostic-submit" data-action="continue-restoration">${saveState.lang === 'fr' ? 'Banc conforme — continuer' : saveState.lang === 'ar' ? 'الاختبار مطابق — متابعة' : 'Test bench passed — continue'}</button>` : ''}
    `;
  }

  diagnosticPanel.innerHTML = `
    <div class="diagnostic-shell">
      <header class="diagnostic-header">
        <div><span class="diagnostic-eyebrow">${copy.eyebrow}</span><h1>${copy.title}</h1><p>${copy.intro}</p></div>
        <div class="diagnostic-progress"><strong>${String(observedCount).padStart(2, '0')}</strong><span>/ ${String(totalEvidence).padStart(2, '0')}</span><small>${copy.progress}</small></div>
      </header>
      <div class="diagnostic-body">
        <section class="diagnostic-brief">
          <span class="diagnostic-overline">${copy.symptomLabel}</span>
          <h2>${escapeDiagnosticText(caseCopy.title)}</h2>
          <p>${escapeDiagnosticText(caseCopy.symptom)}</p>
          <div class="diagnostic-case-id">CF / ${activeDiagnosticCase.id.toUpperCase()}</div>
        </section>
        <section class="diagnostic-workspace">${stageMarkup}</section>
      </div>
      <footer class="diagnostic-footer">
        <span class="diagnostic-status-dot" data-tone="${feedbackTone}"></span>
        <p aria-live="polite">${escapeDiagnosticText(diagnosticRepairArmed ? (saveState.lang === 'fr' ? 'Effectuez la manipulation sur la pièce ciblée dans la scène 3D.' : saveState.lang === 'ar' ? 'نفّذ العملية على الجزء المحدد في المشهد ثلاثي الأبعاد.' : 'Perform the operation on the target component in the 3D scene.') : diagnosticInspectionPending ? (saveState.lang === 'fr' ? 'Cliquez sur la pièce ciblée dans la scène 3D pour relever sa géométrie.' : saveState.lang === 'en' ? 'Select the targeted part in the 3D scene to capture its geometry.' : 'حدد الجزء المستهدف في المشهد ثلاثي الأبعاد لقياس هندسته.') : feedback || copy.locked)}</p>
      </footer>
    </div>`;
  diagnosticPanel.hidden = false;
}


function renderRestorationCertificationPanel(snap: GameSnapshot): void {
  if (!snap.readyToTest || !snap.requiresRestorationTest || snap.isCertified || !certificationMechanicalState) {
    certificationPanel.hidden = true;
    return;
  }
  if (!restorationCertification) {
    restorationCertification = createRestorationCertificationSession(certificationMechanicalState, snap.readyToTest);
  }
  const session = restorationCertification;
  if (!session) {
    certificationPanel.hidden = true;
    return;
  }
  const passed = isRestorationCertificationPassed(session);
  const title = saveState.lang === 'fr' ? 'Contrôle final après assemblage'
    : saveState.lang === 'ar' ? 'الفحص النهائي بعد التجميع' : 'Final post-assembly inspection';
  const intro = saveState.lang === 'fr'
    ? 'Les essais dynamiques observent les transformations 3D pendant une fenêtre de mesure ; les contrôles géométriques utilisent l’état mécanique simulé.'
    : saveState.lang === 'ar'
      ? 'تراقب الاختبارات الديناميكية تحولات المشهد ثلاثي الأبعاد خلال فترة قياس؛ وتستخدم الفحوص الهندسية الحالة الميكانيكية المحاكاة.'
      : 'Dynamic tests observe live 3D transforms over a measurement window; geometric checks use the simulated mechanical state.';
  const labels: Record<string, Record<SupportedLang, string>> = {
    'compass-pivot': { fr: 'Amplitude de mouvement de l’aiguille', en: 'Needle movement amplitude', ar: 'سعة حركة الإبرة' },
    'compass-stability': { fr: 'Excursion angulaire de l’aiguille', en: 'Needle angular excursion', ar: 'مدى الانحراف الزاوي للإبرة' },
    'watch-transmission': { fr: 'Continuité de transmission', en: 'Power transmission continuity', ar: 'استمرارية نقل الحركة' },
    'watch-rate': { fr: 'Précision de marche', en: 'Rate accuracy', ar: 'دقة معدل الحركة' },
    'watch-regulator': { fr: 'Jeu du régulateur', en: 'Regulator clearance', ar: 'خلوص المنظم' },
    'astrolabe-runout': { fr: 'Faux-rond radial des anneaux', en: 'Ring radial runout', ar: 'الانحراف الشعاعي للحلقات' },
    'astrolabe-concentricity': { fr: 'Concentricité des axes', en: 'Axis concentricity', ar: 'مركزية المحاور' },
    'astrolabe-freedom': { fr: 'Liberté de rotation des anneaux', en: 'Ring rotational freedom', ar: 'حرية دوران الحلقات' },
  };
  const results = session.protocol.map((step, index) => {
    const result = session.results[step.id];
    const label = labels[step.id]?.[saveState.lang] ?? step.label;
    return `<article class="diagnostic-evidence ${result ? (result.passed ? 'is-observed' : 'is-failed') : ''}">
      <div class="diagnostic-evidence-index">${String(index + 1).padStart(2, '0')}</div>
      <div class="diagnostic-evidence-copy"><strong>${escapeDiagnosticText(label)}</strong>
        ${result ? `<p>${result.reading.value} ${escapeDiagnosticText(result.reading.unit)} · réf. ${escapeDiagnosticText(result.reading.reference)}</p><small>${result.source === 'runtime-scene-transform' ? (saveState.lang === 'fr' ? `Observation dynamique · scène 3D · ${result.reading.sampleCount} échantillons · ${result.reading.durationSeconds} s` : saveState.lang === 'ar' ? `ملاحظة ديناميكية · المشهد ثلاثي الأبعاد · ${result.reading.sampleCount} عينة · ${result.reading.durationSeconds} ث` : `Dynamic observation · 3D scene · ${result.reading.sampleCount} samples · ${result.reading.durationSeconds} s`) : (saveState.lang === 'fr' ? 'Contrôle géométrique simulé' : saveState.lang === 'ar' ? 'فحص هندسي محاكى' : 'Simulated geometric check')}</small>` : '<small>Mesure non relevée</small>'}
      </div>
      ${result ? `<small>${result.passed ? (saveState.lang === 'fr' ? 'Conforme' : saveState.lang === 'ar' ? 'مطابق' : 'Pass') : (saveState.lang === 'fr' ? 'Non conforme' : saveState.lang === 'ar' ? 'غير مطابق' : 'Fail')}</small>`
        : `<button type="button" data-certification-step="${step.id}">${saveState.lang === 'fr' ? 'Effectuer le test' : saveState.lang === 'ar' ? 'تنفيذ الاختبار' : 'Run test'}</button>`}
    </article>`;
  }).join('');
  certificationPanel.innerHTML = `
    <div class="diagnostic-shell">
      <header class="diagnostic-header">
        <div><span class="diagnostic-eyebrow">CHRONOFORGE / CERTIFICATION</span><h1>${title}</h1><p>${intro}</p></div>
        <div class="diagnostic-progress"><strong>${Object.keys(session.results).length.toString().padStart(2, '0')}</strong><span>/ ${session.protocol.length}</span><small>${saveState.lang === 'fr' ? 'Essais réalisés' : saveState.lang === 'ar' ? 'الاختبارات المنفذة' : 'Tests completed'}</small></div>
      </header>
      <div class="diagnostic-workspace">
        <div class="diagnostic-stage-heading"><span>06</span><div><small>${saveState.lang === 'fr' ? 'Banc final instrument' : saveState.lang === 'ar' ? 'منضدة الاختبار النهائية' : 'Instrument final test bench'}</small><p>${passed ? (saveState.lang === 'fr' ? 'Tous les critères sont conformes' : saveState.lang === 'ar' ? 'جميع المعايير مطابقة' : 'All acceptance criteria passed') : (saveState.lang === 'fr' ? 'Certification verrouillée' : saveState.lang === 'ar' ? 'الاعتماد مقفل' : 'Certification locked')}</p></div></div>
        <p class="diagnostic-guidance">${saveState.lang === 'fr' ? 'Les mesures dynamiques proviennent des transformations animées de la scène 3D. Elles observent le modèle logiciel simulé, pas un système physique validé ni des capteurs réels.' : saveState.lang === 'ar' ? 'تُستمد القياسات الديناميكية من التحولات المتحركة في المشهد ثلاثي الأبعاد. وهي تراقب النموذج البرمجي المحاكى، لا نظاماً فيزيائياً معتمداً أو مستشعرات حقيقية.' : 'Dynamic readings come from animated 3D scene transforms. They observe the simulated software model, not a validated physical system or real sensors.'}</p>
        <div class="diagnostic-evidence-list">${results}</div>
        ${passed ? `<p class="diagnostic-guidance">${saveState.lang === 'fr' ? 'Contrôle final réussi. Le mécanisme peut maintenant être certifié avec l’outil de remontage.' : saveState.lang === 'ar' ? 'نجح الفحص النهائي. يمكن الآن اعتماد الآلية باستخدام أداة التدوير.' : 'Final inspection passed. The mechanism can now be certified with the winding tool.'}</p>` : ''}
      </div>
      <footer class="diagnostic-footer"><span class="diagnostic-status-dot" data-tone="${passed ? 'success' : 'neutral'}"></span><p aria-live="polite">${passed ? (saveState.lang === 'fr' ? 'Tous les essais sont conformes.' : saveState.lang === 'ar' ? 'جميع الاختبارات مطابقة.' : 'All tests pass.') : intro}</p></footer>
    </div>`;
  certificationPanel.hidden = false;
}

diagnosticPanel.addEventListener('click', (event) => {
  const target = (event.target as HTMLElement).closest<HTMLButtonElement>('button');
  if (!target) return;
  if (!diagnosticSession) return;

  if (target.dataset.evidence) {
    const evidenceId = target.dataset.evidence;
    const armed = scene?.beginDiagnosticInspection(evidenceId, (inspectedId, measurement) => {
      diagnosticMeasurements.set(inspectedId, measurement);
      if (diagnosticComponentState && activeDiagnosticCase) {
        const componentInspection = recordDiagnosticComponentEvidence(diagnosticComponentState, activeDiagnosticCase.instrument, inspectedId);
        if (componentInspection?.accepted) diagnosticComponentState = componentInspection.snapshot;
      }
      diagnosticSession = recordEvidence(diagnosticSession!, inspectedId);
      persistActiveCommission();
      diagnosticInspectionPending = null;
      if (import.meta.env.DEV) {
        const canvas = document.querySelector<HTMLCanvasElement>('#canvas-container canvas');
        canvas?.removeAttribute('data-diagnostic-target-x');
        canvas?.removeAttribute('data-diagnostic-target-y');
      }
      renderDiagnosticPanel();
    }) ?? false;
    if (armed) {
      diagnosticInspectionPending = evidenceId;
      if (import.meta.env.DEV) {
        const point = scene?.getDiagnosticInspectionPoint(evidenceId);
        const canvas = document.querySelector<HTMLCanvasElement>('#canvas-container canvas');
        if (point && canvas) {
          canvas.dataset.diagnosticTargetX = String(point.x);
          canvas.dataset.diagnosticTargetY = String(point.y);
        }
      }
      renderDiagnosticPanel();
    }
    return;
  } else if (target.dataset.hypothesis) diagnosticSession = selectHypothesis(diagnosticSession, target.dataset.hypothesis);
  else if (target.dataset.intervention) diagnosticSession = toggleIntervention(diagnosticSession, target.dataset.intervention);
  else if (target.dataset.action === 'submit-diagnosis') diagnosticSession = submitDiagnosis(diagnosticSession);
  else if (target.dataset.action === 'submit-plan') diagnosticSession = submitInterventionPlan(diagnosticSession);
  else if (target.dataset.repairAction && diagnosticRepairSession) {
    const interventionId = target.dataset.repairAction;
    const blocked = getDiagnosticRepairBlockReason(diagnosticRepairSession, interventionId);
    if (blocked) {
      hintEl.textContent = blocked === 'prerequisite-missing'
        ? (saveState.lang === 'fr' ? 'Effectuez d’abord la réparation préalable.' : saveState.lang === 'ar' ? 'نفّذ الإصلاح المطلوب أولاً.' : 'Complete the prerequisite repair first.')
        : (saveState.lang === 'fr' ? 'Cette intervention est indisponible.' : saveState.lang === 'ar' ? 'هذا التدخل غير متاح.' : 'This intervention is unavailable.');
      return;
    }
    const armed = scene?.armDiagnosticRepair(interventionId, (completedId) => {
      if (import.meta.env.DEV) {
        const canvas = document.querySelector<HTMLCanvasElement>('#canvas-container canvas');
        canvas?.removeAttribute('data-diagnostic-repair-target-x');
        canvas?.removeAttribute('data-diagnostic-repair-target-y');
      }
      if (!diagnosticRepairSession) return;
      if (!diagnosticComponentState || !activeDiagnosticCase) return;
      const componentRepair = applyDiagnosticComponentIntervention(
        diagnosticComponentState,
        activeDiagnosticCase.instrument,
        completedId,
      );
      if (!componentRepair?.accepted) {
        if (import.meta.env.DEV) console.warn('Diagnostic component transition rejected:', componentRepair?.reason ?? 'unmapped intervention');
        hintEl.textContent = saveState.lang === 'fr'
          ? 'Intervention refusée : état du composant incohérent. Aucune progression enregistrée.'
          : saveState.lang === 'ar'
            ? 'رُفض التدخل: حالة المكوّن غير متوافقة. لم يُحفظ أي تقدم.'
            : 'Intervention rejected: component state is inconsistent. No progress was saved.';
        diagnosticRepairArmed = null;
        renderDiagnosticPanel();
        return;
      }
      const result = applyDiagnosticRepairIntervention(diagnosticRepairSession, completedId);
      if (result.accepted) {
        diagnosticRepairSession = result.session;
        diagnosticComponentState = projectDiagnosticMechanicalStateToComponents(
          componentRepair.snapshot,
          result.session.mechanicalState,
        );
        diagnosticTestBench = createTestBenchSession(result.session.mechanicalState);
        scene?.setDiagnosticMechanicalState(result.session.mechanicalState);
      }
      persistActiveCommission();
      diagnosticRepairArmed = null;
      renderDiagnosticPanel();
    }) ?? false;
    if (!armed) {
      hintEl.textContent = saveState.lang === 'fr' ? 'Impossible d’armer cette intervention.' : saveState.lang === 'ar' ? 'تعذر تجهيز هذا التدخل.' : 'Could not arm this intervention.';
      return;
    }
    diagnosticRepairArmed = interventionId;
    if (import.meta.env.DEV) {
      const evidenceId = interventionId === 'clean-ring-track' || interventionId === 'lubricate-ring-bearing'
        ? 'track-residue'
        : interventionId === 'clean-bearing' || interventionId === 'lubricate-bearing'
          ? 'bearing-deposit'
          : null;
      const point = evidenceId ? scene?.getDiagnosticInspectionPoint(evidenceId) : null;
      const canvas = document.querySelector<HTMLCanvasElement>('#canvas-container canvas');
      if (point && canvas) {
        canvas.dataset.diagnosticRepairTargetX = String(point.x);
        canvas.dataset.diagnosticRepairTargetY = String(point.y);
      }
    }
    selectTool(DIAGNOSTIC_REPAIR_TOOLS[interventionId] ?? 'tweezers');
    renderDiagnosticPanel();
  } else if (target.dataset.benchStep && diagnosticRepairSession && diagnosticRepairSession.appliedInterventionIds.length > 0 && diagnosticTestBench) {
    const nextBench = runTestBenchStep(diagnosticTestBench, diagnosticRepairSession.mechanicalState, target.dataset.benchStep);
    if (nextBench) diagnosticTestBench = nextBench;
  } else if (target.dataset.action === 'continue-restoration' && diagnosticRepairSession?.status === 'verified' && diagnosticTestBench && isTestBenchPassed(diagnosticTestBench)) {
    diagnosticInspectionPending = null;
    diagnosticRepairArmed = null;
    certificationMechanicalState = diagnosticRepairSession.mechanicalState;
    isInCertificationPhase = true;
    restorationCertification = null;
    scene?.setRestorationCertificationPassed(false);
    // Persist the phase transition before hiding the diagnostic workspace so a
    // reload at the certification boundary cannot roll the player back to the bench.
    persistActiveCommission();
    scene?.cancelDiagnosticRepair();
    scene?.cancelDiagnosticInspection();
    scene?.clearDiagnosticCasePresentation();
    diagnosticPanel.hidden = true;
    document.body.classList.remove('diagnostic-active');
    selectTool('screwdriver');
    hintEl.textContent = saveState.lang === 'fr'
      ? 'Mesures conformes. Commencez la restauration du mécanisme.'
      : saveState.lang === 'en'
        ? 'Measurements verified. Begin restoring the mechanism.'
        : 'القياسات مطابقة. ابدأ ترميم الآلية.';
    return;
  } else return;

  if (diagnosticSession.phase === 'repair' && !diagnosticRepairSession) {
    diagnosticInspectionPending = null;
    scene?.cancelDiagnosticInspection();
    diagnosticRepairSession = createDiagnosticRepairSession(diagnosticSession.caseId, diagnosticSession.selectedInterventionIds);
    diagnosticTestBench = diagnosticRepairSession ? createTestBenchSession(diagnosticRepairSession.mechanicalState) : null;
    if (!diagnosticRepairSession) diagnosticSession = { ...diagnosticSession, phase: 'intervention', feedback: 'plan-incorrect' };
  }
  renderDiagnosticPanel();
});

certificationPanel.addEventListener('click', (event) => {
  const target = (event.target as HTMLElement).closest<HTMLButtonElement>('button');
  if (!target?.dataset.certificationStep || !restorationCertification || !certificationMechanicalState || !lastSnapshot?.readyToTest) return;
  const snapshot = lastSnapshot;
  const stepId = target.dataset.certificationStep as Parameters<typeof runRestorationTestStep>[2];
  if (isRuntimeRestorationStep(stepId)) {
    if (activeRestorationTestStep) return;
    activeRestorationTestStep = stepId;
    target.disabled = true;
    target.textContent = saveState.lang === 'fr' ? 'Mesure en cours…' : saveState.lang === 'ar' ? 'جارٍ القياس…' : 'Measuring…';
    const started = scene?.beginRestorationMeasurement(stepId, (runtimeReading) => {
      activeRestorationTestStep = null;
      if (!runtimeReading || !restorationCertification || !certificationMechanicalState || !lastSnapshot?.readyToTest) {
        if (lastSnapshot) renderRestorationCertificationPanel(lastSnapshot);
        return;
      }
      const next = runRestorationTestStep(restorationCertification, certificationMechanicalState, stepId, lastSnapshot.readyToTest, runtimeReading);
      if (!next) { renderRestorationCertificationPanel(lastSnapshot); return; }
      restorationCertification = next;
      persistActiveCommission();
      if (isRestorationCertificationPassed(next)) scene?.setRestorationCertificationPassed(true);
      renderRestorationCertificationPanel(lastSnapshot);
    });
    if (!started) {
      activeRestorationTestStep = null;
      renderRestorationCertificationPanel(snapshot);
    }
    return;
  }
  const next = runRestorationTestStep(restorationCertification, certificationMechanicalState, stepId, snapshot.readyToTest);
  if (!next) return;
  restorationCertification = next;
  persistActiveCommission();
  if (isRestorationCertificationPassed(next)) scene?.setRestorationCertificationPassed(true);
  renderRestorationCertificationPanel(snapshot);
});

let scene: ChronoforgeScene | null = null;
void import('./game/ChronoforgeScene').then(({ ChronoforgeScene }) => {
  try {
    scene = new ChronoforgeScene(
      document.getElementById('canvas-container')!,
      foley,
      saveState.ordersCompleted + 1,
      updateChecklist,
      (reward) => {
        automation.update(Date.now());
        const payout = upgrades.calculateReward(reward) + automation.consumeRepairSupplies();
        economy.earn(payout);
        saveState.ordersCompleted += 1;
        saveState.commission = null;
        SaveManager.save(saveState);
        updateStats();
        rewardText.textContent = `+${payout} CF`;
        certifiedOverlay.classList.remove('hidden');
      }
    );
    scene.setGameplayModifiers(upgrades.getModifiers());
    scene.setAutomationState(automation.getSnapshot());
    beginDiagnosticForOrder(saveState.ordersCompleted + 1);
  } catch (error) {
    console.warn('CHRONOFORGE 3D initialization failed; the workshop HUD remains available:', error);
    runtimeErrorEl.hidden = false;
  }
}).catch((error) => {
  console.warn('CHRONOFORGE 3D module failed to load; the workshop HUD remains available:', error);
  runtimeErrorEl.hidden = false;
});
runtimeRetryBtn.addEventListener('click', () => window.location.reload());

function renderWorkshopPanel(): void {
  automation.update(Date.now());
  const dict = I18N[saveState.lang];
  const upgradeCopy: Record<string, [string, string]> = {
    brush_efficiency: [dict.brushUpgradeLabel, dict.brushUpgradeDesc],
    ratchet_speed: [dict.ratchetUpgradeLabel, dict.ratchetUpgradeDesc],
    auto_screw_assist: [dict.autoScrewUpgradeLabel, dict.autoScrewUpgradeDesc],
    craftsmanship_bonus: [dict.bonusUpgradeLabel, dict.bonusUpgradeDesc],
  };
  const machineCopy: Record<MachineId, [string, string]> = {
    ultrasonic_bath: [dict.bathMachineLabel, dict.bathMachineDesc],
    automatic_oiler: [dict.oilerMachineLabel, dict.oilerMachineDesc],
    secondary_bench: [dict.benchMachineLabel, dict.benchMachineDesc],
  };
  const automationState = automation.getSnapshot();
  const upgradesMarkup = UPGRADE_DEFINITIONS.map((definition) => {
    const level = upgrades.getLevel(definition.id);
    const cost = definition.costs[level];
    const maxed = level >= definition.maxLevel;
    const [label, description] = upgradeCopy[definition.id];
    return `<article class="management-item">
      <div class="management-copy"><strong>${label}</strong><p>${description}</p><small>${dict.levelLabel} ${level}/${definition.maxLevel}</small></div>
      <button class="management-action" data-upgrade="${definition.id}" ${maxed || !economy.canAfford(cost ?? 0) ? 'disabled' : ''}>${maxed ? dict.maxLabel : `${dict.upgradeLabel} · ${cost} CF`}</button>
    </article>`;
  }).join('');
  const machinesMarkup = MACHINE_DEFINITIONS.map((definition) => {
    const state = automationState.machines[definition.id];
    const [label, description] = machineCopy[definition.id];
    const cost = state.unlocked ? Math.floor(definition.baseUpgradeCost * Math.pow(1.65, state.level - 1)) : definition.unlockCost;
    const maxed = state.unlocked && state.level >= 10;
    const buttonText = maxed ? dict.maxLabel : state.unlocked ? `${dict.upgradeLabel} · ${cost} CF` : `${dict.buyLabel} · ${cost} CF`;
    return `<article class="management-item">
      <div class="management-copy"><strong>${label}</strong><p>${description}</p><small>${state.unlocked ? `${dict.levelLabel} ${state.level}/10` : dict.lockedLabel}</small></div>
      <button class="management-action" data-machine="${definition.id}" ${maxed || !economy.canAfford(cost) ? 'disabled' : ''}>${buttonText}</button>
    </article>`;
  }).join('');
  workshopPanel.innerHTML = `
    <header class="management-header"><div><strong>${dict.workshopTitle}</strong><small>${dict.stockLabel}: ${Math.floor(automationState.cleanedParts)} · ${Math.floor(automationState.lubricatedPivots)}</small></div><button class="management-close" id="workshop-close" aria-label="${dict.closeLabel}">×</button></header>
    <section><h3>${dict.upgradesTitle}</h3>${upgradesMarkup}</section>
    <section><h3>${dict.automationTitle}</h3><div class="stock-summary"><span>${dict.cleanedPartsLabel}: <b>${Math.floor(automationState.cleanedParts)}</b></span><span>${dict.lubricatedPivotsLabel}: <b>${Math.floor(automationState.lubricatedPivots)}</b></span></div>${machinesMarkup}</section>`;
}

tasksToggle.addEventListener('click', () => {
  const opened = document.body.classList.toggle('mobile-tasks-open');
  tasksToggle.setAttribute('aria-expanded', String(opened));
  tasksToggle.textContent = opened ? '×' : I18N[saveState.lang].tasksToggle;
});

workshopBtn.addEventListener('click', () => {
  workshopPanel.hidden = !workshopPanel.hidden;
  if (!workshopPanel.hidden) renderWorkshopPanel();
});

workshopPanel.addEventListener('click', (event) => {
  const target = (event.target as HTMLElement).closest<HTMLButtonElement>('button');
  if (!target) return;
  if (target.id === 'workshop-close') {
    workshopPanel.hidden = true;
    return;
  }
  const upgradeId = target.dataset.upgrade;
  const machineId = target.dataset.machine as MachineId | undefined;
  let changed = false;
  if (upgradeId) changed = upgrades.purchase(upgradeId);
  if (machineId) {
    const state = automation.getSnapshot().machines[machineId];
    changed = state.unlocked ? automation.upgrade(machineId) : automation.unlock(machineId);
  }
  if (changed) {
    scene?.setGameplayModifiers(upgrades.getModifiers());
    scene?.setAutomationState(automation.getSnapshot());
    foley.playGearSnap();
    SaveManager.save(saveState);
    updateStats();
  }
  renderWorkshopPanel();
});

window.setInterval(() => {
  automation.update(Date.now());
  if (activeDiagnosticCase && diagnosticSession) persistActiveCommission();
  SaveManager.save(saveState);
  updateStats();
  if (!workshopPanel.hidden) renderWorkshopPanel();
}, 1000);
window.addEventListener('beforeunload', () => {
  automation.update(Date.now());
  if (activeDiagnosticCase && diagnosticSession) persistActiveCommission();
  SaveManager.save(saveState);
});

function selectTool(tool: ToolType): void {
  if (diagnosticSession && diagnosticSession.phase !== 'repair') return;
  if (diagnosticRepairArmed && DIAGNOSTIC_REPAIR_TOOLS[diagnosticRepairArmed] !== tool) return;
  scene?.setTool(tool);
  if (import.meta.env.DEV) {
    const workshopPoint = scene?.getWorkshopInteractionPoint();
    const canvas = document.querySelector<HTMLCanvasElement>('#canvas-container canvas');
    if (workshopPoint && canvas) {
      canvas.dataset.workshopTargetX = String(workshopPoint.x);
      canvas.dataset.workshopTargetY = String(workshopPoint.y);
    }
  }
  toolButtons.forEach((btn) => btn.classList.toggle('active', btn.dataset.tool === tool));
}

toolButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const tool = btn.dataset.tool as ToolType;
    selectTool(tool);
    if (tool === 'wind' && lastSnapshot?.readyToCertify) {
      scene?.certifyOrder();
    }
  });
});

window.addEventListener('keydown', (e) => {
  if (e.key === '1') selectTool('screwdriver');
  if (e.key === '2') selectTool('brush');
  if (e.key === '3') selectTool('tweezers');
  if (e.key === '4') selectTool('oil');
  if (e.key === '5') {
    selectTool('wind');
    if (lastSnapshot?.readyToCertify) scene?.certifyOrder();
  }
});

muteBtn.addEventListener('click', () => {
  saveState.muted = !saveState.muted;
  foley.setMuted(saveState.muted);
  SaveManager.save(saveState);
  updateStats();
});

langBtn.addEventListener('click', () => {
  const order: SupportedLang[] = ['fr', 'en', 'ar'];
  saveState.lang = order[(order.indexOf(saveState.lang) + 1) % order.length];
  SaveManager.save(saveState);
  applyTranslations();
});

nextOrderBtn.addEventListener('click', () => {
  certifiedOverlay.classList.add('hidden');
  beginDiagnosticForOrder(saveState.ordersCompleted + 1);
  selectTool('screwdriver');
  scene?.resetOrder(saveState.ordersCompleted + 1);
  scene?.setDiagnosticCase(activeDiagnosticCase?.id ?? null);
});

updateStats();
applyTranslations();
