// room-art.js — the lamp room painted on one canvas frame: curved stone
// walls, a round storm window, the Fresnel lamp in the middle, and every
// lock the player must open, all readable at a glance. Everything is
// drawn with canvas paths and gradients; there are no image files.

import { DOOR_CODE, PAINTING_TIME_MINUTES } from './state.js';
import { beamFilter, beamIsNorth, digitsAreReadable } from './puzzles.js';

export const ROOM_WIDTH = 1280;
export const ROOM_HEIGHT = 560;

const LAMP_X = 665;
const LAMP_Y = 332;
const WINDOW_X = 665;
const WINDOW_Y = 182;
const WINDOW_R = 118;

const PALETTE = {
  stoneDark: '#10262e',
  stone: '#1a3942',
  stoneLight: '#26505c',
  brass: '#c9973f',
  brassBright: '#f0c46a',
  amber: '#ffb84d',
  parchment: '#e8dcc0',
  woodDark: '#3a2a1c',
  wood: '#5a4128',
  steel: '#2c454e',
  steelDark: '#1b2f37',
};

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function plaqueLabel(ctx, cx, y, text) {
  ctx.save();
  ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
  const w = ctx.measureText(text).width + 26;
  ctx.fillStyle = 'rgba(6,18,22,0.82)';
  roundedRect(ctx, cx - w / 2, y - 12, w, 24, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,151,63,0.65)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = PALETTE.brassBright;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + 0.5);
  ctx.restore();
}

// Deterministic pseudo-random from an integer seed, so rain and stone
// speckle look the same in every screenshot of the same moment.
function seeded(seed) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function drawStoneWall(ctx, dawn) {
  const wall = ctx.createLinearGradient(0, 0, 0, ROOM_HEIGHT);
  if (dawn) {
    wall.addColorStop(0, '#406a72');
    wall.addColorStop(0.6, '#315a62');
    wall.addColorStop(1, '#24444c');
  } else {
    wall.addColorStop(0, '#2a5563');
    wall.addColorStop(0.55, '#214854');
    wall.addColorStop(1, '#17323c');
  }
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, ROOM_WIDTH, ROOM_HEIGHT);

  // Brick courses that bow with the tower's curve.
  ctx.strokeStyle = 'rgba(4,14,18,0.5)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 12; row += 1) {
    const y = 26 + row * 40;
    ctx.beginPath();
    ctx.moveTo(0, y + 14);
    ctx.quadraticCurveTo(ROOM_WIDTH / 2, y - 16, ROOM_WIDTH, y + 14);
    ctx.stroke();
    const offset = row % 2 === 0 ? 0 : 55;
    for (let x = offset; x < ROOM_WIDTH; x += 110) {
      const bow = Math.sin((x / ROOM_WIDTH) * Math.PI) * -12;
      ctx.beginPath();
      ctx.moveTo(x, y + bow);
      ctx.lineTo(x, y + 38 + bow);
      ctx.stroke();
    }
  }
  // Salt speckle and damp stains.
  for (let i = 0; i < 260; i += 1) {
    const x = seeded(i) * ROOM_WIDTH;
    const y = seeded(i + 500) * 470;
    ctx.fillStyle = `rgba(210,230,220,${0.03 + seeded(i + 900) * 0.05})`;
    ctx.fillRect(x, y, 3, 2);
  }
  for (let i = 0; i < 7; i += 1) {
    const x = 90 + seeded(i + 40) * 1100;
    const stain = ctx.createLinearGradient(0, 0, 0, 300);
    stain.addColorStop(0, 'rgba(5,20,22,0.35)');
    stain.addColorStop(1, 'rgba(5,20,22,0)');
    ctx.fillStyle = stain;
    ctx.fillRect(x, 0, 26 + seeded(i) * 40, 300);
  }
  // The cylinder's edges fall away into dark.
  const leftShade = ctx.createLinearGradient(0, 0, 190, 0);
  leftShade.addColorStop(0, 'rgba(2,10,13,0.5)');
  leftShade.addColorStop(1, 'rgba(2,10,13,0)');
  ctx.fillStyle = leftShade;
  ctx.fillRect(0, 0, 190, ROOM_HEIGHT);
  const rightShade = ctx.createLinearGradient(ROOM_WIDTH, 0, ROOM_WIDTH - 190, 0);
  rightShade.addColorStop(0, 'rgba(2,10,13,0.5)');
  rightShade.addColorStop(1, 'rgba(2,10,13,0)');
  ctx.fillStyle = rightShade;
  ctx.fillRect(ROOM_WIDTH - 190, 0, 190, ROOM_HEIGHT);
  // Ceiling band.
  ctx.fillStyle = 'rgba(4,14,18,0.55)';
  ctx.fillRect(0, 0, ROOM_WIDTH, 22);
}

// The brass name-plate over the window: the room's identity, readable
// in a thumbnail, screwed to the stone like every keeper before you.
function drawTitlePlaque(ctx) {
  ctx.save();
  const w = 470;
  const x = ROOM_WIDTH / 2 - w / 2;
  const y = 8;
  const brassPlate = ctx.createLinearGradient(0, y, 0, y + 42);
  brassPlate.addColorStop(0, '#8a6a34');
  brassPlate.addColorStop(0.45, '#c9973f');
  brassPlate.addColorStop(0.55, '#a87f3d');
  brassPlate.addColorStop(1, '#6e4f22');
  ctx.fillStyle = brassPlate;
  roundedRect(ctx, x, y, w, 42, 8);
  ctx.fill();
  ctx.strokeStyle = '#3a2a10';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#2c2114';
  for (const screwX of [x + 16, x + w - 16]) {
    ctx.beginPath();
    ctx.arc(screwX, y + 21, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,184,0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(screwX - 3.4, y + 21);
    ctx.lineTo(screwX + 3.4, y + 21);
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 25px Georgia, serif';
  ctx.fillStyle = 'rgba(255,240,205,0.55)';
  ctx.fillText('THE KEEPER\u2019S LAST LIGHT', ROOM_WIDTH / 2, y + 22.5);
  ctx.fillStyle = '#241806';
  ctx.fillText('THE KEEPER\u2019S LAST LIGHT', ROOM_WIDTH / 2, y + 21);
  ctx.restore();
}

function drawFloorAndRug(ctx, state) {
  const floor = ctx.createLinearGradient(0, 462, 0, ROOM_HEIGHT);
  floor.addColorStop(0, '#4a3520');
  floor.addColorStop(1, '#241708');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 462, ROOM_WIDTH, ROOM_HEIGHT - 462);
  ctx.strokeStyle = 'rgba(10,5,2,0.65)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 14; i += 1) {
    const topX = 120 + i * 78;
    const bottomX = -80 + i * 104;
    ctx.beginPath();
    ctx.moveTo(topX, 462);
    ctx.lineTo(bottomX, ROOM_HEIGHT);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 462);
  ctx.lineTo(ROOM_WIDTH, 462);
  ctx.strokeStyle = 'rgba(240,196,106,0.25)';
  ctx.stroke();

  // The rug, with its telling folded corner at the right-hand end.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(448, 486);
  ctx.lineTo(838, 486);
  ctx.lineTo(878, 546);
  ctx.lineTo(414, 546);
  ctx.closePath();
  ctx.fillStyle = '#6e2f2c';
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 4;
  ctx.strokeRect(452, 492, 392, 48);
  ctx.strokeStyle = 'rgba(38,80,92,0.9)';
  ctx.lineWidth = 9;
  ctx.strokeRect(470, 500, 356, 34);
  ctx.fillStyle = 'rgba(232,220,192,0.75)';
  for (let x = 492; x < 820; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 517);
    ctx.lineTo(x + 9, 508);
    ctx.lineTo(x + 18, 517);
    ctx.lineTo(x + 9, 526);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Folded corner: pale underside, and a glint beneath it until taken.
  ctx.beginPath();
  ctx.moveTo(838, 486);
  ctx.lineTo(796, 486);
  ctx.lineTo(838, 522);
  ctx.closePath();
  ctx.fillStyle = '#d9c9a3';
  ctx.fill();
  ctx.strokeStyle = 'rgba(58,42,28,0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (!state.keyTaken) {
    ctx.save();
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.lineWidth = 3;
    ctx.shadowColor = PALETTE.amber;
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.arc(822, 512, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(827, 517);
    ctx.lineTo(840, 530);
    ctx.stroke();
    ctx.restore();
  }
}

function drawWindow(ctx, state, fx) {
  const dawn = state.won;
  ctx.save();
  ctx.beginPath();
  ctx.arc(WINDOW_X, WINDOW_Y, WINDOW_R, 0, Math.PI * 2);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, WINDOW_Y - WINDOW_R, 0, WINDOW_Y + WINDOW_R);
  if (dawn) {
    sky.addColorStop(0, '#7fa8b8');
    sky.addColorStop(0.55, '#e8b478');
    sky.addColorStop(0.78, '#f7cf8e');
    sky.addColorStop(1, '#5d7d84');
  } else {
    sky.addColorStop(0, '#0a2432');
    sky.addColorStop(0.6, '#123845');
    sky.addColorStop(1, '#1a4a52');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(WINDOW_X - WINDOW_R, WINDOW_Y - WINDOW_R, WINDOW_R * 2, WINDOW_R * 2);

  if (dawn) {
    const sun = ctx.createRadialGradient(WINDOW_X + 34, WINDOW_Y + 46, 4, WINDOW_X + 34, WINDOW_Y + 46, 90);
    sun.addColorStop(0, 'rgba(255,240,200,0.95)');
    sun.addColorStop(0.25, 'rgba(255,205,120,0.55)');
    sun.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(WINDOW_X - WINDOW_R, WINDOW_Y - WINDOW_R, WINDOW_R * 2, WINDOW_R * 2);
  } else {
    // Moon behind racing cloud.
    ctx.fillStyle = 'rgba(226,238,230,0.9)';
    ctx.beginPath();
    ctx.arc(WINDOW_X + 62, WINDOW_Y - 66, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(10,36,50,0.55)';
    ctx.beginPath();
    ctx.ellipse(WINDOW_X + 76, WINDOW_Y - 70, 34, 12, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // The sea, standing up in the storm.
  const seaY = WINDOW_Y + 44;
  ctx.fillStyle = dawn ? '#3f6a72' : '#0d3040';
  ctx.beginPath();
  ctx.moveTo(WINDOW_X - WINDOW_R, seaY);
  for (let x = -WINDOW_R; x <= WINDOW_R; x += 12) {
    const wave = Math.sin(x * 0.09 + fx.now / 420) * 5 + Math.sin(x * 0.023 - fx.now / 700) * 4;
    ctx.lineTo(WINDOW_X + x, seaY + wave);
  }
  ctx.lineTo(WINDOW_X + WINDOW_R, WINDOW_Y + WINDOW_R);
  ctx.lineTo(WINDOW_X - WINDOW_R, WINDOW_Y + WINDOW_R);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = dawn ? 'rgba(255,225,170,0.65)' : 'rgba(180,220,215,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i += 1) {
    const x = WINDOW_X - 100 + seeded(i + 31) * 200;
    const y = seaY + 8 + seeded(i + 77) * 52;
    const drift = ((fx.now / 90 + seeded(i) * 30) % 26) - 13;
    ctx.beginPath();
    ctx.moveTo(x + drift, y);
    ctx.quadraticCurveTo(x + drift + 9, y - 4, x + drift + 18, y);
    ctx.stroke();
  }

  // The dawn ferry, feeling for the light.
  const ferryX = WINDOW_X + (dawn ? -38 : -56);
  const ferryY = seaY + 16 + Math.sin(fx.now / 650) * 3;
  ctx.fillStyle = dawn ? '#22333a' : '#07161d';
  ctx.beginPath();
  ctx.moveTo(ferryX - 56, ferryY);
  ctx.lineTo(ferryX + 58, ferryY);
  ctx.lineTo(ferryX + 43, ferryY + 16);
  ctx.lineTo(ferryX - 40, ferryY + 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = dawn ? 'rgba(255,220,160,0.8)' : 'rgba(170,220,215,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ferryX - 56, ferryY);
  ctx.lineTo(ferryX + 58, ferryY);
  ctx.stroke();
  ctx.fillStyle = dawn ? '#22333a' : '#07161d';
  ctx.fillRect(ferryX - 33, ferryY - 19, 56, 19);
  ctx.fillRect(ferryX + 28, ferryY - 30, 9, 30);
  ctx.fillStyle = dawn ? '#ffe2a8' : '#ffd98a';
  ctx.shadowColor = '#ffb84d';
  ctx.shadowBlur = 7;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.arc(ferryX - 23 + i * 13, ferryY - 10, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  // Rain needling the glass.
  if (!dawn) {
    ctx.strokeStyle = 'rgba(190,225,230,0.42)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 90; i += 1) {
      const speed = 0.55 + seeded(i + 3) * 0.5;
      const x = WINDOW_X - WINDOW_R + ((seeded(i + 11) * 280 + fx.now * 0.12 * speed) % 280) - 22;
      const y = WINDOW_Y - WINDOW_R + ((seeded(i + 23) * 280 + fx.now * 0.42 * speed) % 280) - 22;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 15);
      ctx.stroke();
    }
  }
  if (fx.flash > 0) {
    ctx.fillStyle = `rgba(220,235,255,${fx.flash * 0.75})`;
    ctx.fillRect(WINDOW_X - WINDOW_R, WINDOW_Y - WINDOW_R, WINDOW_R * 2, WINDOW_R * 2);
  }
  ctx.restore();

  // Iron frame, mullions, rivets.
  ctx.strokeStyle = '#0c1e24';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.arc(WINDOW_X, WINDOW_Y, WINDOW_R + 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(WINDOW_X, WINDOW_Y, WINDOW_R + 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(12,30,36,0.9)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(WINDOW_X - WINDOW_R, WINDOW_Y);
  ctx.lineTo(WINDOW_X + WINDOW_R, WINDOW_Y);
  ctx.moveTo(WINDOW_X, WINDOW_Y - WINDOW_R);
  ctx.lineTo(WINDOW_X, WINDOW_Y + WINDOW_R);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(WINDOW_X + Math.cos(angle) * (WINDOW_R + 4), WINDOW_Y + Math.sin(angle) * (WINDOW_R + 4), 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawNorthWallNumbers(ctx, state) {
  const lit = digitsAreReadable(state);
  const ghosted = state.fuseInstalled && beamIsNorth(state) && !lit;
  const known = state.codeSeen;
  ctx.save();
  ctx.fillStyle = lit ? 'rgba(6,34,32,0.72)' : 'rgba(8,22,27,0.6)';
  roundedRect(ctx, 438, 64, 172, 104, 10);
  ctx.fill();
  ctx.strokeStyle = lit
    ? 'rgba(55,224,200,0.95)'
    : ghosted
      ? 'rgba(255,184,77,0.6)'
      : 'rgba(140,185,180,0.45)';
  ctx.lineWidth = lit ? 3.5 : 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = lit ? '#8ff5e2' : 'rgba(175,210,205,0.7)';
  ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText('N O R T H   W A L L', 524, 88);
  ctx.font = '700 58px Georgia, serif';
  if (lit) {
    ctx.shadowColor = 'rgba(55,224,200,0.95)';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#eafffa';
  } else if (ghosted) {
    ctx.fillStyle = 'rgba(255,214,150,0.38)';
  } else if (known) {
    ctx.fillStyle = 'rgba(143,245,226,0.5)';
  } else {
    ctx.fillStyle = 'rgba(190,215,208,0.2)';
  }
  ctx.fillText(DOOR_CODE.split('').join(' '), 524, 146);
  ctx.restore();
}

// The painting's little scene, reused at panel size as a close-up.
export function drawPaintingScene(ctx, x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#274b5c');
  sky.addColorStop(0.62, '#c98a4b');
  sky.addColorStop(0.78, '#e9b96f');
  sky.addColorStop(1, '#2c4a52');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  // Sea.
  ctx.fillStyle = '#1d404c';
  ctx.fillRect(x, y + h * 0.74, w, h * 0.26);
  ctx.strokeStyle = 'rgba(255,225,170,0.7)';
  ctx.lineWidth = Math.max(1, h / 90);
  for (let i = 0; i < 7; i += 1) {
    const wy = y + h * (0.79 + i * 0.028);
    ctx.beginPath();
    ctx.moveTo(x + w * (0.06 + seeded(i + 5) * 0.2), wy);
    ctx.lineTo(x + w * (0.3 + seeded(i + 9) * 0.55), wy);
    ctx.stroke();
  }
  // Rocks and the striped tower.
  ctx.fillStyle = '#15262c';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.3, y + h);
  ctx.lineTo(x + w * 0.42, y + h * 0.72);
  ctx.lineTo(x + w * 0.62, y + h * 0.72);
  ctx.lineTo(x + w * 0.74, y + h);
  ctx.closePath();
  ctx.fill();
  const towerX = x + w * 0.455;
  const towerW = w * 0.11;
  const towerTop = y + h * 0.24;
  const towerBottom = y + h * 0.74;
  for (let band = 0; band < 5; band += 1) {
    ctx.fillStyle = band % 2 === 0 ? '#e8dcc0' : '#a03c34';
    const bandY = towerTop + ((towerBottom - towerTop) / 5) * band;
    const taper = band * w * 0.004;
    ctx.fillRect(towerX - taper, bandY, towerW + taper * 2, (towerBottom - towerTop) / 5 + 1);
  }
  // Lamp room and its beam.
  ctx.fillStyle = '#10262e';
  ctx.fillRect(towerX - w * 0.012, towerTop - h * 0.07, towerW + w * 0.024, h * 0.07);
  ctx.beginPath();
  ctx.moveTo(towerX - w * 0.025, towerTop - h * 0.07);
  ctx.lineTo(towerX + towerW / 2, towerTop - h * 0.15);
  ctx.lineTo(towerX + towerW + w * 0.025, towerTop - h * 0.07);
  ctx.closePath();
  ctx.fill();
  // The painted beam burns sea-glass green — the filter clue, in plain sight.
  const beamGradient = ctx.createLinearGradient(towerX + towerW, 0, x + w, 0);
  beamGradient.addColorStop(0, 'rgba(120,255,230,0.95)');
  beamGradient.addColorStop(1, 'rgba(55,224,200,0)');
  ctx.fillStyle = beamGradient;
  ctx.beginPath();
  ctx.moveTo(towerX + towerW, towerTop - h * 0.045);
  ctx.lineTo(x + w, towerTop - h * 0.24);
  ctx.lineTo(x + w, towerTop + h * 0.17);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d8fff6';
  ctx.beginPath();
  ctx.arc(towerX + towerW / 2, towerTop - h * 0.035, h * 0.028, 0, Math.PI * 2);
  ctx.fill();
  // The keeper's clock, painted in the corner, always 4:35.
  const clockR = Math.min(w, h) * 0.17;
  drawClockFace(ctx, x + w - clockR - w * 0.05, y + clockR + h * 0.06, clockR, PAINTING_TIME_MINUTES, null);
  ctx.restore();
}

function drawPainting(ctx) {
  ctx.save();
  ctx.fillStyle = '#6e4f22';
  roundedRect(ctx, 240, 68, 186, 166, 5);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  drawPaintingScene(ctx, 251, 79, 164, 144);
  ctx.restore();
}

export function drawClockFace(ctx, cx, cy, r, totalMinutes, secondFraction) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#e8dcc0';
  ctx.fill();
  ctx.lineWidth = Math.max(3, r * 0.09);
  ctx.strokeStyle = '#4a3520';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.9, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(74,53,32,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#2c2114';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.max(9, r * 0.3)}px Georgia, serif`;
  const numerals = ['12', '3', '6', '9'];
  numerals.forEach((numeral, i) => {
    const angle = (i / 4) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(numeral, cx + Math.cos(angle) * r * 0.72, cy + Math.sin(angle) * r * 0.72);
  });
  for (let i = 0; i < 60; i += 1) {
    const angle = (i / 60) * Math.PI * 2;
    const inner = i % 5 === 0 ? r * 0.84 : r * 0.88;
    ctx.strokeStyle = '#2c2114';
    ctx.lineWidth = i % 5 === 0 ? 2.4 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * r * 0.93, cy + Math.sin(angle) * r * 0.93);
    ctx.stroke();
  }
  const minuteAngle = ((totalMinutes % 60) / 60) * Math.PI * 2 - Math.PI / 2;
  const hourAngle = (((totalMinutes % 720) / 720) * Math.PI * 2) - Math.PI / 2;
  ctx.strokeStyle = '#1c1409';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(3, r * 0.09);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(hourAngle) * r * 0.5, cy + Math.sin(hourAngle) * r * 0.5);
  ctx.stroke();
  ctx.lineWidth = Math.max(2, r * 0.06);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(minuteAngle) * r * 0.78, cy + Math.sin(minuteAngle) * r * 0.78);
  ctx.stroke();
  if (secondFraction !== null && secondFraction !== undefined) {
    const secondAngle = secondFraction * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#a03c34';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(secondAngle) * r * 0.18, cy - Math.sin(secondAngle) * r * 0.18);
    ctx.lineTo(cx + Math.cos(secondAngle) * r * 0.84, cy + Math.sin(secondAngle) * r * 0.84);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(3, r * 0.08), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWallClock(ctx, state, fx) {
  // Pendulum case below the dial; its little door is the secret compartment.
  ctx.save();
  ctx.fillStyle = PALETTE.woodDark;
  roundedRect(ctx, 904, 204, 60, 88, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,196,106,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const swing = state.clockSolved ? Math.sin(fx.now / 480) * 0.32 : 0.1;
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(934, 204);
  ctx.lineTo(934 + Math.sin(swing) * 62, 204 + Math.cos(swing) * 62);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brassBright;
  ctx.beginPath();
  ctx.arc(934 + Math.sin(swing) * 66, 204 + Math.cos(swing) * 66, 9, 0, Math.PI * 2);
  ctx.fill();
  if (state.clockSolved) {
    ctx.fillStyle = 'rgba(255,184,77,0.16)';
    roundedRect(ctx, 912, 202, 44, 80, 4);
    ctx.fill();
  }
  ctx.restore();
  drawClockFace(
    ctx,
    934,
    142,
    65,
    state.clockMinutes,
    state.clockSolved ? (fx.now % 60000) / 60000 : null,
  );
}

function drawCabinet(ctx, state) {
  ctx.save();
  const x = 44;
  const y = 122;
  const w = 166;
  const h = 380;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(x + 8, y + h - 6, w, 12);
  const body = ctx.createLinearGradient(x, 0, x + w, 0);
  body.addColorStop(0, '#24444e');
  body.addColorStop(0.5, '#2f5560');
  body.addColorStop(1, '#1a333c');
  ctx.fillStyle = body;
  roundedRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,196,106,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (!state.cabinetOpen) {
    // Two shut doors and a padlock the size of a fist.
    ctx.strokeStyle = 'rgba(5,16,20,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 12);
    ctx.lineTo(x + w / 2, y + h - 12);
    ctx.stroke();
    for (const doorX of [x + 14, x + w / 2 + 12]) {
      ctx.strokeStyle = 'rgba(160,200,195,0.22)';
      ctx.lineWidth = 2;
      roundedRect(ctx, doorX, y + 26, w / 2 - 26, 150, 6);
      ctx.stroke();
      roundedRect(ctx, doorX, y + 196, w / 2 - 26, 150, 6);
      ctx.stroke();
    }
    ctx.strokeStyle = '#c8d8d2';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 192, 21, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brass;
    ctx.shadowColor = 'rgba(255,184,77,0.5)';
    ctx.shadowBlur = 12;
    roundedRect(ctx, x + w / 2 - 28, y + 192, 56, 50, 9);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#6e4f22';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#2c2114';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 212, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + w / 2 - 3.5, y + 212, 7, 15);
  } else {
    // Open: shelves of oil cans and wicks, doors swung wide.
    ctx.fillStyle = '#0d2027';
    ctx.fillRect(x + 12, y + 14, w - 24, h - 28);
    for (let shelf = 0; shelf < 3; shelf += 1) {
      const shelfY = y + 118 + shelf * 104;
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(x + 12, shelfY, w - 24, 8);
      for (let can = 0; can < 4; can += 1) {
        const canX = x + 26 + can * 36;
        ctx.fillStyle = ['#7a4a2c', '#546e5a', '#8a6a34', '#5c4a6e'][can];
        roundedRect(ctx, canX, shelfY - 40, 24, 40, 4);
        ctx.fill();
        ctx.fillRect(canX + 7, shelfY - 50, 10, 11);
        ctx.fillStyle = PALETTE.brass;
        ctx.fillRect(canX + 6, shelfY - 54, 12, 5);
        ctx.fillStyle = 'rgba(232,220,192,0.85)';
        ctx.fillRect(canX + 4, shelfY - 30, 16, 14);
      }
    }
    ctx.fillStyle = '#24444e';
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.lineTo(x - 26, y + 34);
    ctx.lineTo(x - 26, y + h - 30);
    ctx.lineTo(x, y + h - 8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w, y + 8);
    ctx.lineTo(x + w + 26, y + 34);
    ctx.lineTo(x + w + 26, y + h - 30);
    ctx.lineTo(x + w, y + h - 8);
    ctx.closePath();
    ctx.fill();
    // The great padlock, sprung open and hanging from the hasp — the
    // first lock, beaten, still on show.
    ctx.save();
    ctx.translate(x + w + 14, y + 196);
    ctx.rotate(0.16);
    ctx.strokeStyle = '#c8d8d2';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(6, -16, 21, Math.PI * 0.95, Math.PI * 2.25);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brass;
    roundedRect(ctx, -28, -8, 56, 50, 9);
    ctx.fill();
    ctx.strokeStyle = '#6e4f22';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#2c2114';
    ctx.beginPath();
    ctx.arc(0, 12, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-3.5, 12, 7, 15);
    ctx.restore();
  }
  ctx.restore();
}

function drawDesk(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(246, 496, 196, 10);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(252, 420, 16, 82);
  ctx.fillRect(420, 420, 16, 82);
  ctx.fillStyle = PALETTE.wood;
  roundedRect(ctx, 240, 398, 208, 26, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,196,106,0.3)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Tide chart with tomorrow's ferry circled in red.
  ctx.save();
  ctx.translate(322, 392);
  ctx.rotate(-0.05);
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(-62, -34, 124, 52);
  ctx.strokeStyle = 'rgba(38,80,92,0.8)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 4; row += 1) {
    ctx.beginPath();
    for (let px = -54; px <= 54; px += 6) {
      const py = -24 + row * 12 + Math.sin(px * 0.14 + row) * 3;
      if (px === -54) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = '#b03a30';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(28, 2, 26, 13, -0.1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#b03a30';
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('05:40', 28, 6);
  ctx.restore();
  // Mug and dividers.
  ctx.fillStyle = '#7a3b34';
  roundedRect(ctx, 408, 376, 24, 24, 4);
  ctx.fill();
  ctx.strokeStyle = '#7a3b34';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(436, 388, 8, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(262, 398);
  ctx.lineTo(278, 364);
  ctx.moveTo(294, 398);
  ctx.lineTo(278, 364);
  ctx.stroke();
  ctx.restore();
}

function drawDoorAndKeypad(ctx, state, fx) {
  ctx.save();
  const doorX = 1086;
  const doorY = 98;
  const doorW = 156;
  const doorH = 406;
  if (state.doorOpen) {
    // Morning through the doorway: sky, sun, sea, then the stairs down.
    const dawnGlow = ctx.createLinearGradient(doorX, doorY, doorX, doorY + doorH);
    dawnGlow.addColorStop(0, '#8fb4c0');
    dawnGlow.addColorStop(0.42, '#f2c98a');
    dawnGlow.addColorStop(0.62, '#f7d9a0');
    dawnGlow.addColorStop(1, '#7a5c3e');
    ctx.fillStyle = dawnGlow;
    ctx.fillRect(doorX, doorY, doorW, doorH);
    ctx.fillStyle = '#fff3cf';
    ctx.shadowColor = '#ffcf87';
    ctx.shadowBlur = 34;
    ctx.beginPath();
    ctx.arc(doorX + doorW * 0.62, doorY + 150, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#4a6e74';
    ctx.fillRect(doorX, doorY + 196, doorW, 74);
    ctx.strokeStyle = 'rgba(255,233,184,0.8)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 6; i += 1) {
      const wy = doorY + 210 + i * 11;
      ctx.beginPath();
      ctx.moveTo(doorX + 14 + seeded(i + 80) * 40, wy);
      ctx.lineTo(doorX + 70 + seeded(i + 90) * 60, wy);
      ctx.stroke();
    }
    ctx.fillStyle = '#5c4630';
    ctx.beginPath();
    ctx.moveTo(doorX, doorY + doorH);
    ctx.lineTo(doorX, doorY + 270);
    ctx.lineTo(doorX + doorW, doorY + 270);
    ctx.lineTo(doorX + doorW, doorY + doorH);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(240,220,190,0.35)';
    for (let step = 0; step < 4; step += 1) {
      ctx.fillRect(doorX + 10 + step * 12, doorY + doorH - 24 - step * 32, doorW - 20 - step * 24, 7);
    }
    // Gulls over the harbour.
    ctx.strokeStyle = 'rgba(40,60,66,0.85)';
    ctx.lineWidth = 2.4;
    for (const [gx, gy] of [[36, 66], [74, 44], [112, 82]]) {
      ctx.beginPath();
      ctx.moveTo(doorX + gx - 11, doorY + gy);
      ctx.quadraticCurveTo(doorX + gx - 4, doorY + gy - 7, doorX + gx, doorY + gy);
      ctx.quadraticCurveTo(doorX + gx + 4, doorY + gy - 7, doorX + gx + 11, doorY + gy);
      ctx.stroke();
    }
    // The door itself, swung toward the viewer.
    ctx.fillStyle = PALETTE.steel;
    ctx.beginPath();
    ctx.moveTo(doorX, doorY);
    ctx.lineTo(doorX - 52, doorY + 34);
    ctx.lineTo(doorX - 52, doorY + doorH - 20);
    ctx.lineTo(doorX, doorY + doorH);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(240,196,106,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    const steel = ctx.createLinearGradient(doorX, 0, doorX + doorW, 0);
    steel.addColorStop(0, '#223d46');
    steel.addColorStop(0.5, PALETTE.steel);
    steel.addColorStop(1, PALETTE.steelDark);
    ctx.fillStyle = steel;
    roundedRect(ctx, doorX, doorY, doorW, doorH, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(240,196,106,0.4)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Porthole with rain, or first light.
    ctx.beginPath();
    ctx.arc(doorX + doorW / 2, doorY + 92, 36, 0, Math.PI * 2);
    ctx.fillStyle = state.fuseInstalled ? '#274b5c' : '#12262e';
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(190,225,230,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      const rx = doorX + doorW / 2 - 24 + seeded(i + 60) * 48;
      ctx.beginPath();
      ctx.moveTo(rx, doorY + 66 + seeded(i) * 20);
      ctx.lineTo(rx - 4, doorY + 96 + seeded(i) * 20);
      ctx.stroke();
    }
    // Dogging wheel.
    const wheelX = doorX + doorW / 2;
    const wheelY = doorY + 238;
    ctx.strokeStyle = '#c8d8d2';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(wheelX, wheelY, 47, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 7;
    for (let spoke = 0; spoke < 4; spoke += 1) {
      const angle = (spoke / 4) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(wheelX, wheelY);
      ctx.lineTo(wheelX + Math.cos(angle) * 47, wheelY + Math.sin(angle) * 47);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(wheelX, wheelY, 10, 0, Math.PI * 2);
    ctx.fill();
    // Rivets and hinges.
    ctx.fillStyle = 'rgba(200,220,215,0.55)';
    for (let i = 0; i < 8; i += 1) {
      const ry = doorY + 22 + i * 52;
      ctx.beginPath();
      ctx.arc(doorX + 14, ry, 3.4, 0, Math.PI * 2);
      ctx.arc(doorX + doorW - 14, ry, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#16282f';
    for (const hingeY of [doorY + 60, doorY + 200, doorY + 340]) {
      ctx.fillRect(doorX - 8, hingeY, 16, 34);
    }
  }
  ctx.restore();

  // The keypad on the wall beside the door, big and lit.
  ctx.save();
  const padX = 996;
  const padY = 226;
  if (state.fuseInstalled) {
    ctx.shadowColor = 'rgba(255,184,77,0.65)';
    ctx.shadowBlur = 22;
  }
  ctx.fillStyle = '#13262d';
  roundedRect(ctx, padX, padY, 72, 120, 10);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = state.fuseInstalled ? PALETTE.brassBright : 'rgba(140,175,170,0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = state.fuseInstalled ? '#3a2a10' : '#0a181d';
  roundedRect(ctx, padX + 9, padY + 10, 54, 26, 5);
  ctx.fill();
  if (state.fuseInstalled) {
    ctx.fillStyle = '#ffd98a';
    ctx.font = '700 18px Consolas, monospace';
    ctx.textAlign = 'center';
    const shown = state.doorOpen ? 'OPEN' : '•'.repeat(state.keypadEntry.length).padEnd(4, '–');
    ctx.fillText(shown, padX + 36, padY + 29);
    ctx.shadowColor = state.doorOpen ? '#8fe3a0' : PALETTE.amber;
    ctx.shadowBlur = 12;
    ctx.fillStyle = state.doorOpen ? '#8fe3a0' : '#ffb84d';
    ctx.beginPath();
    ctx.arc(padX + 36, padY + 47, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      ctx.fillStyle = state.fuseInstalled ? '#2f5c6a' : '#1b333c';
      roundedRect(ctx, padX + 10 + col * 19, padY + 58 + row * 15, 15, 11, 3);
      ctx.fill();
      if (state.fuseInstalled) {
        ctx.fillStyle = 'rgba(255,233,184,0.85)';
        ctx.beginPath();
        ctx.arc(padX + 17.5 + col * 19, padY + 63.5 + row * 15, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();

  // The fuse box under the keypad.
  ctx.save();
  const fuseX = 996;
  const fuseY = 366;
  ctx.fillStyle = '#2a2118';
  roundedRect(ctx, fuseX, fuseY, 72, 94, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,196,106,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#0d1c21';
  roundedRect(ctx, fuseX + 12, fuseY + 14, 46, 40, 5);
  ctx.fill();
  if (state.fuseInstalled) {
    ctx.save();
    ctx.shadowColor = PALETTE.amber;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(fuseX + 16, fuseY + 34);
    ctx.lineTo(fuseX + 28, fuseY + 34);
    ctx.lineTo(fuseX + 35, fuseY + 24);
    ctx.lineTo(fuseX + 42, fuseY + 44);
    ctx.lineTo(fuseX + 54, fuseY + 34);
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.strokeStyle = 'rgba(200,150,120,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fuseX + 18, fuseY + 34);
    ctx.lineTo(fuseX + 30, fuseY + 34);
    ctx.moveTo(fuseX + 42, fuseY + 34);
    ctx.lineTo(fuseX + 52, fuseY + 34);
    ctx.stroke();
  }
  // Warning triangle.
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(fuseX + 35, fuseY + 62);
  ctx.lineTo(fuseX + 47, fuseY + 82);
  ctx.lineTo(fuseX + 23, fuseY + 82);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = '700 13px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', fuseX + 35, fuseY + 80);
  ctx.restore();
}

function drawLantern(ctx, fx) {
  ctx.save();
  ctx.strokeStyle = 'rgba(160,190,185,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(478, 22);
  ctx.lineTo(478, 196);
  ctx.stroke();
  const sway = Math.sin(fx.now / 900) * 3;
  ctx.translate(sway, 0);
  const glow = ctx.createRadialGradient(478, 228, 4, 478, 228, 92);
  glow.addColorStop(0, 'rgba(255,190,90,0.5)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(386, 136, 184, 184);
  ctx.fillStyle = '#16282f';
  roundedRect(ctx, 458, 198, 40, 58, 7);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.stroke();
  const flame = ctx.createRadialGradient(478, 230, 2, 478, 230, 20);
  flame.addColorStop(0, '#fff3cf');
  flame.addColorStop(0.5, '#ffb84d');
  flame.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.ellipse(478, 230, 11, 17 + Math.sin(fx.now / 130) * 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function beamAngleRadians(state) {
  return ((-32 - 45 * state.beamStep) * Math.PI) / 180;
}

function drawBeam(ctx, state, fx) {
  if (!state.fuseInstalled) return;
  const filter = beamFilter(state);
  const angle = beamAngleRadians(state);
  const length = 660;
  const spread = 0.17;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gradient = ctx.createLinearGradient(
    LAMP_X,
    LAMP_Y,
    LAMP_X + Math.cos(angle) * length,
    LAMP_Y + Math.sin(angle) * length,
  );
  const flicker = 0.92 + Math.sin(fx.now / 90) * 0.05;
  gradient.addColorStop(0, `rgba(${filter.beam},${0.58 * flicker})`);
  gradient.addColorStop(0.55, `rgba(${filter.beam},${0.3 * flicker})`);
  gradient.addColorStop(1, `rgba(${filter.beam},0)`);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(LAMP_X, LAMP_Y);
  ctx.lineTo(LAMP_X + Math.cos(angle - spread) * length, LAMP_Y + Math.sin(angle - spread) * length);
  ctx.lineTo(LAMP_X + Math.cos(angle + spread) * length, LAMP_Y + Math.sin(angle + spread) * length);
  ctx.closePath();
  ctx.fill();
  // A bright core down the middle of the cone.
  ctx.strokeStyle = `rgba(${filter.beam},${0.5 * flicker})`;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(LAMP_X, LAMP_Y);
  ctx.lineTo(
    LAMP_X + Math.cos(angle) * length * 0.72,
    LAMP_Y + Math.sin(angle) * length * 0.72,
  );
  ctx.stroke();
  // Dust motes drifting in the light.
  ctx.fillStyle = filter.core;
  for (let i = 0; i < 46; i += 1) {
    const along = ((seeded(i + 210) + fx.now / 26000) % 1) * length * 0.85;
    const across = (seeded(i + 320) - 0.5) * 2 * spread * along * 0.85;
    const px = LAMP_X + Math.cos(angle) * along - Math.sin(angle) * across;
    const py = LAMP_Y + Math.sin(angle) * along + Math.cos(angle) * across;
    ctx.globalAlpha = 0.25 + seeded(i + 430) * 0.55;
    ctx.beginPath();
    ctx.arc(px, py, 1.4 + seeded(i + 540) * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // The pool of light where the beam rests.
  const poolDistance = beamIsNorth(state) ? 252 : 430;
  const poolX = LAMP_X + Math.cos(angle) * poolDistance;
  const poolY = LAMP_Y + Math.sin(angle) * poolDistance;
  const pool = ctx.createRadialGradient(poolX, poolY, 6, poolX, poolY, 132);
  pool.addColorStop(0, `rgba(${filter.beam},${0.46 * flicker})`);
  pool.addColorStop(1, `rgba(${filter.beam},0)`);
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.arc(poolX, poolY, 132, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The colour filter wheel beside the lens: amber, sea-glass and crimson
// glass discs. The disc at the top tints the beam; click to turn it.
function drawFilterWheel(ctx, state) {
  const cx = 560;
  const cy = 388;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.arc(cx + 4, cy + 6, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1b333c';
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  const discColours = ['#ffb84d', '#37e0c8', '#ff5a4d'];
  for (let i = 0; i < 3; i += 1) {
    const angle = -Math.PI / 2 + ((i - state.filterIndex) * Math.PI * 2) / 3;
    const dx = cx + Math.cos(angle) * 24;
    const dy = cy + Math.sin(angle) * 24;
    const selected = i === state.filterIndex;
    if (selected && state.fuseInstalled) {
      ctx.shadowColor = discColours[i];
      ctx.shadowBlur = 20;
    }
    ctx.fillStyle = discColours[i];
    ctx.globalAlpha = selected ? 1 : 0.55;
    ctx.beginPath();
    ctx.arc(dx, dy, selected ? 16 : 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.strokeStyle = selected ? '#fff6da' : 'rgba(20,30,34,0.8)';
    ctx.lineWidth = selected ? 3 : 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(dx - 5, dy - 6, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.brassBright;
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.fill();
  // Pointer marking the disc in the beam's path.
  ctx.fillStyle = PALETTE.brassBright;
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy - 52);
  ctx.lineTo(cx + 8, cy - 52);
  ctx.lineTo(cx, cy - 40);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLampMechanism(ctx, state, fx) {
  ctx.save();
  // Pedestal and turning table.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(LAMP_X, 524, 128, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  const pedestal = ctx.createLinearGradient(LAMP_X - 70, 0, LAMP_X + 70, 0);
  pedestal.addColorStop(0, '#1b333c');
  pedestal.addColorStop(0.5, '#2f5560');
  pedestal.addColorStop(1, '#16282f');
  ctx.fillStyle = pedestal;
  ctx.beginPath();
  ctx.moveTo(LAMP_X - 58, 522);
  ctx.lineTo(LAMP_X - 40, 420);
  ctx.lineTo(LAMP_X + 40, 420);
  ctx.lineTo(LAMP_X + 58, 522);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,196,106,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#24444e';
  ctx.beginPath();
  ctx.ellipse(LAMP_X, 420, 96, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.stroke();

  // Gears at the base, turning with the beam step.
  const gearAngle = state.beamStep * (Math.PI / 4) + (fx.crankAngleDeg * Math.PI) / 180;
  for (const [gearX, gearY, gearR, direction] of [
    [LAMP_X - 66, 462, 26, 1],
    [LAMP_X - 24, 478, 18, -1.4],
  ]) {
    ctx.save();
    ctx.translate(gearX, gearY);
    ctx.rotate(gearAngle * direction);
    ctx.fillStyle = '#8a6a34';
    for (let tooth = 0; tooth < 9; tooth += 1) {
      ctx.save();
      ctx.rotate((tooth / 9) * Math.PI * 2);
      ctx.fillRect(-4, -gearR - 6, 8, 10);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, gearR, 0, Math.PI * 2);
    ctx.fillStyle = '#a87f3d';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, gearR * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = '#2c2114';
    ctx.fill();
    ctx.restore();
  }

  // The Fresnel lens: stacked glass rings around the flame of the lamp.
  const lensW = 118;
  const lensTop = 268;
  const lensBottom = 414;
  if (state.fuseInstalled) {
    const pulse = 0.92 + Math.sin(fx.now / 240) * 0.08;
    const glow = ctx.createRadialGradient(LAMP_X, LAMP_Y, 10, LAMP_X, LAMP_Y, 250 * pulse);
    glow.addColorStop(0, 'rgba(255,214,140,0.55)');
    glow.addColorStop(0.4, 'rgba(255,184,77,0.22)');
    glow.addColorStop(1, 'rgba(255,184,77,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(LAMP_X - 260, LAMP_Y - 260, 520, 520);
  }
  for (let ring = 0; ring < 7; ring += 1) {
    const ringY = lensTop + ring * ((lensBottom - lensTop) / 7);
    const bulge = Math.sin(((ring + 0.5) / 7) * Math.PI) * 16;
    const ringW = lensW - 26 + bulge;
    const glass = ctx.createLinearGradient(LAMP_X - ringW / 2, 0, LAMP_X + ringW / 2, 0);
    if (state.fuseInstalled) {
      glass.addColorStop(0, 'rgba(190,110,30,0.85)');
      glass.addColorStop(0.5, 'rgba(255,224,160,0.98)');
      glass.addColorStop(1, 'rgba(190,110,30,0.85)');
    } else {
      glass.addColorStop(0, 'rgba(70,100,105,0.75)');
      glass.addColorStop(0.5, 'rgba(150,180,175,0.55)');
      glass.addColorStop(1, 'rgba(70,100,105,0.75)');
    }
    ctx.fillStyle = glass;
    roundedRect(ctx, LAMP_X - ringW / 2, ringY + 2, ringW, (lensBottom - lensTop) / 7 - 4, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(110,79,34,0.8)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  // Brass frame uprights and cap.
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 6;
  for (const sideX of [LAMP_X - lensW / 2 - 4, LAMP_X + lensW / 2 + 4]) {
    ctx.beginPath();
    ctx.moveTo(sideX, lensTop - 6);
    ctx.lineTo(sideX, lensBottom + 4);
    ctx.stroke();
  }
  ctx.fillStyle = '#24444e';
  ctx.beginPath();
  ctx.moveTo(LAMP_X - 76, lensTop - 4);
  ctx.lineTo(LAMP_X, lensTop - 44);
  ctx.lineTo(LAMP_X + 76, lensTop - 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.brassBright;
  ctx.beginPath();
  ctx.arc(LAMP_X, lensTop - 48, 7, 0, Math.PI * 2);
  ctx.fill();
  if (state.fuseInstalled) {
    ctx.fillStyle = '#fff6da';
    ctx.shadowColor = PALETTE.amber;
    ctx.shadowBlur = 26;
    ctx.beginPath();
    ctx.ellipse(LAMP_X, LAMP_Y, 17, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // The crank, once fitted, on the right of the pedestal.
  const shaftX = LAMP_X + 92;
  const shaftY = 462;
  ctx.fillStyle = '#16282f';
  ctx.beginPath();
  ctx.arc(shaftX, shaftY, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.stroke();
  if (state.crankInstalled) {
    const crankAngle = ((fx.crankAngleDeg + state.beamStep * 45) * Math.PI) / 180;
    const elbowX = shaftX + Math.cos(crankAngle) * 46;
    const elbowY = shaftY + Math.sin(crankAngle) * 46;
    ctx.strokeStyle = '#c9973f';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(255,184,77,0.55)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(shaftX, shaftY);
    ctx.lineTo(elbowX, elbowY);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#8a5636';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(elbowX, elbowY);
    ctx.lineTo(elbowX + 34, elbowY);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brassBright;
    ctx.beginPath();
    ctx.arc(shaftX, shaftY, 7.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(240,196,106,0.75)';
    ctx.lineWidth = 3;
    ctx.strokeRect(shaftX - 7, shaftY - 7, 14, 14);
  }
  ctx.restore();
  drawFilterWheel(ctx, state);
}

function drawLabels(ctx) {
  plaqueLabel(ctx, 127, 104, 'STORE CABINET');
  plaqueLabel(ctx, 333, 54, 'PAINTING');
  plaqueLabel(ctx, 344, 530, 'TIDE DESK');
  plaqueLabel(ctx, 934, 58, 'WALL CLOCK');
  plaqueLabel(ctx, 1032, 210, 'KEYPAD');
  plaqueLabel(ctx, 1032, 478, 'FUSE BOX');
  plaqueLabel(ctx, 1164, 80, 'STEEL DOOR');
  plaqueLabel(ctx, 560, 448, 'BEAM FILTER');
  plaqueLabel(ctx, 700, 544, 'LAMP MECHANISM');
}

function drawHoverAndRipples(ctx, fx) {
  if (fx.hoverSpot) {
    const spot = fx.hoverSpot;
    ctx.save();
    const pulse = 0.65 + Math.sin(fx.now / 190) * 0.3;
    ctx.strokeStyle = `rgba(240,196,106,${pulse})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([9, 6]);
    ctx.shadowColor = PALETTE.amber;
    ctx.shadowBlur = 10;
    roundedRect(ctx, spot.x + 3, spot.y + 3, spot.w - 6, spot.h - 6, 12);
    ctx.stroke();
    ctx.restore();
  }
  for (const ripple of fx.ripples) {
    const age = (fx.now - ripple.startedAt) / 520;
    if (age < 0 || age > 1) continue;
    ctx.save();
    ctx.strokeStyle = `rgba(255,220,150,${0.75 * (1 - age)})`;
    ctx.lineWidth = 3 - age * 2;
    ctx.beginPath();
    ctx.arc(ripple.x, ripple.y, 8 + age * 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

// Paint the whole room for one frame. fx carries the clock, hover and
// click ripples from main.js; state decides what is open, lit or fitted.
export function drawRoom(ctx, state, fx) {
  ctx.clearRect(0, 0, ROOM_WIDTH, ROOM_HEIGHT);
  drawStoneWall(ctx, state.won);
  drawFloorAndRug(ctx, state);
  drawWindow(ctx, state, fx);
  drawNorthWallNumbers(ctx, state);
  drawPainting(ctx);
  drawWallClock(ctx, state, fx);
  drawCabinet(ctx, state);
  drawDesk(ctx);
  drawDoorAndKeypad(ctx, state, fx);
  drawLantern(ctx, fx);
  drawBeam(ctx, state, fx);
  drawTitlePlaque(ctx);
  drawLampMechanism(ctx, state, fx);
  drawLabels(ctx);
  drawHoverAndRipples(ctx, fx);

  // Vignette: the room presses in at the edges.
  const vignette = ctx.createRadialGradient(640, 280, 380, 640, 280, 820);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, state.won ? 'rgba(20,16,8,0.22)' : 'rgba(0,0,0,0.34)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, ROOM_WIDTH, ROOM_HEIGHT);
  if (fx.flash > 0) {
    ctx.fillStyle = `rgba(200,225,255,${fx.flash * 0.16})`;
    ctx.fillRect(0, 0, ROOM_WIDTH, ROOM_HEIGHT);
  }
}
