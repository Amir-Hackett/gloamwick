// Shared canvas drawing: the palette, fonts, rounded panels, outlined text and the icon set
// (sword, shield, flame, wick, charge and the rest), all drawn with paths, no image files.

export const VIEW = { width: 1280, height: 720 };

export const COLORS = {
  night: '#0d0b14',
  dusk: '#1a1526',
  panel: '#241d33',
  panelEdge: '#4a3d66',
  ink: '#f6efe2',
  muted: '#a99fbc',
  gold: '#ffcf5a',
  hp: '#e2474b',
  block: '#6fb6ff',
  energy: '#ffb347',
  wick: '#ffd36b',
  good: '#6fe08f',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export function setFont(ctx, size, weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill = COLORS.panel, edge = COLORS.panelEdge, r = 12) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = edge;
  ctx.stroke();
}

/** Text with a dark outline so it reads on any background. */
export function outlinedText(ctx, text, x, y, size, color = COLORS.ink, align = 'center', outline = 4) {
  setFont(ctx, size);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = outline;
  ctx.strokeStyle = 'rgba(8,6,12,0.95)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function plainText(ctx, text, x, y, size, color = COLORS.ink, align = 'center', weight = 'bold') {
  setFont(ctx, size, weight);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/** Word-wraps `text` into lines no wider than `width` at the current font. */
export function wrapLines(ctx, text, width) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const tryLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(tryLine).width > width && line) {
      lines.push(line);
      line = word;
    } else line = tryLine;
  }
  if (line) lines.push(line);
  return lines;
}

/** A small dark box of explanation text beside the pointer, kept on screen. */
export function drawTooltip(ctx, text, px, py) {
  setFont(ctx, 15, 'normal');
  const lines = wrapLines(ctx, text, 260);
  const w = Math.max(...lines.map((line) => ctx.measureText(line).width)) + 20;
  const h = lines.length * 20 + 14;
  const x = Math.min(VIEW.width - w - 6, px + 16);
  const y = Math.min(VIEW.height - h - 6, py + 18);
  panel(ctx, x, y, w, h, 'rgba(13,11,20,0.96)', COLORS.gold, 8);
  lines.forEach((line, index) => plainText(ctx, line, x + 10, y + 17 + index * 20, 15, COLORS.ink, 'left', 'normal'));
}

export function bar(ctx, x, y, w, h, share, color, back = '#2b2238') {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = back;
  ctx.fill();
  if (share > 0) {
    roundRect(ctx, x, y, Math.max(h, w * Math.min(1, share)), h, h / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

/** Draws one named icon centred at (x, y), `s` pixels across. */
export function drawIcon(ctx, name, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 32, s / 32);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  switch (name) {
    case 'sword':
    case 'attack':
      ctx.moveTo(-11, 11); ctx.lineTo(9, -9); ctx.lineTo(12, -12); ctx.lineTo(13, -8); ctx.lineTo(-7, 13); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-13, 3); ctx.lineTo(-3, 13); ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-10, 10); ctx.lineTo(-14, 14); ctx.stroke();
      break;
    case 'sweep':
      ctx.arc(0, 6, 13, Math.PI * 1.1, Math.PI * 1.9); ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(11, -6); ctx.lineTo(14, 2); ctx.lineTo(6, 0); ctx.closePath(); ctx.fill();
      break;
    case 'shield':
    case 'block':
      ctx.moveTo(0, -14); ctx.lineTo(12, -9); ctx.lineTo(10, 5); ctx.quadraticCurveTo(6, 12, 0, 15); ctx.quadraticCurveTo(-6, 12, -10, 5); ctx.lineTo(-12, -9); ctx.closePath(); ctx.fill();
      break;
    case 'flame':
    case 'flare':
      ctx.moveTo(0, -15); ctx.bezierCurveTo(10, -4, 12, 4, 9, 9); ctx.quadraticCurveTo(0, 17, -9, 9); ctx.bezierCurveTo(-12, 3, -6, -2, -3, -8); ctx.quadraticCurveTo(-1, -2, 2, -1); ctx.closePath(); ctx.fill();
      if (name === 'flare') { ctx.beginPath(); ctx.moveTo(-14, -12); ctx.lineTo(-9, -7); ctx.moveTo(14, -12); ctx.lineTo(9, -7); ctx.stroke(); }
      break;
    case 'wick':
      ctx.fillRect(-6, -2, 12, 16);
      ctx.beginPath(); ctx.moveTo(0, -15); ctx.quadraticCurveTo(6, -8, 0, -4); ctx.quadraticCurveTo(-6, -8, 0, -15); ctx.fill();
      break;
    case 'draw':
      ctx.strokeRect(-11, -9, 14, 19); ctx.fillRect(-3, -13, 14, 19);
      break;
    case 'energy':
      ctx.moveTo(3, -15); ctx.lineTo(-9, 2); ctx.lineTo(-1, 2); ctx.lineTo(-4, 15); ctx.lineTo(9, -3); ctx.lineTo(1, -3); ctx.closePath(); ctx.fill();
      break;
    case 'charge':
      ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(3, -10); ctx.lineTo(-6, 2); ctx.lineTo(0, 2); ctx.lineTo(-3, 11); ctx.lineTo(7, -2); ctx.lineTo(1, -2); ctx.closePath(); ctx.fill();
      break;
    case 'buff':
      ctx.moveTo(0, -14); ctx.lineTo(11, 0); ctx.lineTo(4, 0); ctx.lineTo(4, 13); ctx.lineTo(-4, 13); ctx.lineTo(-4, 0); ctx.lineTo(-11, 0); ctx.closePath(); ctx.fill();
      break;
    case 'hush':
      ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, 8); ctx.lineTo(8, -8); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
      break;
    case 'crack':
      ctx.moveTo(-2, -15); ctx.lineTo(4, -5); ctx.lineTo(-4, 1); ctx.lineTo(3, 8); ctx.lineTo(-1, 15); ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-12, -6); ctx.lineTo(-6, -3); ctx.moveTo(12, 4); ctx.lineTo(6, 2); ctx.lineWidth = 3; ctx.stroke();
      break;
    case 'dazed':
      for (let i = 0; i < 3; i += 1) { const a = (i / 3) * Math.PI * 2; ctx.moveTo(Math.cos(a) * 9 + 4, Math.sin(a) * 6); ctx.arc(Math.cos(a) * 9, Math.sin(a) * 6, 4, 0, Math.PI * 2); }
      ctx.fill();
      break;
    case 'rite':
      for (let i = 0; i < 6; i += 1) { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; const r = i % 2 ? 6 : 14; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fill();
      break;
    case 'heart':
      ctx.moveTo(0, 13); ctx.bezierCurveTo(-16, 1, -10, -14, 0, -5); ctx.bezierCurveTo(10, -14, 16, 1, 0, 13); ctx.fill();
      break;
    case 'coin':
      ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
      break;
    case 'rest':
      ctx.moveTo(-12, 12); ctx.lineTo(12, 12); ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, 10); ctx.lineTo(8, 2); ctx.moveTo(8, 10); ctx.lineTo(-8, 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.bezierCurveTo(8, -6, 6, 2, 0, 3); ctx.bezierCurveTo(-6, 2, -8, -6, 0, -14); ctx.fill();
      break;
    case 'shop':
      ctx.moveTo(-10, -4); ctx.lineTo(10, -4); ctx.lineTo(12, 13); ctx.lineTo(-12, 13); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -6, 6, Math.PI, 0); ctx.stroke();
      break;
    case 'whisper':
      ctx.font = 'bold 28px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, 2);
      break;
    case 'elite':
      ctx.moveTo(-13, 10); ctx.lineTo(-13, -8); ctx.lineTo(-6, 0); ctx.lineTo(0, -13); ctx.lineTo(6, 0); ctx.lineTo(13, -8); ctx.lineTo(13, 10); ctx.closePath(); ctx.fill();
      break;
    case 'boss':
      ctx.moveTo(-12, 10); ctx.quadraticCurveTo(-12, -14, 0, -14); ctx.quadraticCurveTo(12, -14, 12, 10); ctx.lineTo(15, 13); ctx.lineTo(-15, 13); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.arc(0, 13, 4, 0, Math.PI * 2); ctx.fill();
      break;
    case 'fight':
      ctx.moveTo(-12, 12); ctx.lineTo(10, -10); ctx.moveTo(12, 12); ctx.lineTo(-10, -10); ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-14, 6); ctx.lineTo(-6, 14); ctx.moveTo(14, 6); ctx.lineTo(6, 14); ctx.stroke();
      break;
    default:
      ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
