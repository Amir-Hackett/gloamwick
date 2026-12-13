// Feel: the floating numbers that rise off whoever was hit, blocked or burned, the BREAK! burst,
// the short shake of a struck fighter, and the card that snaps from the hand to its target.
// Fed by combat events; each event waits for its beat so an enemy turn plays out blow by blow.
import { COLORS, drawIcon, outlinedText } from './draw-helpers.js';
import { STATUS_INFO } from './status-effects.js';

const BEAT_SECONDS = 0.55;
const FLOAT_LIFE = 1.25;

export function createDamageNumbers(sound) {
  const floats = [];
  const shakes = new Map();
  const flights = [];
  let screenShake = 0;

  function add(delay, target, pos, text, color, size, icon) {
    floats.push({ delay, age: 0, target, x: pos.x + (Math.random() - 0.5) * 24, y: pos.y, text, color, size, icon });
  }

  /** Turns a batch of combat events into effects; `positionOf(target)` gives a fighter's centre. */
  function spawnFromEvents(events, positionOf) {
    for (const event of events) {
      const delay = event.beat * BEAT_SECONDS;
      const pos = positionOf(event.target);
      if (!pos) continue;
      switch (event.kind) {
        case 'hit':
          if (event.lost > 0) add(delay, event.target, pos, `${event.lost}`, '#ff5a4f', event.lost >= 15 ? 58 : 46, null);
          if (event.blocked > 0) add(delay + 0.05, event.target, { x: pos.x + 44, y: pos.y + 30 }, `${event.blocked}`, COLORS.block, 30, 'shield');
          shakes.set(event.target, { delay, age: 0, power: event.lost > 0 ? 12 : 5 });
          if (event.target === 'player' && event.lost > 0) screenShake = Math.max(screenShake, 8);
          if (sound) sound.later(delay, event.lost > 0 ? 'hit' : 'clink');
          break;
        case 'burn':
          add(delay, event.target, pos, `${event.lost}`, '#ff9a3d', 42, 'flame');
          shakes.set(event.target, { delay, age: 0, power: 6 });
          if (sound) sound.later(delay, 'burn');
          break;
        case 'block':
          add(delay, event.target, { x: pos.x, y: pos.y + 20 }, `+${event.amount}`, COLORS.block, 34, 'shield');
          if (sound) sound.later(delay, 'block');
          break;
        case 'status': {
          const info = STATUS_INFO[event.status];
          const sign = event.amount > 0 ? '+' : '';
          add(delay + 0.1, event.target, { x: pos.x, y: pos.y - 40 }, `${sign}${event.amount} ${info.label}`, info.color, 24, null);
          break;
        }
        case 'break':
          add(delay + 0.1, event.target, { x: pos.x, y: pos.y - 70 }, 'BREAK!', '#ffe14d', 52, 'charge');
          shakes.set(event.target, { delay, age: 0, power: 20 });
          screenShake = Math.max(screenShake, 10);
          if (sound) sound.later(delay, 'break');
          break;
        default:
          break;
      }
    }
  }

  /** A wide banner across the middle ("Enemy turn", "Your turn") after `delay` seconds. */
  function banner(text, delay, color) {
    floats.push({ delay, age: 0, banner: true, text, color, size: 44 });
  }

  /** When the last queued effect will have started, in seconds from now. */
  function lastDelay() {
    return floats.reduce((most, f) => Math.max(most, f.delay), 0);
  }

  /** A played card flying from its spot in the hand to its target, drawn by `drawFace`. */
  function snapCard(from, to, drawFace) {
    flights.push({ from, to, age: 0, drawFace });
    if (sound) sound.play('card');
  }

  function update(dt) {
    for (const f of floats) {
      if (f.delay > 0) f.delay -= dt;
      else f.age += dt;
    }
    for (let i = floats.length - 1; i >= 0; i -= 1) if (floats[i].age > FLOAT_LIFE) floats.splice(i, 1);
    for (const [key, shake] of shakes) {
      if (shake.delay > 0) shake.delay -= dt;
      else shake.age += dt;
      if (shake.age > 0.3) shakes.delete(key);
    }
    for (const flight of flights) flight.age += dt;
    for (let i = flights.length - 1; i >= 0; i -= 1) if (flights[i].age > 0.32) flights.splice(i, 1);
    screenShake = Math.max(0, screenShake - dt * 40);
  }

  /** The sideways jolt of a fighter being struck right now. */
  function shakeOffset(target) {
    const shake = shakes.get(target);
    if (!shake || shake.delay > 0) return 0;
    const fade = 1 - shake.age / 0.3;
    return Math.sin(shake.age * 70) * shake.power * fade;
  }

  function screenOffset() {
    return { x: Math.sin(performance.now() * 0.09) * screenShake, y: Math.cos(performance.now() * 0.11) * screenShake * 0.6 };
  }

  function draw(ctx) {
    for (const flight of flights) {
      const t = Math.min(1, flight.age / 0.22);
      const ease = 1 - (1 - t) ** 3;
      const x = flight.from.x + (flight.to.x - flight.from.x) * ease;
      const y = flight.from.y + (flight.to.y - flight.from.y) * ease;
      ctx.save();
      ctx.globalAlpha = flight.age > 0.22 ? Math.max(0, 1 - (flight.age - 0.22) / 0.1) : 1;
      flight.drawFace(ctx, x, y, 1 - ease * 0.45);
      ctx.restore();
    }
    for (const f of floats) {
      if (f.delay > 0) continue;
      const t = f.age / FLOAT_LIFE;
      if (f.banner) {
        ctx.save();
        ctx.globalAlpha = t < 0.15 ? t / 0.15 : t > 0.6 ? Math.max(0, 1 - (t - 0.6) / 0.4) : 1;
        ctx.fillStyle = 'rgba(8,6,12,0.7)';
        ctx.fillRect(0, 300, 1280, 76);
        outlinedText(ctx, f.text, 640 + (1 - Math.min(1, t * 5)) * -80, 339, f.size, f.color, 'center', 6);
        ctx.restore();
        continue;
      }
      const pop = f.age < 0.12 ? 0.6 + (f.age / 0.12) * 0.7 : f.age < 0.22 ? 1.3 - ((f.age - 0.12) / 0.1) * 0.3 : 1;
      ctx.save();
      ctx.globalAlpha = t > 0.7 ? Math.max(0, 1 - (t - 0.7) / 0.3) : 1;
      const y = f.y - 26 - t * 70;
      const size = Math.round(f.size * pop);
      if (f.icon) drawIcon(ctx, f.icon, f.x - size * 0.75, y, size * 0.7, f.color);
      outlinedText(ctx, f.text, f.x + (f.icon ? size * 0.1 : 0), y, size, f.color, 'center', Math.max(4, size / 8));
      ctx.restore();
    }
  }

  function busy() {
    return floats.some((f) => f.delay > 0) || flights.length > 0;
  }

  function clear() {
    floats.length = 0;
    shakes.clear();
    flights.length = 0;
    screenShake = 0;
  }

  return { spawnFromEvents, snapCard, banner, lastDelay, update, draw, shakeOffset, screenOffset, busy, clear };
}
