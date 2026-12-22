// state.js — the whole game state in one plain object, plus the constants
// every other module agrees on. No DOM here: puzzles.js can be unit-tested
// in Node against this state alone.

// The painting's clock reads 4:35 — the time the old keeper set his watch by.
export const PAINTING_TIME_MINUTES = 4 * 60 + 35;
// The wall clock starts wrong, stopped at twenty past nine.
export const CLOCK_START_MINUTES = 9 * 60 + 20;
// The keeper's numbers, etched on the north wall and lit by the beam.
export const DOOR_CODE = '1907';
// The beam turns in eight steps; step 2 holds it on the north wall.
export const BEAM_STEP_COUNT = 8;
export const BEAM_NORTH_STEP = 2;
// The lamp's colour filter wheel. The etched numbers were cut with salt
// and only read under sea-glass light — the colour the keeper painted
// his beam, and wrote about in the logbook.
export const BEAM_FILTERS = [
  { id: 'amber', name: 'Amber', beam: '255,184,77', core: '#ffd98a' },
  { id: 'seaGlass', name: 'Sea-glass', beam: '55,224,200', core: '#c8fff4' },
  { id: 'crimson', name: 'Crimson', beam: '255,90,77', core: '#ffd2c8' },
];
export const READING_FILTER_ID = 'seaGlass';

export const ITEMS = {
  brassKey: {
    id: 'brassKey',
    name: 'Brass key',
    blurb: 'Heavy, warm from under the rug. Its bow is stamped with a wave.',
  },
  crankHandle: {
    id: 'crankHandle',
    name: 'Crank handle',
    blurb: 'A squared shaft, made to turn the lamp mechanism by hand.',
  },
  logPage: {
    id: 'logPage',
    name: 'Logbook page',
    blurb: 'A torn page in the old keeper\u2019s hand. Click to read it again.',
  },
  glassFuse: {
    id: 'glassFuse',
    name: 'Glass fuse',
    blurb: 'A fat glass fuse, its filament unbroken. It smells of ozone.',
  },
};

export const INVENTORY_SLOT_COUNT = 5;

export function createInitialState(now = 0) {
  return {
    // found things, in the order they were picked up
    inventory: [],
    selectedItem: null,
    // the three locks and the chain between them
    keyTaken: false,
    cabinetOpen: false,
    paintingSeen: false,
    clockMinutes: CLOCK_START_MINUTES,
    clockSolved: false,
    fuseInstalled: false,
    crankInstalled: false,
    beamStep: 0,
    filterIndex: 0,
    codeSeen: false,
    doorOpen: false,
    won: false,
    // panels and entry
    panel: null, // 'keypad' | 'clock' | 'log' | 'painting' | 'win' | null
    keypadEntry: '',
    // narration and scoring
    message:
      'The storm door slammed and the keypad died with the light. ' +
      'The dawn ferry needs this lamp burning — and you need that door open. Look around.',
    clicks: 0,
    startedAt: now,
    finishedAt: null,
    // hints only arrive once the room has stalled the player
    lastProgressAt: now,
    hintLevel: 0,
    hintCooldownUntil: 0,
  };
}

export function hasItem(state, itemId) {
  return state.inventory.includes(itemId);
}

export function addItem(state, itemId) {
  if (!hasItem(state, itemId)) state.inventory.push(itemId);
}

// An item is "fitted" once it lives in the room rather than in your hand;
// it stays in the inventory bar, dimmed, as a record of what you found.
export function isItemFitted(state, itemId) {
  if (itemId === 'glassFuse') return state.fuseInstalled;
  if (itemId === 'crankHandle') return state.crankInstalled;
  return false;
}

export function markProgress(state, now) {
  state.lastProgressAt = now;
  state.hintLevel = 0;
}

export function formatClockTime(totalMinutes) {
  const wrapped = ((totalMinutes % 720) + 720) % 720;
  const hour12 = Math.floor(wrapped / 60) % 12;
  const hour = hour12 === 0 ? 12 : hour12;
  const minute = wrapped % 60;
  return `${hour}:${String(minute).padStart(2, '0')}`;
}

export function formatElapsed(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function elapsedMs(state, now) {
  return (state.finishedAt ?? now) - state.startedAt;
}
