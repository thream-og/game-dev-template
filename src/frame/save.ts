// Save slots. A save is the game state as plain data plus what the frame needs to continue.

export interface KeyValue {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface FrameData { seed: number; guideDone: string[] }

export interface SaveBlob {
  game: string;
  version: number;
  savedAt: string;
  playSeconds: number;
  summary: string;
  state: unknown;
  frame: FrameData;
}

export const SLOTS = ['auto', '1', '2', '3'] as const;
export type SlotId = (typeof SLOTS)[number];

export type SlotInfo =
  | { slot: SlotId; kind: 'empty' }
  | { slot: SlotId; kind: 'old' }
  | { slot: SlotId; kind: 'save'; blob: SaveBlob };

/** A copy that is guaranteed to be plain data. Throws if the state holds something JSON cannot carry. */
export function plainCopy<T>(value: T): T {
  const text = JSON.stringify(value);
  if (text === undefined) throw new Error('the game state is not plain data');
  return JSON.parse(text) as T;
}

export class SaveStore {
  constructor(private storage: KeyValue, private gameId: string, private version: number) {}

  private key(slot: SlotId): string { return `${this.gameId}:save:${slot}`; }

  write(slot: SlotId, blob: Omit<SaveBlob, 'game' | 'version' | 'savedAt'>, now: Date = new Date()): boolean {
    const full: SaveBlob = { game: this.gameId, version: this.version, savedAt: now.toISOString(), ...blob };
    try { this.storage.setItem(this.key(slot), JSON.stringify(full)); return true; } catch { return false; }
  }

  info(slot: SlotId): SlotInfo {
    const text = this.storage.getItem(this.key(slot));
    if (!text) return { slot, kind: 'empty' };
    try {
      const blob = JSON.parse(text) as SaveBlob;
      if (blob.game !== this.gameId || blob.version !== this.version || blob.state === undefined) return { slot, kind: 'old' };
      return { slot, kind: 'save', blob };
    } catch { return { slot, kind: 'old' }; }
  }

  list(): SlotInfo[] { return SLOTS.map(slot => this.info(slot)); }

  remove(slot: SlotId): void { this.storage.removeItem(this.key(slot)); }

  clear(): void { for (const slot of SLOTS) this.remove(slot); }
}

/** Storage that forgets everything, used when the browser refuses localStorage. */
export function memoryStorage(): KeyValue {
  const map = new Map<string, string>();
  return { getItem: key => map.get(key) ?? null, setItem: (key, value) => void map.set(key, value), removeItem: key => void map.delete(key) };
}

export function browserStorage(): KeyValue {
  try {
    localStorage.setItem('frame:probe', '1');
    localStorage.removeItem('frame:probe');
    return localStorage;
  } catch { return memoryStorage(); }
}
