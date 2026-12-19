import './style.css';
import { AudioFoley } from './core/AudioFoley';
import { SaveManager, type SupportedLang } from './core/SaveManager';
import { ChronoforgeScene, type GameSnapshot, type ToolType } from './game/ChronoforgeScene';

const I18N: Record<SupportedLang, Record<string, string>> = {
  fr: {
    subtitle: 'Atelier de précision • 3D',
    creditsLabel: 'Crédits',
    ordersLabel: 'Certifiées',
    artifactName: 'Boussole Laiton',
    stepScrews: 'Dévisser le boîtier',
    stepRust: "Brosser l'oxydation",
    stepGear: "Remplacer l'engrenage",
    stepOil: 'Huiler les pivots',
    stepTest: 'Remonter & certifier',
    toolScrewdriver: 'Tournevis',
    toolBrush: 'Brosse',
    toolTweezers: 'Pince',
    toolOil: 'Burette',
    toolWind: 'Certifier',
    hintScrews: 'Sélectionnez le tournevis (1) et cliquez sur les 4 vis.',
    hintRust: 'Utilisez la brosse (2) et frottez la rouille sur le cadran.',
    hintGearRemove: "Utilisez la pince (3) pour retirer l'engrenage rouillé.",
    hintGearPlace: "Cliquez sur l'engrenage neuf (plateau de droite).",
    hintOil: 'Utilisez la burette (4) sur les 3 pivots rubis.',
    hintReady: 'Prêt ! Sélectionnez Certifier (5) et cliquez sur la boussole.',
    certifiedStamp: 'CERTIFIÉ',
    certifiedDesc: 'Mécanisme nettoyé, lubrifié et calibré avec précision.',
    nextOrderBtn: 'Commande suivante →',
  },
  en: {
    subtitle: 'Precision Workshop • 3D',
    creditsLabel: 'Credits',
    ordersLabel: 'Certified',
    artifactName: 'Brass Compass',
    stepScrews: 'Unscrew bezel',
    stepRust: 'Brush oxidation',
    stepGear: 'Replace gear',
    stepOil: 'Oil the pivots',
    stepTest: 'Wind & certify',
    toolScrewdriver: 'Driver',
    toolBrush: 'Brush',
    toolTweezers: 'Tweezers',
    toolOil: 'Oil Can',
    toolWind: 'Certify',
    hintScrews: 'Select Screwdriver (1) and click all 4 brass screws.',
    hintRust: 'Use Brush (2) and scrub the oxidation off the dial.',
    hintGearRemove: 'Use Tweezers (3) to pull out the rusted gear.',
    hintGearPlace: 'Click the spare brass gear (right tray).',
    hintOil: 'Use Oil Can (4) on the 3 ruby pivots.',
    hintReady: 'Ready! Select Certify (5) and click the compass.',
    certifiedStamp: 'CERTIFIED',
    certifiedDesc: 'Mechanism cleaned, oiled and calibrated with precision.',
    nextOrderBtn: 'Next Order →',
  },
  ar: {
    subtitle: 'ورشة الدقة • ثلاثي الأبعاد',
    creditsLabel: 'الرصيد',
    ordersLabel: 'المعتمدة',
    artifactName: 'بوصلة نحاسية',
    stepScrews: 'فك براغي الغطاء',
    stepRust: 'تنظيف الصدأ بالفرشاة',
    stepGear: 'استبدال الترس التالف',
    stepOil: 'تزييت المحاور',
    stepTest: 'تدوير واعتماد',
    toolScrewdriver: 'مفك',
    toolBrush: 'فرشاة',
    toolTweezers: 'ملقط',
    toolOil: 'زياتة',
    toolWind: 'اعتماد',
    hintScrews: 'اختر المفك (1) واضغط على البراغي الأربعة.',
    hintRust: 'استخدم الفرشاة (2) وافرك الصدأ على الميناء.',
    hintGearRemove: 'استخدم الملقط (3) لإزالة الترس الصدئ.',
    hintGearPlace: 'اضغط على الترس النحاسي الجديد في الصينية اليمنى.',
    hintOil: 'استخدم الزياتة (4) على المحاور الثلاثة.',
    hintReady: 'جاهز! اختر اعتماد (5) واضغط على البوصلة.',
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

  document.getElementById('screws-count')!.textContent = `${snap.screwsRemoved}/${snap.screwsTotal}`;
  document.getElementById('rust-count')!.textContent = `${snap.rustCleanPercent}%`;
  document.getElementById('gear-count')!.textContent = snap.gearReplaced ? '1/1' : '0/1';
  document.getElementById('oil-count')!.textContent = `${snap.oiledCount}/${snap.oiledTotal}`;

  const screwsDone = snap.screwsRemoved === snap.screwsTotal;
  const rustDone = snap.rustCleanPercent >= 100;
  const oilDone = snap.oiledCount === snap.oiledTotal;

  updateStepRow('screws', screwsDone);
  updateStepRow('rust', rustDone);
  updateStepRow('gear', snap.gearReplaced);
  updateStepRow('oil', oilDone);
  updateStepRow('test', snap.isCertified);

  const pct =
    ((snap.screwsRemoved / snap.screwsTotal) * 20) +
    ((snap.rustCleanPercent / 100) * 25) +
    (snap.gearReplaced ? 20 : snap.hasBrokenGearRemoved ? 10 : 0) +
    ((snap.oiledCount / snap.oiledTotal) * 20) +
    (snap.isCertified ? 15 : 0);
  progressBar.style.width = `${Math.min(100, Math.round(pct))}%`;

  const windBtn = document.querySelector<HTMLButtonElement>('[data-tool="wind"]');
  windBtn?.classList.toggle('ready', snap.readyToCertify);

  if (!screwsDone) hintEl.textContent = dict.hintScrews;
  else if (!rustDone) hintEl.textContent = dict.hintRust;
  else if (!snap.hasBrokenGearRemoved) hintEl.textContent = dict.hintGearRemove;
  else if (!snap.gearReplaced) hintEl.textContent = dict.hintGearPlace;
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
