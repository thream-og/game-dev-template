// The example game: tiny on purpose. It shows how a game plugs into the frame. The first build stage replaces this folder.
import type { GameDefinition } from '../frame/types';
import { litCount, newState, update, type State } from './rules';
import { TEXT } from './texts';
import { mount } from './view';

export const game: GameDefinition<State> = {
  id: 'example',
  title: TEXT.title,
  tagline: TEXT.tagline,
  saveVersion: 1,
  newState: seed => newState(seed),
  update,
  mount,
  howTo: TEXT.howTo,
  guide: [
    { id: 'catch', text: TEXT.guide.catch, done: state => state.caught > 0 },
    { id: 'pour', text: TEXT.guide.pour, done: state => state.beacons.some(beacon => beacon.have > 0) },
    { id: 'all', text: TEXT.guide.all, done: state => litCount(state) >= 2, at: TEXT.lanternName },
  ],
  tweaks: [
    { id: 'drift', label: TEXT.tweaks.drift, min: 40, max: 320, step: 10, value: 110 },
    { id: 'capacity', label: TEXT.tweaks.capacity, min: 2, max: 9, step: 1, value: 5 },
    { id: 'spawnEvery', label: TEXT.tweaks.spawnEvery, min: 0.3, max: 3, step: 0.1, value: 1.2 },
  ],
  summary: state => TEXT.summary(litCount(state), state.beacons.length, state.carried),
  outcome: state => (litCount(state) === state.beacons.length ? { won: true, title: TEXT.wonTitle, text: TEXT.wonText(Math.round(state.time)) } : null),
  describe: state => ({
    time: Math.round(state.time * 10) / 10,
    caught: state.caught,
    carried: state.carried,
    lit: litCount(state),
    sparks: state.sparks.map(spark => ({ x: Math.round(spark.x), y: Math.round(spark.y) })),
    beacons: state.beacons.map(beacon => ({ x: beacon.x, y: beacon.y - 60, have: beacon.have, need: beacon.need })),
  }),
};
