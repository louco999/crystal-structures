import { COVALENT_RADIUS } from './elements';
import { fracToCart, latticeMatrix } from './geometry';
import type { Bond, CartAtom, CrystalStructure, ElementSymbol } from './types';

const METALS = new Set<ElementSymbol>([
  'Mn',
  'Fe',
  'Nb',
  'La',
  'Ni',
  'Mg',
  'Al',
  'Re',
]);

export interface BondWithOffset extends Bond {
  /** Image-adjusted endpoint for drawing (Cartesian of ligand near center). */
  bPos: [number, number, number];
}

/**
 * Metal–oxygen bonds; enumerates lattice images so each M–O contact is drawn
 * (important for corner-sharing frameworks like ReO₃).
 */
export function findBonds(
  atoms: CartAtom[],
  structure: CrystalStructure,
  nx: number,
  ny: number,
  nz: number,
  scale = 1.18,
  maxLength = 3.4,
): BondWithOffset[] {
  const bonds: BondWithOffset[] = [];
  const superL = {
    a: structure.lattice.a * nx,
    b: structure.lattice.b * ny,
    c: structure.lattice.c * nz,
    alpha: structure.lattice.alpha,
    beta: structure.lattice.beta,
    gamma: structure.lattice.gamma,
  };
  const M = latticeMatrix(superL);

  const images: [number, number, number][] = [];
  for (let ix = -1; ix <= 1; ix++)
    for (let iy = -1; iy <= 1; iy++)
      for (let iz = -1; iz <= 1; iz++) images.push([ix, iy, iz]);

  const n = atoms.length;
  // Only draw from metal → oxygen to avoid double-counting
  for (let i = 0; i < n; i++) {
    const ai = atoms[i];
    if (!METALS.has(ai.element)) continue;
    const ri = COVALENT_RADIUS[ai.element];

    for (let j = 0; j < n; j++) {
      const aj = atoms[j];
      if (aj.element !== 'O') continue;
      const rj = COVALENT_RADIUS.O;
      let cutoff = (ri + rj) * scale;
      if (ai.element === 'La') cutoff *= 1.12;
      cutoff = Math.min(cutoff, maxLength);

      for (const [ix, iy, iz] of images) {
        const shift = fracToCart([ix, iy, iz], M);
        const px = aj.position[0] + shift[0];
        const py = aj.position[1] + shift[1];
        const pz = aj.position[2] + shift[2];
        const dx = px - ai.position[0];
        const dy = py - ai.position[1];
        const dz = pz - ai.position[2];
        const d = Math.hypot(dx, dy, dz);
        if (d > 0.4 && d <= cutoff) {
          bonds.push({
            a: i,
            b: j,
            length: d,
            bPos: [px, py, pz],
          });
        }
      }
    }
  }
  return bonds;
}
