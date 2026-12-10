import type { ColorMix, ElementSymbol, PaletteId } from './types';

export interface ElementInfo {
  symbol: string;
  z: number;
  mass: number;
  name: string;
  nameZh: string;
  /** Covalent radius (Å) for bond detection */
  covalentRadius: number;
  /** Scaled ball radius for Ball-and-Stick / Polyhedral view (Å) */
  displayRadius: number;
  /** Van der Waals / ionic space-filling radius (Å) */
  vdwRadius: number;
  /** True for common polyhedron-forming anions */
  isAnion?: boolean;
  /** True for metallic / transition-metal lustrous shading */
  isMetal?: boolean;
  colors: Record<PaletteId, string>;
}

const DEFAULT_ELEMENT: ElementInfo = {
  symbol: 'X',
  z: 0,
  mass: 50,
  name: 'Element',
  nameZh: '元素',
  covalentRadius: 1.35,
  displayRadius: 0.78,
  vdwRadius: 1.7,
  isMetal: true,
  colors: {
    vesta: '#64748b',
    nature: '#64748b',
    cpk: '#909090',
  },
};

type CompactEl = [
  symbol: string,
  z: number,
  mass: number,
  name: string,
  nameZh: string,
  cov: number,
  disp: number,
  vdw: number,
  vesta: string,
  nature: string,
  cpk: string,
  flags?: 'A' | 'M',
];

/**
 * Publication-calibrated periodic table (Z = 1..92).
 * Palettes:
 *  - vesta: VESTA Classic publication mineral/ceramic colors
 *  - nature: Colorblind-safe muted editorial jewel tones
 *  - cpk: Standard Jmol / CPK colors
 */
const COMPACT_TABLE: CompactEl[] = [
  ['H', 1, 1.008, 'Hydrogen', '氢', 0.31, 0.38, 1.2, '#f1f5f9', '#e2e8f0', '#ffffff', 'A'],
  ['He', 2, 4.0026, 'Helium', '氦', 0.28, 0.42, 1.4, '#d9ffff', '#cbd5e1', '#d9ffff'],
  ['Li', 3, 6.94, 'Lithium', '锂', 1.28, 0.78, 1.82, '#84cc16', '#65a30d', '#cc80ff', 'M'],
  ['Be', 4, 9.0122, 'Beryllium', '铍', 0.96, 0.62, 1.53, '#65a30d', '#4d7c0f', '#c2ff00', 'M'],
  ['B', 5, 10.81, 'Boron', '硼', 0.84, 0.58, 1.92, '#22c55e', '#16a34a', '#ffb5b5'],
  ['C', 6, 12.011, 'Carbon', '碳', 0.76, 0.56, 1.7, '#475569', '#334155', '#909090', 'A'],
  ['N', 7, 14.007, 'Nitrogen', '氮', 0.71, 0.54, 1.55, '#3b82f6', '#2563eb', '#3050f8', 'A'],
  // Hero element: Oxygen — crisp ceramic crimson-red
  ['O', 8, 15.999, 'Oxygen', '氧', 0.66, 0.52, 1.4, '#e02f2f', '#c93b3b', '#ff0d0d', 'A'],
  ['F', 9, 18.998, 'Fluorine', '氟', 0.57, 0.5, 1.47, '#7dd3fc', '#38bdf8', '#90e050', 'A'],
  ['Ne', 10, 20.18, 'Neon', '氖', 0.58, 0.54, 1.54, '#b3e3f5', '#93c5fd', '#b3e3f5'],
  ['Na', 11, 22.99, 'Sodium', '钠', 1.66, 0.98, 2.27, '#eab308', '#ca8a04', '#ab5cf2', 'M'],
  // Hero element: Magnesium — VESTA warm amber-orange (MgO4 tetrahedra pop cleanly!)
  ['Mg', 12, 24.305, 'Magnesium', '镁', 1.41, 0.76, 1.73, '#eb8c1e', '#d97706', '#8aff00', 'M'],
  // Hero element: Aluminum — VESTA crisp cobalt/steel-blue (AlO6 octahedra)
  ['Al', 13, 26.982, 'Aluminum', '铝', 1.21, 0.68, 1.84, '#5487c8', '#3b73a5', '#bfa6a6', 'M'],
  ['Si', 14, 28.085, 'Silicon', '硅', 1.11, 0.66, 2.1, '#2563eb', '#1d4ed8', '#f0c8a0'],
  ['P', 15, 30.974, 'Phosphorus', '磷', 1.07, 0.66, 1.8, '#a855f7', '#9333ea', '#ff8000', 'A'],
  ['S', 16, 32.06, 'Sulfur', '硫', 1.05, 0.68, 1.8, '#eab308', '#ca8a04', '#ffff30', 'A'],
  ['Cl', 17, 35.45, 'Chlorine', '氯', 1.02, 0.66, 1.75, '#16a34a', '#15803d', '#1ff01f', 'A'],
  ['Ar', 18, 39.948, 'Argon', '氩', 1.06, 0.7, 1.88, '#80d1e3', '#67e8f9', '#80d1e3'],
  ['K', 19, 39.098, 'Potassium', '钾', 2.03, 1.12, 2.75, '#a855f7', '#7e22ce', '#8f40d4', 'M'],
  ['Ca', 20, 40.078, 'Calcium', '钙', 1.76, 0.98, 2.31, '#38bdf8', '#0284c7', '#3dff00', 'M'],
  ['Sc', 21, 44.956, 'Scandium', '钪', 1.7, 0.86, 2.11, '#a78bfa', '#7c3aed', '#e6e6e6', 'M'],
  ['Ti', 22, 47.867, 'Titanium', '钛', 1.6, 0.78, 2.0, '#60a5fa', '#2563eb', '#bfc2c7', 'M'],
  ['V', 23, 50.942, 'Vanadium', '钒', 1.53, 0.76, 1.92, '#ef4444', '#dc2626', '#a6a6ab', 'M'],
  ['Cr', 24, 51.996, 'Chromium', '铬', 1.39, 0.74, 1.89, '#6366f1', '#4f46e5', '#8a99c7', 'M'],
  // Hero element: Manganese — VESTA royal violet-purple
  ['Mn', 25, 54.938, 'Manganese', '锰', 1.39, 0.8, 1.97, '#8c4cd6', '#7c4d9c', '#9c7ac7', 'M'],
  // Hero element: Iron — VESTA warm burnt-sienna / copper-ochre
  ['Fe', 26, 55.845, 'Iron', '铁', 1.32, 0.74, 1.94, '#d9722c', '#c7662a', '#e06633', 'M'],
  ['Co', 27, 58.933, 'Cobalt', '钴', 1.26, 0.74, 1.92, '#2563eb', '#1d4ed8', '#f090a0', 'M'],
  // Hero element: Nickel — VESTA luminous emerald-jade (NiO6 bilayer hero!)
  ['Ni', 28, 58.693, 'Nickel', '镍', 1.24, 0.72, 1.63, '#229a62', '#1d8a68', '#50d050', 'M'],
  ['Cu', 29, 63.546, 'Copper', '铜', 1.32, 0.76, 1.4, '#c2410c', '#9a3412', '#c88033', 'M'],
  ['Zn', 30, 65.38, 'Zinc', '锌', 1.22, 0.74, 1.39, '#64748b', '#475569', '#7d80b0', 'M'],
  ['Ga', 31, 69.723, 'Gallium', '镓', 1.22, 0.74, 1.87, '#10b981', '#059669', '#c28f8f', 'M'],
  ['Ge', 32, 72.63, 'Germanium', '锗', 1.2, 0.72, 2.11, '#64748b', '#475569', '#668f8f'],
  ['As', 33, 74.922, 'Arsenic', '砷', 1.19, 0.72, 1.85, '#9333ea', '#7e22ce', '#bd80e3', 'A'],
  ['Se', 34, 78.971, 'Selenium', '硒', 1.2, 0.72, 1.9, '#84cc16', '#65a30d', '#ffa100', 'A'],
  ['Br', 35, 79.904, 'Bromine', '溴', 1.2, 0.72, 1.85, '#991b1b', '#7f1d1d', '#a62929', 'A'],
  ['Rb', 37, 85.468, 'Rubidium', '铷', 2.2, 1.15, 3.03, '#7e22ce', '#6b21a8', '#702eb0', 'M'],
  ['Sr', 38, 87.62, 'Strontium', '锶', 1.95, 1.05, 2.49, '#16a34a', '#15803d', '#00ff00', 'M'],
  ['Y', 39, 88.906, 'Yttrium', '钇', 1.9, 0.96, 2.19, '#14b8a6', '#0d9488', '#94ffff', 'M'],
  ['Zr', 40, 91.224, 'Zirconium', '锆', 1.75, 0.84, 2.06, '#06b6d4', '#0891b2', '#94e0e0', 'M'],
  // Hero element: Niobium — VESTA deep teal-cyan
  ['Nb', 41, 92.906, 'Niobium', '铌', 1.64, 0.76, 2.07, '#15989b', '#268496', '#73c2c9', 'M'],
  ['Mo', 42, 95.95, 'Molybdenum', '钼', 1.54, 0.76, 2.09, '#7c3aed', '#6d28d9', '#54b5b5', 'M'],
  ['Ru', 44, 101.07, 'Ruthenium', '钌', 1.46, 0.76, 2.05, '#0e7490', '#155e75', '#248f8f', 'M'],
  ['Rh', 45, 102.91, 'Rhodium', '铑', 1.42, 0.76, 2.0, '#0284c7', '#0369a1', '#0a7d8c', 'M'],
  ['Pd', 46, 106.42, 'Palladium', '钯', 1.39, 0.76, 1.63, '#0369a1', '#075985', '#006985', 'M'],
  ['Ag', 47, 107.87, 'Silver', '银', 1.45, 0.82, 1.72, '#94a3b8', '#64748b', '#c0c0c0', 'M'],
  ['Cd', 48, 112.41, 'Cadmium', '镉', 1.44, 0.82, 1.58, '#d97706', '#b45309', '#ffd98f', 'M'],
  ['In', 49, 114.82, 'Indium', '铟', 1.42, 0.82, 1.93, '#a21caf', '#86198f', '#a67573', 'M'],
  ['Sn', 50, 118.71, 'Tin', '锡', 1.39, 0.8, 2.17, '#64748b', '#475569', '#668080', 'M'],
  ['Sb', 51, 121.76, 'Antimony', '锑', 1.39, 0.8, 2.06, '#9333ea', '#7e22ce', '#9e63b5'],
  ['Te', 52, 127.6, 'Tellurium', '碲', 1.38, 0.78, 2.06, '#b45309', '#92400e', '#d47a00', 'A'],
  ['I', 53, 126.9, 'Iodine', '碘', 1.39, 0.78, 1.98, '#7e22ce', '#6b21a8', '#940094', 'A'],
  ['Cs', 55, 132.91, 'Cesium', '铯', 2.44, 1.2, 3.43, '#6d28d9', '#5b21b6', '#57178f', 'M'],
  ['Ba', 56, 137.33, 'Barium', '钡', 2.15, 1.12, 2.68, '#15803d', '#166534', '#00c900', 'M'],
  // Hero element: Lanthanum — VESTA luminous sky-cerulean / turquoise
  ['La', 57, 138.91, 'Lanthanum', '镧', 2.07, 1.02, 2.4, '#29a5cc', '#468bb8', '#70d4ff', 'M'],
  ['Ce', 58, 140.12, 'Cerium', '铈', 2.04, 1.0, 2.35, '#eab308', '#ca8a04', '#ffffc7', 'M'],
  ['Pr', 59, 140.91, 'Praseodymium', '镨', 2.03, 1.0, 2.39, '#22c55e', '#16a34a', '#d9ffc7', 'M'],
  ['Nd', 60, 144.24, 'Neodymium', '钕', 2.01, 0.98, 2.29, '#10b981', '#059669', '#c7ffc7', 'M'],
  ['Sm', 62, 150.36, 'Samarium', '钐', 1.98, 0.96, 2.29, '#14b8a6', '#0d9488', '#8fffc7', 'M'],
  ['Eu', 63, 151.96, 'Europium', '铕', 1.98, 0.96, 2.33, '#06b6d4', '#0891b2', '#61ffc7', 'M'],
  ['Gd', 64, 157.25, 'Gadolinium', '钆', 1.96, 0.96, 2.37, '#0ea5e9', '#0284c7', '#45ffc7', 'M'],
  ['Tb', 65, 158.93, 'Terbium', '铽', 1.94, 0.94, 2.21, '#3b82f6', '#2563eb', '#30ffc7', 'M'],
  ['Dy', 66, 162.5, 'Dysprosium', '镝', 1.92, 0.94, 2.29, '#6366f1', '#4f46e5', '#1fffc7', 'M'],
  ['Ho', 67, 164.93, 'Holmium', '钬', 1.92, 0.94, 2.16, '#8b5cf6', '#7c3aed', '#00ff9c', 'M'],
  ['Er', 68, 167.26, 'Erbium', '铒', 1.89, 0.92, 2.35, '#a855f7', '#9333ea', '#00e675', 'M'],
  ['Yb', 70, 173.05, 'Ytterbium', '镱', 1.87, 0.92, 2.42, '#059669', '#047857', '#00bf38', 'M'],
  ['Lu', 71, 174.97, 'Lutetium', '镥', 1.87, 0.92, 2.21, '#0d9488', '#0f766e', '#00ab24', 'M'],
  ['Hf', 72, 178.49, 'Hafnium', '铪', 1.75, 0.84, 2.12, '#0284c7', '#0369a1', '#4dc2ff', 'M'],
  ['Ta', 73, 180.95, 'Tantalum', '钽', 1.7, 0.8, 2.17, '#0369a1', '#075985', '#4da6ff', 'M'],
  ['W', 74, 183.84, 'Tungsten', '钨', 1.62, 0.78, 2.1, '#1d4ed8', '#1e40af', '#2194d6', 'M'],
  // Hero element: Rhenium — VESTA regal cobalt-sapphire (ReO6 framework pops on white!)
  ['Re', 75, 186.21, 'Rhenium', '铼', 1.51, 0.76, 2.05, '#256fb8', '#2a6f97', '#267dab', 'M'],
  ['Os', 76, 190.23, 'Osmium', ' osmium', 1.44, 0.76, 2.0, '#1e40af', '#1e3a8a', '#266696', 'M'],
  ['Ir', 77, 192.22, 'Iridium', '铱', 1.41, 0.76, 2.0, '#1d4ed8', '#1e40af', '#175487', 'M'],
  ['Pt', 78, 195.08, 'Platinum', '铂', 1.36, 0.78, 1.75, '#94a3b8', '#64748b', '#d0d0e0', 'M'],
  ['Au', 79, 196.97, 'Gold', '金', 1.36, 0.8, 1.66, '#d97706', '#b45309', '#ffd123', 'M'],
  ['Hg', 80, 200.59, 'Mercury', '汞', 1.32, 0.82, 1.55, '#94a3b8', '#64748b', '#b8b8d0', 'M'],
  ['Tl', 81, 204.38, 'Thallium', '铊', 1.45, 0.9, 1.96, '#92400e', '#78350f', '#a6544d', 'M'],
  ['Pb', 82, 207.2, 'Lead', '铅', 1.46, 0.92, 2.02, '#475569', '#334155', '#575961', 'M'],
  ['Bi', 83, 208.98, 'Bismuth', '铋', 1.48, 0.92, 2.07, '#9333ea', '#7e22ce', '#9e4fb5', 'M'],
  ['Th', 90, 232.04, 'Thorium', '钍', 2.06, 1.0, 2.4, '#0284c7', '#0369a1', '#00baff', 'M'],
  ['U', 92, 238.03, 'Uranium', '铀', 1.96, 0.98, 2.4, '#0284c7', '#0369a1', '#008fff', 'M'],
];

export const ELEMENT_TABLE: Record<string, ElementInfo> = {};

for (const row of COMPACT_TABLE) {
  const [symbol, z, mass, name, nameZh, cov, disp, vdw, vesta, nature, cpk, flags] = row;
  ELEMENT_TABLE[symbol] = {
    symbol,
    z,
    mass,
    name,
    nameZh: nameZh.trim(),
    covalentRadius: cov,
    displayRadius: disp,
    vdwRadius: vdw,
    isAnion: flags === 'A',
    isMetal: flags === 'M',
    colors: { vesta, nature, cpk },
  };
}

/** Normalize element tokens like "Fe3+", "O2-", "Ni1" -> "Fe", "O", "Ni". */
export function normalizeElementSymbol(raw: string): ElementSymbol {
  const cleaned = raw.trim().replace(/[^A-Za-z]/g, '');
  if (!cleaned) return 'X';
  const two =
    cleaned.length >= 2
      ? cleaned[0].toUpperCase() + cleaned[1].toLowerCase()
      : '';
  if (two && ELEMENT_TABLE[two]) return two;
  const one = cleaned[0].toUpperCase();
  if (ELEMENT_TABLE[one]) return one;
  return two || one;
}

export function getElementInfo(el: ElementSymbol): ElementInfo {
  const sym = ELEMENT_TABLE[el] ? el : normalizeElementSymbol(el);
  return ELEMENT_TABLE[sym] ?? { ...DEFAULT_ELEMENT, symbol: sym, name: sym, nameZh: sym };
}

export function getElementColor(
  el: ElementSymbol,
  palette: PaletteId = 'vesta',
  colorMix?: ColorMix,
): string {
  const c1 = getElementInfo(el).colors[palette];
  if (!colorMix || colorMix.weight <= 0.001) return c1;
  const c2 = getElementInfo(colorMix.secondaryElement).colors[palette];
  return mixHexColors(c1, c2, colorMix.weight);
}

export function mixHexColors(hexA: string, hexB: string, t: number): string {
  const w = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.replace('#', ''), 16);
  const b = parseInt(hexB.replace('#', ''), 16);
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  const br = (b >> 16) & 255;
  const bg = (b >> 8) & 255;
  const bb = b & 255;
  const r = Math.round(ar + (br - ar) * w);
  const g = Math.round(ag + (bg - ag) * w);
  const bl = Math.round(ab + (bb - ab) * w);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

export function isAnionElement(el: ElementSymbol): boolean {
  return Boolean(getElementInfo(el).isAnion);
}

export function isMetalElement(el: ElementSymbol): boolean {
  return Boolean(getElementInfo(el).isMetal);
}
