// What the player sees of the example game: one canvas and two displays.
import { HEIGHT, WIDTH, type GameView, type Label, type ViewContext } from '../frame/types';
import { beaconAt, catchSpark, litCount, pour, sparkAt, type State } from './rules';
import { TEXT } from './texts';

export function mount(ctx: ViewContext<State>): GameView<State> {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  ctx.stage.append(canvas);
  const g = canvas.getContext('2d')!;
  const lantern = ctx.hud.add(TEXT.lanternName, { place: 'top-left', explain: TEXT.lanternExplain });
  const fires = ctx.hud.add(TEXT.firesName, { place: 'top-right', explain: TEXT.firesExplain });
  const pointer = { x: WIDTH / 2, y: HEIGHT / 2 };

  ctx.onPointer((p, state) => {
    pointer.x = p.x;
    pointer.y = p.y;
    if (p.type !== 'down') return false;
    const spark = sparkAt(state, p.x, p.y);
    const beacon = beaconAt(state, p.x, p.y);
    // A beacon wins over a spark drifting in front of it as soon as there is something to give.
    if (beacon && (state.carried > 0 || !spark)) {
      const before = litCount(state);
      const lit = beacon.have >= beacon.need;
      const given = ctx.act('feed beacon', s => pour(s, beacon));
      ctx.sound(!given ? 'bad' : litCount(state) > before ? 'good' : 'tap');
      if (!given) { ctx.say(lit ? TEXT.alreadyLit : TEXT.empty); ctx.log(lit ? 'beacon already lit' : 'lantern empty'); }
      return true;
    }
    if (spark) {
      const caught = ctx.act('catch spark', s => catchSpark(s, spark, ctx.tweak('capacity')));
      ctx.sound(caught ? 'tap' : 'bad');
      if (!caught) { ctx.say(TEXT.full); ctx.log('lantern full'); }
      return true;
    }
    return false;
  });

  function render(state: State, seconds: number): void {
    lantern.textContent = TEXT.lantern(state.carried, ctx.tweak('capacity'));
    fires.textContent = TEXT.fires(litCount(state), state.beacons.length);

    g.clearRect(0, 0, WIDTH, HEIGHT);
    g.fillStyle = '#0d1420';
    g.fillRect(0, HEIGHT - 150, WIDTH, 150);
    g.fillStyle = '#18243a';
    g.fillRect(0, HEIGHT - 154, WIDTH, 4);

    for (const beacon of state.beacons) {
      const lit = beacon.have >= beacon.need;
      const share = beacon.have / beacon.need;
      g.fillStyle = '#26344d';
      g.beginPath();
      g.moveTo(beacon.x - 70, beacon.y + 70);
      g.lineTo(beacon.x - 40, beacon.y - 30);
      g.lineTo(beacon.x + 40, beacon.y - 30);
      g.lineTo(beacon.x + 70, beacon.y + 70);
      g.closePath();
      g.fill();
      g.fillStyle = '#3a4c6c';
      g.fillRect(beacon.x - 62, beacon.y - 48, 124, 18);
      if (share > 0) {
        const radius = 30 + share * 60 + (lit ? Math.sin(seconds * 6 + beacon.x) * 6 : 0);
        const glow = g.createRadialGradient(beacon.x, beacon.y - 70, 4, beacon.x, beacon.y - 70, radius);
        glow.addColorStop(0, lit ? '#fff6d0' : '#ffd9a0');
        glow.addColorStop(0.4, lit ? 'rgba(255,179,71,0.85)' : 'rgba(255,179,71,0.45)');
        glow.addColorStop(1, 'rgba(255,179,71,0)');
        g.fillStyle = glow;
        g.fillRect(beacon.x - radius, beacon.y - 70 - radius, radius * 2, radius * 2);
      }
      g.fillStyle = lit ? '#8dffb0' : '#eaf0fa';
      g.font = '700 34px "Avenir Next", system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(`${beacon.have} / ${beacon.need}`, beacon.x, beacon.y + 118);
    }

    for (const spark of state.sparks) {
      const pulse = 20 + Math.sin(seconds * 5 + spark.id) * 4;
      const glow = g.createRadialGradient(spark.x, spark.y, 1, spark.x, spark.y, pulse * 2);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.25, 'rgba(125,249,255,0.9)');
      glow.addColorStop(1, 'rgba(125,249,255,0)');
      g.fillStyle = glow;
      g.fillRect(spark.x - pulse * 2, spark.y - pulse * 2, pulse * 4, pulse * 4);
    }

    // The lantern follows the mouse and shows what it carries.
    g.strokeStyle = 'rgba(234,240,250,0.55)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(pointer.x, pointer.y, 34, 0, Math.PI * 2);
    g.stroke();
    for (let i = 0; i < state.carried; i++) {
      const angle = (i / Math.max(1, state.carried)) * Math.PI * 2 + seconds * 2;
      g.fillStyle = '#7df9ff';
      g.beginPath();
      g.arc(pointer.x + Math.cos(angle) * 18, pointer.y + Math.sin(angle) * 18, 6, 0, Math.PI * 2);
      g.fill();
    }
  }

  function labels(state: State): Label[] {
    const list: Label[] = state.beacons.map(beacon => ({
      x: beacon.x, y: beacon.y - 70, name: TEXT.beacon, text: beacon.have >= beacon.need ? TEXT.beaconLit : TEXT.beaconNeeds(beacon.need - beacon.have),
    }));
    const spark = state.sparks[0];
    if (spark) list.push({ x: spark.x, y: spark.y, name: TEXT.spark, text: TEXT.sparkExplain });
    list.push({ x: pointer.x, y: pointer.y, name: TEXT.ring, text: TEXT.ringExplain });
    return list;
  }

  return { render, labels, dispose: () => canvas.remove() };
}
