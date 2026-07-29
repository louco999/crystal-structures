import type {
  CartAtom,
  CrystalStructure,
  ElementSymbol,
  Polyhedron,
} from './types';
import { COVALENT_RADIUS } from './elements';
import { fracToCart, latticeMatrix } from './geometry';

/**
 * Build coordination polyhedra for selected center elements bonded to O.
 * Enumerates lattice images of each O so octahedra complete in small cells
 * (e.g. ReO₃ 1×1×1 has only 3 unique O sites but 6 ligand vertices).
 */
export function buildPolyhedra(
  atoms: CartAtom[],
  structure: CrystalStructure,
  nx: number,
  ny: number,
  nz: number,
  centerElements: ElementSymbol[],
  bondScale = 1.28,
  maxBond = 3.5,
): Polyhedron[] {
  const centers = new Set(centerElements);
  const result: Polyhedron[] = [];

  const superL = {
    a: structure.lattice.a * nx,
    b: structure.lattice.b * ny,
    c: structure.lattice.c * nz,
    alpha: structure.lattice.alpha,
    beta: structure.lattice.beta,
    gamma: structure.lattice.gamma,
  };
  const M = latticeMatrix(superL);

  // Neighbor images to complete coordination shells
  const images: [number, number, number][] = [];
  for (let ix = -1; ix <= 1; ix++)
    for (let iy = -1; iy <= 1; iy++)
      for (let iz = -1; iz <= 1; iz++) images.push([ix, iy, iz]);

  for (let i = 0; i < atoms.length; i++) {
    const c = atoms[i];
    if (!centers.has(c.element)) continue;

    const ligands: number[] = [];
    const vertices: [number, number, number][] = [];
    const rc = COVALENT_RADIUS[c.element];
    const rO = COVALENT_RADIUS.O;
    let cutoff = (rc + rO) * bondScale;
    if (c.element === 'La') cutoff *= 1.18;
    if (c.element === 'Mn') cutoff *= 1.08;
    cutoff = Math.min(cutoff, maxBond);

    for (let j = 0; j < atoms.length; j++) {
      if (atoms[j].element !== 'O') continue;
      for (const [ix, iy, iz] of images) {
        const shift = fracToCart([ix, iy, iz], M);
        const px = atoms[j].position[0] + shift[0];
        const py = atoms[j].position[1] + shift[1];
        const pz = atoms[j].position[2] + shift[2];
        const dx = px - c.position[0];
        const dy = py - c.position[1];
        const dz = pz - c.position[2];
        const d = Math.hypot(dx, dy, dz);
        if (d > 0.45 && d <= cutoff) {
          // de-duplicate nearly identical vertices
          let dup = false;
          for (const v of vertices) {
            if (Math.hypot(v[0] - px, v[1] - py, v[2] - pz) < 0.15) {
              dup = true;
              break;
            }
          }
          if (!dup) {
            ligands.push(j);
            vertices.push([px, py, pz]);
          }
        }
      }
    }

    if (ligands.length < 3) continue;

    const faces = convexHullFaces(vertices);
    if (!faces.length) continue;

    result.push({
      centerIndex: i,
      ligandIndices: ligands,
      vertices,
      faces,
      element: c.element,
    });
  }

  return result;
}

function convexHullFaces(pts: [number, number, number][]): number[][] {
  const n = pts.length;
  if (n < 3) return [];
  if (n === 3) return [[0, 1, 2]];
  if (n === 4) {
    return [
      [0, 1, 2],
      [0, 1, 3],
      [0, 2, 3],
      [1, 2, 3],
    ];
  }

  const faces: number[][] = [];
  const seen = new Set<string>();
  const cx = pts.reduce((s, p) => s + p[0], 0) / n;
  const cy = pts.reduce((s, p) => s + p[1], 0) / n;
  const cz = pts.reduce((s, p) => s + p[2], 0) / n;

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        const ni = normal(pts[i], pts[j], pts[k]);
        if (ni[0] === 0 && ni[1] === 0 && ni[2] === 0) continue;
        const d0 = dot(ni, pts[i]);
        let pos = 0;
        let neg = 0;
        for (let t = 0; t < n; t++) {
          if (t === i || t === j || t === k) continue;
          const s = dot(ni, pts[t]) - d0;
          if (s > 1e-5) pos++;
          else if (s < -1e-5) neg++;
        }
        if (pos === 0 || neg === 0) {
          const mid: [number, number, number] = [
            (pts[i][0] + pts[j][0] + pts[k][0]) / 3,
            (pts[i][1] + pts[j][1] + pts[k][1]) / 3,
            (pts[i][2] + pts[j][2] + pts[k][2]) / 3,
          ];
          const toMid: [number, number, number] = [
            mid[0] - cx,
            mid[1] - cy,
            mid[2] - cz,
          ];
          let tri = [i, j, k];
          if (dot(ni, toMid) < 0) tri = [i, k, j];
          const key = tri
            .slice()
            .sort((a, b) => a - b)
            .join('-');
          if (!seen.has(key)) {
            seen.add(key);
            faces.push(tri);
          }
        }
      }
    }
  }
  return faces;
}

function normal(
  a: [number, number, number],
  b: [number, number, number],
  c: [number, number, number],
): [number, number, number] {
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    uz = b[2] - a[2];
  const vx = c[0] - a[0],
    vy = c[1] - a[1],
    vz = c[2] - a[2];
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

function dot(
  a: [number, number, number],
  b: [number, number, number],
): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
