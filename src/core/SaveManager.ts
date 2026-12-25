export type SupportedLang = 'fr' | 'en' | 'ar';
export type SaveJsonValue = null | boolean | number | string | SaveJsonValue[] | { [key: string]: SaveJsonValue };
export type CommissionProgressSave = { [key: string]: SaveJsonValue };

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
  commission: CommissionProgressSave | null;
}
export type SaveIssue = 'unavailable' | 'corrupt' | 'unsupported-version' | 'write-failed' | null;

const STORAGE_KEY = 'chronoforge_save_v3';
const LEGACY_STORAGE_KEYS = ['chronoforge_save_v2', 'chronoforge_save_v1'] as const;
const CURRENT_VERSION = 3;
const MAX_COMMISSION_NODES = 20_000;
const MAX_COMMISSION_DEPTH = 16;
const DEFAULT_SAVE: SaveState = {
  version: CURRENT_VERSION, credits: 0, ordersCompleted: 0, muted: false, lang: 'fr', upgrades: {}, commission: null,
  automation: { machines: {}, cleanedParts: 0, lubricatedPivots: 0, lastUpdatedAt: 0, passiveCreditRemainder: 0 },
};

function finiteNonNegative(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : fallback;
}

function cloneCommission(value: unknown): CommissionProgressSave | null {
  if (value === null || value === undefined) return null;
  let nodes = 0;
  const visit = (entry: unknown, depth: number): SaveJsonValue => {
    nodes += 1;
    if (nodes > MAX_COMMISSION_NODES || depth > MAX_COMMISSION_DEPTH) throw new Error('Commission save exceeds safe structural limits.');
    if (entry === null || typeof entry === 'boolean') return entry;
    if (typeof entry === 'string') {
      if (entry.length > 20_000) throw new Error('Commission save contains an oversized string.');
      return entry;
    }
    if (typeof entry === 'number') {
      if (!Number.isFinite(entry)) throw new Error('Commission save contains a non-finite number.');
      return entry;
    }
    if (Array.isArray(entry)) return entry.map((item) => visit(item, depth + 1));
    if (entry && typeof entry === 'object') {
      const result: Record<string, SaveJsonValue> = {};
      for (const [key, child] of Object.entries(entry as Record<string, unknown>)) {
        if (key.length > 128 || key === '__proto__' || key === 'constructor' || key === 'prototype') {
          throw new Error('Commission save contains an invalid object key.');
        }
        result[key] = visit(child, depth + 1);
      }
      return result;
    }
    throw new Error('Commission save contains a non-JSON value.');
  };
  const cloned = visit(value, 0);
  if (!cloned || Array.isArray(cloned) || typeof cloned !== 'object') throw new Error('Commission save must be a JSON object.');
  return cloned;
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
    commission: cloneCommission(record.commission),
    automation: {
      machines,
      cleanedParts: Math.min(30, finiteNonNegative(sourceAutomation.cleanedParts)),
      lubricatedPivots: Math.min(30, finiteNonNegative(sourceAutomation.lubricatedPivots)),
      lastUpdatedAt: finiteNonNegative(sourceAutomation.lastUpdatedAt),
      passiveCreditRemainder: Math.min(0.999999, finiteNonNegative(sourceAutomation.passiveCreditRemainder)),
    },
  };
}

function parseRecord(raw: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

function recoverLegacyWithoutWrite(storage: Storage): SaveState | null {
  for (const legacyKey of LEGACY_STORAGE_KEYS) {
    const raw = storage.getItem(legacyKey);
    if (raw === null) continue;
    const record = parseRecord(raw);
    if (!record) continue;
    const version = Number.isInteger(record.version) ? record.version as number : 1;
    if (version < 1 || version > CURRENT_VERSION) continue;
    try {
      return normalize(record);
    } catch {
      // Never overwrite or delete a legacy source while recovering from corruption.
    }
  }
  return null;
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
        const currentRecord = parseRecord(currentRaw);
        if (!currentRecord) {
          SaveManager.issue = 'corrupt';
          return recoverLegacyWithoutWrite(storage) ?? normalize(DEFAULT_SAVE);
        }
        const version = Number.isInteger(currentRecord.version) ? currentRecord.version as number : CURRENT_VERSION;
        if (version > CURRENT_VERSION || version < 1) {
          SaveManager.issue = 'unsupported-version';
          return normalize(DEFAULT_SAVE);
        }
        let state: SaveState;
        try {
          state = normalize(currentRecord);
        } catch {
          SaveManager.issue = 'corrupt';
          return recoverLegacyWithoutWrite(storage) ?? normalize(DEFAULT_SAVE);
        }
        if (version < CURRENT_VERSION) {
          SaveManager.issue = null;
          SaveManager.save(state);
        } else SaveManager.issue = null;
        return state;
      }

      let sawCorrupt = false;
      for (const legacyKey of LEGACY_STORAGE_KEYS) {
        const legacyRaw = storage.getItem(legacyKey);
        if (legacyRaw === null) continue;
        const legacyRecord = parseRecord(legacyRaw);
        if (!legacyRecord) {
          sawCorrupt = true;
          continue;
        }
        const version = Number.isInteger(legacyRecord.version) ? legacyRecord.version as number : 1;
        if (version > CURRENT_VERSION || version < 1) {
          SaveManager.issue = 'unsupported-version';
          return normalize(DEFAULT_SAVE);
        }
        try {
          const state = normalize(legacyRecord);
          SaveManager.issue = null;
          SaveManager.save(state);
          return state;
        } catch {
          sawCorrupt = true;
        }
      }
      SaveManager.issue = sawCorrupt ? 'corrupt' : null;
      return normalize(DEFAULT_SAVE);
    } catch {
      SaveManager.issue = 'unavailable';
      return normalize(DEFAULT_SAVE);
    }
  }

  public static save(state: SaveState): boolean {
    if (SaveManager.issue === 'corrupt' || SaveManager.issue === 'unsupported-version') return false;
    try {
      const normalized = normalize(state);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...normalized, version: CURRENT_VERSION }));
      SaveManager.issue = null;
      return true;
    } catch {
      SaveManager.issue = 'write-failed';
      return false;
    }
  }
}
