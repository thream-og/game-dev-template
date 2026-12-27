import { describe, expect, it } from 'vitest';
import { PlayLog, summarize } from './playlog';

function session(): PlayLog {
  const log = new PlayLog();
  log.add('screen', 'start', 0, 0);
  log.add('screen', 'play', 0, 4);
  log.add('empty', 'click', 1, 6);
  log.add('event', 'say', 2, 7, 'The spade is broken.');
  log.add('action', 'dig', 3, 9);
  log.add('action', 'dig', 4, 10);
  log.add('action', 'dig', 5, 11);
  log.add('idle', 'no input', 25, 31, 20);
  log.add('action', 'sell', 26, 32);
  log.add('note', 'too slow', 26, 33);
  log.add('screen', 'menu', 26, 44);
  return log;
}

describe('summarize', () => {
  const summary = summarize(session().entries);

  it('measures the time on the play screen', () => expect(summary.playSeconds).toBe(40));
  it('finds the first real action', () => expect(summary.firstActionAfter).toBe(5));
  it('counts actions, empty clicks and notes', () => {
    expect(summary.actions).toBe(4);
    expect(summary.emptyClicks).toBe(1);
    expect(summary.refused).toBe(1);
    expect(summary.notes).toBe(1);
  });
  it('gives idle time as a share of the play time', () => {
    expect(summary.idleSeconds).toBe(20);
    expect(summary.idleShare).toBe(0.5);
  });
  it('sees repetition', () => {
    expect(summary.longestRepeat).toEqual({ name: 'dig', count: 3 });
    expect(summary.topActions[0]).toEqual({ name: 'dig', count: 3 });
  });
  it('knows where the player stopped', () => {
    expect(summary.last?.name).toBe('menu');
    expect(summary.ended).toBeNull();
  });
  it('copes with an empty log', () => {
    const empty = summarize([]);
    expect(empty.playSeconds).toBe(0);
    expect(empty.firstActionAfter).toBeNull();
    expect(empty.idleShare).toBe(0);
  });
});

describe('PlayLog', () => {
  it('hands out every entry only once', () => {
    const log = session();
    expect(log.takeUnsent().length).toBe(11);
    log.add('action', 'dig', 30, 50);
    expect(log.takeUnsent().length).toBe(1);
  });
});
