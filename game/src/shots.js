// shots.js — deterministic states for the entry screenshots, reached with
// ?shot=cover | keypad | clock | dawn. Each one is a real moment of the
// game, set up exactly as play would leave it, so the screenshots are
// honest renders of the room at its most complete.

import { addItem } from './state.js';

function midGameState(state) {
  // The chain nearly done: key used, cabinet open, clock solved, fuse and
  // crank fitted, beam held on the north wall, numbers glowing.
  state.keyTaken = true;
  state.cabinetOpen = true;
  state.paintingSeen = true;
  state.clockMinutes = 4 * 60 + 35;
  state.clockSolved = true;
  state.fuseInstalled = true;
  state.crankInstalled = true;
  state.beamStep = 2;
  state.filterIndex = 1; // sea-glass: the reading colour
  state.codeSeen = true;
  for (const itemId of ['brassKey', 'crankHandle', 'logPage', 'glassFuse']) {
    addItem(state, itemId);
  }
  state.clicks = 48;
  state.lastProgressAt = -60000;
  state.startedAt = -6 * 60 * 1000 - 18000;
  return state;
}

export function applyShotState(state, shotName) {
  switch (shotName) {
    case 'cover': {
      midGameState(state);
      state.message =
        'Sea-glass light on the north wall — and four faded numbers stand ' +
        'out of the stone: 1 · 9 · 0 · 7. The keeper\u2019s numbers.';
      return true;
    }
    case 'keypad': {
      midGameState(state);
      state.panel = 'keypad';
      state.keypadEntry = '190';
      state.clicks = 54;
      state.message = 'The keypad glows amber. Four numbers, keeper. You have seen them lit.';
      return true;
    }
    case 'clock': {
      state.keyTaken = true;
      state.cabinetOpen = true;
      state.paintingSeen = true;
      state.clockMinutes = 4 * 60 + 20;
      for (const itemId of ['brassKey', 'crankHandle', 'logPage']) addItem(state, itemId);
      state.panel = 'clock';
      state.clicks = 27;
      state.lastProgressAt = -60000;
      state.startedAt = -3 * 60 * 1000 - 41000;
      state.message =
        'The wall clock stopped at 9:20. The painting insists on another time.';
      return true;
    }
    case 'dawn': {
      midGameState(state);
      state.doorOpen = true;
      state.won = true;
      state.panel = 'win';
      state.clicks = 63;
      state.startedAt = -7 * 60 * 1000 - 42000;
      state.finishedAt = 0;
      state.message =
        'Bolts draw back like a held breath released. Dawn, rain-washed ' +
        'stone, and the ferry sounding its horn below. You are out — and the light is lit.';
      return true;
    }
    default:
      return false;
  }
}
