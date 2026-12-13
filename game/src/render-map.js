// Draws the Gloam Road: rooms as icons on roads, the road already walked in gold, the rooms you
// can enter next pulsing, and the Bell waiting at the far right. Also the thin strip of the same
// map that sits along the top of every fight, with the current room ringed.
import { ROOM_INFO, MAP_ROWS, MAP_LANES, reachableRooms } from './run-map.js';
import { COLORS, drawIcon, outlinedText, panel, plainText } from './draw-helpers.js';

function nodePosition(node, area) {
  const jitterX = ((node.id * 37) % 11) - 5;
  const jitterY = ((node.id * 53) % 13) - 6;
  const x = area.x + (node.row / (MAP_ROWS - 1)) * area.w;
  const lane = node.kind === 'boss' ? (MAP_LANES - 1) / 2 : node.lane;
  const y = area.y + (lane / (MAP_LANES - 1)) * area.h;
  return { x: x + (node.kind === 'boss' ? 0 : jitterX * area.jitter), y: y + (node.kind === 'boss' ? 0 : jitterY * area.jitter) };
}

function currentRoom(run) {
  return run.roomId === null ? null : run.map.nodes[run.roomId];
}

function walkedEdges(run) {
  const set = new Set();
  for (let i = 1; i < run.path.length; i += 1) set.add(`${run.path[i - 1]}>${run.path[i]}`);
  return set;
}

function drawRoads(ctx, run, area, width) {
  const walked = walkedEdges(run);
  for (const node of run.map.nodes) {
    const from = nodePosition(node, area);
    for (const id of node.next) {
      const to = nodePosition(run.map.nodes[id], area);
      const done = walked.has(`${node.id}>${id}`);
      const ahead = node.id === run.roomId;
      ctx.strokeStyle = done ? COLORS.gold : ahead ? 'rgba(255,240,200,0.75)' : 'rgba(170,150,200,0.28)';
      ctx.lineWidth = done ? width * 1.8 : width;
      ctx.setLineDash(done || ahead ? [] : [width * 2, width * 2]);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
}

/** The full map screen. Pushes a hit region for each room that can be entered. */
export function drawMapScreen(ctx, game, t, hits, hoverAction) {
  const run = game.run;
  const area = { x: 110, y: 222, w: 1060, h: 360, jitter: 2.4 };
  panel(ctx, 40, 104, 1200, 560, 'rgba(26,21,38,0.92)', '#4a3d66', 18);
  outlinedText(ctx, 'The Gloam Road', 640, 136, 34, COLORS.gold);
  plainText(ctx, 'Walk left to right. Choose your next room, then put out the Unlit Bell.', 640, 166, 16, COLORS.muted, 'center', 'normal');
  drawRoads(ctx, run, area, 3);
  const open = new Set(reachableRooms(run.map, run.roomId).map((node) => node.id));
  const walked = new Set(run.path);
  for (const node of run.map.nodes) {
    const pos = nodePosition(node, area);
    const info = ROOM_INFO[node.kind];
    const isOpen = open.has(node.id);
    const r = node.kind === 'boss' ? 40 : 23;
    const pulse = isOpen ? 1 + Math.sin(t * 5) * 0.08 : 1;
    const hovered = hoverAction === `go:${node.id}`;
    if (isOpen) {
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, (r + 9) * pulse, 0, Math.PI * 2);
      ctx.fillStyle = hovered ? 'rgba(255,230,150,0.55)' : 'rgba(255,230,150,0.25)';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r * pulse, 0, Math.PI * 2);
    ctx.fillStyle = walked.has(node.id) ? '#4a3d20' : '#1d1729';
    ctx.fill();
    ctx.lineWidth = node.id === run.roomId ? 5 : 3;
    ctx.strokeStyle = node.id === run.roomId ? COLORS.gold : isOpen ? '#fff' : walked.has(node.id) ? COLORS.gold : 'rgba(200,180,230,0.45)';
    ctx.stroke();
    ctx.globalAlpha = isOpen || walked.has(node.id) || node.kind === 'boss' ? 1 : node.row > (currentRoom(run)?.row ?? -1) ? 0.8 : 0.35;
    drawIcon(ctx, node.kind, pos.x, pos.y, r * 1.25, info.color);
    ctx.globalAlpha = 1;
    if (node.kind === 'boss') outlinedText(ctx, 'The Unlit Bell', pos.x, pos.y + 60, 16, info.color);
    if (isOpen) hits.push({ x: pos.x - r - 6, y: pos.y - r - 6, w: (r + 6) * 2, h: (r + 6) * 2, action: `go:${node.id}` });
  }
  if (run.roomId !== null) {
    const pos = nodePosition(run.map.nodes[run.roomId], area);
    outlinedText(ctx, 'YOU', pos.x, pos.y - 40, 14, COLORS.gold);
  }
  // Legend
  let lx = 210;
  for (const kind of ['fight', 'elite', 'rest', 'shop', 'whisper', 'boss']) {
    drawIcon(ctx, kind, lx, 632, 22, ROOM_INFO[kind].color);
    plainText(ctx, ROOM_INFO[kind].label, lx + 18, 632, 15, COLORS.muted, 'left');
    lx += 145;
  }
}

/** The thin map strip at the top of a fight, inside (x, y, w, h). */
export function drawMapStrip(ctx, run, x, y, w, h) {
  panel(ctx, x, y, w, h, 'rgba(13,11,20,0.85)', '#3a2f52', 10);
  const area = { x: x + 26, y: y + 12, w: w - 52, h: h - 24, jitter: 0.6 };
  drawRoads(ctx, run, area, 1.5);
  const walked = new Set(run.path);
  for (const node of run.map.nodes) {
    const pos = nodePosition(node, area);
    const current = node.id === run.roomId;
    const r = node.kind === 'boss' ? 10 : current ? 9 : 5.5;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    ctx.fillStyle = current ? COLORS.gold : walked.has(node.id) ? '#9c7d3a' : ROOM_INFO[node.kind].color;
    ctx.globalAlpha = current || walked.has(node.id) || node.kind === 'boss' ? 1 : 0.55;
    ctx.fill();
    ctx.globalAlpha = 1;
    if (current) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
    }
    if (node.kind === 'boss') drawIcon(ctx, 'boss', pos.x, pos.y, 14, '#1a1020');
  }
}
