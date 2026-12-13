// Carries out a card's effect steps against the fight: hits, block, the keyword stacks, draws.
// Every change pushes an event (with a beat number for pacing) that damage-numbers.js and the
// sound turn into floating numbers, shakes and tones. No drawing here.
import { addStatus, incomingHitDamage, outgoingHitDamage, takeDamage } from './status-effects.js';
import { addBreakDamage } from './enemy-intents.js';
import { drawCards } from './deck-piles.js';
import { gainEnergy } from './energy.js';
import { charmBonus, triggerCharms } from './charms.js';

export function pushEvent(combat, event) {
  combat.events.push({ beat: combat.beat, ...event });
}

export function livingEnemies(combat) {
  return combat.enemies.filter((enemy) => enemy.hp > 0);
}

/** Marks a fallen enemy and lets the charms know. */
function checkFallen(combat, enemy) {
  if (enemy.hp > 0 || enemy.fallen) return;
  enemy.fallen = true;
  enemy.intent = null;
  pushEvent(combat, { kind: 'fall', target: enemy.slot });
  triggerCharms(combat.charms, 'onKill', combat);
}

/** One of the keeper's hits on an enemy. `breakWeight` multiplies what counts toward a Charge's Break. */
export function hitEnemy(combat, enemy, base, breakWeight = 1) {
  if (enemy.hp <= 0) return;
  const amount = incomingHitDamage(enemy, outgoingHitDamage(combat.player, base));
  const { blocked, lost } = takeDamage(enemy, amount);
  pushEvent(combat, { kind: 'hit', target: enemy.slot, lost, blocked });
  combat.stats.damageDealt += lost;
  if (lost > 0 && addBreakDamage(enemy, lost * breakWeight)) {
    pushEvent(combat, { kind: 'break', target: enemy.slot });
    combat.stats.breaks += 1;
    const bonus = charmBonus(combat.charms, 'breakBonus');
    if (bonus > 0) {
      const extra = takeDamage(enemy, bonus, true);
      pushEvent(combat, { kind: 'hit', target: enemy.slot, lost: extra.lost, blocked: 0 });
    }
  }
  checkFallen(combat, enemy);
}

export function applyScorch(combat, enemy, amount) {
  if (enemy.hp <= 0) return;
  const total = amount + (combat.player.rites.emberHeart || 0) + charmBonus(combat.charms, 'scorchBonus');
  addStatus(enemy, 'scorch', total);
  pushEvent(combat, { kind: 'status', target: enemy.slot, status: 'scorch', amount: total });
}

function applyEnemyStatus(combat, enemy, status, amount) {
  if (enemy.hp <= 0) return;
  addStatus(enemy, status, amount);
  pushEvent(combat, { kind: 'status', target: enemy.slot, status, amount });
}

function gainBlock(combat, amount) {
  combat.player.block += amount;
  pushEvent(combat, { kind: 'block', target: 'player', amount });
}

/** Spends the keeper's Wick (Long Fuse keeps half) and returns how much was spent. */
function spendWick(combat) {
  const player = combat.player;
  const spent = player.wick;
  player.wick = player.rites.longFuse ? Math.floor(spent / 2) : 0;
  if (spent > 0) pushEvent(combat, { kind: 'status', target: 'player', status: 'wick', amount: -spent });
  return spent;
}

/** Runs one card's effect steps in order against `target` (an enemy, or null for self and all). */
export function resolveCardEffects(combat, effects, target) {
  const player = combat.player;
  for (const [op, a, b] of effects) {
    switch (op) {
      case 'hit':
        for (let index = 0; index < (b || 1); index += 1) {
          hitEnemy(combat, target, a);
          combat.beat += 0.4;
        }
        break;
      case 'hitAll':
        for (const enemy of livingEnemies(combat)) hitEnemy(combat, enemy, a);
        break;
      case 'snuff':
        hitEnemy(combat, target, a, 3);
        break;
      case 'block':
        gainBlock(combat, a);
        break;
      case 'scorch':
        applyScorch(combat, target, a);
        break;
      case 'scorchAll':
        for (const enemy of livingEnemies(combat)) applyScorch(combat, enemy, a);
        break;
      case 'hush':
        applyEnemyStatus(combat, target, 'hush', a);
        break;
      case 'hushAll':
        for (const enemy of livingEnemies(combat)) applyEnemyStatus(combat, enemy, 'hush', a);
        break;
      case 'crack':
        applyEnemyStatus(combat, target, 'crack', a);
        break;
      case 'wick':
        player.wick += a;
        pushEvent(combat, { kind: 'status', target: 'player', status: 'wick', amount: a });
        break;
      case 'draw':
        drawCards(combat.piles, a, combat.random);
        break;
      case 'energy':
        gainEnergy(combat.energy, a);
        break;
      case 'flare': {
        const spent = spendWick(combat);
        hitEnemy(combat, target, a + b * spent);
        break;
      }
      case 'pyre': {
        const spent = spendWick(combat);
        hitEnemy(combat, target, a + b * spent);
        if (spent > 0) applyScorch(combat, target, spent);
        break;
      }
      case 'bellows':
        if (target.hp > 0 && target.scorch > 0) applyEnemyStatus(combat, target, 'scorch', target.scorch * (a - 1));
        break;
      case 'backdraft':
        hitEnemy(combat, target, target.scorch * a);
        break;
      case 'blockPerWick':
        gainBlock(combat, a * player.wick);
        break;
      case 'rite':
        player.rites[a] = (player.rites[a] || 0) + b;
        pushEvent(combat, { kind: 'rite', target: 'player', rite: a });
        break;
      default:
        break;
    }
  }
}
