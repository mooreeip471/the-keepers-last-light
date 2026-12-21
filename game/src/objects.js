// objects.js — everything in the room you can touch: hotspot rectangles
// over the painted room, the examine narration for each, and the dispatch
// from a click to the puzzle action it means. Coordinates are in the
// canvas space of 1280x560 that room-art.js paints.

import {
  examinePainting,
  liftRugCorner,
  openClockDial,
  openKeypad,
  tryCabinet,
  tryFuseBox,
  tryLampMechanism,
} from './puzzles.js';

// Ordered by priority: small, specific things first, broad scenery last,
// so the keypad wins over the door and the mechanism wins over the rug.
export const HOTSPOTS = [
  { id: 'keypad', label: 'Door keypad', x: 1000, y: 232, w: 66, h: 112 },
  { id: 'fuseBox', label: 'Fuse box', x: 994, y: 366, w: 78, h: 98 },
  { id: 'clock', label: 'Wall clock', x: 868, y: 78, w: 132, h: 132 },
  { id: 'painting', label: 'Painting', x: 244, y: 72, w: 176, h: 162 },
  { id: 'northWall', label: 'North wall', x: 444, y: 66, w: 158, h: 104 },
  { id: 'cabinet', label: 'Store cabinet', x: 34, y: 116, w: 186, h: 388 },
  { id: 'mechanism', label: 'Lamp mechanism', x: 536, y: 292, w: 258, h: 228 },
  { id: 'desk', label: 'Tide desk', x: 234, y: 346, w: 218, h: 158 },
  { id: 'door', label: 'Steel door', x: 1080, y: 92, w: 168, h: 420 },
  { id: 'rug', label: 'Rug', x: 420, y: 472, w: 442, h: 72 },
  { id: 'window', label: 'Round window', x: 548, y: 58, w: 234, h: 238 },
];

export function hotspotAt(x, y) {
  return (
    HOTSPOTS.find(
      (spot) => x >= spot.x && x <= spot.x + spot.w && y >= spot.y && y <= spot.y + spot.h,
    ) ?? null
  );
}

function examine(message, sound = 'soft') {
  return { ok: false, message, sound, progress: false };
}

const EXAMINE_TEXT = {
  desk:
    'The tide desk: charts weighted with a brass dividers, a cold mug, and ' +
    'tomorrow\u2019s ferry circled in red — 05:40, first light. It must see the lamp.',
  window:
    'Rain needling the glass, the sea standing up in the dark. Somewhere ' +
    'out there the dawn ferry is feeling for a light that is not burning.',
  door:
    'A steel storm door, dogged shut, its keypad dark beside it. ' +
    'Four numbers stand between you and the stairs.',
  doorPowered:
    'The steel door hums faintly now that power is back. ' +
    'Its keypad wants four numbers.',
  northWallDark:
    'The north wall: cold stone, salt bloom, and scratches too faint to ' +
    'read in this light. The logbook mentioned this wall.',
  northWallLit:
    'In the held beam the scratches resolve: 1 · 9 · 0 · 7, cut deep by a ' +
    'keeper who trusted light more than memory.',
};

export function activateHotspot(state, hotspotId) {
  switch (hotspotId) {
    case 'rug':
      return liftRugCorner(state);
    case 'cabinet':
      return tryCabinet(state);
    case 'painting':
      return examinePainting(state);
    case 'clock':
      return openClockDial(state);
    case 'fuseBox':
      return tryFuseBox(state);
    case 'mechanism':
      return tryLampMechanism(state);
    case 'keypad':
      return openKeypad(state);
    case 'northWall':
      return examine(state.codeSeen ? EXAMINE_TEXT.northWallLit : EXAMINE_TEXT.northWallDark);
    case 'door':
      if (state.doorOpen) {
        return examine('Dawn air, wet stone, gulls. The way down is yours.', 'soft');
      }
      return examine(state.fuseInstalled ? EXAMINE_TEXT.doorPowered : EXAMINE_TEXT.door, 'rattle');
    case 'desk':
      return examine(EXAMINE_TEXT.desk, 'paper');
    case 'window':
      return examine(EXAMINE_TEXT.window);
    default:
      return examine('Stone, salt, and shadow. Nothing answers your hand there.');
  }
}
