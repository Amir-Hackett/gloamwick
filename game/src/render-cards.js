// Draws one card face: its kind's colour frame, the cost orb, the name, a big headline number
// with its icon (readable even when the card is small), and the rules text with its keywords lit.
import { CARD_KINDS } from './card-library.js';
import { COLORS, drawIcon, outlinedText, roundRect, setFont, wrapLines } from './draw-helpers.js';

export const CARD_W = 150;
export const CARD_H = 210;

const KEYWORD_COLORS = { Wick: '#ffd36b', Scorch: '#ff8a3d', Hush: '#8fb3ff', Crack: '#e7d27a', Flare: '#ffe9a8', Break: '#ff6b6b', Block: '#6fb6ff', ALL: '#ffffff' };
const RARITY_GEM = { starter: '#8d84a0', common: '#c9c2d6', uncommon: '#5fd0ff', rare: '#ffcf5a' };

function drawRulesText(ctx, text, width, top) {
  setFont(ctx, 13);
  const lines = wrapLines(ctx, text, width).slice(0, 4);
  ctx.textBaseline = 'middle';
  lines.forEach((line, index) => {
    const y = top + index * 16;
    let x = -ctx.measureText(line).width / 2;
    ctx.textAlign = 'left';
    for (const word of line.split(/(\s+)/)) {
      const bare = word.replace(/[^A-Za-z]/g, '');
      ctx.fillStyle = KEYWORD_COLORS[bare] || '#efe6d8';
      ctx.fillText(word, x, y);
      x += ctx.measureText(word).width;
    }
  });
}

/**
 * Draws `stats` (from cardStats) with its top-left at (x, y), `w` wide. opts: playable (lit cost),
 * lifted (glow), dim (greyed), keyLabel (the 1-9 hotkey shown in a tab).
 */
export function drawCard(ctx, stats, x, y, w, opts = {}) {
  const scale = w / CARD_W;
  const kind = CARD_KINDS[stats.kind];
  ctx.save();
  ctx.translate(x, y);
  if (opts.angle) {
    ctx.translate(w / 2, CARD_H * scale);
    ctx.rotate(opts.angle);
    ctx.translate(-w / 2, -CARD_H * scale);
  }
  ctx.scale(scale, scale);
  if (opts.lifted) {
    ctx.shadowColor = opts.playable === false ? 'rgba(255,80,80,0.8)' : 'rgba(255,214,120,0.95)';
    ctx.shadowBlur = 26;
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
  }
  roundRect(ctx, 0, 0, CARD_W, CARD_H, 14);
  ctx.fillStyle = kind.color;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  // Body
  roundRect(ctx, 7, 30, CARD_W - 14, CARD_H - 37, 9);
  const body = ctx.createLinearGradient(0, 30, 0, CARD_H);
  body.addColorStop(0, '#2c2340');
  body.addColorStop(1, '#17121f');
  ctx.fillStyle = body;
  ctx.fill();
  // Name banner
  outlinedText(ctx, stats.name, CARD_W / 2 + 10, 16, stats.name.length > 13 ? 13 : 15, stats.name.endsWith('+') ? '#a8ffb8' : COLORS.ink, 'center', 3);
  // Headline: big icon and number
  ctx.save();
  ctx.globalAlpha = 0.18;
  drawIcon(ctx, stats.headline.icon, CARD_W / 2, 86, 92, kind.color);
  ctx.restore();
  drawIcon(ctx, stats.headline.icon, stats.headline.value ? 40 : CARD_W / 2, 82, stats.headline.value ? 34 : 46, kind.color);
  if (stats.headline.value) outlinedText(ctx, stats.headline.value, 92, 84, stats.headline.value.length > 3 ? 34 : 46, COLORS.ink, 'center', 6);
  // Rules text
  ctx.save();
  ctx.translate(CARD_W / 2, 0);
  drawRulesText(ctx, stats.text, CARD_W - 22, 134);
  ctx.restore();
  // Kind label and rarity gem
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(7, CARD_H - 22, CARD_W - 14, 15);
  setFont(ctx, 11);
  ctx.textAlign = 'center';
  ctx.fillStyle = kind.color;
  ctx.fillText(kind.label.toUpperCase(), CARD_W / 2, CARD_H - 14);
  ctx.beginPath();
  ctx.arc(CARD_W - 18, CARD_H - 14, 4, 0, Math.PI * 2);
  ctx.fillStyle = RARITY_GEM[stats.rarity];
  ctx.fill();
  // Cost orb
  ctx.beginPath();
  ctx.arc(17, 17, 19, 0, Math.PI * 2);
  ctx.fillStyle = opts.playable === false ? '#4a4256' : COLORS.energy;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#1a1220';
  ctx.stroke();
  outlinedText(ctx, String(stats.cost), 17, 18, 24, opts.playable === false ? '#bbb' : '#fff', 'center', 4);
  if (opts.keyLabel) {
    roundRect(ctx, CARD_W / 2 - 13, CARD_H - 4, 26, 20, 6);
    ctx.fillStyle = '#0d0b14';
    ctx.fill();
    outlinedText(ctx, opts.keyLabel, CARD_W / 2, CARD_H + 6, 13, COLORS.muted, 'center', 2);
  }
  if (opts.dim) {
    roundRect(ctx, 0, 0, CARD_W, CARD_H, 14);
    ctx.fillStyle = 'rgba(10,8,16,0.55)';
    ctx.fill();
  }
  ctx.restore();
}

/** A small face-down card back with a count, for the draw and discard piles. */
export function drawPile(ctx, x, y, label, count, color) {
  for (let layer = 2; layer >= 0; layer -= 1) {
    roundRect(ctx, x + layer * 4, y - layer * 4, 70, 96, 9);
    ctx.fillStyle = layer === 0 ? color : '#2a2236';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#0d0b14';
    ctx.stroke();
  }
  drawIcon(ctx, 'flame', x + 35, y + 36, 30, 'rgba(255,255,255,0.35)');
  ctx.beginPath();
  ctx.arc(x + 35, y + 72, 20, 0, Math.PI * 2);
  ctx.fillStyle = '#0d0b14';
  ctx.fill();
  outlinedText(ctx, String(count), x + 35, y + 73, 24, COLORS.ink, 'center', 3);
  outlinedText(ctx, label, x + 35, y + 112, 15, COLORS.muted, 'center', 3);
}
