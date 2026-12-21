// clock-dial.js — the wall clock as a panel you can turn: drag the hands
// around the dial, nudge them with buttons, or use the arrow keys. The
// hands snap to five minutes, the way the old keeper set his watch.

import { adjustClockTime, setClockTime } from './puzzles.js';
import { drawClockFace } from './room-art.js';
import { formatClockTime } from './state.js';

const DIAL_SIZE = 264;
const SNAP_MINUTES = 5;

function snapToFiveMinutes(totalMinutes) {
  return Math.round(totalMinutes / SNAP_MINUTES) * SNAP_MINUTES;
}

// Render the clock dial into the panel card. handlers.onResult(result)
// narrates each turn; handlers.onClose() dismisses the panel.
export function renderClockPanel(card, state, handlers) {
  card.replaceChildren();

  const title = document.createElement('h2');
  title.textContent = 'The Wall Clock';
  card.append(title);

  const sub = document.createElement('p');
  sub.className = 'panel-sub';
  sub.textContent = state.clockSolved
    ? 'It ticks contentedly at 4:35, its secret compartment open and empty.'
    : state.paintingSeen
      ? 'It stopped at 9:20 years ago. The painting\u2019s clock reads 4:35 — set these hands to match.'
      : 'It stopped at 9:20 years ago. The hands turn if you drag them, but the room has not told you to what.';
  card.append(sub);

  const canvas = document.createElement('canvas');
  canvas.id = 'clock-dial-canvas';
  canvas.width = DIAL_SIZE;
  canvas.height = DIAL_SIZE;
  card.append(canvas);
  const ctx = canvas.getContext('2d');
  const readout = document.createElement('p');
  readout.className = 'clock-readout';
  card.append(readout);

  // The dial redraws itself in place: rebuilding the panel mid-drag
  // would lose the pointer, so main.js is told not to refresh it.
  const refreshDial = () => {
    ctx.clearRect(0, 0, DIAL_SIZE, DIAL_SIZE);
    drawClockFace(ctx, DIAL_SIZE / 2, DIAL_SIZE / 2, DIAL_SIZE / 2 - 10, state.clockMinutes, null);
    readout.textContent = formatClockTime(state.clockMinutes);
  };
  refreshDial();
  const turnClock = (outcome) => {
    refreshDial();
    handlers.onResult(outcome, { keepPanel: true, refreshPanel: false });
  };

  const buttons = document.createElement('div');
  buttons.className = 'clock-buttons';
  const nudges = [
    ['−1 hour', -60],
    ['−5 min', -5],
    ['+5 min', 5],
    ['+1 hour', 60],
  ];
  for (const [label, delta] of nudges) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => {
      turnClock(adjustClockTime(state, delta));
    });
    buttons.append(button);
  }
  card.append(buttons);

  // Dragging sets the minute hand; the hour follows, as clockwork insists.
  let dragging = false;
  const minutesFromPointer = (event) => {
    const rect = canvas.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const angle = Math.atan2(dy, dx) + Math.PI / 2;
    const minuteOfHour = ((angle / (Math.PI * 2)) * 60 + 60) % 60;
    const hourBase = Math.floor(state.clockMinutes / 60) * 60;
    return snapToFiveMinutes(hourBase + minuteOfHour);
  };
  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    canvas.setPointerCapture(event.pointerId);
    turnClock(setClockTime(state, minutesFromPointer(event)));
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const target = minutesFromPointer(event);
    if (target !== state.clockMinutes) {
      turnClock(setClockTime(state, target));
    }
  });
  canvas.addEventListener('pointerup', () => {
    dragging = false;
  });

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'panel-close';
  close.textContent = 'Step back (Esc)';
  close.addEventListener('click', handlers.onClose);
  card.append(close);
}
