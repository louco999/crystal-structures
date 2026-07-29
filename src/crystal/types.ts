export type ElementSymbol =
  | 'O'
  | 'Mn'
  | 'Fe'
  | 'Nb'
  | 'La'
  | 'Ni'
  | 'Mg'
  | 'Al'
  | 'Re';

export interface Lattice {
  a: number;
  b: number;
  c: number;
  alpha: number;
  beta: number;
  gamma: number;
}

/** Fractional coordinates of one atom in the unit cell (already expanded). */
export interface Site {
  element: ElementSymbol;
  /** Fractional x,y,z in [0,1) of the conventional cell */
  frac: [number, number, number];
  label?: string;
  occupancy?: number;
}

export interface CrystalStructure {
  id: string;
  formula: string;
  name: string;
  nameZh: string;
  spaceGroup: string;
  lattice: Lattice;
  sites: Site[];
  /** Preferred polyhedron centers (cations that form polyhedra with O) */
  polyhedraCenters: ElementSymbol[];
  description: string;
  descriptionZh: string;
  references?: string[];
}

export interface CartAtom {
  id: string;
  element: ElementSymbol;
  label: string;
  /** Cartesian Å */
  position: [number, number, number];
  occupancy: number;
  /** original unit-cell site index before expand */
  siteIndex: number;
  /** supercell image ijk */
  image: [number, number, number];
}

export interface Bond {
  a: number;
  b: number;
  length: number;
}

export interface Polyhedron {
  centerIndex: number;
  ligandIndices: number[];
  /** Cartesian vertices of ligands for mesh */
  vertices: [number, number, number][];
  faces: number[][];
  element: ElementSymbol;
}
