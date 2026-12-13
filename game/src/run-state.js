// A run of Gloamwick from the title to the Bell: the keeper's HP, gold, deck and charms, where
// they stand on the road, and which screen is up. Every player choice comes in as one action
// string through dispatchAction, so the keyboard, the mouse and a replayed input list all drive
// exactly the same rules.
import { createSeededRandom } from './seeded-random.js';
import { makeCard, starterDeckIds } from './card-library.js';
import { generateRunMap, reachableRooms } from './run-map.js';
import { encounterFor } from './enemy-roster.js';
import { startCombat, playCard, endPlayerTurn, endingWouldWasteEnergy } from './combat-turn.js';
import { rollFightReward } from './card-rewards.js';
import { STARTING_CHARM, triggerCharms, rollNewCharm } from './relics.js';
import { BASE_ENERGY } from './energy.js';
import { WHISPERS, healAtRest, upgradeCard, stockShop, buyShopCard, buyShopCharm, removeCardForGold, gainCharm } from './room-events.js';

export function createRun(seed) {
  const random = createSeededRandom(seed);
  return {
    seed,
    random,
    hp: 80,
    maxHp: 80,
    gold: 90,
    maxEnergy: BASE_ENERGY,
    deck: starterDeckIds().map((id) => makeCard(id)),
    charms: [STARTING_CHARM],
    map: generateRunMap(random),
    roomId: null,
    path: [],
    stats: { fights: 0, damageDealt: 0, breaks: 0, cardsPlayed: 0, turns: 0 },
  };
}

export function createGame(seed) {
  return { screen: 'title', run: createRun(seed), combat: null, reward: null, shop: null, whisper: null, confirmEnd: false, outcome: null, note: '' };
}

export function currentRoom(game) {
  const run = game.run;
  return run.roomId === null ? null : run.map.nodes[run.roomId];
}

function enterRoom(game, node) {
  const run = game.run;
  run.roomId = node.id;
  run.path.push(node.id);
  game.note = '';
  if (node.kind === 'fight' || node.kind === 'elite' || node.kind === 'boss') {
    game.combat = startCombat(run, encounterFor(node.kind, node.row, run.random), node.row);
    game.screen = 'combat';
    game.confirmEnd = false;
  } else if (node.kind === 'rest') {
    game.screen = 'rest';
  } else if (node.kind === 'shop') {
    game.shop = stockShop(run.random);
    game.shop.charm = rollNewCharm(run.charms, run.random);
    game.screen = 'shop';
  } else {
    game.whisper = run.random.pickOne(WHISPERS);
    game.screen = 'whisper';
  }
}

function finishCombat(game) {
  const run = game.run;
  const combat = game.combat;
  run.hp = Math.max(0, combat.player.hp);
  run.stats.damageDealt += combat.stats.damageDealt;
  run.stats.breaks += combat.stats.breaks;
  run.stats.cardsPlayed += combat.stats.cardsPlayed;
  run.stats.turns += combat.turn;
  if (combat.phase === 'lost') {
    game.screen = 'defeat';
    game.outcome = 'defeat';
    return;
  }
  run.stats.fights += 1;
  triggerCharms(run.charms, 'afterFight', run);
  const room = currentRoom(game);
  if (room.kind === 'boss') {
    game.screen = 'victory';
    game.outcome = 'victory';
    return;
  }
  game.reward = rollFightReward(run, room.kind, room.row);
  run.gold += game.reward.gold;
  game.screen = 'reward';
}

function backToMap(game) {
  game.reward = null;
  game.shop = null;
  game.whisper = null;
  game.screen = 'map';
}

/**
 * Applies one action and returns true when it changed anything. Actions: start, go:<room id>,
 * card:<hand index>:<enemy slot>, end (asks first if energy would go to waste), end! (no
 * asking), cancel, take:<choice>, charm, skip, heal, upgrade:<deck index>, buy:<index>,
 * buycharm, remove:<deck index>, leave, whisper:<choice>, restart.
 */
export function dispatchAction(game, action) {
  const [verb, first, second] = action.split(':');
  const a = Number(first);
  const b = Number(second);
  const run = game.run;
  switch (game.screen) {
    case 'title':
      if (verb === 'start') { game.screen = 'map'; return true; }
      return false;
    case 'map': {
      if (verb !== 'go') return false;
      const node = reachableRooms(run.map, run.roomId).find((room) => room.id === a);
      if (!node) return false;
      enterRoom(game, node);
      return true;
    }
    case 'combat': {
      const combat = game.combat;
      if (verb === 'card') {
        const card = combat.piles.hand[a];
        if (!card) return false;
        game.confirmEnd = false;
        const played = playCard(combat, card.uid, Number.isNaN(b) ? 0 : b);
        if (played && combat.phase !== 'player') finishCombat(game);
        return played;
      }
      if (verb === 'end' || verb === 'end!') {
        if (verb === 'end' && !game.confirmEnd && endingWouldWasteEnergy(combat)) {
          game.confirmEnd = true;
          return true;
        }
        game.confirmEnd = false;
        endPlayerTurn(combat);
        if (combat.phase !== 'player') finishCombat(game);
        return true;
      }
      if (verb === 'cancel') { game.confirmEnd = false; return true; }
      return false;
    }
    case 'reward': {
      const reward = game.reward;
      if (verb === 'take' && !reward.cardTaken && reward.cards[a]) {
        run.deck.push(makeCard(reward.cards[a]));
        reward.cardTaken = true;
        if (!reward.charm || reward.charmTaken) backToMap(game);
        return true;
      }
      if (verb === 'charm' && reward.charm && !reward.charmTaken) {
        gainCharm(run, reward.charm);
        reward.charmTaken = true;
        if (reward.cardTaken) backToMap(game);
        return true;
      }
      if (verb === 'skip') {
        if (reward.charm && !reward.charmTaken) gainCharm(run, reward.charm);
        backToMap(game);
        return true;
      }
      return false;
    }
    case 'rest':
      if (verb === 'heal') { healAtRest(run); backToMap(game); return true; }
      if (verb === 'upgrade' && run.deck[a] && !run.deck[a].upgraded) { upgradeCard(run, run.deck[a].uid); backToMap(game); return true; }
      return false;
    case 'shop':
      if (verb === 'buy') return buyShopCard(run, game.shop, a);
      if (verb === 'buycharm') return buyShopCharm(run, game.shop);
      if (verb === 'remove' && run.deck[a]) return removeCardForGold(run, game.shop, run.deck[a].uid);
      if (verb === 'leave') { backToMap(game); return true; }
      return false;
    case 'whisper': {
      const choice = game.whisper.choices[a];
      if (verb !== 'whisper' || !choice) return false;
      choice.apply(run);
      backToMap(game);
      return true;
    }
    case 'victory':
    case 'defeat':
      return verb === 'restart';
    default:
      return false;
  }
}
