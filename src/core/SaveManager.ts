export type SupportedLang = 'fr' | 'en' | 'ar';

export interface MachineSaveState { unlocked: boolean; level: number; }
export interface AutomationSaveState {
  machines: Record<string, MachineSaveState>;
  cleanedParts: number;
  lubricatedPivots: number;
  lastUpdatedAt: number;
  passiveCreditRemainder: number;
}
export interface SaveState {
  version: number;
  credits: number;
  ordersCompleted: number;
  muted: boolean;
  lang: SupportedLang;
  upgrades: Record<string, number>;
  automation: AutomationSaveState;
}

const STORAGE_KEY = 'chronoforge_save_v2';
const LEGACY_STORAGE_KEY = 'chronoforge_save_v1';
const DEFAULT_SAVE: SaveState = {
  version: 2, credits: 0, ordersCompleted: 0, muted: false, lang: 'fr', upgrades: {},
  automation: { machines: {}, cleanedParts: 0, lubricatedPivots: 0, lastUpdatedAt: 0, passiveCreditRemainder: 0 },
};

function finiteNonNegative(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : fallback;
}
function normalize(raw: unknown): SaveState {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SAVE, upgrades: {}, automation: { ...DEFAULT_SAVE.automation, machines: {} } };
  }
  const parsed = raw as Partial<SaveState>;
  const upgrades: Record<string, number> = {};
  if (parsed.upgrades && typeof parsed.upgrades === 'object') {
    for (const [key, value] of Object.entries(parsed.upgrades)) {
      if (/^[a-z_]+$/.test(key) && Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 10) upgrades[key] = value as number;
    }
  }
  const sourceAutomation = parsed.automation;
  const machines: Record<string, MachineSaveState> = {};
  if (sourceAutomation?.machines && typeof sourceAutomation.machines === 'object') {
    for (const [key, value] of Object.entries(sourceAutomation.machines)) {
      if (!/^[a-z_]+$/.test(key) || !value || typeof value !== 'object') continue;
      const machine = value as MachineSaveState;
      machines[key] = {
        unlocked: machine.unlocked === true,
        level: Number.isInteger(machine.level) ? Math.max(0, Math.min(10, machine.level)) : 0,
      };
    }
  }
  return {
    version: 2,
    credits: Math.min(Number.MAX_SAFE_INTEGER, Math.floor(finiteNonNegative(parsed.credits))),
    ordersCompleted: Math.floor(finiteNonNegative(parsed.ordersCompleted)),
    muted: parsed.muted === true,
    lang: parsed.lang === 'en' || parsed.lang === 'ar' ? parsed.lang : 'fr',
    upgrades,
    automation: {
      machines,
      cleanedParts: Math.min(30, finiteNonNegative(sourceAutomation?.cleanedParts)),
      lubricatedPivots: Math.min(30, finiteNonNegative(sourceAutomation?.lubricatedPivots)),
      lastUpdatedAt: finiteNonNegative(sourceAutomation?.lastUpdatedAt),
      passiveCreditRemainder: Math.min(0.999999, finiteNonNegative(sourceAutomation?.passiveCreditRemainder)),
    },
  };
}

export class SaveManager {
  public static load(): SaveState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!raw) return normalize(DEFAULT_SAVE);
      const migrated = normalize(JSON.parse(raw) as unknown);
      SaveManager.save(migrated);
      return migrated;
    } catch {
      return normalize(DEFAULT_SAVE);
    }
  }
  public static save(state: SaveState): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, version: 2 }));
    } catch {
      // Storage may be unavailable or full; the in-memory game remains playable.
    }
  }
}
