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
export type SaveIssue = 'unavailable' | 'corrupt' | 'unsupported-version' | 'write-failed' | null;

const STORAGE_KEY = 'chronoforge_save_v2';
const LEGACY_STORAGE_KEY = 'chronoforge_save_v1';
const CURRENT_VERSION = 2;
const DEFAULT_SAVE: SaveState = {
  version: CURRENT_VERSION, credits: 0, ordersCompleted: 0, muted: false, lang: 'fr', upgrades: {},
  automation: { machines: {}, cleanedParts: 0, lubricatedPivots: 0, lastUpdatedAt: 0, passiveCreditRemainder: 0 },
};

function finiteNonNegative(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : fallback;
}

function normalize(raw: unknown): SaveState {
  const record = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
  const upgrades: Record<string, number> = {};
  if (record.upgrades && typeof record.upgrades === 'object' && !Array.isArray(record.upgrades)) {
    for (const [key, value] of Object.entries(record.upgrades)) {
      if (/^[a-z_]+$/.test(key) && Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 10) upgrades[key] = value as number;
    }
  }
  const sourceAutomation = record.automation && typeof record.automation === 'object' && !Array.isArray(record.automation)
    ? record.automation as Record<string, unknown>
    : {};
  const machines: Record<string, MachineSaveState> = {};
  const sourceMachines = sourceAutomation.machines;
  if (sourceMachines && typeof sourceMachines === 'object' && !Array.isArray(sourceMachines)) {
    for (const [key, value] of Object.entries(sourceMachines)) {
      if (!/^[a-z_]+$/.test(key) || !value || typeof value !== 'object' || Array.isArray(value)) continue;
      const machine = value as Record<string, unknown>;
      machines[key] = {
        unlocked: machine.unlocked === true,
        level: Number.isInteger(machine.level) ? Math.max(0, Math.min(10, machine.level as number)) : 0,
      };
    }
  }
  return {
    version: CURRENT_VERSION,
    credits: Math.min(Number.MAX_SAFE_INTEGER, Math.floor(finiteNonNegative(record.credits))),
    ordersCompleted: Math.floor(finiteNonNegative(record.ordersCompleted)),
    muted: record.muted === true,
    lang: record.lang === 'en' || record.lang === 'ar' ? record.lang : 'fr',
    upgrades,
    automation: {
      machines,
      cleanedParts: Math.min(30, finiteNonNegative(sourceAutomation.cleanedParts)),
      lubricatedPivots: Math.min(30, finiteNonNegative(sourceAutomation.lubricatedPivots)),
      lastUpdatedAt: finiteNonNegative(sourceAutomation.lastUpdatedAt),
      passiveCreditRemainder: Math.min(0.999999, finiteNonNegative(sourceAutomation.passiveCreditRemainder)),
    },
  };
}

export class SaveManager {
  private static issue: SaveIssue = null;

  public static getIssue(): SaveIssue {
    return SaveManager.issue;
  }

  public static load(): SaveState {
    try {
      const storage = window.localStorage;
      const currentRaw = storage.getItem(STORAGE_KEY);
      if (currentRaw !== null) {
        let currentRecord: Record<string, unknown> | null = null;
        try {
          const parsed: unknown = JSON.parse(currentRaw);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) currentRecord = parsed as Record<string, unknown>;
        } catch {
          currentRecord = null;
        }
        if (!currentRecord) {
          SaveManager.issue = 'corrupt';
          const legacyRaw = storage.getItem(LEGACY_STORAGE_KEY);
          if (legacyRaw !== null) {
            try {
              const legacyParsed: unknown = JSON.parse(legacyRaw);
              if (legacyParsed && typeof legacyParsed === 'object' && !Array.isArray(legacyParsed)) {
                const legacyRecord = legacyParsed as Record<string, unknown>;
                const legacyVersion = Number.isInteger(legacyRecord.version) ? legacyRecord.version as number : 1;
                if (legacyVersion >= 1 && legacyVersion <= CURRENT_VERSION) return normalize(legacyRecord);
              }
            } catch {
              // Keep both original records; defaults are safer than overwriting either.
            }
          }
          return normalize(DEFAULT_SAVE);
        }
        const version = Number.isInteger(currentRecord.version) ? currentRecord.version as number : CURRENT_VERSION;
        if (version > CURRENT_VERSION || version < 1) {
          SaveManager.issue = 'unsupported-version';
          return normalize(DEFAULT_SAVE);
        }
        const state = normalize(currentRecord);
        if (version < CURRENT_VERSION) SaveManager.save(state);
        else SaveManager.issue = null;
        return state;
      }
      const legacyRaw = storage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw === null) {
        SaveManager.issue = null;
        return normalize(DEFAULT_SAVE);
      }
      let legacyRecord: Record<string, unknown>;
      try {
        const parsed: unknown = JSON.parse(legacyRaw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Invalid legacy save shape.');
        legacyRecord = parsed as Record<string, unknown>;
      } catch {
        SaveManager.issue = 'corrupt';
        return normalize(DEFAULT_SAVE);
      }
      const legacyVersion = Number.isInteger(legacyRecord.version) ? legacyRecord.version as number : 1;
      if (legacyVersion > CURRENT_VERSION || legacyVersion < 1) {
        SaveManager.issue = 'unsupported-version';
        return normalize(DEFAULT_SAVE);
      }
      const state = normalize(legacyRecord);
      SaveManager.issue = null;
      SaveManager.save(state);
      return state;
    } catch {
      SaveManager.issue = 'unavailable';
      return normalize(DEFAULT_SAVE);
    }
  }

  public static save(state: SaveState): boolean {
    if (SaveManager.issue === 'corrupt' || SaveManager.issue === 'unsupported-version') return false;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, version: CURRENT_VERSION }));
      SaveManager.issue = null;
      return true;
    } catch {
      SaveManager.issue = 'write-failed';
      return false;
    }
  }
}
