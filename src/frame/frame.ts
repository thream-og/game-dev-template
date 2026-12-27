// The frame: everything a prototype needs around the game itself.
// Start screen, save and load, explanation in three layers, pause, settings, note key, play log, tweak panel.
import './frame.css';
import { Sounds } from './audio';
import { button, el } from './dom';
import { HudLayer } from './hud';
import { buildExplain, buildNote, buildSaves, buildSettings, buildTweaks, placeHint } from './panels';
import { IDLE_AFTER_SECONDS, PlayLog, summarize, type LogKind } from './playlog';
import { loadSettings, storeSettings, Tweaks, type Settings } from './prefs';
import { browserStorage, plainCopy, SaveStore, type SaveBlob, type SlotId } from './save';
import { T } from './texts';
import { HEIGHT, WIDTH, type AnyGame, type GameView, type Outcome, type PointerInfo, type Point, type Sim, type ViewContext } from './types';

const STEP = 1 / 60;
const AUTOSAVE_SECONDS = 20;
const LOG_FLUSH_SECONDS = 5;

type Screen = 'variants' | 'start' | 'play' | 'end';
type Overlay = null | 'menu' | 'load' | 'save' | 'howto' | 'settings' | 'note' | 'explain';

type PointerHandler = (pointer: PointerInfo, state: unknown) => boolean | void;
type KeyHandler = (code: string, state: unknown) => boolean | void;

export class Frame {
  private root = el('div', { class: 'frame' });
  private stage = el('div', { class: 'stage' });
  private hud = new HudLayer();
  private hintLayer = el('div', { class: 'hints' });
  private banner = el('div', { class: 'banner', text: T.pause });
  private screenLayer = el('div', { class: 'screens' });
  private sideLayer = el('div', { class: 'side' });
  private toastLayer = el('div', { class: 'toasts' });

  private storage = browserStorage();
  private sounds = new Sounds();
  private log = new PlayLog();
  private params = new URLSearchParams(location.search);
  private testMode = this.params.has('test');
  private sessionId = `${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}-${Math.random().toString(36).slice(2, 6)}`;
  private errors: string[] = [];
  private startedAt = performance.now();
  private testClock = 0;

  private game!: AnyGame;
  private store!: SaveStore;
  private settings!: Settings;
  private tweaks!: Tweaks;
  private state: unknown = null;
  private view: GameView<unknown> | null = null;
  private outcome: Outcome | null = null;
  private seed = 0;
  private guideDone = new Set<string>();
  private playSeconds = 0;

  private screen: Screen = 'start';
  private overlay: Overlay = null;
  private paused = false;
  private tweaksOpen = false;
  private speedIndex = 0;
  private pointerHandlers: PointerHandler[] = [];
  private keyHandlers: KeyHandler[] = [];
  private acted = false;
  private hintShown: string | null = null;
  private keyStrip: HTMLElement | null = null;

  private lastFrame = performance.now();
  private accumulator = 0;
  private lastInput = 0;
  private lastAutosave = 0;
  private lastFlush = 0;

  private sim: Sim = {
    tweak: id => this.tweaks.get(id),
    log: (name, data) => this.addLog('event', name, data),
    sound: name => this.sounds.play(name),
  };

  constructor(private games: AnyGame[]) {
    if (games.length === 0) throw new Error('startFrame needs at least one game');
    if (new Set(games.map(game => game.id)).size !== games.length) throw new Error('every game needs its own id');
    this.root.append(this.stage, this.hud.layer, this.hintLayer, this.banner, this.sideLayer, this.screenLayer, this.toastLayer);
    // Tools take their picture right after an input: nothing may still be fading in.
    if (this.testMode) this.root.classList.add('frame-test');
    document.body.append(this.root);
    this.fit();
    window.addEventListener('resize', () => this.fit());
    window.addEventListener('keydown', event => this.onKeyDown(event));
    window.addEventListener('error', event => this.errors.push(String(event.message)));
    window.addEventListener('unhandledrejection', event => this.errors.push(String(event.reason)));
    window.addEventListener('pagehide', () => this.leave());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.leave();
      else { this.lastInput = this.clock(); this.addLog('event', 'back'); }
    });
    this.root.addEventListener('pointerdown', () => this.markInput(), true);
    for (const type of ['pointerdown', 'pointermove', 'pointerup'] as const) this.stage.addEventListener(type, event => this.onPointer(type, event));
    this.stage.addEventListener('contextmenu', event => event.preventDefault());
    this.exposeForTools();

    const wanted = games.find(game => game.id === this.params.get('game'));
    if (games.length > 1 && !wanted) this.showVariants();
    else {
      this.select(wanted ?? games[0]!);
      if (this.params.has('new')) this.newGame(); else this.showStart();
    }
    requestAnimationFrame(this.tick);
  }

  // ---------- time ----------

  /** Seconds since the session began. In test mode time only moves when a tool lets it. */
  private clock(): number { return this.testMode ? this.testClock : (performance.now() - this.startedAt) / 1000; }

  private running(): boolean { return this.screen === 'play' && this.overlay === null && !this.paused; }

  private speed(): number { return this.game.speeds?.[this.speedIndex] ?? 1; }

  private tick = (now: number): void => {
    const dt = Math.min(0.1, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    if (!this.testMode && this.running()) {
      this.accumulator += dt * this.speed();
      const steps = Math.floor(this.accumulator / STEP);
      this.accumulator -= steps * STEP;
      this.advance(steps);
    }
    this.housekeeping();
    this.render();
    requestAnimationFrame(this.tick);
  };

  private advance(steps: number): void {
    for (let i = 0; i < steps && this.screen === 'play'; i++) {
      this.game.update(this.state, STEP, this.sim);
      this.playSeconds += STEP;
      this.checkOutcome();
    }
  }

  private housekeeping(): void {
    const now = this.clock();
    if (this.running() && now - this.lastAutosave >= AUTOSAVE_SECONDS) this.autosave();
    if (now - this.lastFlush >= LOG_FLUSH_SECONDS) this.flushLog();
  }

  private render(): void {
    if (this.view && this.state !== null && (this.screen === 'play' || this.screen === 'end')) this.view.render(this.state, this.playSeconds);
    this.updateGuide();
    this.banner.hidden = !(this.screen === 'play' && this.paused && this.overlay === null);
  }

  // ---------- log ----------

  private addLog(kind: LogKind, name: string, data?: unknown): void { this.log.add(kind, name, this.playSeconds, this.clock(), data); }

  private markInput(): void {
    if (!this.running()) return;
    this.flushIdle();
    this.lastInput = this.clock();
  }

  /** Writes the time since the last input as idle, if it was long enough to count. */
  private flushIdle(): void {
    const gap = this.clock() - this.lastInput;
    if (this.screen === 'play' && gap >= IDLE_AFTER_SECONDS) this.addLog('idle', 'no input', Math.round(gap * 10) / 10);
    this.lastInput = this.clock();
  }

  /** The player looks away or closes the page: the log gets its end, so the last stretch of play is not lost. */
  private leave(): void {
    if (this.running()) this.flushIdle();
    this.addLog('event', 'leave');
    this.autosave();
    this.flushLog();
  }

  private flushLog(): void {
    this.lastFlush = this.clock();
    if (this.testMode || !import.meta.env.DEV) return;
    const entries = this.log.takeUnsent();
    if (entries.length === 0) return;
    const body = JSON.stringify({ session: this.sessionId, game: this.game?.id ?? '', entries });
    try { void fetch('/__frame/log', { method: 'POST', body, keepalive: true, headers: { 'content-type': 'application/json' } }).catch(() => {}); } catch { /* the log is a help, not a duty */ }
  }

  // ---------- screens ----------

  private select(game: AnyGame): void {
    this.game = game;
    this.store = new SaveStore(this.storage, game.id, game.saveVersion);
    this.settings = loadSettings(this.storage, game.id);
    this.sounds.volume = this.settings.volume;
    this.tweaks = new Tweaks(this.storage, game.id, game.tweaks ?? []);
    document.title = game.title;
    document.documentElement.lang = T.lang;
  }

  private showVariants(): void {
    this.leaveGame();
    this.screen = 'variants';
    this.overlay = null;
    this.refresh();
  }

  private showStart(): void {
    this.leaveGame();
    this.screen = 'start';
    this.overlay = null;
    this.addLog('screen', 'start');
    this.refresh();
  }

  private leaveGame(): void {
    if (this.screen === 'play') { this.flushIdle(); this.autosave(); }
    this.view?.dispose?.();
    this.view = null;
    this.state = null;
    this.outcome = null;
    this.stage.replaceChildren();
    this.hud.clear();
    this.setTweaksOpen(false);
  }

  private newGame(): void {
    const fixed = Number(this.params.get('seed'));
    this.seed = Number.isFinite(fixed) && fixed > 0 ? fixed : Math.floor(Math.random() * 1e9) + 1;
    this.guideDone = new Set();
    this.playSeconds = 0;
    this.enterPlay(this.game.newState(this.seed, this.sim));
    this.addLog('event', 'new game', { seed: this.seed });
  }

  private loadBlob(blob: SaveBlob): void {
    this.seed = blob.frame.seed;
    this.guideDone = new Set(blob.frame.guideDone);
    this.playSeconds = blob.playSeconds;
    this.enterPlay(plainCopy(blob.state));
    this.addLog('event', 'loaded');
    this.toast(T.loaded);
  }

  private enterPlay(state: unknown): void {
    this.leaveGame();
    this.state = state;
    this.pointerHandlers = [];
    this.keyHandlers = [];
    this.hintShown = null;
    this.accumulator = 0;
    this.keyStrip = this.hud.add(T.keys.title, { place: 'bottom-left', explain: T.keys.explain });
    this.keyStrip.classList.add('hud-keys');
    this.updateKeyStrip();
    this.view = this.game.mount(this.context()) as GameView<unknown>;
    this.screen = 'play';
    this.overlay = null;
    this.paused = false;
    this.lastInput = this.clock();
    this.lastAutosave = this.clock();
    this.addLog('screen', 'play');
    this.refresh();
    this.checkOutcome();
  }

  private context(): ViewContext<unknown> {
    return {
      ...this.sim,
      stage: this.stage,
      hud: this.hud,
      state: () => this.state,
      act: (name, change) => {
        if (!this.running()) return false;
        const happened = change(this.state) !== false;
        if (happened) { this.acted = true; this.addLog('action', name); this.checkOutcome(); }
        return happened;
      },
      say: text => { this.addLog('event', 'say', text); this.toast(text, 'toast toast-say'); },
      onPointer: handler => { this.pointerHandlers.push(handler); },
      onKey: handler => { this.keyHandlers.push(handler); },
    };
  }

  private checkOutcome(): void {
    if (this.screen !== 'play') return;
    const outcome = this.game.outcome?.(this.state) ?? null;
    if (!outcome) return;
    this.flushIdle();
    this.outcome = outcome;
    this.screen = 'end';
    this.overlay = null;
    this.setTweaksOpen(false);
    this.store.remove('auto');
    this.addLog('end', outcome.won ? 'won' : 'lost');
    this.addLog('screen', 'end');
    this.sounds.play(outcome.won ? 'win' : 'lose');
    this.flushLog();
    this.refresh();
  }

  private openOverlay(overlay: Overlay): void {
    if (this.screen === 'play' && this.overlay === null) { this.flushIdle(); this.autosave(); }
    this.overlay = overlay;
    if (overlay) this.addLog('screen', overlay);
    this.refresh();
  }

  /** One step back: from a sub page to the menu, from the menu into the game. */
  private closeOverlay(): void {
    const sub = this.overlay === 'load' || this.overlay === 'save' || this.overlay === 'howto' || this.overlay === 'settings';
    this.overlay = sub && this.screen === 'play' ? 'menu' : null;
    if (this.overlay === null && this.screen === 'play') { this.addLog('screen', 'play'); this.lastInput = this.clock(); }
    this.refresh();
  }

  private refresh(): void {
    const layer = this.screenLayer;
    layer.replaceChildren();
    this.root.dataset.screen = this.screen;
    this.root.dataset.overlay = this.overlay ?? '';
    if (this.overlay) layer.append(this.overlayView(this.overlay));
    else if (this.screen === 'variants') layer.append(this.variantsView());
    else if (this.screen === 'start') layer.append(this.startView());
    else if (this.screen === 'end') layer.append(this.endView());
    layer.querySelector<HTMLElement>('[autofocus]')?.focus();
  }

  private variantsView(): HTMLElement {
    const cards = this.games.map((game, i) => el('button', { class: 'card', attrs: { type: 'button', 'data-action': `variant-${game.id}` }, onClick: () => { this.select(game); this.showStart(); } }, [
      el('span', { class: 'card-letter', text: String.fromCharCode(65 + i) }),
      el('span', { class: 'card-title', text: game.title }),
      el('span', { class: 'card-text', text: game.tagline }),
    ]));
    return el('div', { class: 'start' }, [el('h1', { text: T.variants.title }), el('p', { class: 'tagline', text: T.variants.hint }), el('div', { class: 'cards' }, cards)]);
  }

  private startView(): HTMLElement {
    const saves = this.store.list();
    const auto = saves.find(info => info.slot === 'auto');
    const anySave = saves.some(info => info.kind === 'save');
    const menu = el('nav', { class: 'menu' }, [
      auto?.kind === 'save' && button(T.menu.continue, () => this.loadBlob(auto.blob), { class: 'btn btn-main', name: 'continue' }),
      button(T.menu.newGame, () => this.newGame(), { class: auto?.kind === 'save' ? 'btn' : 'btn btn-main', name: 'new' }),
      button(T.menu.load, () => this.openOverlay('load'), { name: 'load', disabled: !anySave }),
      button(T.menu.howTo, () => this.openOverlay('howto'), { name: 'howto' }),
      button(T.menu.settings, () => this.openOverlay('settings'), { name: 'settings' }),
      this.games.length > 1 && button(T.menu.otherVariant, () => this.showVariants(), { name: 'variants' }),
    ]);
    return el('div', { class: 'start' }, [el('h1', { text: this.game.title }), el('p', { class: 'tagline', text: this.game.tagline }), menu, el('p', { class: 'start-foot', text: T.keys.startFoot })]);
  }

  private endView(): HTMLElement {
    const outcome = this.outcome ?? { won: false, title: '', text: '' };
    return el('div', { class: `panel end ${outcome.won ? 'end-won' : 'end-lost'}` }, [
      el('h2', { text: outcome.title }),
      el('p', { class: 'lead', text: outcome.text }),
      el('nav', { class: 'menu' }, [
        button(T.menu.again, () => this.newGame(), { class: 'btn btn-main', name: 'again' }),
        button(T.menu.toStart, () => this.showStart(), { name: 'to-start' }),
      ]),
    ]);
  }

  private overlayView(overlay: Exclude<Overlay, null>): HTMLElement {
    const back = (): HTMLElement => button(overlay === 'menu' ? T.menu.resume : T.menu.back, () => this.closeOverlay(), { class: overlay === 'menu' ? 'btn btn-main' : 'btn', name: 'back' });
    const panel = (title: string, body: (Node | false)[], wide = false): HTMLElement =>
      el('div', { class: 'veil' }, [el('div', { class: wide ? 'panel panel-wide' : 'panel' }, [el('h2', { text: title }), ...body, el('nav', { class: 'menu menu-foot' }, [back()])])]);

    switch (overlay) {
      case 'menu':
        return el('div', { class: 'veil' }, [el('div', { class: 'panel' }, [
          el('h2', { text: T.menu.paused }),
          el('nav', { class: 'menu' }, [
            back(),
            button(T.menu.save, () => this.openOverlay('save'), { name: 'save' }),
            button(T.menu.load, () => this.openOverlay('load'), { name: 'load' }),
            button(T.menu.howTo, () => this.openOverlay('howto'), { name: 'howto' }),
            button(T.menu.settings, () => this.openOverlay('settings'), { name: 'settings' }),
            button(T.menu.toStart, () => this.showStart(), { name: 'to-start' }),
          ]),
        ])]);
      case 'load':
        return panel(T.saves.loadTitle, [buildSaves(this.store.list(), 'load', info => { if (info.kind === 'save') this.loadBlob(info.blob); })], true);
      case 'save':
        return panel(T.saves.saveTitle, [buildSaves(this.store.list().filter(info => info.slot !== 'auto'), 'save', info => {
          this.toast(this.writeSave(info.slot) ? T.saves.saved(info.slot) : T.saves.failed);
          this.refresh();
        })], true);
      case 'howto':
        return panel(T.menu.howTo, [
          el('div', { class: 'howto' }, this.game.howTo.map(section => el('section', {}, [el('h3', { text: section.title }), el('p', { text: section.text })]))),
          el('div', { class: 'keylist' }, T.keys.list.map(([key, text]) => el('div', { class: 'keyrow' }, [el('kbd', { text: key }), el('span', { text })]))),
        ], true);
      case 'settings':
        return panel(T.menu.settings, [buildSettings({
          settings: this.settings,
          localNotes: this.localNotes().length,
          change: () => { this.sounds.volume = this.settings.volume; storeSettings(this.storage, this.game.id, this.settings); this.sounds.play('tap'); },
          fullscreen: () => this.toggleFullscreen(),
          wipe: () => { this.store.clear(); this.toast(T.settings.wiped); this.refresh(); },
          downloadNotes: () => this.downloadNotes(),
        })]);
      case 'note':
        return el('div', { class: 'veil veil-light' }, [buildNote(text => { void this.saveNote(text); this.closeOverlay(); }, () => this.closeOverlay())]);
      case 'explain':
        return buildExplain(this.root, this.view?.labels?.(this.state) ?? [], point => this.toLogical(point.x, point.y));
    }
  }

  // ---------- saving ----------

  private makeSave(): Omit<SaveBlob, 'game' | 'version' | 'savedAt'> {
    return {
      playSeconds: Math.round(this.playSeconds * 100) / 100,
      summary: this.game.summary(this.state),
      state: plainCopy(this.state),
      frame: { seed: this.seed, guideDone: [...this.guideDone] },
    };
  }

  private writeSave(slot: SlotId): boolean {
    if (this.state === null || this.screen !== 'play') return false;
    return this.store.write(slot, this.makeSave());
  }

  private autosave(): void {
    this.lastAutosave = this.clock();
    if (this.screen === 'play' && this.state !== null) this.writeSave('auto');
  }

  // ---------- notes ----------

  private localNotes(): unknown[] {
    try { return JSON.parse(this.storage.getItem(`${this.game.id}:notes`) ?? '[]') as unknown[]; } catch { return []; }
  }

  private async saveNote(text: string): Promise<void> {
    if (!text.trim()) return;
    this.addLog('note', text.trim().slice(0, 120));
    let image: string | null = null;
    try { image = this.stage.querySelector('canvas')?.toDataURL('image/jpeg', 0.8) ?? null; } catch { /* a 3D canvas may refuse */ }
    const note = {
      session: this.sessionId,
      game: this.game.id,
      at: new Date().toISOString(),
      text: text.trim(),
      screen: this.screen,
      playSeconds: Math.round(this.playSeconds),
      tweaks: this.tweaks.changed(),
      save: this.state === null ? null : { game: this.game.id, version: this.game.saveVersion, savedAt: new Date().toISOString(), ...this.makeSave() },
      summary: summarize(this.log.entries),
      log: this.log.tail(40),
    };
    let stored = false;
    if (import.meta.env.DEV && !this.testMode) {
      try {
        const response = await fetch('/__frame/note', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...note, image }) });
        stored = response.ok;
      } catch { /* fall back to the browser */ }
    }
    if (!stored) {
      try { this.storage.setItem(`${this.game.id}:notes`, JSON.stringify([...this.localNotes(), note].slice(-30))); } catch { /* storage full */ }
    }
    this.toast(stored ? T.note.saved : T.note.savedLocal);
  }

  private downloadNotes(): void {
    const link = el('a', { attrs: { href: URL.createObjectURL(new Blob([JSON.stringify(this.localNotes(), null, 1)], { type: 'application/json' })), download: `${this.game.id}-notes.json` } });
    link.click();
    URL.revokeObjectURL(link.href);
  }

  // ---------- input ----------

  private toLogical(clientX: number, clientY: number): Point {
    const rect = this.root.getBoundingClientRect();
    return { x: ((clientX - rect.left) / rect.width) * WIDTH, y: ((clientY - rect.top) / rect.height) * HEIGHT };
  }

  private onPointer(type: 'pointerdown' | 'pointermove' | 'pointerup', event: PointerEvent): void {
    if (!this.running()) return;
    const point = this.toLogical(event.clientX, event.clientY);
    const info: PointerInfo = { type: type === 'pointerdown' ? 'down' : type === 'pointermove' ? 'move' : 'up', ...point, button: event.button };
    this.acted = false;
    let meant = false;
    for (const handler of this.pointerHandlers) if (handler(info, this.state) === true) meant = true;
    if (info.type === 'down' && !meant && !this.acted) this.addLog('empty', 'click', { x: Math.round(point.x), y: Math.round(point.y) });
  }

  private onKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT') && (target as HTMLInputElement).type !== 'range') {
      if (event.code === 'Escape') this.closeOverlay();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const inGame = this.screen === 'play' || this.screen === 'end';
    switch (event.code) {
      case 'Escape':
        if (this.overlay) this.closeOverlay();
        else if (this.screen === 'play') this.openOverlay('menu');
        break;
      case 'KeyF': this.toggleFullscreen(); break;
      case 'KeyN': if (inGame && this.overlay === null) { this.openOverlay('note'); event.preventDefault(); } break;
      case 'KeyH':
        if (this.overlay === 'explain') this.closeOverlay();
        else if (this.screen === 'play' && this.overlay === null) this.openOverlay('explain');
        break;
      case 'KeyP': if (this.screen === 'play' && this.overlay === null) { this.flushIdle(); this.paused = !this.paused; this.addLog('event', this.paused ? 'pause' : 'resume'); } break;
      case 'KeyR': if (this.screen === 'play' && this.overlay === null) this.setTweaksOpen(!this.tweaksOpen); break;
      default:
        if (this.screen === 'play' && this.game.speeds && (event.key === '+' || event.key === '-')) {
          this.speedIndex = Math.max(0, Math.min(this.game.speeds.length - 1, this.speedIndex + (event.key === '+' ? 1 : -1)));
          this.updateKeyStrip();
          this.addLog('event', 'speed', this.speed());
        } else if (this.running() && !event.repeat) {
          this.markInput();
          this.acted = false;
          let meant = false;
          for (const handler of this.keyHandlers) if (handler(event.code, this.state) === true) meant = true;
          if (meant || this.acted) { this.addLog('key', event.code); event.preventDefault(); }
        }
    }
  }

  private toggleFullscreen(): void {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen().catch(() => {});
  }

  // ---------- small parts ----------

  private fit(): void {
    const scale = Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT);
    this.root.style.transform = `translate(-50%, -50%) scale(${scale})`;
  }

  private updateKeyStrip(): void {
    if (this.keyStrip) this.keyStrip.textContent = T.keys.strip + (this.game.speeds ? T.keys.speed(this.speed()) : '');
  }

  private setTweaksOpen(open: boolean): void {
    this.tweaksOpen = open;
    this.sideLayer.replaceChildren();
    if (open) this.sideLayer.append(buildTweaks(this.tweaks, (id, value) => this.addLog('tweak', id, value), () => this.setTweaksOpen(true)));
  }

  private toast(text: string, style = 'toast'): void {
    // The same line twice in a row would only stack up.
    if (this.toastLayer.lastElementChild?.textContent === text) this.toastLayer.lastElementChild.remove();
    const node = el('div', { class: style, text });
    this.toastLayer.append(node);
    setTimeout(() => node.remove(), 2600);
  }

  /** Marks finished guide steps and shows the hint for the first open one. */
  private updateGuide(): void {
    let open = null;
    if (this.screen === 'play' && this.state !== null) {
      for (const step of this.game.guide) {
        if (this.guideDone.has(step.id)) continue;
        if (step.done(this.state)) { this.guideDone.add(step.id); this.addLog('event', `guide done: ${step.id}`); continue; }
        open = step;
        break;
      }
    }
    if (!open || !this.settings.hints || this.overlay !== null) {
      if (this.hintShown !== null) { this.hintLayer.replaceChildren(); this.hintShown = null; }
      return;
    }
    if (this.hintShown !== open.id) {
      this.hintLayer.replaceChildren(el('div', { class: 'hint' }, [el('span', { class: 'hint-tag', text: T.hint }), el('span', { class: 'hint-text', text: open.text })]));
      this.hintShown = open.id;
    }
    const hint = this.hintLayer.firstElementChild as HTMLElement | null;
    if (!hint) return;
    const at = open.at;
    if (typeof at === 'function') placeHint(hint, at(this.state), 28);
    else if (typeof at === 'string') {
      const anchor = [...this.hud.layer.querySelectorAll('[data-name]')].find(node => node.getAttribute('data-name') === at);
      if (anchor) {
        const rect = anchor.getBoundingClientRect();
        const a = this.toLogical(rect.left, rect.top), b = this.toLogical(rect.right, rect.bottom);
        placeHint(hint, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, (b.y - a.y) / 2 + 14);
      } else placeHint(hint, null, 0);
    } else placeHint(hint, null, 0);
  }

  /** What tools (gate, play tool, note pictures) may ask and do. Never used by the game itself. */
  private exposeForTools(): void {
    const api = {
      test: this.testMode,
      errors: this.errors,
      games: () => this.games.map(game => game.id),
      game: () => this.game?.id ?? null,
      screen: () => (this.overlay ? `${this.screen}+${this.overlay}` : this.screen),
      paused: () => this.paused,
      state: () => plainCopy(this.state),
      describe: () => (this.state !== null && this.game.describe ? this.game.describe(this.state) : {}),
      playSeconds: () => Math.round(this.playSeconds * 100) / 100,
      hud: () => this.hud.count(),
      hint: () => this.hintShown,
      log: () => this.log.entries,
      summary: () => summarize(this.log.entries),
      /** Closes the log like a player leaving, and gives the summary of the whole session. */
      end: () => { this.leave(); return summarize(this.log.entries); },
      exportSave: () => (this.state === null ? null : { game: this.game.id, version: this.game.saveVersion, savedAt: new Date().toISOString(), ...this.makeSave() }),
      importSave: (blob: SaveBlob) => {
        const game = this.games.find(candidate => candidate.id === blob.game);
        if (!game) throw new Error(`no game "${blob.game}" here`);
        this.select(game);
        this.loadBlob(blob);
      },
      /** Test mode only: lets the given play time pass. */
      advance: (ms: number) => {
        this.testClock += ms / 1000;
        if (this.running()) this.advance(Math.round((ms / 1000) * this.speed() / STEP));
        this.housekeeping();
        this.render();
      },
    };
    (window as unknown as { __GAME__: typeof api }).__GAME__ = api;
  }
}

export function startFrame(games: AnyGame[]): void {
  new Frame(games);
}
