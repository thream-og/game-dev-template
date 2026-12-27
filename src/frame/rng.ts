// Random numbers that live in the game state: same seed, same game, also after loading a save.

export interface HasRng { rng: number }

/** Next number in [0, 1). Advances holder.rng (mulberry32). */
export function random(holder: HasRng): number {
  holder.rng = (holder.rng + 0x6d2b79f5) | 0;
  let t = holder.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randomBetween(holder: HasRng, min: number, max: number): number {
  return min + random(holder) * (max - min);
}

export function pick<T>(holder: HasRng, list: readonly T[]): T {
  const item = list[Math.floor(random(holder) * list.length)];
  if (item === undefined) throw new Error('pick from an empty list');
  return item;
}
