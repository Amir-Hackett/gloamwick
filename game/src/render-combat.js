// Draws a fight: the top bar (HP, gold, charms, the map strip), the keeper and the enemies with
// their intent badges, HP, block and statuses, the energy orb, the draw and discard piles, the
// End Turn button, the fanned hand, and the "end with energy left?" prompt.
import { COLORS, VIEW, bar, drawIcon, outlinedText, panel, plainText, roundRect } from './draw-helpers.js';
import { drawKeeper, drawEnemyBody, BODY_HEIGHT } from './fighter-art.js';
import { describeIntent } from './enemy-intents.js';
import { visibleStatuses } from './status-effects.js';
import { cardStats } from './card-library.js';
import { whyCardIsBlocked } from './combat-turn.js';
import { drawCard, drawPile } from './render-cards.js';
import { HAND_CARD_W } from './hand-layout.js';
import { drawMapStrip } from './render-map.js';
import { charmDefs } from './charms.js';

export const GROUND_Y = 452;
export const PLAYER_X = 220;
const INTENT_COLORS = { attack: '#ff5a4f', charge: '#ff3b3b', block: '#6fb6ff', buff: '#ff9a3d', hush: '#8fb3ff', crack: '#e7d27a', dazed: '#ffe14d' };

/** Centre x of each enemy slot, spread across the right half. */
export function enemyX(combat, slot) {
  const count = combat.enemies.length;
  const left = 600;
  const right = 1200;
  return left + ((slot + 0.5) / count) * (right - left);
}

/** Where a fighter's floating numbers rise from: 'player' or an enemy slot. */
export function fighterCentre(combat, target) {
  if (target === 'player') return { x: PLAYER_X, y: GROUND_Y - 110 };
  if (target === 'all') return { x: 900, y: GROUND_Y - 100 };
  const enemy = combat.enemies.find((e) => e.slot === target);
  if (!enemy) return null;
  return { x: enemyX(combat, target), y: GROUND_Y - Math.min(160, BODY_HEIGHT[enemy.body] * 0.55) };
}

function drawBackdrop(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#1c1430');
  sky.addColorStop(0.6, '#2a1c3a');
  sky.addColorStop(1, '#0d0b14');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Far bell tower and candles on the road
  ctx.fillStyle = '#150f22';
  ctx.fillRect(560, 120, 80, 340);
  ctx.beginPath();
  ctx.moveTo(545, 125); ctx.lineTo(600, 70); ctx.lineTo(655, 125);
  ctx.fill();
  for (let i = 0; i < 7; i += 1) {
    const x = 40 + i * 205;
    ctx.fillStyle = '#2b2138';
    ctx.fillRect(x, GROUND_Y - 34, 10, 34);
    const flicker = Math.sin(t * 8 + i * 1.7) * 2;
    ctx.fillStyle = 'rgba(255,190,90,0.18)';
    ctx.beginPath();
    ctx.arc(x + 5, GROUND_Y - 44, 22 + flicker, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffcf7a';
    ctx.beginPath();
    ctx.ellipse(x + 5, GROUND_Y - 42, 3, 7 + flicker * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#120d1b';
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = '#1f1730';
  ctx.fillRect(0, GROUND_Y, VIEW.width, 4);
}

const CHARM_ICONS = { lantern: ['wick', '#ffcf5a'], snuffer: ['hush', '#c9a45c'], seal: ['shield', '#6fb6ff'], pouch: ['flame', '#ff8a3d'], jar: ['heart', '#6fe08f'], clapper: ['boss', '#e8c04a'], vial: ['hush', '#8fb3ff'], ironwick: ['wick', '#b9c0cc'], hourglass: ['draw', '#c99bff'], coin: ['coin', '#ffcf5a'] };

export function drawTopBar(ctx, game, hits = []) {
  const run = game.run;
  const combat = game.combat;
  const hp = combat ? combat.player.hp : run.hp;
  const maxHp = combat ? combat.player.maxHp : run.maxHp;
  panel(ctx, 8, 8, 404, 56, 'rgba(13,11,20,0.85)', '#3a2f52', 10);
  drawIcon(ctx, 'heart', 32, 36, 26, COLORS.hp);
  outlinedText(ctx, `${hp}/${maxHp}`, 50, 36, 22, COLORS.ink, 'left', 3);
  drawIcon(ctx, 'coin', 152, 36, 22, COLORS.gold);
  outlinedText(ctx, `${run.gold}`, 168, 36, 22, COLORS.gold, 'left', 3);
  const charms = charmDefs(run.charms);
  charms.slice(0, 6).forEach((charm, index) => {
    const cx = 236 + index * 30;
    ctx.beginPath();
    ctx.arc(cx, 36, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#3a2f52';
    ctx.fill();
    const [icon, color] = CHARM_ICONS[charm.glyph];
    drawIcon(ctx, icon, cx, 36, 18, color);
    hits.push({ x: cx - 14, y: 22, w: 28, h: 28, action: 'tip', tip: `${charm.name}: ${charm.text}` });
  });
  drawMapStrip(ctx, run, 422, 8, 850, 56);
  const room = run.roomId === null ? null : run.map.nodes[run.roomId];
  outlinedText(ctx, room ? `Room ${room.row + 1} of 10` : 'The road begins', 1262, 78, 15, COLORS.gold, 'right', 3);
}

/** What an enemy's intent means, for its hover tooltip. */
function intentTip(enemy, intent) {
  if (!intent) return enemy.name;
  const words = {
    attack: `${enemy.name} will attack for ${intent.value}.`,
    block: `${enemy.name} will gain ${intent.value} Block.`,
    buff: `${enemy.name} will gain Rage: every hit deals more.`,
    hush: `${enemy.name} will Hush you: you deal 25% less.`,
    crack: `${enemy.name} will Crack you: you take 50% more.`,
    charge: `Charging a ${intent.value} blow! Deal ${intent.breakNeeded - intent.breakDealt} more this turn to Break it.`,
    dazed: `${enemy.name} is Broken and loses its turn.`,
  };
  return words[intent.icon];
}

function drawStatuses(ctx, fighter, x, y) {
  const statuses = visibleStatuses(fighter);
  const width = statuses.length * 52;
  statuses.forEach((status, index) => {
    const sx = x - width / 2 + index * 52 + 26;
    roundRect(ctx, sx - 24, y - 13, 48, 26, 8);
    ctx.fillStyle = 'rgba(13,11,20,0.9)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = status.color;
    ctx.stroke();
    const icon = { scorch: 'flame', hush: 'hush', crack: 'crack', rage: 'buff', wick: 'wick' }[status.key];
    drawIcon(ctx, icon, sx - 10, y, 17, status.color);
    outlinedText(ctx, String(status.amount), sx + 10, y + 1, 17, COLORS.ink, 'center', 3);
  });
}

function drawHealth(ctx, fighter, x, y, w) {
  bar(ctx, x - w / 2, y, w, 16, fighter.hp / fighter.maxHp, COLORS.hp);
  outlinedText(ctx, `${fighter.hp}/${fighter.maxHp}`, x, y + 8, 14, COLORS.ink, 'center', 3);
  if (fighter.block > 0) {
    drawIcon(ctx, 'shield', x - w / 2 - 8, y + 8, 34, COLORS.block);
    outlinedText(ctx, String(fighter.block), x - w / 2 - 8, y + 9, 16, '#fff', 'center', 3);
  }
}

function drawIntentBadge(ctx, enemy, player, x, y, t) {
  const intent = describeIntent(enemy, player);
  if (!intent) return;
  const color = INTENT_COLORS[intent.icon] || COLORS.ink;
  const charge = intent.icon === 'charge';
  const w = charge ? 132 : intent.value ? 104 : 80;
  const bob = Math.sin(t * 3 + enemy.slot) * 3;
  const top = y - 28 + bob;
  roundRect(ctx, x - w / 2, top, w, 46, 12);
  ctx.fillStyle = charge ? 'rgba(70,10,14,0.95)' : 'rgba(13,11,20,0.92)';
  ctx.fill();
  ctx.lineWidth = charge ? 3 + Math.sin(t * 8) * 1.5 : 2.5;
  ctx.strokeStyle = color;
  ctx.stroke();
  drawIcon(ctx, intent.icon, intent.value ? x - w / 2 + 24 : x, top + 23, 30, color);
  if (intent.value) outlinedText(ctx, intent.value, x + 14, top + 24, 30, '#fff', 'center', 4);
  outlinedText(ctx, intent.word, x, top + 58, 14, color, 'center', 3);
  if (charge) {
    bar(ctx, x - 56, top + 70, 112, 8, intent.breakDealt / intent.breakNeeded, '#ffe14d', '#3a1a1a');
  }
}

/** The whole fight scene except the hand (drawn by drawHand so the dragged card sits on top). */
export function drawCombatScene(ctx, game, view, t, fx, hits) {
  const combat = game.combat;
  drawBackdrop(ctx, t);
  drawTopBar(ctx, game, hits);
  outlinedText(ctx, `GLOAMWICK  ·  Turn ${combat.turn}`, 20, 86, 18, COLORS.muted, 'left', 3);
  plainText(ctx, 'Drag a card onto an enemy, or press 1-9  ·  Tab: aim  ·  D: deck', 640, 86, 14, 'rgba(200,185,225,0.75)', 'center', 'normal');
  // Keeper
  const px = PLAYER_X + fx.shakeOffset('player');
  drawKeeper(ctx, px, GROUND_Y, t);
  drawHealth(ctx, combat.player, PLAYER_X, GROUND_Y + 14, 150);
  drawStatuses(ctx, combat.player, PLAYER_X, GROUND_Y + 50);
  outlinedText(ctx, 'Wickkeeper', PLAYER_X, GROUND_Y - 200, 16, COLORS.muted, 'center', 3);
  // Enemies
  for (const enemy of combat.enemies) {
    const x = enemyX(combat, enemy.slot) + fx.shakeOffset(enemy.slot);
    if (enemy.hp <= 0) {
      outlinedText(ctx, 'snuffed', x, GROUND_Y - 30, 16, 'rgba(170,150,200,0.6)', 'center', 3);
      continue;
    }
    const aimed = view.aimSlot === enemy.slot;
    if (aimed) {
      ctx.beginPath();
      ctx.ellipse(x, GROUND_Y, 80, 18, 0, 0, Math.PI * 2);
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    drawEnemyBody(ctx, enemy.body, x, GROUND_Y, t + enemy.slot, enemy.color);
    const head = GROUND_Y - BODY_HEIGHT[enemy.body];
    drawIntentBadge(ctx, enemy, combat.player, x, head - 34, t);
    drawHealth(ctx, enemy, x, GROUND_Y + 14, 128);
    outlinedText(ctx, enemy.name, x, GROUND_Y + 44, 15, enemy.elite || enemy.boss ? '#ff9ad0' : COLORS.muted, 'center', 3);
    drawStatuses(ctx, enemy, x, GROUND_Y + 72);
    hits.push({ x: x - 75, y: head - 64, w: 150, h: GROUND_Y - head + 84, action: `aim:${enemy.slot}`, tip: intentTip(enemy, describeIntent(enemy, combat.player)) });
  }
  // Energy orb
  const energy = combat.energy;
  const glow = ctx.createRadialGradient(92, 518, 4, 92, 518, 52);
  glow.addColorStop(0, energy.current > 0 ? '#ffe2a0' : '#6b5a7a');
  glow.addColorStop(1, energy.current > 0 ? '#d9631e' : '#2b2238');
  ctx.beginPath();
  ctx.arc(92, 518, 46, 0, Math.PI * 2);
  ctx.fillStyle = glow;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#1a1220';
  ctx.stroke();
  outlinedText(ctx, `${energy.current}/${energy.max}`, 92, 516, 32, '#fff', 'center', 5);
  outlinedText(ctx, 'ENERGY', 144, 556, 13, COLORS.energy, 'left', 3);
  // Piles
  drawPile(ctx, 20, 596, 'DRAW', combat.piles.draw.length, '#5a3f8a');
  drawPile(ctx, 1180, 596, 'DISCARD', combat.piles.discard.length, '#7a3a2a');
  if (combat.piles.burned.length > 0) outlinedText(ctx, `Burned ${combat.piles.burned.length}`, 1215, 590, 13, COLORS.muted, 'center', 3);
  // End turn button
  const hover = view.hoverAction === 'end';
  roundRect(ctx, 1080, 508, 172, 56, 14);
  ctx.fillStyle = combat.phase === 'player' ? (hover ? '#ffcf5a' : '#e0a83a') : '#4a4256';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#1a1220';
  ctx.stroke();
  outlinedText(ctx, 'END TURN', 1166, 530, 22, '#fff', 'center', 4);
  plainText(ctx, 'E / Enter', 1166, 552, 12, '#2a1a10');
  hits.push({ x: 1080, y: 508, w: 172, h: 56, action: 'end' });
}

/** The fanned hand, with hotkeys; the dragged card last so it sits on top. */
export function drawHand(ctx, game, layout, view) {
  const combat = game.combat;
  const hand = combat.piles.hand;
  const order = hand.map((card, index) => ({ card, index }));
  const lifted = order.filter((entry) => entry.card.uid === view.liftedUid || (view.drag && entry.card.uid === view.drag.uid));
  const rest = order.filter((entry) => !lifted.includes(entry));
  for (const { card, index } of [...rest, ...lifted]) {
    const spot = layout.spotOf(card.uid);
    if (!spot) continue;
    const blocked = whyCardIsBlocked(combat, card);
    drawCard(ctx, cardStats(card), spot.x, spot.y, HAND_CARD_W * spot.scale, {
      angle: spot.angle,
      playable: !blocked,
      lifted: card.uid === view.liftedUid || (view.drag && view.drag.uid === card.uid),
      keyLabel: index < 9 ? String(index + 1) : '',
    });
  }
  if (view.drag && view.drag.aimed !== null && view.drag.aimed !== undefined) {
    outlinedText(ctx, 'Release to play', view.drag.x, view.drag.y - 110, 16, COLORS.gold, 'center', 3);
  }
}

export function drawEndTurnPrompt(ctx, game, hits) {
  const combat = game.combat;
  ctx.fillStyle = 'rgba(8,6,12,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 390, 250, 500, 180, '#241d33', COLORS.gold, 16);
  outlinedText(ctx, `${combat.energy.current} energy left unspent`, 640, 290, 26, COLORS.gold);
  plainText(ctx, 'End your turn anyway?', 640, 326, 18, COLORS.ink, 'center', 'normal');
  roundRect(ctx, 420, 352, 210, 52, 12);
  ctx.fillStyle = '#e0a83a';
  ctx.fill();
  outlinedText(ctx, 'End turn (E)', 525, 378, 20, '#fff', 'center', 4);
  roundRect(ctx, 650, 352, 210, 52, 12);
  ctx.fillStyle = '#4a3d66';
  ctx.fill();
  outlinedText(ctx, 'Keep playing (Esc)', 755, 378, 18, '#fff', 'center', 4);
  hits.push({ x: 420, y: 352, w: 210, h: 52, action: 'end' });
  hits.push({ x: 650, y: 352, w: 210, h: 52, action: 'cancel' });
}
