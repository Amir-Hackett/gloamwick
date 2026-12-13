// The statuses a fighter can carry, what each one does to damage, and when each one wears off.
// Player and enemies share one shape: hp, block, and a number per status.

export const STATUS_INFO = {
  scorch: { label: 'Scorch', color: '#ff8a3d', tip: 'Burns this much at the start of its turn, then dwindles by 1.' },
  hush: { label: 'Hush', color: '#8fb3ff', tip: 'Deals 25% less damage. Wears off by 1 each turn.' },
  crack: { label: 'Crack', color: '#e7d27a', tip: 'Takes 50% more from attacks. Wears off by 1 each turn.' },
  rage: { label: 'Rage', color: '#ff5a5a', tip: 'Each hit deals this much more.' },
  wick: { label: 'Wick', color: '#ffd36b', tip: 'Spent by Flare cards for bigger hits.' },
};

export function createFighter(hp, maxHp) {
  return { hp, maxHp, block: 0, scorch: 0, hush: 0, crack: 0, rage: 0, wick: 0 };
}

export function addStatus(fighter, key, amount) {
  fighter[key] = Math.max(0, (fighter[key] || 0) + amount);
}

/** The damage an attacker's hit carries before the defender's own statuses. */
export function outgoingHitDamage(attacker, base) {
  let amount = base + (attacker.rage || 0);
  if (attacker.hush > 0) amount = Math.floor(amount * 0.75);
  return Math.max(0, amount);
}

/** The damage a hit lands for, once the defender's Crack is counted. */
export function incomingHitDamage(defender, amount) {
  if (defender.crack > 0) return Math.floor(amount * 1.5);
  return amount;
}

/**
 * Takes damage through block. Returns { blocked, lost } so the caller can float both numbers.
 * `pierce` skips block (Scorch burns through it).
 */
export function takeDamage(fighter, amount, pierce = false) {
  let blocked = 0;
  if (!pierce && fighter.block > 0) {
    blocked = Math.min(fighter.block, amount);
    fighter.block -= blocked;
  }
  const lost = Math.min(fighter.hp, amount - blocked);
  fighter.hp -= lost;
  return { blocked, lost };
}

/** End-of-turn wearing off for the timed statuses (Hush and Crack). */
export function wearOffTimedStatuses(fighter) {
  if (fighter.hush > 0) fighter.hush -= 1;
  if (fighter.crack > 0) fighter.crack -= 1;
}

/** The statuses worth drawing under a fighter, in a fixed order. */
export function visibleStatuses(fighter) {
  const shown = [];
  for (const key of ['wick', 'scorch', 'hush', 'crack', 'rage']) {
    if (fighter[key] > 0) shown.push({ key, amount: fighter[key], ...STATUS_INFO[key] });
  }
  return shown;
}
