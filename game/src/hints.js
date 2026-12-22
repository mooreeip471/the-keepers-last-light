// hints.js — the objective line and the staged hints. A hint is offered
// only after the player has been stalled a while, and each stage of the
// chain has three hints of growing directness, so help never arrives
// before the room has had its chance to speak.

import { progressStage } from './puzzles.js';

export const STALL_BEFORE_HINT_MS = 20000;
export const HINT_COOLDOWN_MS = 15000;

const OBJECTIVES = {
  1: 'Objective: find a way out of the lamp room.',
  2: 'Objective: the brass key must open something.',
  3: 'Objective: read the logbook page; the room keeps its own instructions.',
  4: 'Objective: power the lamp and the door keypad.',
  5: 'Objective: fit what is missing — fuse for power, crank for aim.',
  6: 'Objective: crank the beam to the north wall, in the colour he painted.',
  7: 'Objective: the beam is north — now give it the right colour.',
  8: 'Objective: enter the keeper\u2019s numbers on the door keypad.',
  9: 'The light is lit. The ferry is safe. You are free.',
};

const HINTS_BY_STAGE = {
  1: [
    'Keepers hide things where hands find them in the dark — low, and close to the floor.',
    'One corner of the rug does not lie like the others. Look at its edge.',
    'Click the folded corner of the rug, at its right-hand end.',
  ],
  2: [
    'A key wants a lock. The room has one padlock worth the name.',
    'Select the brass key in your inventory first — then use it on the cabinet.',
    'Click the brass key to select it, then click the store cabinet on the left.',
  ],
  3: [
    'The torn page is not decoration. Neither is the painting.',
    'The page says the clock must show the painting\u2019s time. Study the painting\u2019s clock.',
    'The painting reads 4:35. Click the wall clock and set its hands to 4:35.',
  ],
  4: [
    'You are carrying power in glass form. The dead box by the door wants it.',
    'Select the glass fuse, then fit it into the fuse box beside the door.',
    'Click the glass fuse to select it, then click the fuse box under the keypad.',
  ],
  5: [
    'Power without aim is just glare; aim without power is just gears. Fit both.',
    'The crank belongs on the lamp mechanism\u2019s squared shaft; the fuse belongs by the door.',
    'Select whichever you have not fitted — crank or fuse — and click its home.',
  ],
  6: [
    'The logbook: stop the beam where the old keeper wrote. North — and in his colour.',
    'Click the lamp mechanism to crank the beam round. The filter wheel beside the lens tints it.',
    'Crank until the beam holds on the north wall, left of the window, then mind its colour.',
  ],
  7: [
    'The beam is in the right place and the wrong colour. The painting shows the right one.',
    'His painted beam burns sea-glass green. The filter wheel beside the lens turns the glass.',
    'Click the filter wheel until the beam burns sea-glass green. The numbers will stand out.',
  ],
  8: [
    'Four numbers, lit on the north wall. The keypad by the door is listening.',
    'Click the keypad and type the numbers exactly as the beam showed them.',
    'The numbers are 1 · 9 · 0 · 7. Enter them on the keypad and press Enter.',
  ],
  9: ['Dawn is doing the rest.'],
};

export function objectiveForState(state) {
  return OBJECTIVES[progressStage(state)];
}

// Milliseconds until a hint may be asked for; 0 means one is ready now.
export function hintWaitMs(state, now) {
  if (state.won) return Infinity;
  const stallWait = state.lastProgressAt + STALL_BEFORE_HINT_MS - now;
  const cooldownWait = state.hintCooldownUntil - now;
  return Math.max(0, stallWait, cooldownWait);
}

export function hintIsReady(state, now) {
  return hintWaitMs(state, now) === 0;
}

// Ask for the next hint for the current stage. The caller checks
// hintIsReady first; this only chooses the words and starts the cooldown.
export function takeHint(state, now) {
  const stage = progressStage(state);
  const hints = HINTS_BY_STAGE[stage];
  const hint = hints[Math.min(state.hintLevel, hints.length - 1)];
  state.hintLevel += 1;
  state.hintCooldownUntil = now + HINT_COOLDOWN_MS;
  return hint;
}
