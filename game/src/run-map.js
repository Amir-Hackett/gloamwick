// The Gloam Road: a branching map of rooms, left to right, from the first fight to the Unlit
// Bell. Built from four seeded walks across five lanes, so every road branches and rejoins.
// Rooms: fight, elite, rest, shop, whisper (an event), and the boss at the end, which ends the run.

export const MAP_ROWS = 10; // rows 0..8 are rooms, row 9 is the boss
export const MAP_LANES = 5;

export const ROOM_INFO = {
  fight: { label: 'Fight', color: '#d8694a' },
  elite: { label: 'Elite', color: '#e04a8a' },
  rest: { label: 'Rest', color: '#56c27a' },
  shop: { label: 'Shop', color: '#e8c04a' },
  whisper: { label: 'Whisper', color: '#7a9cff' },
  boss: { label: 'Boss', color: '#ff4d4d' },
};

function roomKindFor(row, random) {
  if (row === 0) return 'fight';
  if (row === MAP_ROWS - 2) return 'rest';
  const options = [['fight', 46], ['whisper', 18]];
  if (row >= 2) options.push(['shop', 11]);
  if (row >= 3) options.push(['elite', 14], ['rest', 11]);
  return random.pickWeighted(options);
}

/** Builds the map: { nodes: [{ id, row, lane, kind, next: [ids] }], bossId }. */
export function generateRunMap(random) {
  const byKey = new Map();
  const nodes = [];
  const nodeAt = (row, lane) => {
    const key = `${row}:${lane}`;
    if (!byKey.has(key)) {
      const node = { id: nodes.length, row, lane, kind: 'fight', next: [] };
      byKey.set(key, node);
      nodes.push(node);
    }
    return byKey.get(key);
  };
  const starts = random.shuffleInPlace([0, 1, 2, 3, 4]).slice(0, 3);
  starts.push(starts[0]);
  for (const start of starts) {
    let lane = start;
    let previous = nodeAt(0, lane);
    for (let row = 1; row < MAP_ROWS - 1; row += 1) {
      lane = Math.max(0, Math.min(MAP_LANES - 1, lane + random.intBetween(-1, 1)));
      const node = nodeAt(row, lane);
      if (!previous.next.includes(node.id)) previous.next.push(node.id);
      previous = node;
    }
  }
  const boss = { id: nodes.length, row: MAP_ROWS - 1, lane: 2, kind: 'boss', next: [] };
  nodes.push(boss);
  for (const node of nodes) {
    if (node.row === MAP_ROWS - 2) node.next.push(boss.id);
    if (node.kind !== 'boss') node.kind = roomKindFor(node.row, random);
  }
  // No elite or rest twice in a row along any road: soften the second to a fight.
  for (const node of nodes) {
    for (const id of node.next) {
      const after = nodes[id];
      if (after.kind === node.kind && (after.kind === 'elite' || after.kind === 'rest') && after.row !== MAP_ROWS - 2) after.kind = 'fight';
    }
  }
  return { nodes, bossId: boss.id };
}

/** The rooms the player may enter next from where they stand (row -1 means the road's start). */
export function reachableRooms(map, currentId) {
  if (currentId === null) return map.nodes.filter((node) => node.row === 0);
  return map.nodes[currentId].next.map((id) => map.nodes[id]);
}
