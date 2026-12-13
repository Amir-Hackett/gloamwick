// Turns clicks, drags and keys into game actions for whichever screen is up. Cards can be
// dragged onto an enemy, clicked then aimed, or played with 1-9 at the aimed enemy (Tab or the
// arrow keys change aim). E or Enter ends the turn; with energy left it asks once first.
import { dispatchAction, createGame } from './run-state.js';
import { reachableRooms } from './run-map.js';
import { cardNeedsTarget, endingWouldWasteEnergy } from './combat-turn.js';
import { cardStats } from './card-library.js';
import { drawCard } from './render-cards.js';
import { HAND_CARD_W } from './hand-layout.js';
import { fighterCentre } from './render-combat.js';
import { regionAt } from './input.js';
import { freshRunSeed } from './seeded-random.js';

export function createPlayControls(holder, layout, fx, sound) {
  const view = { hoverAction: null, liftedUid: null, drag: null, aimSlot: 0, selectedUid: null, showDeck: false };

  function livingSlots() {
    const combat = holder.game.combat;
    return combat ? combat.enemies.filter((enemy) => enemy.hp > 0).map((enemy) => enemy.slot) : [];
  }

  function keepAimValid() {
    const slots = livingSlots();
    if (slots.length && !slots.includes(view.aimSlot)) view.aimSlot = slots[0];
  }

  /** Applies one action string, with the feel effects a card play or turn end brings. */
  function perform(action) {
    const game = holder.game;
    if (action === 'restart') {
      holder.game = createGame(freshRunSeed());
      holder.game.screen = 'map';
      fx.clear();
      return true;
    }
    const before = game.combat;
    let flight = null;
    if (game.screen === 'combat' && action.startsWith('card:')) {
      const index = Number(action.split(':')[1]);
      const card = before.piles.hand[index];
      const spot = card && layout.spotOf(card.uid);
      if (card && spot) {
        const stats = cardStats(card);
        const target = stats.aim === 'enemy' ? Number(action.split(':')[2]) : stats.aim === 'all' ? 'all' : 'player';
        flight = { from: { x: spot.x, y: spot.y }, to: fighterCentre(before, target), stats };
      }
    }
    const turnBefore = before ? before.turn : 0;
    const changed = dispatchAction(game, action);
    if (!changed) return false;
    const turnEnded = before && (before.turn !== turnBefore || before.phase === 'lost');
    if (turnEnded) fx.banner('Enemy turn', 0, '#ff8a7a');
    if (before && before.events.length) {
      fx.spawnFromEvents(before.events, (target) => fighterCentre(before, target));
      before.events = [];
    }
    if (turnEnded && before.phase === 'player') fx.banner(`Your turn ${before.turn}`, fx.lastDelay() + 0.5, '#ffcf5a');
    if (flight && flight.to) {
      const to = { x: flight.to.x - 60, y: flight.to.y - 80 };
      fx.snapCard(flight.from, to, (ctx, x, y, scale) => drawCard(ctx, flight.stats, x, y, HAND_CARD_W * scale, { lifted: true }));
    }
    if (action.startsWith('end') && game.combat && game.combat.phase === 'player' && !game.confirmEnd) sound.play('turn');
    if (game.screen === 'victory') sound.play('win');
    if (game.screen !== 'combat') view.drag = null;
    keepAimValid();
    return true;
  }

  function cycleAim(step) {
    const slots = livingSlots();
    if (!slots.length) return;
    const at = slots.indexOf(view.aimSlot);
    view.aimSlot = slots[(at + step + slots.length) % slots.length];
  }

  function playHandIndex(index, slot) {
    const combat = holder.game.combat;
    const card = combat.piles.hand[index];
    if (!card) return;
    perform(`card:${index}:${slot ?? view.aimSlot}`);
    view.selectedUid = null;
  }

  function handleKey(key) {
    const game = holder.game;
    if (key === 'd') { view.showDeck = !view.showDeck; return; }
    if (view.showDeck && key === 'Escape') { view.showDeck = false; return; }
    const digit = Number(key);
    switch (game.screen) {
      case 'title':
        if (key === 'Enter' || key === ' ') perform('start');
        break;
      case 'map': {
        const rooms = reachableRooms(game.run.map, game.run.roomId).sort((a, b) => a.lane - b.lane);
        if (digit >= 1 && rooms[digit - 1]) perform(`go:${rooms[digit - 1].id}`);
        break;
      }
      case 'combat':
        if (game.confirmEnd) {
          if (key === 'e' || key === 'Enter') perform('end');
          else if (key === 'Escape') perform('cancel');
          break;
        }
        if (digit >= 1 && digit <= 9) playHandIndex(digit - 1);
        else if (key === 'e' || key === 'Enter') perform('end');
        else if (key === 'Tab' || key === 'ArrowRight') cycleAim(1);
        else if (key === 'ArrowLeft') cycleAim(-1);
        else if (key === 'Escape') view.selectedUid = null;
        break;
      case 'reward':
        if (digit >= 1 && digit <= 3) perform(`take:${digit - 1}`);
        else if (key === 'c') perform('charm');
        else if (key === 's' || key === 'Enter') perform('skip');
        break;
      case 'rest':
        if (key === 'h') perform('heal');
        break;
      case 'shop':
        if (key === 'l' || key === 'Escape') perform('leave');
        break;
      case 'whisper':
        if (digit >= 1) perform(`whisper:${digit - 1}`);
        break;
      case 'victory':
      case 'defeat':
        if (key === 'Enter' || key === ' ') perform('restart');
        break;
      default:
        break;
    }
  }

  function handlePointer(event, hits) {
    const game = holder.game;
    if (view.showDeck) {
      if (event.type === 'down') view.showDeck = false;
      return;
    }
    const combat = game.screen === 'combat' && !game.confirmEnd ? game.combat : null;
    if (event.type === 'down') {
      if (combat) {
        const index = layout.cardAt(combat.piles.hand, event.x, event.y);
        if (index !== -1) {
          view.drag = { uid: combat.piles.hand[index].uid, index, x: event.x, y: event.y, startX: event.x, startY: event.y, moved: false, aimed: null };
          return;
        }
        const hit = regionAt(hits, event.x, event.y);
        if (hit && hit.action.startsWith('aim:')) {
          const slot = Number(hit.action.split(':')[1]);
          view.aimSlot = slot;
          if (view.selectedUid !== null) {
            const at = combat.piles.hand.findIndex((card) => card.uid === view.selectedUid);
            if (at !== -1) playHandIndex(at, slot);
          }
          return;
        }
      }
      const hit = regionAt(hits, event.x, event.y);
      if (hit && !hit.action.startsWith('aim:')) perform(hit.action);
      return;
    }
    if (event.type === 'up' && view.drag && combat) {
      const drag = view.drag;
      view.drag = null;
      const index = combat.piles.hand.findIndex((card) => card.uid === drag.uid);
      if (index === -1) return;
      const card = combat.piles.hand[index];
      if (!drag.moved) {
        if (cardNeedsTarget(card) && livingSlots().length > 1) view.selectedUid = view.selectedUid === card.uid ? null : card.uid;
        else playHandIndex(index);
        return;
      }
      if (cardNeedsTarget(card)) {
        if (drag.aimed !== null) playHandIndex(index, drag.aimed);
      } else if (event.y < 440) playHandIndex(index);
    }
  }

  /** Per-frame: hover state, drag following and aiming. */
  function track(pointer, hits) {
    const game = holder.game;
    const hit = regionAt(hits, pointer.x, pointer.y);
    view.hoverAction = hit ? hit.action : null;
    view.liftedUid = null;
    if (game.screen !== 'combat' || game.confirmEnd) return;
    const hand = game.combat.piles.hand;
    if (view.drag) {
      const drag = view.drag;
      drag.x = pointer.x;
      drag.y = pointer.y;
      if (Math.hypot(drag.x - drag.startX, drag.y - drag.startY) > 12) drag.moved = true;
      drag.aimed = hit && hit.action.startsWith('aim:') ? Number(hit.action.split(':')[1]) : null;
      if (drag.aimed !== null) view.aimSlot = drag.aimed;
      return;
    }
    const index = layout.cardAt(hand, pointer.x, pointer.y);
    if (index !== -1) view.liftedUid = hand[index].uid;
    else if (view.selectedUid !== null) view.liftedUid = view.selectedUid;
    if (hit && hit.action.startsWith('aim:') && view.selectedUid !== null) view.aimSlot = Number(hit.action.split(':')[1]);
  }

  return { view, perform, handleKey, handlePointer, track, keepAimValid, wouldWaste: () => endingWouldWasteEnergy(holder.game.combat) };
}
