// One fight from first draw to last blow: the player's turn (refill energy, draw, play cards),
// the enemies' turn (Scorch burns, each enemy carries out the intent it showed), and the win or
// loss. Pure state in, pure state out; the screens read the combat object and its events.
import { createFighter, takeDamage, incomingHitDamage, outgoingHitDamage, addStatus, wearOffTimedStatuses } from './status-effects.js';
import { createPiles, drawCards, takeFromHand, discardHand } from './deck-piles.js';
import { createEnergy, refillEnergy, canAfford, spendEnergy } from './energy.js';
import { ENEMIES } from './enemy-roster.js';
import { chooseNextIntent } from './enemy-intents.js';
import { cardStats } from './card-library.js';
import { charmBonus, triggerCharms } from './charms.js';
import { livingEnemies, pushEvent, resolveCardEffects } from './combat-effects.js';

export const HAND_SIZE = 5;

function createEnemy(key, slot, row, random) {
  const def = ENEMIES[key];
  const hp = random.intBetween(def.hp[0], def.hp[1]) + (row >= 9 ? 0 : Math.floor(row * 1.2));
  return {
    ...createFighter(hp, hp),
    key, slot, name: def.name, body: def.body, color: def.color, elite: Boolean(def.elite), boss: Boolean(def.boss),
    moveIndex: slot % 2, history: [], intent: null, breakDealt: 0, fallen: false,
  };
}

/** Sets up a fight for the run against the listed enemies and starts the first player turn. */
export function startCombat(run, enemyKeys, row) {
  const random = run.random;
  const player = { ...createFighter(run.hp, run.maxHp), rites: {} };
  const combat = {
    player,
    enemies: enemyKeys.map((key, slot) => createEnemy(key, slot, row, random)),
    piles: createPiles(run.deck, random),
    energy: createEnergy(run.maxEnergy),
    charms: run.charms,
    random,
    turn: 0,
    phase: 'player',
    events: [],
    beat: 0,
    stats: { damageDealt: 0, breaks: 0, cardsPlayed: 0 },
  };
  triggerCharms(run.charms, 'fightStart', combat);
  startPlayerTurn(combat);
  return combat;
}

export function startPlayerTurn(combat) {
  const player = combat.player;
  combat.turn += 1;
  combat.beat = 0;
  player.block = combat.turn === 1 ? player.block : 0;
  refillEnergy(combat.energy);
  if (player.rites.everBurning) player.wick += player.rites.everBurning;
  const extra = combat.turn === 1 ? charmBonus(combat.charms, 'firstTurnDraw') : 0;
  drawCards(combat.piles, HAND_SIZE + extra, combat.random);
  for (const enemy of livingEnemies(combat)) chooseNextIntent(enemy, combat.random);
  combat.phase = 'player';
}

/** Why a card cannot be played right now, or null when it can. */
export function whyCardIsBlocked(combat, card) {
  if (combat.phase !== 'player') return 'Not your turn';
  if (!canAfford(combat.energy, cardStats(card).cost)) return 'Not enough energy';
  return null;
}

/** Whether the card needs the player to pick one enemy. */
export function cardNeedsTarget(card) {
  return cardStats(card).aim === 'enemy';
}

/**
 * Plays the hand card `uid` at enemy slot `targetSlot` (ignored for self and all cards). Returns
 * true when the card was played.
 */
export function playCard(combat, uid, targetSlot) {
  const card = combat.piles.hand.find((held) => held.uid === uid);
  if (!card || whyCardIsBlocked(combat, card)) return false;
  const stats = cardStats(card);
  let target = null;
  if (stats.aim === 'enemy') {
    target = combat.enemies.find((enemy) => enemy.slot === targetSlot && enemy.hp > 0) || livingEnemies(combat)[0];
    if (!target) return false;
  }
  takeFromHand(combat.piles, uid);
  spendEnergy(combat.energy, stats.cost);
  combat.beat = 0;
  combat.events = [];
  pushEvent(combat, { kind: 'play', uid, target: target ? target.slot : stats.aim === 'all' ? 'all' : 'player', name: stats.name });
  combat.stats.cardsPlayed += 1;
  resolveCardEffects(combat, stats.effects, target);
  if (stats.kind === 'rite' || stats.exhaust) combat.piles.burned.push(card);
  else combat.piles.discard.push(card);
  if (livingEnemies(combat).length === 0) combat.phase = 'won';
  return true;
}

/** True when ending now would waste energy on a card that could still be played. */
export function endingWouldWasteEnergy(combat) {
  return combat.phase === 'player' && combat.energy.current > 0 && combat.piles.hand.some((card) => !whyCardIsBlocked(combat, card));
}

function enemyActs(combat, enemy) {
  const player = combat.player;
  const intent = enemy.intent;
  if (!intent) return;
  const strike = (n) => {
    const amount = incomingHitDamage(player, outgoingHitDamage(enemy, n));
    const { blocked, lost } = takeDamage(player, amount);
    pushEvent(combat, { kind: 'hit', target: 'player', from: enemy.slot, lost, blocked });
    combat.beat += 0.35;
  };
  pushEvent(combat, { kind: 'act', target: enemy.slot, type: intent.type });
  switch (intent.type) {
    case 'attack':
      for (let index = 0; index < (intent.hits || 1); index += 1) if (player.hp > 0) strike(intent.n);
      break;
    case 'charge':
      strike(intent.n);
      break;
    case 'block':
      enemy.block += intent.n;
      pushEvent(combat, { kind: 'block', target: enemy.slot, amount: intent.n });
      break;
    case 'rage':
      addStatus(enemy, 'rage', intent.n);
      pushEvent(combat, { kind: 'status', target: enemy.slot, status: 'rage', amount: intent.n });
      if (intent.block) {
        enemy.block += intent.block;
        pushEvent(combat, { kind: 'block', target: enemy.slot, amount: intent.block });
      }
      break;
    case 'hex':
      if (intent.n > 0) strike(intent.n);
      addStatus(player, intent.status, intent.amount);
      pushEvent(combat, { kind: 'status', target: 'player', status: intent.status, amount: intent.amount });
      break;
    default:
      break;
  }
}

/** Ends the player's turn: the hand is discarded, the enemies burn and act, and a new turn begins. */
export function endPlayerTurn(combat) {
  if (combat.phase !== 'player') return;
  const player = combat.player;
  combat.events = [];
  combat.beat = 0;
  if (player.rites.waxMantle) {
    player.block += player.rites.waxMantle;
    pushEvent(combat, { kind: 'block', target: 'player', amount: player.rites.waxMantle });
  }
  discardHand(combat.piles);
  wearOffTimedStatuses(player);
  combat.phase = 'enemy';
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0) continue;
    enemy.block = 0;
    if (enemy.scorch > 0) {
      const { lost } = takeDamage(enemy, enemy.scorch, true);
      pushEvent(combat, { kind: 'burn', target: enemy.slot, lost });
      combat.stats.damageDealt += lost;
      if (!player.rites.smolder) enemy.scorch -= 1;
      combat.beat += 0.3;
      if (enemy.hp <= 0) {
        enemy.fallen = true;
        enemy.intent = null;
        pushEvent(combat, { kind: 'fall', target: enemy.slot });
        triggerCharms(combat.charms, 'onKill', combat);
        continue;
      }
    }
    enemyActs(combat, enemy);
    wearOffTimedStatuses(enemy);
    combat.beat += 0.25;
    if (player.hp <= 0) break;
  }
  if (player.hp <= 0) {
    combat.phase = 'lost';
    return;
  }
  if (livingEnemies(combat).length === 0) {
    combat.phase = 'won';
    return;
  }
  const keep = combat.events;
  startPlayerTurn(combat);
  combat.events = keep;
}
