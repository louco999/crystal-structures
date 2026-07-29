import type { ElementSymbol } from './types';

/** Display ball radius (Å) — ionic radii scaled for visual clarity. */
export const DISPLAY_RADIUS: Record<ElementSymbol, number> = {
  O: 0.72,
  Mn: 0.9,
  Fe: 0.78,
  Nb: 0.82,
  La: 1.12,
  Ni: 0.74,
  Mg: 0.86,
  Al: 0.68,
  Re: 0.72,
};

/** Covalent radii (Å) for bond detection. */
export const COVALENT_RADIUS: Record<ElementSymbol, number> = {
  O: 0.66,
  Mn: 1.39,
  Fe: 1.32,
  Nb: 1.37,
  La: 1.87,
  Ni: 1.24,
  Mg: 1.41,
  Al: 1.21,
  Re: 1.31,
};

/**
 * Pretty scientific palette — saturated but not neon,
 * tuned for dark studio background.
 */
export const ELEMENT_COLOR: Record<ElementSymbol, string> = {
  O: '#ff6b6b',
  Mn: '#a55eea',
  Fe: '#fd9644',
  Nb: '#2bcbba',
  La: '#4bcffa',
  Ni: '#26de81',
  Mg: '#20bf6b',
  Al: '#d1d8e0',
  Re: '#fed330',
};

export const ELEMENT_EMISSIVE: Record<ElementSymbol, string> = {
  O: '#3d1010',
  Mn: '#2a1040',
  Fe: '#3d1a08',
  Nb: '#0a2a28',
  La: '#0a2030',
  Ni: '#0a2818',
  Mg: '#0a2418',
  Al: '#1a1c20',
  Re: '#3d3008',
};

export const ELEMENT_NAME: Record<ElementSymbol, string> = {
  O: 'Oxygen',
  Mn: 'Manganese',
  Fe: 'Iron',
  Nb: 'Niobium',
  La: 'Lanthanum',
  Ni: 'Nickel',
  Mg: 'Magnesium',
  Al: 'Aluminum',
  Re: 'Rhenium',
};

export const ALL_ELEMENTS: ElementSymbol[] = [
  'O',
  'Mn',
  'Fe',
  'Nb',
  'La',
  'Ni',
  'Mg',
  'Al',
  'Re',
];
