// The contract between the frame and a game. A game is one GameDefinition; everything around it
// (start screen, saving, help, pause, notes, play log, tweak panel) comes from the frame.

/** Logical screen size. The frame scales this to the window, so a game always draws on 1920x1080. */
export const WIDTH = 1920;
export const HEIGHT = 1080;

export interface Point { x: number; y: number }

export type SoundName = 'tap' | 'good' | 'bad' | 'win' | 'lose';

/** A value the player can change while playing (key R). Read it with tweak(id), never cache it. */
export interface TweakDef { id: string; label: string; min: number; max: number; step: number; value: number }

/** One block of the "So spielst du" page. Keep the whole page to what fits on one screen. */
export interface HowToSection { title: string; text: string }

/** One hint of the guided first minutes. It disappears when the player has really done the thing. */
export interface GuideStep<S> {
  id: string;
  text: string;
  done(state: S): boolean;
  /** Where the hint sits: the name of a HUD element, or a spot on the stage. Default: bottom centre. */
  at?: string | ((state: S) => Point);
}

export interface Outcome { won: boolean; title: string; text: string }

/** A label for something drawn on the stage, shown while the player holds the "what is what" view (key H). */
export interface Label { x: number; y: number; name: string; text?: string }

export type HudPlace = 'top-left' | 'top' | 'top-right' | 'bottom-left' | 'bottom' | 'bottom-right';

export interface Hud {
  /** Adds a permanent display. At most seven exist at a time, the frame's own key strip included. */
  add(name: string, options: { place: HudPlace; explain: string }): HTMLElement;
  remove(name: string): void;
}

/** What the simulation may use. No DOM, no clock, no Math.random in update(). */
export interface Sim {
  tweak(id: string): number;
  /** Writes a line into the play log, for example "beacon lit". */
  log(name: string, data?: unknown): void;
  sound(name: SoundName): void;
}

export interface PointerInfo { type: 'down' | 'move' | 'up'; x: number; y: number; button: number }

export interface ViewContext<S> extends Sim {
  /** The 1920x1080 layer the game draws into (canvas, DOM or a 3D renderer). */
  stage: HTMLElement;
  hud: Hud;
  state(): S;
  /** Runs a player action and logs it. Return false from the change if nothing happened. */
  act(name: string, change: (state: S) => boolean | void): boolean;
  /** Pointer events on the stage in logical coordinates. Return true if the click meant something. */
  onPointer(handler: (pointer: PointerInfo, state: S) => boolean | void): void;
  /** A short line for the player, gone after a moment. For "why did nothing happen": "Die Laterne ist voll." */
  say(text: string): void;
  /** Keys the frame does not use itself. Return true if the key meant something. */
  onKey(handler: (code: string, state: S) => boolean | void): void;
}

export interface GameView<S> {
  /** Draws the state. `seconds` is the play time, use it for animation so pictures can be repeated. */
  render(state: S, seconds: number): void;
  labels?(state: S): Label[];
  dispose?(): void;
}

export interface GameDefinition<S> {
  /** Short id, used for the save slots. Unique among variants. */
  id: string;
  title: string;
  tagline: string;
  /** Raise it when old saves can no longer be loaded. */
  saveVersion: number;
  /** A new game. The state is plain data (JSON), including the random seed. */
  newState(seed: number, sim: Sim): S;
  /** Advances the game by dt seconds (fixed step of 1/60 s). */
  update(state: S, dt: number, sim: Sim): void;
  mount(ctx: ViewContext<S>): GameView<S>;
  howTo: HowToSection[];
  guide: GuideStep<S>[];
  tweaks?: TweakDef[];
  /** Offer game speeds (keys + and -), for example [1, 2, 4]. Leave out for a single speed. */
  speeds?: number[];
  /** One line for the save slot, for example "2 von 3 Feuern". */
  summary(state: S): string;
  outcome?(state: S): Outcome | null;
  /** Numbers for tools and test runs. Never shown to the player. */
  describe?(state: S): Record<string, unknown>;
}

// The frame handles games of any state type.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyGame = GameDefinition<any>;
