// Where each card in the hand sits: a fan along the bottom of the screen, the hovered or dragged
// card lifted and straightened. Positions ease toward their targets every frame, so drawn cards
// glide in from the draw pile and the fan closes up smoothly when a card leaves.

export const HAND_CARD_W = 128;
export const HAND_CARD_H = 179;
const HAND_CENTER_X = 640;
const HAND_BOTTOM = 712;
const DRAW_PILE_AT = { x: 40, y: 600 };

/** The resting spot of card `index` of `count`, or its lifted spot when `lifted`. */
export function fanSlot(index, count, lifted) {
  const spacing = Math.min(118, 640 / Math.max(1, count));
  const mid = (count - 1) / 2;
  const offset = index - mid;
  const x = HAND_CENTER_X + offset * spacing - HAND_CARD_W / 2;
  if (lifted) return { x, y: HAND_BOTTOM - HAND_CARD_H - 70, angle: 0, scale: 1.12 };
  return { x, y: HAND_BOTTOM - HAND_CARD_H - 4 + offset * offset * 3.2, angle: offset * 0.045, scale: 1 };
}

export function createHandLayout() {
  const placed = new Map();

  /** Moves every card toward its slot; `liftedUid` is hovered, `drag` = { uid, x, y } follows the pointer. */
  function update(hand, dt, liftedUid, drag) {
    const ease = 1 - Math.exp(-dt * 16);
    const seen = new Set();
    hand.forEach((card, index) => {
      seen.add(card.uid);
      let target = fanSlot(index, hand.length, card.uid === liftedUid);
      if (drag && drag.uid === card.uid) target = { x: drag.x - HAND_CARD_W / 2, y: drag.y - HAND_CARD_H / 2, angle: 0, scale: 1.05 };
      let spot = placed.get(card.uid);
      if (!spot) {
        spot = { x: DRAW_PILE_AT.x, y: DRAW_PILE_AT.y, angle: -0.5, scale: 0.4 };
        placed.set(card.uid, spot);
      }
      spot.x += (target.x - spot.x) * ease;
      spot.y += (target.y - spot.y) * ease;
      spot.angle += (target.angle - spot.angle) * ease;
      spot.scale += (target.scale - spot.scale) * ease;
    });
    for (const uid of [...placed.keys()]) if (!seen.has(uid)) placed.delete(uid);
  }

  /** Jumps every card to its slot (for a still screenshot or a fresh fight). */
  function settle(hand) {
    placed.clear();
    hand.forEach((card, index) => placed.set(card.uid, fanSlot(index, hand.length, false)));
  }

  function spotOf(uid) {
    return placed.get(uid) || null;
  }

  /** The hand index under the point, checking from the top card down; -1 for none. */
  function cardAt(hand, px, py) {
    for (let index = hand.length - 1; index >= 0; index -= 1) {
      const spot = placed.get(hand[index].uid);
      if (!spot) continue;
      const w = HAND_CARD_W * spot.scale;
      const h = HAND_CARD_H * spot.scale;
      if (px >= spot.x && px <= spot.x + w && py >= spot.y - 10 && py <= spot.y + h) return index;
    }
    return -1;
  }

  return { update, settle, spotOf, cardAt };
}
