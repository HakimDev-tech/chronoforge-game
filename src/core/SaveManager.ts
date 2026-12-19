export type SupportedLang = 'fr' | 'en' | 'ar';

export interface SaveState {
  version: number;
  credits: number;
  ordersCompleted: number;
  muted: boolean;
  lang: SupportedLang;
}

const STORAGE_KEY = 'chronoforge_save_v1';

const DEFAULT_SAVE: SaveState = {
  version: 1,
  credits: 0,
  ordersCompleted: 0,
  muted: false,
  lang: 'fr',
};

export class SaveManager {
  public static load(): SaveState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SAVE };
      const parsed = JSON.parse(raw) as Partial<SaveState>;
      return {
        version: 1,
        credits: typeof parsed.credits === 'number' ? parsed.credits : 0,
        ordersCompleted: typeof parsed.ordersCompleted === 'number' ? parsed.ordersCompleted : 0,
        muted: Boolean(parsed.muted),
        lang: parsed.lang === 'en' || parsed.lang === 'ar' ? parsed.lang : 'fr',
      };
    } catch {
      return { ...DEFAULT_SAVE };
    }
  }

  public static save(state: SaveState): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }
}
