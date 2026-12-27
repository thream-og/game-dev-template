// The game's own part of the gate: plays the core once and fails loudly if it no longer reacts.
// Belongs to the game: the builder rewrites it together with the game. `game` is the driver from tools/lib/session.mjs.
export async function playthrough(game) {
  for (let i = 0; i < 3; i++) {
    const { sparks } = await game.describe();
    if (!sparks[0]) throw new Error('no spark on the field');
    await game.click(sparks[0].x, sparks[0].y);
  }
  let now = await game.describe();
  if (now.caught !== 3) throw new Error(`expected 3 caught sparks, got ${now.caught}`);
  await game.click(now.beacons[0].x, now.beacons[0].y);
  now = await game.describe();
  if (now.lit !== 1) throw new Error(`expected 1 lit beacon, got ${now.lit}`);
  await game.wait(2000);
}
