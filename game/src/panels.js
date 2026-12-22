// panels.js — the story panels: the torn logbook page that teaches the
// chain, the painting close-up that hides its clue in plain sight, and
// the dawn ending with the player's time and clicks.

import { drawPaintingScene } from './room-art.js';
import { elapsedMs, formatElapsed } from './state.js';

function panelShell(card, titleText, subText) {
  card.replaceChildren();
  const title = document.createElement('h2');
  title.textContent = titleText;
  card.append(title);
  if (subText) {
    const sub = document.createElement('p');
    sub.className = 'panel-sub';
    sub.textContent = subText;
    card.append(sub);
  }
}

function closeButton(card, label, onClose) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'panel-close';
  button.textContent = label;
  button.addEventListener('click', onClose);
  card.append(button);
  return button;
}

export function renderLogPagePanel(card, state, handlers) {
  panelShell(card, 'The Torn Logbook Page', 'In the old keeper\u2019s hand, like rope knots:');
  const text = document.createElement('p');
  text.className = 'story-text';
  text.innerHTML =
    '<span class="handwritten">\u201cStorm took the fuse again. Spare sleeps in the clock, ' +
    'where only the right hour wakes it — the hour I painted, the hour I ' +
    'always kept. Set the wall clock by my painting.\n\n' +
    'And if the door ever locks you in, keeper: my numbers are cut in the ' +
    'north wall, where no eye reads them plain. Fit the crank, hold the ' +
    'beam north, and turn the filter wheel to the colour I painted the ' +
    'beam. Salt-cut numbers only answer sea-glass light.\u201d</span>';
  card.append(text);
  closeButton(card, 'Fold it away (Esc)', handlers.onClose);
}

export function renderPaintingPanel(card, state, handlers) {
  panelShell(
    card,
    'The Keeper\u2019s Painting',
    'His own light at dusk, painted from memory: his clock in the corner ' +
      'at the hour he always kept, 4:35 — and his beam burning sea-glass green.',
  );
  const canvas = document.createElement('canvas');
  canvas.id = 'painting-canvas';
  canvas.width = 420;
  canvas.height = 300;
  card.append(canvas);
  drawPaintingScene(canvas.getContext('2d'), 0, 0, 420, 300);
  closeButton(card, 'Step back (Esc)', handlers.onClose);
}

export function renderWinPanel(card, state, handlers) {
  panelShell(
    card,
    'Dawn. The Light Is Lit.',
    'The beam sweeps the harbour mouth, the ferry answers with its horn, ' +
      'and the steel door stands open on wet stone and gulls. ' +
      'The keeper\u2019s last light was yours to light — and you did.',
  );
  const stats = document.createElement('div');
  stats.className = 'win-stats';
  const time = formatElapsed(elapsedMs(state, performance.now()));
  stats.innerHTML =
    `<div><span class="stat-value">${time}</span><span class="stat-label">in the lamp room</span></div>` +
    `<div><span class="stat-value">${state.clicks}</span><span class="stat-label">clicks</span></div>` +
    '<div><span class="stat-value">3</span><span class="stat-label">locks opened</span></div>';
  card.append(stats);
  const again = closeButton(card, 'Keep the light again', handlers.onRestart);
  again.classList.add('keypad-enter');
}
