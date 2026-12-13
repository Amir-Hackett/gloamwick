// The screens between fights: title, card reward (pick one of three, with the whole deck shown
// and counted), rest site, shop, Whisper events, and the run's end (victory or defeat summary).
import { COLORS, VIEW, drawIcon, outlinedText, panel, plainText, roundRect, setFont, wrapLines } from './draw-helpers.js';
import { cardStats, makeCard, cardCount } from './card-library.js';
import { drawCard, CARD_W, CARD_H } from './render-cards.js';
import { drawTopBar } from './render-combat.js';
import { drawKeeper } from './fighter-art.js';
import { CHARMS, charmDefs } from './charms.js';
import { restHealAmount, REMOVE_PRICE } from './room-events.js';

function backdrop(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#1c1430');
  g.addColorStop(1, '#0d0b14');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function button(ctx, hits, x, y, w, h, label, action, hover, color = '#e0a83a') {
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = hover === action ? '#ffcf5a' : color;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#1a1220';
  ctx.stroke();
  outlinedText(ctx, label, x + w / 2, y + h / 2 + 1, Math.min(20, h * 0.42), '#fff', 'center', 4);
  hits.push({ x, y, w, h, action });
}

/** Every card in the deck as small faces in rows, with its count; `actionOf(index)` makes them clickable. */
export function drawDeckGrid(ctx, deck, area, title, hits, actionOf, hover) {
  panel(ctx, area.x, area.y, area.w, area.h, 'rgba(13,11,20,0.8)', '#3a2f52', 12);
  outlinedText(ctx, `${title} (${deck.length} cards)`, area.x + 16, area.y + 18, 17, COLORS.gold, 'left', 3);
  const cardW = area.cardW || 64;
  const cardH = (cardW / CARD_W) * CARD_H;
  const perRow = Math.floor((area.w - 24) / (cardW + 6));
  deck.forEach((card, index) => {
    const x = area.x + 12 + (index % perRow) * (cardW + 6);
    const y = area.y + 36 + Math.floor(index / perRow) * (cardH + 6);
    if (y + cardH > area.y + area.h + 4) return;
    const action = actionOf ? actionOf(index, card) : null;
    drawCard(ctx, cardStats(card), x, y - (hover && hover === action ? 8 : 0), cardW, { lifted: hover && hover === action });
    if (action) hits.push({ x, y, w: cardW, h: cardH, action });
  });
}

export function drawTitleScreen(ctx, t, hits, hover) {
  backdrop(ctx);
  drawKeeper(ctx, 300, 560, t);
  outlinedText(ctx, 'GLOAMWICK', 760, 190, 92, COLORS.gold, 'center', 10);
  outlinedText(ctx, 'a candle-keeper’s deckbuilding descent', 760, 258, 24, COLORS.ink, 'center', 4);
  const lines = [
    'Walk the Gloam Road: fights, elites, rests, shops and Whispers.',
    'Build Wick, then Flare it. Stack Scorch, then Bellows and Backdraft.',
    'Every enemy shows its intent. Break a Charge before it lands.',
    'Put out the Unlit Bell to end the run.',
  ];
  lines.forEach((line, index) => plainText(ctx, line, 760, 320 + index * 30, 18, COLORS.muted, 'center', 'normal'));
  button(ctx, hits, 640, 470, 240, 64, 'Light the wick', 'start', hover);
  plainText(ctx, `Drag or click cards, or press 1-9. E / Enter ends the turn. D shows your deck. ${cardCount()} cards to find.`, 760, 570, 15, COLORS.muted, 'center', 'normal');
}

export function drawRewardScreen(ctx, game, hits, hover) {
  backdrop(ctx);
  drawTopBar(ctx, game);
  const reward = game.reward;
  outlinedText(ctx, 'Spoils of the Road', 640, 102, 36, COLORS.gold);
  drawIcon(ctx, 'coin', 560, 138, 22, COLORS.gold);
  plainText(ctx, `+${reward.gold} gold taken.  Choose one card to add to your deck:`, 576, 138, 18, COLORS.ink, 'left', 'normal');
  reward.cards.forEach((id, index) => {
    const w = 176;
    const x = 640 - 300 + index * 210 - w / 2 + 105 - 105;
    const action = `take:${index}`;
    const lifted = hover === action;
    if (!reward.cardTaken) {
      drawCard(ctx, cardStats(makeCardPreview(id)), x + 105 - 20, 160 - (lifted ? 10 : 0), w, { lifted, keyLabel: String(index + 1) });
      hits.push({ x: x + 85, y: 160, w, h: (w / CARD_W) * CARD_H, action });
    }
  });
  if (reward.charm && !reward.charmTaken) {
    const charm = CHARMS[reward.charm];
    panel(ctx, 1000, 180, 250, 150, '#2a2140', '#ffcf5a', 12);
    drawIcon(ctx, 'rite', 1040, 222, 36, COLORS.gold);
    outlinedText(ctx, charm.name, 1066, 222, 17, COLORS.gold, 'left', 3);
    setFont(ctx, 15, 'normal');
    wrapLines(ctx, charm.text, 220).forEach((line, i) => plainText(ctx, line, 1015, 258 + i * 20, 15, COLORS.ink, 'left', 'normal'));
    button(ctx, hits, 1040, 290, 170, 32, 'Take charm', 'charm', hover);
  }
  button(ctx, hits, 1040, 380, 170, 46, reward.cardTaken ? 'Onward' : 'Skip card', 'skip', hover, '#6a5a8a');
  drawDeckGrid(ctx, game.run.deck, { x: 20, y: 432, w: 1240, h: 280, cardW: 60 }, 'Your deck', hits, null, hover);
}

const previewCache = new Map();
function makeCardPreview(id) {
  if (!previewCache.has(id)) previewCache.set(id, { ...makeCard(id), uid: -1 });
  return previewCache.get(id);
}

export function drawRestScreen(ctx, game, t, hits, hover) {
  backdrop(ctx);
  drawTopBar(ctx, game);
  drawKeeper(ctx, 170, 330, t);
  outlinedText(ctx, 'A Still Flame', 640, 104, 36, '#6fe08f');
  plainText(ctx, 'Rest here, or temper one card into its stronger form (+).', 640, 140, 18, COLORS.muted, 'center', 'normal');
  button(ctx, hits, 520, 170, 240, 60, `Rest: heal ${restHealAmount(game.run)}`, 'heal', hover, '#3f9a5a');
  drawDeckGrid(ctx, game.run.deck, { x: 20, y: 250, w: 1240, h: 460, cardW: 92 }, 'Temper a card (click it)', hits, (index, card) => (card.upgraded ? null : `upgrade:${index}`), hover);
}

export function drawShopScreen(ctx, game, hits, hover) {
  backdrop(ctx);
  drawTopBar(ctx, game);
  const shop = game.shop;
  const run = game.run;
  outlinedText(ctx, 'The Chandler’s Stall', 640, 100, 34, COLORS.gold);
  shop.cards.forEach((item, index) => {
    const x = 60 + index * 170;
    if (item.sold) {
      outlinedText(ctx, 'SOLD', x + 70, 230, 24, COLORS.muted);
      return;
    }
    const action = `buy:${index}`;
    drawCard(ctx, cardStats(makeCardPreview(item.id)), x, 130 - (hover === action ? 8 : 0), 140, { lifted: hover === action, playable: run.gold >= item.price });
    drawIcon(ctx, 'coin', x + 50, 345, 18, COLORS.gold);
    outlinedText(ctx, String(item.price), x + 64, 345, 18, run.gold >= item.price ? COLORS.gold : '#ff6b6b', 'left', 3);
    hits.push({ x, y: 130, w: 140, h: 196, action });
  });
  if (shop.charm && !shop.charmSold) {
    const charm = CHARMS[shop.charm];
    panel(ctx, 940, 130, 300, 140, '#2a2140', '#ffcf5a', 12);
    outlinedText(ctx, charm.name, 1090, 156, 18, COLORS.gold);
    plainText(ctx, charm.text, 1090, 190, 14, COLORS.ink, 'center', 'normal');
    button(ctx, hits, 1010, 216, 160, 40, `Buy ${shop.charmPrice}g`, 'buycharm', hover);
  }
  button(ctx, hits, 1010, 290, 160, 50, 'Leave', 'leave', hover, '#6a5a8a');
  const removeNote = shop.removed ? 'Card burned away.' : `Click a card to burn it away for ${REMOVE_PRICE} gold (once)`;
  drawDeckGrid(ctx, run.deck, { x: 20, y: 380, w: 1240, h: 330, cardW: 72 }, removeNote, hits, (index) => (shop.removed || run.gold < REMOVE_PRICE ? null : `remove:${index}`), hover);
}

export function drawWhisperScreen(ctx, game, t, hits, hover) {
  backdrop(ctx);
  drawTopBar(ctx, game);
  const whisper = game.whisper;
  panel(ctx, 240, 120, 800, 480, 'rgba(26,21,38,0.95)', '#7a9cff', 18);
  drawIcon(ctx, 'whisper', 640, 180, 54, '#7a9cff');
  outlinedText(ctx, whisper.title, 640, 236, 34, '#b9c9ff');
  setFont(ctx, 19, 'normal');
  wrapLines(ctx, whisper.body, 680).forEach((line, i) => plainText(ctx, line, 640, 290 + i * 28, 19, COLORS.ink, 'center', 'normal'));
  whisper.choices.forEach((choice, index) => button(ctx, hits, 340, 380 + index * 68, 600, 54, `${index + 1}. ${choice.label}`, `whisper:${index}`, hover, '#4a5a9a'));
}

export function drawRunEndScreen(ctx, game, t, hits, hover) {
  backdrop(ctx);
  const run = game.run;
  const won = game.outcome === 'victory';
  if (won) {
    for (let i = 0; i < 40; i += 1) {
      const x = (i * 97) % VIEW.width;
      const y = (VIEW.height - ((t * 40 + i * 53) % VIEW.height));
      ctx.fillStyle = `rgba(255,${180 + (i % 5) * 15},90,0.6)`;
      ctx.beginPath();
      ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawKeeper(ctx, 200, 600, t);
  outlinedText(ctx, won ? 'The Bell Is Silent' : 'Your Flame Went Out', 700, 110, 56, won ? COLORS.gold : '#ff6b6b', 'center', 8);
  const room = run.roomId === null ? null : run.map.nodes[run.roomId];
  plainText(ctx, won ? 'The Gloam Road is lit. The run is won.' : `Snuffed on room ${room ? room.row + 1 : 0} of 10 of the Gloam Road.`, 700, 166, 20, COLORS.ink, 'center', 'normal');
  const rows = [
    ['Rooms walked', `${run.path.length} / 10`],
    ['Fights won', `${run.stats.fights}`],
    ['Damage dealt', `${run.stats.damageDealt}`],
    ['Charges broken', `${run.stats.breaks}`],
    ['Cards played', `${run.stats.cardsPlayed}`],
    ['Deck size', `${run.deck.length}`],
    ['Run seed', `${run.seed}`],
  ];
  panel(ctx, 470, 200, 460, 300, 'rgba(26,21,38,0.92)', '#4a3d66', 14);
  rows.forEach(([label, value], index) => {
    plainText(ctx, label, 500, 232 + index * 38, 20, COLORS.muted, 'left', 'normal');
    outlinedText(ctx, value, 900, 232 + index * 38, 22, COLORS.ink, 'right', 3);
  });
  const charms = charmDefs(run.charms).map((charm) => charm.name).join(' · ');
  plainText(ctx, `Charms: ${charms}`, 700, 526, 15, COLORS.gold, 'center', 'normal');
  button(ctx, hits, 580, 560, 240, 60, 'New run (Enter)', 'restart', hover);
  drawDeckGrid(ctx, run.deck, { x: 960, y: 200, w: 300, h: 420, cardW: 52 }, 'Final deck', hits, null, hover);
}
