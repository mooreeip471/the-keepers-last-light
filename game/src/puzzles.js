// puzzles.js — the chained locks as pure state transitions. Every action
// returns a result { ok, message, sound, progress } for the UI to present;
// nothing here touches the DOM, so the full solution path is testable.
//
// The chain, in the order the room teaches it:
//   1. rug corner -> brass key -> store cabinet -> crank + torn logbook page
//   2. painting's clock (4:35) -> wall-clock dial -> hidden fuse
//   3. fuse powers lamp + keypad; crank aims the beam at the north wall
//      and the filter wheel turns it sea-glass, the colour in the
//      painting, so the keeper's numbers read; the keypad takes them
//      and the steel door opens onto dawn.

import {
  BEAM_FILTERS,
  BEAM_NORTH_STEP,
  BEAM_STEP_COUNT,
  DOOR_CODE,
  PAINTING_TIME_MINUTES,
  READING_FILTER_ID,
  addItem,
  formatClockTime,
  hasItem,
} from './state.js';

function result(ok, message, sound = 'click', progress = false) {
  return { ok, message, sound, progress };
}

export function beamIsNorth(state) {
  return state.beamStep === BEAM_NORTH_STEP;
}

export function beamFilter(state) {
  return BEAM_FILTERS[state.filterIndex % BEAM_FILTERS.length];
}

// The numbers read only when the beam both rests on the north wall and
// burns sea-glass green, the colour in the keeper's painting.
export function digitsAreReadable(state) {
  return state.fuseInstalled && beamIsNorth(state) && beamFilter(state).id === READING_FILTER_ID;
}

function revealCodeIfReadable(state) {
  if (!digitsAreReadable(state)) return null;
  const firstSight = !state.codeSeen;
  state.codeSeen = true;
  return result(
    true,
    'Sea-glass light on the north wall — and four faded numbers stand ' +
      'out of the stone: 1 · 9 · 0 · 7. The keeper\u2019s numbers.',
    'chime',
    firstSight,
  );
}

export function lampIsPowered(state) {
  return state.fuseInstalled;
}

// ---- lock one: the rug, the key, the cabinet ---------------------------

export function liftRugCorner(state) {
  if (!state.keyTaken) {
    state.keyTaken = true;
    addItem(state, 'brassKey');
    return result(
      true,
      'Under the folded rug corner: a brass key, hidden where a keeper would ' +
        'reach it in the dark. Taken.',
      'pickup',
      true,
    );
  }
  return result(
    false,
    'The rug corner lies flat now. Whatever it hid, you are carrying it.',
    'soft',
  );
}

export function tryCabinet(state) {
  if (state.cabinetOpen) {
    return result(
      false,
      'The store cabinet stands open: oil cans, wicks, and the smell of ' +
        'forty winters. Nothing else you need.',
      'soft',
    );
  }
  if (state.selectedItem === 'brassKey') {
    state.cabinetOpen = true;
    state.selectedItem = null;
    addItem(state, 'crankHandle');
    addItem(state, 'logPage');
    return result(
      true,
      'The brass key turns like it was oiled yesterday. Inside: a crank ' +
        'handle and a torn logbook page. Both taken — read the page.',
      'unlock',
      true,
    );
  }
  if (hasItem(state, 'brassKey')) {
    return result(
      false,
      'A padlock the size of your fist. Your brass key might fit — ' +
        'select it in the inventory, then try the cabinet.',
      'rattle',
    );
  }
  return result(
    false,
    'The store cabinet is padlocked shut. Keepers hide spare keys close ' +
      'to the floor, where hands find them without light.',
    'rattle',
  );
}

// ---- lock two: the painting, the wall clock, the fuse ------------------

export function examinePainting(state) {
  const firstLook = !state.paintingSeen;
  state.paintingSeen = true;
  state.panel = 'painting';
  return result(
    true,
    firstLook
      ? 'The old keeper painted his own light, clock and all. His painted ' +
        'clock reads 4:35 — and his painted beam burns sea-glass green.'
      : 'His clock still reads 4:35, and his beam still burns sea-glass ' +
        'green. The painting keeps both of his secrets in plain sight.',
    'soft',
    firstLook,
  );
}

export function readLogPage(state) {
  state.panel = 'log';
  return result(true, 'The torn page, in a hand like rope knots.', 'paper');
}

export function openClockDial(state) {
  state.panel = 'clock';
  if (state.clockSolved) {
    return result(
      false,
      'The wall clock ticks at 4:35 and its secret compartment hangs open, empty.',
      'tick',
    );
  }
  return result(
    false,
    state.paintingSeen
      ? 'The wall clock stopped at 9:20. The painting insists on another time.'
      : 'The wall clock stopped at 9:20. Its hands move if you turn them — but to what?',
    'tick',
  );
}

export function setClockTime(state, totalMinutes) {
  state.clockMinutes = ((totalMinutes % 720) + 720) % 720;
  if (!state.clockSolved && state.clockMinutes === PAINTING_TIME_MINUTES) {
    state.clockSolved = true;
    addItem(state, 'glassFuse');
    return result(
      true,
      'At 4:35 something inside the clock lets go with a wooden sigh. ' +
        'A hidden compartment swings open — a glass fuse. Taken.',
      'compartment',
      true,
    );
  }
  return result(false, `The hands settle at ${formatClockTime(state.clockMinutes)}.`, 'tick');
}

export function adjustClockTime(state, deltaMinutes) {
  return setClockTime(state, state.clockMinutes + deltaMinutes);
}

// ---- lock three: fuse, crank, beam, keypad -----------------------------

export function tryFuseBox(state) {
  if (state.fuseInstalled) {
    return result(
      false,
      'The fuse hums behind its glass. The lamp and the door keypad have power again.',
      'hum',
    );
  }
  if (state.selectedItem === 'glassFuse') {
    state.fuseInstalled = true;
    state.selectedItem = null;
    return result(
      true,
      'The fuse seats with a click and the room exhales: the lamp glows, ' +
        'the keypad wakes, and the beam begins to turn.',
      'power',
      true,
    );
  }
  if (hasItem(state, 'glassFuse')) {
    return result(
      false,
      'An empty fuse socket, blackened at the rim. Select the glass fuse, ' +
        'then fit it here.',
      'soft',
    );
  }
  return result(
    false,
    'The fuse box gapes empty — that is why the lamp and keypad are dead. ' +
      'A spare fuse must be hidden somewhere in this room.',
    'soft',
  );
}

export function tryLampMechanism(state) {
  if (!state.crankInstalled) {
    if (state.selectedItem === 'crankHandle') {
      state.crankInstalled = true;
      state.selectedItem = null;
      return result(
        true,
        'The crank handle slides onto the squared shaft. Now the beam ' +
          'answers to your hand. Click the mechanism to turn it.',
        'clunk',
        true,
      );
    }
    if (hasItem(state, 'crankHandle')) {
      return result(
        false,
        'The lamp mechanism has a squared shaft with nothing on it. ' +
          'Select the crank handle, then fit it here.',
        'soft',
      );
    }
    return result(
      false,
      'Gears, a lens like a beehive, and a squared shaft missing its crank. ' +
        'Without power or a handle, the beam goes nowhere.',
      'soft',
    );
  }
  return turnCrank(state);
}

export function turnCrank(state) {
  if (!state.crankInstalled) {
    return result(false, 'There is no crank to turn yet.', 'soft');
  }
  if (!lampIsPowered(state)) {
    return result(
      false,
      'The crank turns and the gears complain, but a dead lamp throws no ' +
        'beam. It needs power first.',
      'ratchet',
    );
  }
  state.beamStep = (state.beamStep + 1) % BEAM_STEP_COUNT;
  if (beamIsNorth(state)) {
    const revealed = revealCodeIfReadable(state);
    if (revealed) return revealed;
    return result(
      false,
      `The beam holds on the north wall, but under ${beamFilter(state).name.toLowerCase()} ` +
        'light the scratches stay ghosts. The logbook swore by another ' +
        'colour — the colour of the beam in his painting. Turn the filter wheel.',
      'ratchet',
    );
  }
  const beamPlaces = [
    'over the wall clock',
    'up into the rafters',
    'on the north wall',
    'over the painting',
    'across the tide desk',
    'down at the rug',
    'across the floorboards',
    'across the steel door',
  ];
  return result(
    false,
    `Ratchet, gear, lens: the beam swings ${beamPlaces[state.beamStep]}. ` +
      'The logbook said to stop it on the north wall.',
    'ratchet',
  );
}

// The filter wheel beside the lens: amber, sea-glass, crimson glass
// discs that tint the beam. Cycling it while the beam rests north is
// how the numbers are read; cycling it any other time is harmless.
export function cycleBeamFilter(state) {
  state.filterIndex = (state.filterIndex + 1) % BEAM_FILTERS.length;
  const filter = beamFilter(state);
  const revealed = revealCodeIfReadable(state);
  if (revealed) return revealed;
  if (!state.fuseInstalled) {
    return result(
      false,
      `The filter wheel clicks round to ${filter.name.toLowerCase()} glass. ` +
        'Pretty, and useless until the lamp has power.',
      'clunk',
    );
  }
  if (beamIsNorth(state)) {
    return result(
      false,
      `${filter.name} light washes the north wall and the scratches stay ` +
        'ghosts. Not this colour. The painting knows.',
      'clunk',
    );
  }
  return result(
    false,
    `The filter wheel clicks round and the beam burns ${filter.name.toLowerCase()}. ` +
      'The logbook: hold it north, in the colour he painted.',
    'clunk',
  );
}

export function openKeypad(state) {
  state.panel = 'keypad';
  if (!lampIsPowered(state)) {
    return result(
      false,
      'The door keypad is dark glass. No power, no numbers, no door.',
      'soft',
    );
  }
  return result(
    false,
    state.codeSeen
      ? 'The keypad glows amber. Four numbers, keeper. You have seen them lit.'
      : 'The keypad glows amber and waits for four numbers you do not know yet.',
    'beep',
  );
}

export function pressKeypadDigit(state, digit) {
  if (!lampIsPowered(state)) {
    return result(false, 'Dead glass. The keypad needs power before it needs numbers.', 'soft');
  }
  if (state.keypadEntry.length >= 4) {
    return result(false, 'Four numbers is all it takes. Clear it, or press Enter.', 'beep');
  }
  state.keypadEntry += String(digit);
  return result(false, '', 'beep');
}

export function clearKeypadEntry(state) {
  state.keypadEntry = '';
  return result(false, '', 'beep');
}

export function submitKeypadCode(state, now = 0) {
  if (!lampIsPowered(state)) {
    return result(false, 'Nothing happens. A dead keypad cannot be argued with.', 'soft');
  }
  if (state.keypadEntry.length < 4) {
    return result(false, 'The keypad wants four numbers before it will judge you.', 'buzz');
  }
  if (state.keypadEntry === DOOR_CODE) {
    state.doorOpen = true;
    state.won = true;
    state.finishedAt = now;
    state.panel = 'win';
    state.keypadEntry = '';
    return result(
      true,
      'Bolts draw back like a held breath released. Dawn, rain-washed ' +
        'stone, and the ferry sounding its horn below. You are out — and the light is lit.',
      'door',
      true,
    );
  }
  state.keypadEntry = '';
  return result(
    false,
    'A flat buzz. Wrong numbers — the door stays a wall. ' +
      'The truth is written somewhere in this room, in light.',
    'buzz',
  );
}

// How far along the chain the player is; hints and the objective line
// both read this, so they can never disagree with the locks.
export function progressStage(state) {
  if (state.won) return 9;
  if (state.codeSeen) return 8;
  if (state.crankInstalled && state.fuseInstalled && beamIsNorth(state)) return 7;
  if (state.crankInstalled && state.fuseInstalled) return 6;
  if (state.fuseInstalled || state.crankInstalled) return 5;
  if (state.clockSolved) return 4;
  if (state.cabinetOpen) return 3;
  if (state.keyTaken) return 2;
  return 1;
}
