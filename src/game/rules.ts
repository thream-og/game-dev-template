// Rules of the example game. Pure: plain data in, plain data out. No DOM, no clock, no Math.random.
import { random, randomBetween } from '../frame/rng';
import { HEIGHT, WIDTH, type Sim } from '../frame/types';

export interface Spark { id: number; x: number; y: number; dx: number; dy: number }
export interface Beacon { x: number; y: number; need: number; have: number }

export interface State {
  rng: number;
  time: number;
  sparks: Spark[];
  beacons: Beacon[];
  carried: number;
  caught: number;
  nextId: number;
  spawnIn: number;
}

export const MAX_SPARKS = 10;
export const CATCH_RADIUS = 60;
export const BEACON_RADIUS = 110;
// The band above the field stays free for hints and displays.
const FIELD = { left: 60, right: WIDTH - 60, top: 250, bottom: HEIGHT - 330 };

export function newState(seed: number): State {
  const state: State = {
    rng: seed,
    time: 0,
    sparks: [],
    beacons: [{ x: 380, y: 860, need: 3, have: 0 }, { x: 960, y: 860, need: 5, have: 0 }, { x: 1540, y: 860, need: 7, have: 0 }],
    carried: 0,
    caught: 0,
    nextId: 1,
    spawnIn: 0,
  };
  for (let i = 0; i < 4; i++) spawn(state);
  return state;
}

function spawn(state: State): void {
  const angle = randomBetween(state, 0, Math.PI * 2);
  state.sparks.push({
    id: state.nextId++,
    x: randomBetween(state, FIELD.left, FIELD.right),
    y: randomBetween(state, FIELD.top, FIELD.bottom),
    dx: Math.cos(angle),
    dy: Math.sin(angle) * (0.5 + random(state) * 0.5),
  });
}

export function update(state: State, dt: number, sim: Sim): void {
  state.time += dt;
  state.spawnIn -= dt;
  if (state.spawnIn <= 0 && state.sparks.length < MAX_SPARKS) {
    spawn(state);
    state.spawnIn = sim.tweak('spawnEvery');
  }
  const speed = sim.tweak('drift');
  for (const spark of state.sparks) {
    spark.x += spark.dx * speed * dt;
    spark.y += spark.dy * speed * dt;
    if (spark.x < FIELD.left || spark.x > FIELD.right) { spark.dx = -spark.dx; spark.x = Math.max(FIELD.left, Math.min(FIELD.right, spark.x)); }
    if (spark.y < FIELD.top || spark.y > FIELD.bottom) { spark.dy = -spark.dy; spark.y = Math.max(FIELD.top, Math.min(FIELD.bottom, spark.y)); }
  }
}

export function sparkAt(state: State, x: number, y: number): Spark | undefined {
  let best: Spark | undefined;
  let bestDistance = CATCH_RADIUS;
  for (const spark of state.sparks) {
    const distance = Math.hypot(spark.x - x, spark.y - y);
    if (distance <= bestDistance) { best = spark; bestDistance = distance; }
  }
  return best;
}

export function beaconAt(state: State, x: number, y: number): Beacon | undefined {
  return state.beacons.find(beacon => Math.hypot(beacon.x - x, beacon.y - 60 - y) <= BEACON_RADIUS);
}

/** Puts the spark into the lantern. False if the lantern is full. */
export function catchSpark(state: State, spark: Spark, capacity: number): boolean {
  if (state.carried >= capacity) return false;
  state.sparks = state.sparks.filter(other => other.id !== spark.id);
  state.carried++;
  state.caught++;
  return true;
}

/** Gives the carried sparks to the beacon. False if nothing could be given. */
export function pour(state: State, beacon: Beacon): boolean {
  const given = Math.min(state.carried, beacon.need - beacon.have);
  if (given <= 0) return false;
  beacon.have += given;
  state.carried -= given;
  return true;
}

export const litCount = (state: State): number => state.beacons.filter(beacon => beacon.have >= beacon.need).length;
