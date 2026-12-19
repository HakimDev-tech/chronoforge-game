import './style.css';
import { AudioFoley } from './core/AudioFoley';
import { SaveManager, type SupportedLang } from './core/SaveManager';
import { EconomySystem } from './core/EconomySystem';
import { UpgradeSystem } from './game/UpgradeSystem';
import { UPGRADE_DEFINITIONS } from './game/UpgradeDefinitions';
import { AutomationSystem } from './game/AutomationSystem';
import { MACHINE_DEFINITIONS, type MachineId } from './game/AutomationDefinitions';
import { ChronoforgeScene, type GameSnapshot, type ToolType } from './game/ChronoforgeScene';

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
  muteBtn.textContent = saveState.muted ? '🔇' : '🔊';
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
  else if (snap.readyToCertify) hintEl.textContent = dict.hintReady;
}

let scene: ChronoforgeScene | null = null;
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
      SaveManager.save(saveState);
      updateStats();
      rewardText.textContent = `+${payout} CF`;
      certifiedOverlay.classList.remove('hidden');
    }
  );
  
  scene?.setGameplayModifiers(upgrades.getModifiers());
  scene?.setAutomationState(automation.getSnapshot());
} catch (error) {
  console.warn('CHRONOFORGE 3D initialization failed; the workshop HUD remains available:', error);
  runtimeErrorEl.hidden = false;
}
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
  SaveManager.save(saveState);
  updateStats();
  if (!workshopPanel.hidden) renderWorkshopPanel();
}, 1000);
window.addEventListener('beforeunload', () => {
  automation.update(Date.now());
  SaveManager.save(saveState);
});

function selectTool(tool: ToolType): void {
  scene?.setTool(tool);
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
  selectTool('screwdriver');
  scene?.resetOrder(saveState.ordersCompleted + 1);
});

updateStats();
applyTranslations();
