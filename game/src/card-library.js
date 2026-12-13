// Every card in Gloamwick. A card is data: its cost, its kind, who it aims at and a list of
// effect steps that combat-effects.js carries out in order. Its rules text is written from those
// steps by describeCardEffects, so an upgraded card's text can never disagree with what it does.
//
// The four keywords that make plans: WICK (a stack on you that Skills build), FLARE (spend all
// Wick for a bigger hit), SCORCH (burns at the start of the enemy's turn, then dwindles by 1),
// HUSH (the hushed side deals 25% less). CRACK makes the target take 50% more from attacks. A
// Charge is broken by dealing its Break number in one player turn; Snuff counts triple toward it.

export const CARD_KINDS = {
  attack: { label: 'Attack', color: '#e0703a' },
  skill: { label: 'Skill', color: '#3aa7a0' },
  rite: { label: 'Rite', color: '#9a6ee0' },
};

const CARDS = [
  // Starters
  { id: 'flicker-jab', name: 'Flicker Jab', cost: 1, kind: 'attack', aim: 'enemy', rarity: 'starter', effects: [['hit', 6]], up: [['hit', 9]] },
  { id: 'wax-guard', name: 'Wax Guard', cost: 1, kind: 'skill', aim: 'self', rarity: 'starter', effects: [['block', 5]], up: [['block', 8]] },
  { id: 'ember-toss', name: 'Ember Toss', cost: 1, kind: 'attack', aim: 'enemy', rarity: 'starter', effects: [['hit', 4], ['scorch', 3]], up: [['hit', 5], ['scorch', 5]] },
  { id: 'trim-the-wick', name: 'Trim the Wick', cost: 1, kind: 'skill', aim: 'self', rarity: 'starter', effects: [['wick', 2], ['draw', 1]], up: [['wick', 3], ['draw', 1]] },
  // Common
  { id: 'flare', name: 'Flare', cost: 1, kind: 'attack', aim: 'enemy', rarity: 'common', effects: [['flare', 4, 4]], up: [['flare', 6, 5]] },
  { id: 'wick-lash', name: 'Wick Lash', cost: 1, kind: 'attack', aim: 'enemy', rarity: 'common', effects: [['hit', 7], ['wick', 1]], up: [['hit', 9], ['wick', 2]] },
  { id: 'twin-sparks', name: 'Twin Sparks', cost: 1, kind: 'attack', aim: 'enemy', rarity: 'common', effects: [['hit', 3, 2], ['scorch', 2]], up: [['hit', 4, 2], ['scorch', 3]] },
  { id: 'snuff', name: 'Snuff', cost: 0, kind: 'attack', aim: 'enemy', rarity: 'common', effects: [['snuff', 4]], up: [['snuff', 7]] },
  { id: 'ashfall', name: 'Ashfall', cost: 1, kind: 'attack', aim: 'all', rarity: 'common', effects: [['hitAll', 4], ['scorchAll', 2]], up: [['hitAll', 6], ['scorchAll', 3]] },
  { id: 'candle-crush', name: 'Candle Crush', cost: 2, kind: 'attack', aim: 'enemy', rarity: 'common', effects: [['hit', 13], ['crack', 2]], up: [['hit', 17], ['crack', 3]] },
  { id: 'tallow-wall', name: 'Tallow Wall', cost: 2, kind: 'skill', aim: 'self', rarity: 'common', effects: [['block', 12]], up: [['block', 16]] },
  { id: 'hush-note', name: 'Hush Note', cost: 1, kind: 'skill', aim: 'enemy', rarity: 'common', effects: [['block', 4], ['hush', 2]], up: [['block', 6], ['hush', 3]] },
  { id: 'kindling', name: 'Kindling', cost: 0, kind: 'skill', aim: 'self', rarity: 'common', effects: [['wick', 1], ['draw', 1]], up: [['wick', 2], ['draw', 1]] },
  { id: 'steady-flame', name: 'Steady Flame', cost: 1, kind: 'skill', aim: 'self', rarity: 'common', effects: [['block', 6], ['wick', 1]], up: [['block', 9], ['wick', 1]] },
  { id: 'bellows', name: 'Bellows', cost: 1, kind: 'skill', aim: 'enemy', rarity: 'common', effects: [['bellows', 2]], up: [['scorch', 2], ['bellows', 2]] },
  // Uncommon
  { id: 'lantern-swing', name: 'Lantern Swing', cost: 2, kind: 'attack', aim: 'all', rarity: 'uncommon', effects: [['hitAll', 9]], up: [['hitAll', 12]] },
  { id: 'backdraft', name: 'Backdraft', cost: 1, kind: 'attack', aim: 'enemy', rarity: 'uncommon', effects: [['backdraft', 2]], up: [['backdraft', 3]] },
  { id: 'wildfire', name: 'Wildfire', cost: 2, kind: 'skill', aim: 'all', rarity: 'uncommon', effects: [['scorchAll', 5]], up: [['scorchAll', 7]] },
  { id: 'burnout', name: 'Burnout', cost: 0, kind: 'attack', aim: 'enemy', rarity: 'uncommon', exhaust: true, effects: [['hit', 10]], up: [['hit', 15]] },
  { id: 'smoke-screen', name: 'Smoke Screen', cost: 1, kind: 'skill', aim: 'all', rarity: 'uncommon', effects: [['block', 6], ['hushAll', 1]], up: [['block', 8], ['hushAll', 2]] },
  { id: 'melt-down', name: 'Melt Down', cost: 1, kind: 'skill', aim: 'self', rarity: 'uncommon', effects: [['blockPerWick', 3]], up: [['blockPerWick', 4]] },
  { id: 'spill-oil', name: 'Spill Oil', cost: 0, kind: 'skill', aim: 'self', rarity: 'uncommon', exhaust: true, effects: [['energy', 2]], up: [['energy', 2], ['draw', 1]] },
  { id: 'glimmer', name: 'Glimmer', cost: 0, kind: 'skill', aim: 'self', rarity: 'uncommon', exhaust: true, effects: [['draw', 2]], up: [['draw', 3]] },
  { id: 'searing-ward', name: 'Searing Ward', cost: 1, kind: 'skill', aim: 'enemy', rarity: 'uncommon', effects: [['block', 5], ['scorch', 3]], up: [['block', 7], ['scorch', 4]] },
  // Rare
  { id: 'pyre', name: 'Pyre', cost: 2, kind: 'attack', aim: 'enemy', rarity: 'rare', effects: [['pyre', 6, 3]], up: [['pyre', 9, 4]] },
  { id: 'ever-burning', name: 'Ever-Burning', cost: 1, kind: 'rite', aim: 'self', rarity: 'rare', effects: [['rite', 'everBurning', 1]], up: [['rite', 'everBurning', 1], ['wick', 2]] },
  { id: 'ember-heart', name: 'Ember Heart', cost: 2, kind: 'rite', aim: 'self', rarity: 'rare', effects: [['rite', 'emberHeart', 1]], up: [['rite', 'emberHeart', 2]] },
  { id: 'wax-mantle', name: 'Wax Mantle', cost: 1, kind: 'rite', aim: 'self', rarity: 'rare', effects: [['rite', 'waxMantle', 3]], up: [['rite', 'waxMantle', 5]] },
  { id: 'long-fuse', name: 'Long Fuse', cost: 1, kind: 'rite', aim: 'self', rarity: 'rare', effects: [['rite', 'longFuse', 1]], up: [['rite', 'longFuse', 1], ['wick', 2]] },
  { id: 'smoldering-soul', name: 'Smoldering Soul', cost: 2, kind: 'rite', aim: 'self', rarity: 'rare', effects: [['rite', 'smolder', 1]], up: [['rite', 'smolder', 1], ['scorchAll', 3]] },
];

const RITE_TEXT = {
  everBurning: (n) => `Each turn start: gain ${n} Wick.`,
  emberHeart: (n) => `Scorch you apply is +${n}.`,
  waxMantle: (n) => `Each turn end: gain ${n} Block.`,
  longFuse: () => 'Spending Wick keeps half of it.',
  smolder: () => 'Enemy Scorch no longer dwindles.',
};

const BY_ID = new Map(CARDS.map((card) => [card.id, card]));

/** The rules text of a list of effect steps, one short sentence each. */
export function describeCardEffects(effects, exhaust) {
  const parts = effects.map(([op, a, b]) => {
    switch (op) {
      case 'hit': return b > 1 ? `Deal ${a} x${b}.` : `Deal ${a}.`;
      case 'hitAll': return `Deal ${a} to ALL.`;
      case 'block': return `Gain ${a} Block.`;
      case 'scorch': return `Apply ${a} Scorch.`;
      case 'scorchAll': return `Apply ${a} Scorch to ALL.`;
      case 'hush': return `Apply ${a} Hush.`;
      case 'hushAll': return `Apply ${a} Hush to ALL.`;
      case 'crack': return `Apply ${a} Crack.`;
      case 'wick': return `Gain ${a} Wick.`;
      case 'draw': return `Draw ${a}.`;
      case 'energy': return `Gain ${a} energy.`;
      case 'flare': return `Flare: deal ${a} +${b} per Wick.`;
      case 'pyre': return `Flare: deal ${a} +${b} per Wick, then Scorch per Wick spent.`;
      case 'bellows': return `Multiply target's Scorch by ${a}.`;
      case 'backdraft': return `Deal ${a}x target's Scorch.`;
      case 'blockPerWick': return `Gain ${a} Block per Wick.`;
      case 'snuff': return `Deal ${a}. Counts x3 to Break.`;
      case 'rite': return RITE_TEXT[a](b);
      default: return '';
    }
  });
  if (exhaust) parts.push('Burns away.');
  return parts.join(' ');
}

/** The big number a card shows on its face, and its icon: the first damage, block or stack it gives. */
export function headlineOfEffects(effects) {
  for (const [op, a, b] of effects) {
    if (op === 'hit') return { icon: 'sword', value: b > 1 ? `${a}x${b}` : `${a}` };
    if (op === 'hitAll') return { icon: 'sweep', value: `${a}` };
    if (op === 'flare' || op === 'pyre') return { icon: 'flare', value: `${a}+` };
    if (op === 'snuff') return { icon: 'sword', value: `${a}` };
    if (op === 'backdraft') return { icon: 'flame', value: `x${a}` };
    if (op === 'block') return { icon: 'shield', value: `${a}` };
    if (op === 'blockPerWick') return { icon: 'shield', value: `${a}/W` };
    if (op === 'scorch' || op === 'scorchAll') return { icon: 'flame', value: `${a}` };
    if (op === 'bellows') return { icon: 'flame', value: `x${a}` };
    if (op === 'wick') return { icon: 'wick', value: `${a}` };
    if (op === 'draw') return { icon: 'draw', value: `${a}` };
    if (op === 'energy') return { icon: 'energy', value: `${a}` };
    if (op === 'rite') return { icon: 'rite', value: '' };
  }
  return { icon: 'rite', value: '' };
}

/** A new copy of a card for a deck; every copy has its own uid so piles can track it. */
let nextUid = 1;
export function makeCard(id, upgraded = false) {
  const def = BY_ID.get(id);
  if (!def) throw new Error(`no card named ${id}`);
  return { uid: nextUid++, id, upgraded };
}

/** The card as it plays now: its definition with the upgrade applied. */
export function cardStats(card) {
  const def = BY_ID.get(card.id);
  const effects = card.upgraded ? def.up : def.effects;
  return {
    id: def.id,
    name: card.upgraded ? `${def.name}+` : def.name,
    cost: def.cost,
    kind: def.kind,
    aim: def.aim,
    rarity: def.rarity,
    exhaust: Boolean(def.exhaust),
    effects,
    text: describeCardEffects(effects, def.exhaust),
    headline: headlineOfEffects(effects),
  };
}

export function starterDeckIds() {
  return ['flicker-jab', 'flicker-jab', 'flicker-jab', 'flicker-jab', 'wax-guard', 'wax-guard', 'wax-guard', 'wax-guard', 'ember-toss', 'trim-the-wick', 'flare'];
}

/** Every card a reward or shop may offer (not the starters), by rarity. */
export function rewardPoolByRarity() {
  const pool = { common: [], uncommon: [], rare: [] };
  for (const card of CARDS) if (pool[card.rarity]) pool[card.rarity].push(card.id);
  return pool;
}

export function cardCount() {
  return CARDS.length;
}
