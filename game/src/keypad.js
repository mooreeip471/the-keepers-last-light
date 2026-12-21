// keypad.js — the steel door's keypad as a panel: a glowing four-digit
// display and big brass-rimmed keys. Clicking keys or typing digits on
// the keyboard both feed the same puzzle actions in puzzles.js.

import { clearKeypadEntry, pressKeypadDigit, submitKeypadCode } from './puzzles.js';

// Render the keypad into the panel card. handlers.onResult(result) is
// called after every key so main.js can narrate, play sounds and redraw;
// handlers.onClose() dismisses the panel.
export function renderKeypadPanel(card, state, handlers) {
  const powered = state.fuseInstalled;
  card.replaceChildren();

  const title = document.createElement('h2');
  title.textContent = 'Door Keypad';
  card.append(title);

  const sub = document.createElement('p');
  sub.className = 'panel-sub';
  sub.textContent = powered
    ? 'Four numbers between you and the dawn. The keeper trusted his to light.'
    : 'Dark glass. The keypad has no power — the fuse box beside the door gapes empty.';
  card.append(sub);

  const display = document.createElement('div');
  display.className = 'keypad-display' + (powered ? '' : ' dead');
  display.textContent = powered ? state.keypadEntry.padEnd(4, '–') : '––––';
  card.append(display);

  const grid = document.createElement('div');
  grid.className = 'keypad-grid';
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'Enter'];
  for (const key of keys) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = key === 'C' ? 'Clear' : key;
    if (key === 'C' || key === 'Enter') button.classList.add('keypad-action');
    if (key === 'Enter') button.classList.add('keypad-enter');
    button.disabled = !powered;
    button.addEventListener('click', () => {
      let outcome;
      if (key === 'C') outcome = clearKeypadEntry(state);
      else if (key === 'Enter') outcome = submitKeypadCode(state, performance.now());
      else outcome = pressKeypadDigit(state, key);
      handlers.onResult(outcome, { keepPanel: !state.won });
    });
    grid.append(button);
  }
  card.append(grid);

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'panel-close';
  close.textContent = 'Step back (Esc)';
  close.addEventListener('click', handlers.onClose);
  card.append(close);
}
