// inventory.js — the always-visible bar of found things. Icons are small
// inline SVGs drawn here (no image files); clicking an item selects it for
// use on the room, clicking the logbook page reads it.

import { INVENTORY_SLOT_COUNT, ITEMS, isItemFitted } from './state.js';

const ICON_STROKE = '#f0c46a';
const ICON_FILL = 'rgba(255,184,77,0.18)';

export function itemIconSvg(itemId) {
  const common = `fill="none" stroke="${ICON_STROKE}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;
  switch (itemId) {
    case 'brassKey':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="15" cy="15" r="8" ${common} fill="${ICON_FILL}"/>
        <path d="M21 21 L40 40" ${common}/>
        <path d="M33 33 L40 28 M38 38 L45 33" ${common}/>
      </svg>`;
    case 'crankHandle':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="13" cy="35" r="6" ${common} fill="${ICON_FILL}"/>
        <path d="M17 30 L17 14 L34 14" ${common}/>
        <rect x="32" y="9" width="9" height="10" rx="3" ${common} fill="${ICON_FILL}"/>
      </svg>`;
    case 'logPage':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <path d="M13 6 L32 6 L38 13 L38 42 L13 42 Z" ${common} fill="${ICON_FILL}"/>
        <path d="M32 6 L32 13 L38 13" ${common}/>
        <path d="M18 20 L33 20 M18 27 L33 27 M18 34 L27 34" ${common} stroke-width="2.4"/>
      </svg>`;
    case 'glassFuse':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="8" y="18" width="7" height="12" rx="2" ${common} fill="${ICON_FILL}"/>
        <rect x="33" y="18" width="7" height="12" rx="2" ${common} fill="${ICON_FILL}"/>
        <rect x="15" y="15" width="18" height="18" rx="6" ${common}/>
        <path d="M15 24 L21 24 L24 19 L27 29 L30 24 L33 24" ${common} stroke-width="2.4"/>
      </svg>`;
    default:
      return `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="10" ${common}/></svg>`;
  }
}

// Rebuild the slots from state. onItemClick(itemId) is called for a click
// on a filled slot; empty slots are inert placeholders.
export function renderInventory(slotsElement, state, onItemClick) {
  slotsElement.replaceChildren();
  for (let slot = 0; slot < INVENTORY_SLOT_COUNT; slot += 1) {
    const itemId = state.inventory[slot];
    if (!itemId) {
      const empty = document.createElement('div');
      empty.className = 'inventory-slot';
      empty.textContent = 'empty';
      slotsElement.append(empty);
      continue;
    }
    const item = ITEMS[itemId];
    const fitted = isItemFitted(state, itemId);
    const button = document.createElement('button');
    button.type = 'button';
    button.className =
      'inventory-item' +
      (state.selectedItem === itemId ? ' selected' : '') +
      (fitted ? ' fitted' : '');
    button.title = fitted ? `${item.name} — fitted in the room. ${item.blurb}` : item.blurb;
    button.innerHTML =
      (fitted ? '<span class="fitted-tag">fitted</span>' : '') +
      itemIconSvg(itemId) +
      `<span class="item-name">${item.name}</span>`;
    button.addEventListener('click', () => onItemClick(itemId));
    slotsElement.append(button);
  }
}
