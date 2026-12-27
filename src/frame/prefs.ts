import type { KeyValue } from './save';
import type { TweakDef } from './types';

export interface Settings { volume: number; hints: boolean }

const DEFAULT_SETTINGS: Settings = { volume: 0.6, hints: true };

function readJson<T>(storage: KeyValue, key: string): Partial<T> {
  try { return JSON.parse(storage.getItem(key) ?? '{}') as Partial<T>; } catch { return {}; }
}

export function loadSettings(storage: KeyValue, gameId: string): Settings {
  return { ...DEFAULT_SETTINGS, ...readJson<Settings>(storage, `${gameId}:settings`) };
}

export function storeSettings(storage: KeyValue, gameId: string, settings: Settings): void {
  try { storage.setItem(`${gameId}:settings`, JSON.stringify(settings)); } catch { /* settings are not worth an error */ }
}

/** The values behind the tweak panel. Changed values survive a reload, so the player keeps their tuning. */
export class Tweaks {
  private values: Record<string, number> = {};

  constructor(private storage: KeyValue, private gameId: string, readonly defs: readonly TweakDef[]) {
    const stored = readJson<Record<string, number>>(storage, `${gameId}:tweaks`);
    for (const def of defs) {
      const value = stored[def.id];
      this.values[def.id] = typeof value === 'number' && value >= def.min && value <= def.max ? value : def.value;
    }
  }

  get(id: string): number {
    const value = this.values[id];
    if (value === undefined) throw new Error(`unknown tweak "${id}"`);
    return value;
  }

  set(id: string, value: number): void {
    this.values[id] = value;
    try { this.storage.setItem(`${this.gameId}:tweaks`, JSON.stringify(this.values)); } catch { /* keep playing */ }
  }

  reset(): void { for (const def of this.defs) this.set(def.id, def.value); }

  /** Only the values that differ from the defaults, for notes and the play log. */
  changed(): Record<string, number> {
    return Object.fromEntries(this.defs.filter(def => this.values[def.id] !== def.value).map(def => [def.id, this.get(def.id)]));
  }
}
