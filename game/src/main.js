// main.js — boot and wiring: the render loop, mouse and keyboard input,
// panel switching, the stall-aware hint button, and the storm. All game
// rules live in puzzles.js; this file only presents their results.

import { ensureAudio, playSound } from './audio.js';
import { renderClockPanel } from './clock-dial.js';
import { hintIsReady, hintWaitMs, objectiveForState, takeHint } from './hints.js';
import { renderInventory } from './inventory.js';
import { renderKeypadPanel } from './keypad.js';
import { activateHotspot, hotspotAt } from './objects.js';
import { renderLogPagePanel, renderPaintingPanel, renderWinPanel } from './panels.js';
import { adjustClockTime, clearKeypadEntry, pressKeypadDigit, readLogPage, submitKeypadCode } from './puzzles.js';
import { drawRoom } from './room-art.js';
import { applyShotState } from './shots.js';
import {
  ITEMS,
  createInitialState,
  elapsedMs,
  formatElapsed,
  isItemFitted,
  markProgress,
} from './state.js';

const canvas = document.getElementById('room');
const ctx = canvas.getContext('2d');
const narration = document.getElementById('narration');
const objective = document.getElementById('objective');
const timerLabel = document.getElementById('timer');
const clicksLabel = document.getElementById('clicks');
const hintButton = document.getElementById('hint-button');
const restartButton = document.getElementById('restart-button');
const inventorySlots = document.getElementById('inventory-slots');
const panelOverlay = document.getElementById('panel-overlay');
const panelCard = document.getElementById('panel-card');

const shotName = new URLSearchParams(window.location.search).get('shot');
const shotMode = shotName !== null;
let state = createInitialState(shotMode ? 0 : performance.now());
if (shotMode) applyShotState(state, shotName);

// In shot mode the clock stands still so screenshots are deterministic.
function gameNow() {
  return shotMode ? 0 : performance.now();
}

const fx = {
  now: shotMode ? 12340 : performance.now(),
  hoverSpot: null,
  ripples: [],
  flash: 0,
  crankAngleDeg: 0,
};
let crankAnimStartedAt = null;
let nextLightningAt = performance.now() + 14000 + Math.random() * 16000;
let lastTimerText = '';
let lastHintText = '';

function closePanel() {
  state.panel = null;
  renderUi();
}

function restartGame() {
  state = createInitialState(performance.now());
  fx.ripples = [];
  playSound('soft');
  renderUi();
}

const panelHandlers = {
  onResult: (outcome, options) => presentResult(outcome, options),
  onClose: closePanel,
  onRestart: restartGame,
};

function renderPanel() {
  if (!state.panel) {
    panelOverlay.hidden = true;
    return;
  }
  panelOverlay.hidden = false;
  panelCard.style.maxWidth =
    state.panel === 'keypad' ? '500px' : state.panel === 'clock' ? '500px' : '560px';
  // The dawn panel steps aside so the lit window, ferry and open door
  // stay in frame behind it.
  panelOverlay.style.justifyContent = state.panel === 'win' ? 'flex-start' : 'center';
  panelOverlay.style.paddingLeft = state.panel === 'win' ? '30px' : '0';
  if (state.panel === 'keypad') renderKeypadPanel(panelCard, state, panelHandlers);
  else if (state.panel === 'clock') renderClockPanel(panelCard, state, panelHandlers);
  else if (state.panel === 'log') renderLogPagePanel(panelCard, state, panelHandlers);
  else if (state.panel === 'painting') renderPaintingPanel(panelCard, state, panelHandlers);
  else if (state.panel === 'win') renderWinPanel(panelCard, state, panelHandlers);
}

function renderUi(options = {}) {
  narration.textContent = state.message;
  objective.textContent = objectiveForState(state);
  clicksLabel.textContent = `${state.clicks} clicks`;
  renderInventory(inventorySlots, state, onInventoryItemClick);
  if (options.refreshPanel !== false) renderPanel();
  updateHud();
}

// Present one puzzle result: narration, sound, progress bookkeeping,
// the crank's spin and the keypad's shake all answer the click at once.
function presentResult(outcome, options = {}) {
  if (outcome.message) state.message = outcome.message;
  if (outcome.progress) markProgress(state, gameNow());
  if (outcome.sound) playSound(outcome.sound);
  if (outcome.sound === 'ratchet' || outcome.sound === 'chime') {
    crankAnimStartedAt = performance.now();
  }
  if (outcome.sound === 'buzz') {
    panelCard.classList.remove('shaking');
    void panelCard.offsetWidth;
    panelCard.classList.add('shaking');
  }
  renderUi(options);
}

function onInventoryItemClick(itemId) {
  ensureAudio();
  state.clicks += 1;
  if (itemId === 'logPage') {
    presentResult(readLogPage(state));
    return;
  }
  if (isItemFitted(state, itemId)) {
    state.message = `${ITEMS[itemId].name}: fitted in the room now, doing its work.`;
    playSound('soft');
    renderUi();
    return;
  }
  if (state.selectedItem === itemId) {
    state.selectedItem = null;
    state.message = `You put the ${ITEMS[itemId].name.toLowerCase()} back in your pocket.`;
  } else {
    state.selectedItem = itemId;
    state.message = `${ITEMS[itemId].name} in hand. ${ITEMS[itemId].blurb} Click where it belongs.`;
  }
  playSound('click');
  renderUi();
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const point = canvasPoint(event);
  fx.hoverSpot = state.panel ? null : hotspotAt(point.x, point.y);
  canvas.style.cursor = fx.hoverSpot ? 'pointer' : 'default';
});

canvas.addEventListener('mouseleave', () => {
  fx.hoverSpot = null;
});

canvas.addEventListener('click', (event) => {
  ensureAudio();
  if (state.panel) return;
  const point = canvasPoint(event);
  state.clicks += 1;
  fx.ripples.push({ x: point.x, y: point.y, startedAt: fx.now });
  const spot = hotspotAt(point.x, point.y);
  const outcome = spot
    ? activateHotspot(state, spot.id)
    : {
        ok: false,
        message: 'Stone, salt, and shadow. Nothing answers your hand there.',
        sound: 'soft',
        progress: false,
      };
  presentResult(outcome);
});

panelOverlay.addEventListener('click', (event) => {
  if (event.target === panelOverlay && state.panel !== 'win') closePanel();
});

hintButton.addEventListener('click', () => {
  ensureAudio();
  if (!hintIsReady(state, gameNow())) return;
  state.clicks += 1;
  state.message = `Hint: ${takeHint(state, gameNow())}`;
  playSound('soft');
  renderUi();
});

restartButton.addEventListener('click', () => {
  ensureAudio();
  restartGame();
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.panel && state.panel !== 'win') {
    closePanel();
    return;
  }
  if ((event.key === 'h' || event.key === 'H') && !state.panel) {
    if (hintIsReady(state, gameNow())) hintButton.click();
    return;
  }
  if (state.panel === 'keypad' && state.fuseInstalled) {
    if (/^[0-9]$/.test(event.key)) {
      state.clicks += 1;
      presentResult(pressKeypadDigit(state, event.key));
    } else if (event.key === 'Backspace') {
      presentResult(clearKeypadEntry(state));
    } else if (event.key === 'Enter') {
      state.clicks += 1;
      presentResult(submitKeypadCode(state, performance.now()));
    }
    return;
  }
  if (state.panel === 'clock') {
    const nudges = { ArrowLeft: -5, ArrowRight: 5, ArrowDown: -60, ArrowUp: 60 };
    if (event.key in nudges) {
      event.preventDefault();
      state.clicks += 1;
      presentResult(adjustClockTime(state, nudges[event.key]));
    }
  }
});

function updateHud() {
  const timerText = formatElapsed(elapsedMs(state, gameNow()));
  if (timerText !== lastTimerText) {
    lastTimerText = timerText;
    timerLabel.textContent = timerText;
  }
  let hintText;
  if (state.won) hintText = 'Hint';
  else if (hintIsReady(state, gameNow())) hintText = 'Hint';
  else hintText = `Hint in ${Math.ceil(hintWaitMs(state, gameNow()) / 1000)}s`;
  if (hintText !== lastHintText) {
    lastHintText = hintText;
    hintButton.textContent = hintText;
    hintButton.disabled = hintText !== 'Hint';
  }
}

function frame() {
  const now = performance.now();
  fx.now = shotMode ? 12340 : now;
  fx.ripples = fx.ripples.filter((ripple) => fx.now - ripple.startedAt < 560);

  // The crank spins once per turn, easing out like real iron.
  if (crankAnimStartedAt !== null) {
    const progress = Math.min(1, (now - crankAnimStartedAt) / 620);
    fx.crankAngleDeg = 360 * (1 - Math.pow(1 - progress, 3));
    if (progress >= 1) {
      crankAnimStartedAt = null;
      fx.crankAngleDeg = 0;
    }
  }

  // Lightning first, thunder a breath later — only in live play.
  if (!shotMode && !state.won && now >= nextLightningAt) {
    fx.flash = 1;
    nextLightningAt = now + 17000 + Math.random() * 22000;
    window.setTimeout(() => playSound('thunder'), 650);
  }
  fx.flash = Math.max(0, fx.flash - 0.045);

  drawRoom(ctx, state, fx);
  updateHud();
  requestAnimationFrame(frame);
}

renderUi();
requestAnimationFrame(frame);
