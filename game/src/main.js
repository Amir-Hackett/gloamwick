// Boot and the frame loop: read the address (seed, replayed inputs), build the game, then each
// frame take input, ease the hand, age the effects and draw the screen that is up.
//
// ?seed=N starts that run. &inputs=a,b,c replays action strings through the same controls a
// player uses (for screenshots and play-tests); &fxage=S then ages the effects S seconds and
// holds the frame still; &lift=I lifts hand card I; &deck=1 opens the deck view.
import { createGame } from './run-state.js';
import { freshRunSeed } from './seeded-random.js';
import { VIEW, COLORS, drawTooltip } from './draw-helpers.js';
import { createInput, regionAt } from './input.js';
import { createSound } from './sound.js';
import { createHandLayout } from './hand-layout.js';
import { createDamageNumbers } from './damage-numbers.js';
import { createPlayControls } from './play-controls.js';
import { drawCombatScene, drawHand, drawEndTurnPrompt, drawTopBar } from './render-combat.js';
import { drawMapScreen } from './render-map.js';
import { drawTitleScreen, drawRewardScreen, drawRestScreen, drawShopScreen, drawWhisperScreen, drawRunEndScreen, drawDeckGrid } from './render-screens.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const replay = params.get('inputs');
const stillFrame = params.has('fxage');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const holder = { game: createGame(Number.isInteger(seedParam) ? seedParam >>> 0 : freshRunSeed()) };
const sound = createSound(!stillFrame);
const layout = createHandLayout();
const fx = createDamageNumbers(sound);
const controls = createPlayControls(holder, layout, fx, sound);
const input = createInput(canvas, toLogical);

function fitCanvas() {
  const ratio = window.devicePixelRatio || 1;
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  canvas.width = Math.round(VIEW.width * scale * ratio);
  canvas.height = Math.round(VIEW.height * scale * ratio);
}

function toLogical(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return { x: ((clientX - rect.left) / rect.width) * VIEW.width, y: ((clientY - rect.top) / rect.height) * VIEW.height };
}

/** Draws the screen that is up; returns the clickable regions it laid out. */
function drawFrame(t) {
  const game = holder.game;
  const view = controls.view;
  const hits = [];
  ctx.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
  ctx.fillStyle = COLORS.night;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const shake = fx.screenOffset();
  ctx.translate(shake.x, shake.y);
  switch (game.screen) {
    case 'title': drawTitleScreen(ctx, t, hits, view.hoverAction); break;
    case 'map':
      drawTitleBackdropForMap(t);
      drawMapScreen(ctx, game, t, hits, view.hoverAction);
      break;
    case 'combat':
      drawCombatScene(ctx, game, view, t, fx, hits);
      drawHand(ctx, game, layout, view);
      fx.draw(ctx);
      if (game.confirmEnd) drawEndTurnPrompt(ctx, game, hits);
      break;
    case 'reward': drawRewardScreen(ctx, game, hits, view.hoverAction); break;
    case 'rest': drawRestScreen(ctx, game, t, hits, view.hoverAction); break;
    case 'shop': drawShopScreen(ctx, game, hits, view.hoverAction); break;
    case 'whisper': drawWhisperScreen(ctx, game, t, hits, view.hoverAction); break;
    default: drawRunEndScreen(ctx, game, t, hits, view.hoverAction); break;
  }
  if (view.showDeck) {
    ctx.fillStyle = 'rgba(8,6,12,0.8)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    drawDeckGrid(ctx, game.run.deck, { x: 40, y: 80, w: 1200, h: 600, cardW: 100 }, 'Your deck (D to close)', [], null, null);
  }
  return hits;
}

function drawTitleBackdropForMap() {
  const game = holder.game;
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#1c1430');
  g.addColorStop(1, '#0d0b14');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawTopBar(ctx, game);
}

function announce() {
  const game = holder.game;
  const text = game.screen === 'combat'
    ? `Turn ${game.combat.turn}. HP ${game.combat.player.hp}. Energy ${game.combat.energy.current}. ${game.combat.piles.hand.length} cards in hand.${game.confirmEnd ? ' End turn with energy left? E to confirm, Escape to keep playing.' : ''}`
    : `${game.screen}.`;
  if (status.textContent !== text) status.textContent = text;
}

function runReplay() {
  holder.game.screen = holder.game.screen === 'title' && replay ? 'title' : holder.game.screen;
  for (const action of replay.split(',').filter(Boolean)) {
    const game = holder.game;
    if (game.combat) layout.settle(game.combat.piles.hand);
    fx.clear();
    if (!controls.perform(action)) {
      document.body.dataset.error = `replay: action ${action} did nothing on ${game.screen}`;
      break;
    }
  }
  const game = holder.game;
  if (game.combat) layout.settle(game.combat.piles.hand);
  const lift = Number.parseInt(params.get('lift') ?? '', 10);
  if (game.combat && Number.isInteger(lift) && game.combat.piles.hand[lift]) controls.view.liftedUid = game.combat.piles.hand[lift].uid;
  const aim = Number.parseInt(params.get('aim') ?? '', 10);
  if (Number.isInteger(aim)) controls.view.aimSlot = aim;
  controls.view.showDeck = params.get('deck') === '1';
}

function runStill() {
  const age = Number(params.get('fxage')) || 0;
  for (let elapsed = 0; elapsed < age; elapsed += 1 / 60) {
    fx.update(1 / 60);
    if (holder.game.combat) layout.update(holder.game.combat.piles.hand, 1 / 60, controls.view.liftedUid, null);
  }
  const liftedUid = controls.view.liftedUid;
  // Paint once now, so a capture never meets an empty canvas, then again on the next frames.
  if (holder.game.combat && liftedUid !== null) layout.update(holder.game.combat.piles.hand, 1, liftedUid, null);
  drawFrame(1.3);
  announce();
  let painted = 0;
  function paint() {
    if (holder.game.combat && liftedUid !== null) layout.update(holder.game.combat.piles.hand, 1, liftedUid, null);
    drawFrame(1.3);
    announce();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runLoop() {
  let last = performance.now();
  let hits = [];
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const event of input.takeEvents()) {
      sound.unlock();
      if (event.type === 'key') controls.handleKey(event.key);
      else controls.handlePointer(event, hits);
    }
    controls.track(input.pointer, hits);
    const game = holder.game;
    if (game.combat && game.screen === 'combat') layout.update(game.combat.piles.hand, dt, controls.view.liftedUid, controls.view.drag);
    fx.update(dt);
    hits = drawFrame(now / 1000);
    const hovered = regionAt(hits, input.pointer.x, input.pointer.y);
    if (hovered && hovered.tip && !controls.view.drag) drawTooltip(ctx, hovered.tip, input.pointer.x, input.pointer.y);
    announce();
  }
  requestAnimationFrame(frame);
}

// A script error is written onto the page, so a replay that breaks says so instead of hanging.
window.addEventListener('error', (event) => {
  document.body.dataset.error = String(event.message);
});

fitCanvas();
// Resizing a canvas clears it: a held still frame is painted again at the new size.
window.addEventListener('resize', () => {
  fitCanvas();
  if (stillFrame) drawFrame(1.3);
});
if (replay !== null) runReplay();
if (stillFrame) runStill();
else runLoop();
