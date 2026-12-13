// Seeded randomness for a whole run. One stream drives the map, the draws, the rewards and the
// enemies, so a run is fully decided by its seed and the player's choices, and a replayed input
// list lands on exactly the same screen every time.

/** A random stream from a 32-bit seed (mulberry32). */
export function createSeededRandom(seed) {
  let state = seed >>> 0;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    /** A whole number from min to max, both included. */
    intBetween(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    pickOne(list) {
      return list[Math.floor(next() * list.length)];
    },
    /** A weighted pick from [[item, weight], ...]. */
    pickWeighted(entries) {
      const total = entries.reduce((sum, entry) => sum + entry[1], 0);
      let roll = next() * total;
      for (const [item, weight] of entries) {
        roll -= weight;
        if (roll < 0) return item;
      }
      return entries[entries.length - 1][0];
    },
    /** Shuffles the list in place (Fisher-Yates) and returns it. */
    shuffleInPlace(list) {
      for (let index = list.length - 1; index > 0; index -= 1) {
        const other = Math.floor(next() * (index + 1));
        const held = list[index];
        list[index] = list[other];
        list[other] = held;
      }
      return list;
    },
  };
}

/** A fresh seed for a new run when none is given in the address. */
export function freshRunSeed() {
  return (Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0;
}
