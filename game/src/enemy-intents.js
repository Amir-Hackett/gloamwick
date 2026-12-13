// What each enemy means to do next, picked at the start of the player's turn so it shows before
// the hit lands, and the short label + icon + number its badge carries.
import { ENEMIES } from './enemy-roster.js';
import { outgoingHitDamage, incomingHitDamage } from './status-effects.js';

/** Chooses and stores the enemy's next intent. */
export function chooseNextIntent(enemy, random) {
  const def = ENEMIES[enemy.key];
  let moveKey;
  if (def.pick === 'cycle') {
    moveKey = def.cycle[enemy.moveIndex % def.cycle.length];
    enemy.moveIndex += 1;
  } else {
    const recent = enemy.history.slice(-2);
    const allowed = def.weights.filter(([key]) => !(recent.length === 2 && recent[0] === key && recent[1] === key));
    moveKey = random.pickWeighted(allowed);
  }
  enemy.history.push(moveKey);
  enemy.intent = { key: moveKey, ...def.moves[moveKey] };
  enemy.breakDealt = 0;
}

/**
 * The badge an intent shows: icon, the number as the player will feel it (after Rage, Hush and
 * the keeper's Crack), and a word. Charges show their Break progress too.
 */
export function describeIntent(enemy, player) {
  const intent = enemy.intent;
  if (!intent) return null;
  const hitFor = (n) => incomingHitDamage(player, outgoingHitDamage(enemy, n));
  switch (intent.type) {
    case 'attack':
      return { icon: 'attack', value: intent.hits > 1 ? `${hitFor(intent.n)}x${intent.hits}` : `${hitFor(intent.n)}`, word: 'Attack', danger: hitFor(intent.n) * (intent.hits || 1) };
    case 'block':
      return { icon: 'block', value: `${intent.n}`, word: 'Defend', danger: 0 };
    case 'rage':
      return { icon: 'buff', value: `+${intent.n}`, word: intent.block ? 'Rage + Defend' : 'Rage', danger: 0 };
    case 'hex':
      return { icon: intent.status === 'hush' ? 'hush' : 'crack', value: intent.n > 0 ? `${hitFor(intent.n)}` : `${intent.amount}`, word: intent.status === 'hush' ? 'Hush you' : 'Crack you', danger: intent.n > 0 ? hitFor(intent.n) : 0 };
    case 'charge':
      return { icon: 'charge', value: `${hitFor(intent.n)}`, word: `Break ${Math.max(0, intent.brk - enemy.breakDealt)}`, danger: hitFor(intent.n), breakNeeded: intent.brk, breakDealt: enemy.breakDealt };
    case 'dazed':
      return { icon: 'dazed', value: '', word: 'Broken!', danger: 0 };
    default:
      return null;
  }
}

/**
 * Counts damage toward breaking a Charge. Returns true when this damage breaks it; the enemy
 * then loses its turn.
 */
export function addBreakDamage(enemy, amount) {
  if (!enemy.intent || enemy.intent.type !== 'charge') return false;
  enemy.breakDealt += amount;
  if (enemy.breakDealt >= enemy.intent.brk) {
    enemy.intent = { key: 'dazed', type: 'dazed' };
    return true;
  }
  return false;
}
