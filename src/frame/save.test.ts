import { describe, expect, it } from 'vitest';
import { memoryStorage, plainCopy, SaveStore } from './save';

const blob = { playSeconds: 12, summary: 'two of three', state: { a: 1, list: [1, 2] }, frame: { seed: 7, guideDone: ['x'] } };

describe('SaveStore', () => {
  it('gives back what was saved', () => {
    const store = new SaveStore(memoryStorage(), 'game', 1);
    expect(store.write('1', blob)).toBe(true);
    const info = store.info('1');
    expect(info.kind).toBe('save');
    if (info.kind === 'save') expect(info.blob.state).toEqual(blob.state);
  });

  it('lists auto and three slots, empty ones included', () => {
    const store = new SaveStore(memoryStorage(), 'game', 1);
    store.write('2', blob);
    expect(store.list().map(info => `${info.slot}:${info.kind}`)).toEqual(['auto:empty', '1:empty', '2:save', '3:empty']);
  });

  it('refuses saves of another version or another game', () => {
    const storage = memoryStorage();
    new SaveStore(storage, 'game', 1).write('1', blob);
    expect(new SaveStore(storage, 'game', 2).info('1').kind).toBe('old');
    expect(new SaveStore(storage, 'other', 1).info('1').kind).toBe('empty');
  });

  it('survives broken data', () => {
    const storage = memoryStorage();
    storage.setItem('game:save:1', '{nonsense');
    expect(new SaveStore(storage, 'game', 1).info('1').kind).toBe('old');
  });

  it('clears every slot', () => {
    const store = new SaveStore(memoryStorage(), 'game', 1);
    store.write('auto', blob);
    store.write('3', blob);
    store.clear();
    expect(store.list().every(info => info.kind === 'empty')).toBe(true);
  });
});

describe('plainCopy', () => {
  it('copies deeply', () => {
    const source = { list: [{ n: 1 }] };
    const copy = plainCopy(source);
    copy.list[0]!.n = 2;
    expect(source.list[0]!.n).toBe(1);
  });
});
