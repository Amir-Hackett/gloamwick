// Charms: the keeper's trinkets, each bending one rule for the rest of the run. Combat asks the
// charms at fixed moments (fight start, turn start, a kill, a broken Charge, fight end) and each
// charm answers through these hooks only.

export const CHARMS = {
  'keepers-lantern': { name: "Keeper's Lantern", glyph: 'lantern', text: 'After each fight, heal 6.', afterFight: (run) => healRun(run, 6) },
  'brass-snuffer': { name: 'Brass Snuffer', glyph: 'snuffer', text: 'Start each fight with 2 Wick.', fightStart: (combat) => { combat.player.wick += 2; } },
  'wax-seal': { name: 'Wax Seal', glyph: 'seal', text: 'Start each fight with 8 Block.', fightStart: (combat) => { combat.player.block += 8; } },
  'tinder-pouch': { name: 'Tinder Pouch', glyph: 'pouch', text: 'Scorch you apply is +1.', scorchBonus: 1 },
  'moth-jar': { name: 'Moth Jar', glyph: 'jar', text: 'Heal 3 whenever an enemy falls.', onKill: (combat) => { healFighter(combat.player, 3); } },
  'bell-clapper': { name: 'Bell Clapper', glyph: 'clapper', text: 'Breaking a Charge deals 10 to that enemy.', breakBonus: 10 },
  'smoke-vial': { name: 'Smoke Vial', glyph: 'vial', text: 'Enemies start each fight with 1 Hush.', fightStart: (combat) => { for (const enemy of combat.enemies) enemy.hush += 1; } },
  'iron-wick': { name: 'Iron Wick', glyph: 'ironwick', text: 'Max HP +10 when found.', onPickup: (run) => { run.maxHp += 10; run.hp += 10; } },
  'cracked-hourglass': { name: 'Cracked Hourglass', glyph: 'hourglass', text: 'Draw 2 more on your first turn.', firstTurnDraw: 2 },
  'ember-coin': { name: 'Ember Coin', glyph: 'coin', text: '+12 gold after each fight.', afterFight: (run) => { run.gold += 12; } },
};

export const STARTING_CHARM = 'keepers-lantern';

function healFighter(fighter, amount) {
  fighter.hp = Math.min(fighter.maxHp, fighter.hp + amount);
}

function healRun(run, amount) {
  run.hp = Math.min(run.maxHp, run.hp + amount);
}

export function charmDefs(charmIds) {
  return charmIds.map((id) => ({ id, ...CHARMS[id] }));
}

/** Runs one hook across every charm held. */
export function triggerCharms(charmIds, hook, target) {
  for (const id of charmIds) {
    const fn = CHARMS[id][hook];
    if (typeof fn === 'function') fn(target);
  }
}

/** Sums one numeric charm property (scorchBonus, breakBonus, firstTurnDraw). */
export function charmBonus(charmIds, key) {
  return charmIds.reduce((sum, id) => sum + (CHARMS[id][key] || 0), 0);
}

/** A charm the run does not hold yet, or null when every one is held. */
export function rollNewCharm(charmIds, random) {
  const left = Object.keys(CHARMS).filter((id) => id !== STARTING_CHARM && !charmIds.includes(id));
  return left.length === 0 ? null : random.pickOne(left);
}
