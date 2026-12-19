import './style.css';
import { AudioFoley } from './core/AudioFoley';
import { SaveManager, type SupportedLang } from './core/SaveManager';
import { ChronoforgeScene, type GameSnapshot, type ToolType } from './game/ChronoforgeScene';

const I18N: Record<SupportedLang, Record<string, string>> = {
  fr: {
    subtitle: 'Atelier de précision • 3D',
    creditsLabel: 'Crédits',
    ordersLabel: 'Certifiées',
    artifactCompass: 'Boussole Laiton',
    artifactPocketWatch: 'Montre de Poche',
    artifactChronograph: 'Chronographe',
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
    hintCalibrate: 'Pince (3) : alignez le levier rouge de cadence.',
    hintOil: 'Burette (4) : huilez chaque pivot rubis.',
    hintReady: 'Prêt ! Cliquez sur Certifier (5) pour valider.',
    certifiedStamp: 'CERTIFIÉ',
    certifiedDesc: 'Mécanisme nettoyé, lubrifié et calibré avec précision.',
    nextOrderBtn: 'Commande suivante →',
  },
  en: {
    subtitle: 'Precision Workshop • 3D',
    creditsLabel: 'Credits',
    ordersLabel: 'Certified',
    artifactCompass: 'Brass Compass',
    artifactPocketWatch: 'Pocket Watch',
    artifactChronograph: 'Chronograph',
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
    hintCalibrate: 'Tweezers (3): click the red regulator lever to align.',
    hintOil: 'Oil Can (4): lubricate every ruby pivot.',
    hintReady: 'Ready! Click Certify (5) to validate.',
    certifiedStamp: 'CERTIFIED',
    certifiedDesc: 'Mechanism cleaned, oiled and calibrated with precision.',
    nextOrderBtn: 'Next Order →',
  },
  ar: {
    subtitle: 'ورشة الدقة • ثلاثي الأبعاد',
    creditsLabel: 'الرصيد',
    ordersLabel: 'المعتمدة',
    artifactCompass: 'بوصلة نحاسية',
    artifactPocketWatch: 'ساعة جيب',
    artifactChronograph: 'كرونوغراف صناعي',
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
    hintCalibrate: 'الملقط (3): اضغط على الرافعة الحمراء للمعايرة.',
    hintOil: 'الزياتة (4): زيّت جميع المحاور الياقوتية.',
    hintReady: 'جاهز! اضغط على اعتماد (5) للإتمام.',
    certifiedStamp: 'معتمد',
    certifiedDesc: 'تم تنظيف وتزييت ومعايرة الآلية بدقة عالية.',
    nextOrderBtn: 'الطلب التالي ←',
  },
};

const saveState = SaveManager.load();
const foley = new AudioFoley();
foley.setMuted(saveState.muted);

const creditsEl = document.getElementById('credits-value')!;
const ordersEl = document.getElementById('orders-value')!;
const orderIdEl = document.getElementById('order-id')!;
const artifactNameEl = document.getElementById('artifact-name')!;
const muteBtn = document.getElementById('mute-btn')!;
const langBtn = document.getElementById('lang-btn')!;
const hintEl = document.getElementById('hint-text')!;
const progressBar = document.getElementById('overall-progress')!;
const certifiedOverlay = document.getElementById('certified-overlay')!;
const rewardText = document.getElementById('reward-text')!;
const nextOrderBtn = document.getElementById('next-order-btn')!;
const toolButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.tool-btn'));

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
}

function updateStats(): void {
  creditsEl.textContent = `${saveState.credits} CF`;
  ordersEl.textContent = `${saveState.ordersCompleted}`;
  muteBtn.textContent = saveState.muted ? '🔇' : '🔊';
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
  else if (snap.requiresCalibration && !snap.calibrated) hintEl.textContent = dict.hintCalibrate;
  else if (!oilDone) hintEl.textContent = dict.hintOil;
  else if (snap.readyToCertify) hintEl.textContent = dict.hintReady;
}

const scene = new ChronoforgeScene(
  document.getElementById('canvas-container')!,
  foley,
  saveState.ordersCompleted + 1,
  updateChecklist,
  (reward) => {
    saveState.credits += reward;
    saveState.ordersCompleted += 1;
    SaveManager.save(saveState);
    updateStats();
    rewardText.textContent = `+${reward} CF`;
    certifiedOverlay.classList.remove('hidden');
  }
);

function selectTool(tool: ToolType): void {
  scene.setTool(tool);
  toolButtons.forEach((btn) => btn.classList.toggle('active', btn.dataset.tool === tool));
}

toolButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const tool = btn.dataset.tool as ToolType;
    selectTool(tool);
    if (tool === 'wind' && lastSnapshot?.readyToCertify) {
      scene.certifyOrder();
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
    if (lastSnapshot?.readyToCertify) scene.certifyOrder();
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
  scene.resetOrder(saveState.ordersCompleted + 1);
});

updateStats();
applyTranslations();
