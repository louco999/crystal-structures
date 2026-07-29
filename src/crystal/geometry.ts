import type { CartAtom, CrystalStructure, Lattice, Site } from './types';

const DEG = Math.PI / 180;

/** Build lattice vectors from cell parameters (Å). */
export function latticeMatrix(L: Lattice): [[number, number, number], [number, number, number], [number, number, number]] {
  const { a, b, c, alpha, beta, gamma } = L;
  const ca = Math.cos(alpha * DEG);
  const cb = Math.cos(beta * DEG);
  const cg = Math.cos(gamma * DEG);
  const sg = Math.sin(gamma * DEG);
  const v = Math.sqrt(
    Math.max(0, 1 - ca * ca - cb * cb - cg * cg + 2 * ca * cb * cg),
  );

  // a along x; b in xy; c in general
  const ax = a;
  const ay = 0;
  const az = 0;
  const bx = b * cg;
  const by = b * sg;
  const bz = 0;
  const cx = c * cb;
  const cy = c * (ca - cb * cg) / (sg || 1e-12);
  const cz = c * v / (sg || 1e-12);

  return [
    [ax, ay, az],
    [bx, by, bz],
    [cx, cy, cz],
  ];
}

export function fracToCart(
  frac: [number, number, number],
  M: ReturnType<typeof latticeMatrix>,
): [number, number, number] {
  const [a, b, c] = M;
  return [
    frac[0] * a[0] + frac[1] * b[0] + frac[2] * c[0],
    frac[0] * a[1] + frac[1] * b[1] + frac[2] * c[1],
    frac[0] * a[2] + frac[1] * b[2] + frac[2] * c[2],
  ];
}

function wrap01(x: number): number {
  const r = x % 1;
  return r < 0 ? r + 1 : r;
}

export interface ExpandResult {
  atoms: CartAtom[];
  /** Pre-centering origin offset (Å) so unit cell can share the same frame. */
  center: [number, number, number];
}

/** Expand sites into a supercell nx×ny×nz of Cartesian atoms. */
export function expandStructure(
  structure: CrystalStructure,
  nx: number,
  ny: number,
  nz: number,
): ExpandResult {
  const M = latticeMatrix(structure.lattice);
  const atoms: CartAtom[] = [];
  let id = 0;

  for (let ix = 0; ix < nx; ix++) {
    for (let iy = 0; iy < ny; iy++) {
      for (let iz = 0; iz < nz; iz++) {
        structure.sites.forEach((site: Site, siteIndex: number) => {
          const fx = wrap01(site.frac[0]) + ix;
          const fy = wrap01(site.frac[1]) + iy;
          const fz = wrap01(site.frac[2]) + iz;
          const position = fracToCart([fx, fy, fz], M);
          atoms.push({
            id: `a${id++}`,
            element: site.element,
            label: site.label ?? site.element,
            position,
            occupancy: site.occupancy ?? 1,
            siteIndex,
            image: [ix, iy, iz],
          });
        });
      }
    }
  }

  // Center by supercell geometric mid-point (stable with hide/show)
  const mid = fracToCart([nx / 2, ny / 2, nz / 2], M);
  const center: [number, number, number] = mid;
  for (const a of atoms) {
    a.position = [
      a.position[0] - center[0],
      a.position[1] - center[1],
      a.position[2] - center[2],
    ];
  }

  return { atoms, center };
}

export function cellDiagonal(L: Lattice): number {
  const M = latticeMatrix(L);
  const corners: [number, number, number][] = [];
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2; j++)
      for (let k = 0; k < 2; k++)
        corners.push(fracToCart([i, j, k], M));
  let max = 0;
  for (const p of corners) {
    const r = Math.hypot(p[0], p[1], p[2]);
    if (r > max) max = r;
  }
  return max;
}

/** Inverse of lattice matrix (columns = a,b,c) for fractional conversion. */
export function inverseLattice(
  M: ReturnType<typeof latticeMatrix>,
): [[number, number, number], [number, number, number], [number, number, number]] {
  const [[a00, a01, a02], [a10, a11, a12], [a20, a21, a22]] = [
    [M[0][0], M[1][0], M[2][0]],
    [M[0][1], M[1][1], M[2][1]],
    [M[0][2], M[1][2], M[2][2]],
  ];
  const det =
    a00 * (a11 * a22 - a12 * a21) -
    a01 * (a10 * a22 - a12 * a20) +
    a02 * (a10 * a21 - a11 * a20);
  const invDet = 1 / (det || 1e-12);
  return [
    [
      (a11 * a22 - a12 * a21) * invDet,
      (a02 * a21 - a01 * a22) * invDet,
      (a01 * a12 - a02 * a11) * invDet,
    ],
    [
      (a12 * a20 - a10 * a22) * invDet,
      (a00 * a22 - a02 * a20) * invDet,
      (a02 * a10 - a00 * a12) * invDet,
    ],
    [
      (a10 * a21 - a11 * a20) * invDet,
      (a01 * a20 - a00 * a21) * invDet,
      (a00 * a11 - a01 * a10) * invDet,
    ],
  ];
}

export function cartToFrac(
  cart: [number, number, number],
  Minv: ReturnType<typeof inverseLattice>,
): [number, number, number] {
  return [
    cart[0] * Minv[0][0] + cart[1] * Minv[0][1] + cart[2] * Minv[0][2],
    cart[0] * Minv[1][0] + cart[1] * Minv[1][1] + cart[2] * Minv[1][2],
    cart[0] * Minv[2][0] + cart[1] * Minv[2][1] + cart[2] * Minv[2][2],
  ];
}

function wrapDelta(f: number): number {
  let x = f % 1;
  if (x > 0.5) x -= 1;
  if (x < -0.5) x += 1;
  return x;
}

/**
 * Minimum-image Cartesian vector from a → b under supercell lattice
 * (nx,ny,nz multiples of the unit cell).
 */
export function minImageVector(
  a: [number, number, number],
  b: [number, number, number],
  unit: Lattice,
  nx: number,
  ny: number,
  nz: number,
): [number, number, number] {
  const superL: Lattice = {
    a: unit.a * nx,
    b: unit.b * ny,
    c: unit.c * nz,
    alpha: unit.alpha,
    beta: unit.beta,
    gamma: unit.gamma,
  };
  const M = latticeMatrix(superL);
  const Minv = inverseLattice(M);
  // positions are already centered; differences still work in same frame
  const d: [number, number, number] = [
    b[0] - a[0],
    b[1] - a[1],
    b[2] - a[2],
  ];
  const f = cartToFrac(d, Minv);
  const fw: [number, number, number] = [
    wrapDelta(f[0]),
    wrapDelta(f[1]),
    wrapDelta(f[2]),
  ];
  return fracToCart(fw, M);
}

export function minImageDistance(
  a: [number, number, number],
  b: [number, number, number],
  unit: Lattice,
  nx: number,
  ny: number,
  nz: number,
): number {
  const v = minImageVector(a, b, unit, nx, ny, nz);
  return Math.hypot(v[0], v[1], v[2]);
}
