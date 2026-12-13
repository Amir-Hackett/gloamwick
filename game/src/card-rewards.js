// What a won fight pays: gold, a pick of one card out of three (or none), and from an elite or
// the boss, a charm. Rarer cards turn up more often deeper on the road and after elites.
import { rewardPoolByRarity } from './card-library.js';
import { rollNewCharm } from './relics.js';

/** Three different card ids to choose from. */
export function offerCardChoices(random, roomKind, row) {
  const pool = rewardPoolByRarity();
  const rareWeight = roomKind === 'elite' || roomKind === 'boss' ? 22 : 5 + row;
  const offered = [];
  while (offered.length < 3) {
    const rarity = random.pickWeighted([['common', 58], ['uncommon', 32], ['rare', rareWeight]]);
    const id = random.pickOne(pool[rarity]);
    if (!offered.includes(id)) offered.push(id);
  }
  return offered;
}

/** The whole reward for a room just cleared. */
export function rollFightReward(run, roomKind, row) {
  const random = run.random;
  const gold = roomKind === 'elite' ? random.intBetween(28, 38) : random.intBetween(12, 20);
  return {
    gold,
    cards: offerCardChoices(random, roomKind, row),
    charm: roomKind === 'elite' ? rollNewCharm(run.charms, random) : null,
    cardTaken: false,
    charmTaken: false,
  };
}
