import { getElementInfo } from './elements';
import type { CartAtom, CrystalStructure, Lattice, Site, ViewPreset } from './types';

const DEG = Math.PI / 180;
const AVOGADRO_A3 = 0.602214076; // N_A * 10^-24

export type Mat3 = [
  [number, number, number],
  [number, number, number],
  [number, number, number],
];

/**
 * Right-handed crystallographic Cartesian -> Three.js Y-up world transform:
 *   cryst +X (a) -> world +X (right)
 *   cryst +Y (b) -> world -Z (depth)
 *   cryst +Z (c) -> world +Y (vertical UP)
 * Determinant = +1 (strictly right-handed).
 */
export function crystToWorld(
  p: [number, number, number],
): [number, number, number] {
  return [p[0], p[2], -p[1]];
}

export function worldToCryst(
  p: [number, number, number],
): [number, number, number] {
  return [p[0], -p[2], p[1]];
}

/** Build lattice vectors [a_vec, b_vec, c_vec] in crystallographic Cartesian Å. */
export function latticeMatrix(L: Lattice): Mat3 {
  const { a, b, c, alpha, beta, gamma } = L;
  const ca = Math.cos(alpha * DEG);
  const cb = Math.cos(beta * DEG);
  const cg = Math.cos(gamma * DEG);
  const sg = Math.sin(gamma * DEG);
  const v = Math.sqrt(
    Math.max(0, 1 - ca * ca - cb * cb - cg * cg + 2 * ca * cb * cg),
  );

  const ax = a;
  const ay = 0;
  const az = 0;
  const bx = b * cg;
  const by = b * sg;
  const bz = 0;
  const cx = c * cb;
  const cy = (c * (ca - cb * cg)) / (sg || 1e-12);
  const cz = (c * v) / (sg || 1e-12);

  return [
    [ax, ay, az],
    [bx, by, bz],
    [cx, cy, cz],
  ];
}

export function cellVolume(L: Lattice): number {
  const { a, b, c, alpha, beta, gamma } = L;
  const ca = Math.cos(alpha * DEG);
  const cb = Math.cos(beta * DEG);
  const cg = Math.cos(gamma * DEG);
  const v = Math.sqrt(
    Math.max(0, 1 - ca * ca - cb * cb - cg * cg + 2 * ca * cb * cg),
  );
  return a * b * c * v;
}

/** Calculated crystallographic density (g/cm^3) from canonical unit-cell sites. */
export function cellDensity(structure: CrystalStructure): number {
  const vol = cellVolume(structure.lattice);
  if (vol <= 1e-6) return 0;
  let totalMass = 0;
  for (const site of structure.sites) {
    const occ = site.occupancy ?? 1;
    if (site.colorMix && site.colorMix.weight > 0) {
      const m1 = getElementInfo(site.element).mass;
      const m2 = getElementInfo(site.colorMix.secondaryElement).mass;
      const w = site.colorMix.weight;
      totalMass += occ * (m1 * (1 - w) + m2 * w);
    } else {
      totalMass += occ * getElementInfo(site.element).mass;
    }
  }
  return totalMass / (vol * AVOGADRO_A3);
}

export function fracToCart(
  frac: [number, number, number],
  M: Mat3,
): [number, number, number] {
  const [a, b, c] = M;
  return [
    frac[0] * a[0] + frac[1] * b[0] + frac[2] * c[0],
    frac[0] * a[1] + frac[1] * b[1] + frac[2] * c[1],
    frac[0] * a[2] + frac[1] * b[2] + frac[2] * c[2],
  ];
}

export function fracToWorld(
  frac: [number, number, number],
  M: Mat3,
  centerCryst: [number, number, number],
): [number, number, number] {
  const c = fracToCart(frac, M);
  return crystToWorld([
    c[0] - centerCryst[0],
    c[1] - centerCryst[1],
    c[2] - centerCryst[2],
  ]);
}

export function wrap01(x: number): number {
  let r = x % 1;
  if (r < 0) r += 1;
  if (r >= 1 - 1e-6) r = 0;
  return r;
}

export interface ExpandResult {
  atoms: CartAtom[];
  /** Center offset in crystallographic Cartesian Å (before crystToWorld). */
  centerCryst: [number, number, number];
  /** Supercell bounding sphere radius (Å). */
  boundingRadius: number;
}

/**
 * Expand unit-cell sites into an nx×ny×nz supercell.
 * When `includeBoundary` is true (VESTA standard), sites lying on the lower
 * cell boundary (frac ≈ 0) are duplicated onto the upper supercell face
 * (frac = n) so corners, edges, and faces appear crystallographically complete.
 */
export function expandStructure(
  structure: CrystalStructure,
  nx: number,
  ny: number,
  nz: number,
  includeBoundary = true,
): ExpandResult {
  const M = latticeMatrix(structure.lattice);
  const centerCryst = fracToCart([nx / 2, ny / 2, nz / 2], M);
  const atoms: CartAtom[] = [];
  const seen = new Set<string>();
  let id = 0;
  const eps = 0.004;

  const pushAtom = (
    site: Site,
    siteIndex: number,
    fx: number,
    fy: number,
    fz: number,
    image: [number, number, number],
    isBoundary: boolean,
  ) => {
    const key = `${Math.round(fx * 500)},${Math.round(fy * 500)},${Math.round(fz * 500)},${site.element}`;
    if (seen.has(key)) return;
    seen.add(key);

    const rawCryst = fracToCart([fx, fy, fz], M);
    const crystPos: [number, number, number] = [
      rawCryst[0] - centerCryst[0],
      rawCryst[1] - centerCryst[1],
      rawCryst[2] - centerCryst[2],
    ];
    const position = crystToWorld(crystPos);

    atoms.push({
      id: `a${id++}`,
      element: site.element,
      label: site.label ?? site.element,
      wyckoff: site.wyckoff,
      crystPos,
      position,
      frac: [fx, fy, fz],
      occupancy: site.occupancy ?? 1,
      siteIndex,
      image,
      colorMix: site.colorMix,
      isBoundary,
    });
  };

  for (let ix = 0; ix < nx; ix++) {
    for (let iy = 0; iy < ny; iy++) {
      for (let iz = 0; iz < nz; iz++) {
        structure.sites.forEach((site: Site, siteIndex: number) => {
          const u = wrap01(site.frac[0]);
          const v = wrap01(site.frac[1]);
          const w = wrap01(site.frac[2]);
          const fx = u + ix;
          const fy = v + iy;
          const fz = w + iz;
          pushAtom(site, siteIndex, fx, fy, fz, [ix, iy, iz], false);

          if (includeBoundary) {
            const dxOpts = u < eps && ix === 0 ? [0, nx] : [0];
            const dyOpts = v < eps && iy === 0 ? [0, ny] : [0];
            const dzOpts = w < eps && iz === 0 ? [0, nz] : [0];
            if (dxOpts.length > 1 || dyOpts.length > 1 || dzOpts.length > 1) {
              for (const ox of dxOpts) {
                for (const oy of dyOpts) {
                  for (const oz of dzOpts) {
                    if (ox === 0 && oy === 0 && oz === 0) continue;
                    pushAtom(
                      site,
                      siteIndex,
                      fx + ox,
                      fy + oy,
                      fz + oz,
                      [ix + ox, iy + oy, iz + oz],
                      true,
                    );
                  }
                }
              }
            }
          }
        });
      }
    }
  }

  // Compute bounding sphere radius from supercell corners + padding for polyhedra
  let maxR = 3;
  for (let i = 0; i <= 1; i++) {
    for (let j = 0; j <= 1; j++) {
      for (let k = 0; k <= 1; k++) {
        const p = fracToWorld([i * nx, j * ny, k * nz], M, centerCryst);
        const r = Math.hypot(p[0], p[1], p[2]);
        if (r > maxR) maxR = r;
      }
    }
  }
  for (const a of atoms) {
    const r = Math.hypot(a.position[0], a.position[1], a.position[2]) + 1.2;
    if (r > maxR) maxR = r;
  }

  return { atoms, centerCryst, boundingRadius: maxR };
}

/** Inverse of lattice matrix (columns = a,b,c) for fractional conversion. */
export function inverseLattice(M: Mat3): Mat3 {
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
  Minv: Mat3,
): [number, number, number] {
  return [
    cart[0] * Minv[0][0] + cart[1] * Minv[0][1] + cart[2] * Minv[0][2],
    cart[0] * Minv[1][0] + cart[1] * Minv[1][1] + cart[2] * Minv[1][2],
    cart[0] * Minv[2][0] + cart[1] * Minv[2][1] + cart[2] * Minv[2][2],
  ];
}

function norm3(v: [number, number, number]): [number, number, number] {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

/**
 * Compute exact unit camera direction (in Three.js world space) for canonical
 * crystallographic viewing projections [100], [010], [001], [110], [111], Iso
 * directly from the real lattice matrix M (works accurately for hexagonal,
 * monoclinic, triclinic, orthorhombic, and cubic cells).
 */
export function getProjectionDirection(
  preset: ViewPreset,
  L: Lattice,
): [number, number, number] {
  const M = latticeMatrix(L);
  const aW = norm3(crystToWorld(M[0]));
  const bW = norm3(crystToWorld(M[1]));
  const cW = norm3(crystToWorld(M[2]));

  let dir: [number, number, number];
  switch (preset) {
    case 'a':
      dir = aW;
      break;
    case 'b':
      dir = bW;
      break;
    case 'c': {
      // Slight non-singular offset along -bW so OrbitControls stays locked with +a right & +b up
      dir = norm3([
        cW[0] - bW[0] * 0.0012,
        cW[1] - bW[1] * 0.0012,
        cW[2] - bW[2] * 0.0012,
      ]);
      break;
    }
    case '110': {
      const v = crystToWorld(fracToCart([1, 1, 0], M));
      dir = norm3(v);
      break;
    }
    case '111': {
      const v = crystToWorld(fracToCart([1, 1, 1], M));
      dir = norm3(v);
      break;
    }
    case 'iso':
    default: {
      // Heroic VESTA 3/4 view: mostly along +a (revealing bc tilts) with depth in -b and gentle elevation in +c
      dir = norm3([
        aW[0] * 0.92 - bW[0] * 0.42 + cW[0] * 0.28,
        aW[1] * 0.92 - bW[1] * 0.42 + cW[1] * 0.28,
        aW[2] * 0.92 - bW[2] * 0.42 + cW[2] * 0.28,
      ]);
      break;
    }
  }
  return dir;
}

/** Unit lattice basis vectors in Three.js world space (for 3D Axis Triad). */
export function getWorldLatticeBasis(L: Lattice): {
  a: [number, number, number];
  b: [number, number, number];
  c: [number, number, number];
} {
  const M = latticeMatrix(L);
  return {
    a: norm3(crystToWorld(M[0])),
    b: norm3(crystToWorld(M[1])),
    c: norm3(crystToWorld(M[2])),
  };
}
