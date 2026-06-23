// Character sprite registry.
//
// Each sprite is pure data — a pixel grid + a color palette — so adding a new
// character avatar is a 5-line object, no assets, no dependencies.
//
//   palette: { <int>: <css color> }   // 0 is always transparent (skipped)
//   grid:    number[][]                // rows of palette indices
//   orb:     { col, row, color }       // optional ambient-glow source (in cells)
//
// Characters are auto-assigned a sprite by order, cycling through this list
// (see spriteForIndex). To "cast" deliberately, reorder or add entries.

// — Sprite 0: the Pixelated Wizard (the example you provided) —
const wizardPalette = {
  1: '#2E236C',   // hat shadow
  2: '#433D8B',   // hat body
  3: '#17153B',   // hat brim / darkest
  4: '#FDE68A',   // warm skin
  5: '#1E1B4B',   // eye
  6: '#E2E8F0',   // silver beard
  7: '#5B21B6',   // robe dark (body/torso)
  8: '#7C3AED',   // robe mid (arms/sleeves)
  9: '#78350F',   // staff
  10: '#F97316',  // orb core
  11: '#FDBA74',  // orb halo
  12: '#FCD34D',  // gold star
  13: '#A5B4FC',  // robe highlight stripe
  14: '#1C1917',  // shoe dark
  15: '#3C1A78',  // leg dark
};

// 18 cols × 26 rows
const wizardGrid = [
  [ 0, 0,11,10,11, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0],
  [ 0,11,10,10,10,11, 0, 0, 3, 2, 3, 0, 0, 0, 0, 0, 0, 0],
  [ 0, 0,10,10,10, 0, 0, 2, 2, 2, 2, 2, 0, 0, 0, 0, 0, 0],
  [ 0, 0, 0, 9, 0, 0, 2, 2, 1, 2, 2, 2, 2, 0, 0, 0, 0, 0],
  [ 0, 0, 0, 9, 0, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0, 0, 0, 0],
  [ 0, 0, 0, 9, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 0, 0, 0],
  [ 0, 0, 0, 9, 0, 0, 0, 4, 4, 4, 4, 4, 4, 0, 0, 0, 0, 0],
  [ 0, 0, 0, 9, 0, 0, 4, 4, 4, 4, 4, 4, 4, 4, 0, 0, 0, 0],
  [ 0, 0, 0, 9, 0, 0, 4, 5, 4, 4, 4, 5, 4, 4, 0, 0, 0, 0],
  [ 0, 0, 0, 9, 0, 0, 4, 4, 4, 4, 4, 4, 4, 4, 0, 0, 0, 0],
  [ 0, 0, 0, 9, 0, 0, 4, 6, 6, 6, 6, 6, 4, 4, 0, 0, 0, 0],
  [ 0, 0, 0, 9, 0, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 0, 0, 0],
  [ 0, 0, 0, 9, 0, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 0, 0, 0],
  [ 0, 0, 0, 9, 0, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 0, 0, 0],
  [ 0, 0, 0, 9, 8, 8, 7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8, 0],
  [ 0, 0, 0, 9, 8, 8, 7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8, 0],
  [ 0, 0, 0, 9, 0, 8, 7, 7, 7,12, 7, 7, 7, 8, 8, 0, 0, 0],
  [ 0, 0, 0, 9, 0, 8, 7, 7, 7, 7, 7, 7, 7, 8, 8, 0, 0, 0],
  [ 0, 0, 0, 9, 0, 0, 7, 7, 7, 7, 7, 7, 7, 7, 0, 0, 0, 0],
  [ 0, 0, 0, 9, 0, 0, 7,13, 7, 7, 7,13, 7, 7, 0, 0, 0, 0],
  [ 0, 0, 0, 9, 0, 0, 7, 7, 7, 7, 7, 7, 7, 7, 0, 0, 0, 0],
  [ 0, 0, 0, 9, 0, 7, 7, 7, 0, 0, 0, 7, 7, 7, 0, 0, 0, 0],
  [ 0, 0, 0, 9, 0,15,15,15, 0, 0, 0,15,15,15, 0, 0, 0, 0],
  [ 0, 0, 0, 9, 0,15,15,15, 0, 0, 0,15,15,15, 0, 0, 0, 0],
  [ 0, 0, 0, 0, 0,15,15,15, 0, 0, 0,15,15,15, 0, 0, 0, 0],
  [ 0, 0, 0, 0,14,14,14,14, 0, 0,14,14,14,14, 0, 0, 0, 0],
];

export const SPRITES = [
  {
    id: 'wizard',
    name: 'Wizard',
    palette: wizardPalette,
    grid: wizardGrid,
    orb: { col: 3, row: 1.4, color: '#F97316' },
  },
  // Add more characters here — each is just { id, name, palette, grid, orb? }.
];

// Auto-assign by order, cycling through the registry.
export function spriteForIndex(i) {
  return SPRITES[i % SPRITES.length];
}
