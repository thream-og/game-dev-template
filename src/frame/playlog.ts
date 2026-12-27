// The play log: what the player did and when, where nothing happened, where they stopped.
// The producer reads its summary instead of asking the player.

export type LogKind = 'screen' | 'action' | 'empty' | 'key' | 'idle' | 'event' | 'note' | 'tweak' | 'end';

export interface LogEntry {
  /** Play time in seconds (stands still in menus and during pause). */
  t: number;
  /** Real seconds since the session began. */
  wall: number;
  kind: LogKind;
  name: string;
  data?: unknown;
}

/** No click and no key for this long while the game runs counts as idle. */
export const IDLE_AFTER_SECONDS = 6;

export class PlayLog {
  readonly entries: LogEntry[] = [];
  private sent = 0;

  add(kind: LogKind, name: string, t: number, wall: number, data?: unknown): LogEntry {
    const entry: LogEntry = { t: round(t), wall: round(wall), kind, name, ...(data === undefined ? {} : { data }) };
    this.entries.push(entry);
    return entry;
  }

  /** Entries not yet handed to the server. */
  takeUnsent(): LogEntry[] {
    const fresh = this.entries.slice(this.sent);
    this.sent = this.entries.length;
    return fresh;
  }

  tail(count: number): LogEntry[] { return this.entries.slice(-count); }
}

const round = (n: number): number => Math.round(n * 100) / 100;

export interface LogSummary {
  /** Real seconds spent on the play screen (menus excluded where the log shows them). */
  playSeconds: number;
  /** Real seconds from entering the game to the first action that changed something. Null: never. */
  firstActionAfter: number | null;
  actions: number;
  emptyClicks: number;
  /** Times the game told the player why nothing happened (ctx.say). */
  refused: number;
  idleSeconds: number;
  /** Idle time as a share of the play time, 0 to 1. */
  idleShare: number;
  /** Most frequent actions, most frequent first. */
  topActions: { name: string; count: number }[];
  /** The longest run of the same action in a row. */
  longestRepeat: { name: string; count: number } | null;
  notes: number;
  /** 'won', 'lost' or null if the session ended without an outcome. */
  ended: 'won' | 'lost' | null;
  /** The last thing in the log, to see where the player stopped. */
  last: { t: number; kind: LogKind; name: string } | null;
}

export function summarize(entries: readonly LogEntry[]): LogSummary {
  let playSeconds = 0;
  let playSince: number | null = null;
  let firstPlayWall: number | null = null;
  let firstActionAfter: number | null = null;
  let actions = 0, emptyClicks = 0, refused = 0, idleSeconds = 0, notes = 0;
  let ended: LogSummary['ended'] = null;
  const counts = new Map<string, number>();
  let longest: LogSummary['longestRepeat'] = null;
  let run: { name: string; count: number } | null = null;

  for (const entry of entries) {
    if (entry.kind === 'screen') {
      if (playSince !== null) { playSeconds += entry.wall - playSince; playSince = null; }
      if (entry.name === 'play') { playSince = entry.wall; firstPlayWall ??= entry.wall; }
    } else if (entry.kind === 'action') {
      actions++;
      counts.set(entry.name, (counts.get(entry.name) ?? 0) + 1);
      if (firstActionAfter === null && firstPlayWall !== null) firstActionAfter = round(entry.wall - firstPlayWall);
      run = run && run.name === entry.name ? { name: run.name, count: run.count + 1 } : { name: entry.name, count: 1 };
      if (!longest || run.count > longest.count) longest = run;
    } else if (entry.kind === 'empty') emptyClicks++;
    else if (entry.kind === 'event' && entry.name === 'say') refused++;
    else if (entry.kind === 'idle') idleSeconds += typeof entry.data === 'number' ? entry.data : 0;
    else if (entry.kind === 'note') notes++;
    else if (entry.kind === 'end') ended = entry.name === 'won' ? 'won' : 'lost';
  }
  const lastEntry = entries.at(-1);
  if (playSince !== null && lastEntry) playSeconds += lastEntry.wall - playSince;

  return {
    playSeconds: round(playSeconds),
    firstActionAfter,
    actions,
    emptyClicks,
    refused,
    idleSeconds: round(idleSeconds),
    idleShare: playSeconds > 0 ? round(Math.min(1, idleSeconds / playSeconds)) : 0,
    topActions: [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 5),
    longestRepeat: longest,
    notes,
    ended,
    last: lastEntry ? { t: lastEntry.t, kind: lastEntry.kind, name: lastEntry.name } : null,
  };
}
