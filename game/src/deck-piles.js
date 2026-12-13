// The four piles of a fight: draw, hand, discard and burned (exhausted). Drawing from an empty
// draw pile shuffles the discard back in with the run's seeded random.

export const HAND_LIMIT = 9;

export function createPiles(deck, random) {
  const draw = random.shuffleInPlace(deck.map((card) => ({ ...card })));
  return { draw, hand: [], discard: [], burned: [] };
}

/** Draws up to `count` cards; returns the cards drawn (fewer when every pile is empty or the hand is full). */
export function drawCards(piles, count, random) {
  const drawn = [];
  for (let index = 0; index < count; index += 1) {
    if (piles.hand.length >= HAND_LIMIT) break;
    if (piles.draw.length === 0) {
      if (piles.discard.length === 0) break;
      piles.draw = random.shuffleInPlace(piles.discard);
      piles.discard = [];
    }
    const card = piles.draw.pop();
    piles.hand.push(card);
    drawn.push(card);
  }
  return drawn;
}

/** Takes a card out of the hand by uid; returns it, or null. */
export function takeFromHand(piles, uid) {
  const index = piles.hand.findIndex((card) => card.uid === uid);
  if (index === -1) return null;
  return piles.hand.splice(index, 1)[0];
}

export function discardHand(piles) {
  piles.discard.push(...piles.hand);
  piles.hand = [];
}

export function pileCounts(piles) {
  return { draw: piles.draw.length, hand: piles.hand.length, discard: piles.discard.length, burned: piles.burned.length };
}
