// The non-fight rooms: the rest site (heal or temper a card), the shop (cards, a charm, a card
// burned away for gold) and Whispers, short choices with a price.
import { makeCard, rewardPoolByRarity } from './card-library.js';
import { CHARMS, rollNewCharm, triggerCharms } from './relics.js';

export const REST_HEAL_SHARE = 0.3;
export const REMOVE_PRICE = 60;

export function restHealAmount(run) {
  return Math.ceil(run.maxHp * REST_HEAL_SHARE);
}

export function healAtRest(run) {
  run.hp = Math.min(run.maxHp, run.hp + restHealAmount(run));
}

export function upgradeCard(run, uid) {
  const card = run.deck.find((held) => held.uid === uid);
  if (card && !card.upgraded) card.upgraded = true;
  return Boolean(card);
}

export function stockShop(random) {
  const pool = rewardPoolByRarity();
  const priceFor = { common: [45, 55], uncommon: [68, 82], rare: [120, 145] };
  const cards = [];
  for (const rarity of ['common', 'common', 'uncommon', 'uncommon', 'rare']) {
    let id = random.pickOne(pool[rarity]);
    while (cards.some((item) => item.id === id)) id = random.pickOne(pool[rarity]);
    cards.push({ id, price: random.intBetween(...priceFor[rarity]), sold: false });
  }
  return { cards, charm: null, charmPrice: random.intBetween(130, 160), charmSold: false, removed: false };
}

export function buyShopCard(run, shop, index) {
  const item = shop.cards[index];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.deck.push(makeCard(item.id));
  return true;
}

export function buyShopCharm(run, shop) {
  if (!shop.charm || shop.charmSold || run.gold < shop.charmPrice) return false;
  run.gold -= shop.charmPrice;
  shop.charmSold = true;
  gainCharm(run, shop.charm);
  return true;
}

export function removeCardForGold(run, shop, uid) {
  if (shop.removed || run.gold < REMOVE_PRICE || run.deck.length <= 5) return false;
  const index = run.deck.findIndex((card) => card.uid === uid);
  if (index === -1) return false;
  run.gold -= REMOVE_PRICE;
  run.deck.splice(index, 1);
  shop.removed = true;
  return true;
}

export function gainCharm(run, id) {
  if (!id || run.charms.includes(id)) return;
  run.charms.push(id);
  triggerCharms([id], 'onPickup', run);
}

export const WHISPERS = [
  {
    title: 'The Guttering Shrine',
    body: 'A shrine of a hundred stubs. One still burns, and it asks for blood to keep burning.',
    choices: [
      { label: 'Feed it (lose 9 HP): take a charm', apply: (run) => { run.hp = Math.max(1, run.hp - 9); gainCharm(run, rollNewCharm(run.charms, run.random)); } },
      { label: 'Pray (heal 10)', apply: (run) => { run.hp = Math.min(run.maxHp, run.hp + 10); } },
    ],
  },
  {
    title: 'The Chandler’s Cart',
    body: 'An empty cart, its owner long gone. Wax and wicks spill from a split crate.',
    choices: [
      { label: 'Take the wicks: gain Trim the Wick+', apply: (run) => { run.deck.push(makeCard('trim-the-wick', true)); } },
      { label: 'Melt the wax: Max HP +6', apply: (run) => { run.maxHp += 6; run.hp += 6; } },
    ],
  },
  {
    title: 'The Drowned Choir',
    body: 'Voices under the black water hum your name. They offer a gift for a coin.',
    choices: [
      { label: 'Pay 35 gold: a rare card', apply: (run) => { if (run.gold >= 35) { run.gold -= 35; run.deck.push(makeCard(run.random.pickOne(rewardPoolByRarity().rare))); } } },
      { label: 'Sing back: upgrade 2 random cards', apply: (run) => { for (const card of run.random.shuffleInPlace(run.deck.filter((c) => !c.upgraded)).slice(0, 2)) card.upgraded = true; } },
      { label: 'Walk on', apply: () => {} },
    ],
  },
];

export function charmName(id) {
  return CHARMS[id] ? CHARMS[id].name : '';
}
