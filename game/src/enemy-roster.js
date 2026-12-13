// The creatures of the Gloam Road and the encounters they come in. Each enemy lists its moves
// and how it picks them: in a fixed cycle, or by weight without the same move three times running.
// Move types: attack (n, hits), block (n), rage (n), hex (status on the keeper, optional attack),
// charge (a big blow with a Break number: deal that much to it this turn and the blow shatters).

export const ENEMIES = {
  moth: {
    name: 'Tallow Moth', hp: [17, 21], body: 'moth', color: '#d9c38a',
    moves: { flutter: { type: 'attack', n: 5 }, flurry: { type: 'attack', n: 3, hits: 2 }, dust: { type: 'hex', status: 'hush', amount: 1, n: 4 } },
    pick: 'weighted', weights: [['flutter', 3], ['flurry', 2], ['dust', 2]],
  },
  wisp: {
    name: 'Gutter Wisp', hp: [13, 16], body: 'wisp', color: '#7fd4ff',
    moves: { chill: { type: 'hex', status: 'crack', amount: 2, n: 0 }, prick: { type: 'attack', n: 5 } },
    pick: 'cycle', cycle: ['chill', 'prick', 'prick'],
  },
  imp: {
    name: 'Soot Imp', hp: [23, 27], body: 'imp', color: '#b06cff',
    moves: { claw: { type: 'attack', n: 7 }, hunch: { type: 'block', n: 7 }, stoke: { type: 'rage', n: 2 } },
    pick: 'weighted', weights: [['claw', 4], ['hunch', 2], ['stoke', 2]],
  },
  hound: {
    name: 'Cinder Hound', hp: [28, 32], body: 'hound', color: '#ff7b54',
    moves: { bite: { type: 'attack', n: 5, hits: 2 }, howl: { type: 'hex', status: 'crack', amount: 2, n: 4 }, lunge: { type: 'attack', n: 10 } },
    pick: 'cycle', cycle: ['bite', 'howl', 'lunge'],
  },
  golem: {
    name: 'Wax Golem', hp: [40, 44], body: 'golem', color: '#e8dcc0',
    moves: { set: { type: 'block', n: 10 }, slam: { type: 'attack', n: 9 }, heave: { type: 'charge', n: 20, brk: 12 } },
    pick: 'cycle', cycle: ['set', 'heave', 'slam'],
  },
  bellringer: {
    name: 'Drowned Bellringer', hp: [72, 76], body: 'bellringer', color: '#5fb3a8', elite: true,
    moves: { swing: { type: 'attack', n: 12 }, toll: { type: 'charge', n: 30, brk: 18 }, brace: { type: 'block', n: 12 }, peal: { type: 'rage', n: 3 } },
    pick: 'cycle', cycle: ['peal', 'toll', 'swing', 'brace', 'toll', 'swing'],
  },
  warden: {
    name: 'Lampwarden', hp: [38, 42], body: 'warden', color: '#ffcf5a', elite: true,
    moves: { spear: { type: 'attack', n: 9 }, glare: { type: 'hex', status: 'hush', amount: 2, n: 5 }, guard: { type: 'block', n: 9 } },
    pick: 'weighted', weights: [['spear', 3], ['glare', 2], ['guard', 2]],
  },
  bell: {
    name: 'The Unlit Bell', hp: [140, 140], body: 'bell', color: '#c9a45c', boss: true,
    moves: {
      knell: { type: 'attack', n: 8, hits: 2 }, hours: { type: 'rage', n: 3, block: 15 }, great: { type: 'charge', n: 42, brk: 26 },
      hum: { type: 'hex', status: 'hush', amount: 2, n: 7 }, crack: { type: 'hex', status: 'crack', amount: 2, n: 10 },
    },
    pick: 'cycle', cycle: ['hum', 'knell', 'great', 'hours', 'crack', 'knell', 'great'],
  },
};

const EARLY = [['moth', 'wisp'], ['imp', 'moth'], ['wisp', 'wisp', 'moth'], ['moth', 'moth']];
const LATE = [['golem', 'moth'], ['hound', 'imp'], ['hound', 'wisp'], ['golem', 'wisp'], ['imp', 'imp', 'wisp']];
const ELITES = [['bellringer'], ['warden', 'warden'], ['bellringer', 'wisp']];

/** The enemy keys for a room, by its kind and how deep in the road it lies (row 0 is the start). */
export function encounterFor(kind, row, random) {
  if (kind === 'boss') return ['wisp', 'bell', 'wisp'];
  if (kind === 'elite') return random.pickOne(ELITES);
  return random.pickOne(row < 3 ? EARLY : LATE);
}
