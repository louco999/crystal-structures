export type ElementSymbol = string;

export type RenderStyle =
  | 'polyhedral'
  | 'ball-stick'
  | 'space-filling'
  | 'wireframe';

export type PaletteId = 'vesta' | 'nature' | 'cpk';
export type ThemeId = 'paper' | 'dark';
export type LanguageMode = 'en' | 'bilingual';
export type ViewPreset = 'a' | 'b' | 'c' | '110' | '111' | 'iso';
export type ExportBg = 'paper' | 'transparent' | 'dark';

export interface Lattice {
  a: number;
  b: number;
  c: number;
  alpha: number;
  beta: number;
  gamma: number;
}

export interface ColorMix {
  secondaryElement: ElementSymbol;
  /** Weight of secondaryElement in [0, 1] */
  weight: number;
}

/** Fractional coordinates of one atom in the conventional unit cell. */
export interface Site {
  element: ElementSymbol;
  /** Fractional x,y,z in [0,1) of the conventional cell */
  frac: [number, number, number];
  label?: string;
  wyckoff?: string;
  occupancy?: number;
  /** Optional mixed-occupancy tinting (e.g., MgAl2O4 spinel inversion) */
  colorMix?: ColorMix;
}

export interface StructureBadge {
  labelEn: string;
  labelZh: string;
  value: string;
  accent?: 'default' | 'sc' | 'polar' | 'collapse';
}

export interface CrystalStructure {
  id: string;
  formula: string;
  formulaPlain: string;
  name: string;
  nameZh: string;
  spaceGroup: string;
  spaceGroupNumber?: number;
  z: number;
  lattice: Lattice;
  sites: Site[];
  /** Preferred polyhedron centers (cations forming polyhedra with anions) */
  polyhedraCenters: ElementSymbol[];
  /** Optional subset of cations that draw sticks by default (e.g. Ni in La3Ni2O7) */
  defaultBondCenters?: ElementSymbol[];
  description: string;
  descriptionZh: string;
  references?: string[];
  isCustomCif?: boolean;
  /** Optional crystallographic fractional direction of spontaneous polarization */
  polarizationAxis?: [number, number, number];
  /** Live physics readout badges for HUD */
  liveMetrics?: StructureBadge[];
  /** Suggested default crystallographic projection */
  defaultView?: ViewPreset;
}

export interface CartAtom {
  id: string;
  element: ElementSymbol;
  label: string;
  wyckoff?: string;
  /** Crystallographic Cartesian coordinates (Å, centered at supercell midpoint) */
  crystPos: [number, number, number];
  /** Three.js Y-up right-handed world coordinates (Å, c-axis along +Y) */
  position: [number, number, number];
  /** Fractional coordinates in the unit cell (may include image integer shifts) */
  frac: [number, number, number];
  occupancy: number;
  siteIndex: number;
  image: [number, number, number];
  colorMix?: ColorMix;
  /** True if atom is a boundary-completion or polyhedron-vertex image */
  isBoundary?: boolean;
}

export interface BondSegment {
  a: number;
  b: number;
  aPos: [number, number, number];
  bPos: [number, number, number];
  aElement: ElementSymbol;
  bElement: ElementSymbol;
  aColorMix?: ColorMix;
  bColorMix?: ColorMix;
  length: number;
}

export interface Polyhedron {
  centerIndex: number;
  centerPos: [number, number, number];
  ligandIndices: number[];
  /** World-space (Three.js) ligand positions */
  vertices: [number, number, number][];
  /** Outward-oriented triangular faces */
  faces: [number, number, number][];
  /** Deduplicated geometric edge pairs into vertices */
  edges: [number, number][];
  element: ElementSymbol;
  centerLabel: string;
  colorMix?: ColorMix;
  bondLengths: number[];
  meanBondLength: number;
  minBondLength: number;
  maxBondLength: number;
  /** Baur distortion index D = (1/n) * sum(|d_i - d_mean| / d_mean) */
  baurDistortion: number;
  /** Exact polyhedral volume (Å^3) */
  volume: number;
}

export interface PolyhedronStats {
  key: string;
  element: ElementSymbol;
  label: string;
  colorMix?: ColorMix;
  count: number;
  cn: number;
  meanBond: number;
  minBond: number;
  maxBond: number;
  baurDistortion: number;
  volume: number;
}
