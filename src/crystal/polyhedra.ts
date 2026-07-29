import type {
  CartAtom,
  CrystalStructure,
  ElementSymbol,
  Polyhedron,
} from './types';
import { fracToCart, latticeMatrix } from './geometry';

/** Typical first-shell CN for oxide polyhedra (hard cap). */
const MAX_CN: Partial<Record<ElementSymbol, number>> = {
  Mg: 4,
  Al: 6,
  Re: 6,
  Ni: 6,
  Fe: 6,
  Nb: 6,
  Mn: 6,
  La: 9,
};

/** Soft distance windows (Å) — first shell only. */
const MAX_BOND: Partial<Record<ElementSymbol, number>> = {
  Mg: 2.35,
  Al: 2.25,
  Re: 2.2,
  Ni: 2.45,
  Fe: 2.4,
  Nb: 2.4,
  Mn: 2.5,
  La: 3.05,
};

/**
 * Build coordination polyhedra for selected center elements bonded to O.
 *
 * Strategy:
 *  1. Enumerate lattice images of O (complete shells in small cells).
 *  2. Keep first coordination shell via distance gap + element CN cap.
 *  3. Convex hull of ligand vertices → faces.
 */
export function buildPolyhedra(
  atoms: CartAtom[],
  structure: CrystalStructure,
  nx: number,
  ny: number,
  nz: number,
  centerElements: ElementSymbol[],
  _bondScale = 1.28,
  _maxBond = 3.5,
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

  const images: [number, number, number][] = [];
  for (let ix = -1; ix <= 1; ix++)
    for (let iy = -1; iy <= 1; iy++)
      for (let iz = -1; iz <= 1; iz++) images.push([ix, iy, iz]);

  for (let i = 0; i < atoms.length; i++) {
    const c = atoms[i];
    if (!centers.has(c.element)) continue;

    type Hit = { j: number; pos: [number, number, number]; d: number };
    const hits: Hit[] = [];
    const hardMax = MAX_BOND[c.element] ?? 2.6;

    for (let j = 0; j < atoms.length; j++) {
      if (atoms[j].element !== 'O') continue;
      for (const [ix, iy, iz] of images) {
        const shift = fracToCart([ix, iy, iz], M);
        const px = atoms[j].position[0] + shift[0];
        const py = atoms[j].position[1] + shift[1];
        const pz = atoms[j].position[2] + shift[2];
        const d = Math.hypot(
          px - c.position[0],
          py - c.position[1],
          pz - c.position[2],
        );
        if (d > 0.5 && d <= hardMax) {
          hits.push({ j, pos: [px, py, pz], d });
        }
      }
    }

    if (hits.length < 3) continue;

    // Sort by distance; take first shell (gap detection + CN cap)
    hits.sort((a, b) => a.d - b.d);

    // De-duplicate nearly identical positions
    const uniq: Hit[] = [];
    for (const h of hits) {
      if (
        uniq.some(
          (u) =>
            Math.hypot(
              u.pos[0] - h.pos[0],
              u.pos[1] - h.pos[1],
              u.pos[2] - h.pos[2],
            ) < 0.12,
        )
      ) {
        continue;
      }
      uniq.push(h);
    }

    const cnCap = MAX_CN[c.element] ?? 8;
    const shell: Hit[] = [];
    for (let k = 0; k < uniq.length && shell.length < cnCap; k++) {
      if (shell.length === 0) {
        shell.push(uniq[k]);
        continue;
      }
      const d0 = shell[0].d;
      const dPrev = shell[shell.length - 1].d;
      const d = uniq[k].d;
      // Gap: jump > 0.45 Å after first shell → stop
      if (d - dPrev > 0.45 && shell.length >= 3) break;
      // Also stop if much longer than shortest bond
      if (d > d0 * 1.35 && shell.length >= 4) break;
      shell.push(uniq[k]);
    }

    if (shell.length < 3) continue;

    const vertices = shell.map((h) => h.pos);
    const ligands = shell.map((h) => h.j);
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
    // oriented tetrahedron faces
    const faces: number[][] = [
      [0, 1, 2],
      [0, 1, 3],
      [0, 2, 3],
      [1, 2, 3],
    ];
    const cx = pts.reduce((s, p) => s + p[0], 0) / n;
    const cy = pts.reduce((s, p) => s + p[1], 0) / n;
    const cz = pts.reduce((s, p) => s + p[2], 0) / n;
    return faces.map(([i, j, k]) => {
      const ni = normal(pts[i], pts[j], pts[k]);
      const mid: [number, number, number] = [
        (pts[i][0] + pts[j][0] + pts[k][0]) / 3 - cx,
        (pts[i][1] + pts[j][1] + pts[k][1]) / 3 - cy,
        (pts[i][2] + pts[j][2] + pts[k][2]) / 3 - cz,
      ];
      return dot(ni, mid) < 0 ? [i, k, j] : [i, j, k];
    });
  }

  // Regular polyhedra: prefer combinatorial faces for 6-coordinate octahedron
  if (n === 6) {
    const oct = octahedronFaces(pts);
    if (oct) return oct;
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
        let maxAbs = 0;
        for (let t = 0; t < n; t++) {
          if (t === i || t === j || t === k) continue;
          const s = dot(ni, pts[t]) - d0;
          maxAbs = Math.max(maxAbs, Math.abs(s));
          if (s > 1e-4) pos++;
          else if (s < -1e-4) neg++;
        }
        // Planar face: all other points on one side (or nearly coplanar)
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
        void maxAbs;
      }
    }
  }
  return faces;
}

/** Build 8 triangular faces of a (possibly distorted) octahedron. */
function octahedronFaces(
  pts: [number, number, number][],
): number[][] | null {
  // Find three nearly orthogonal axes through center
  const n = pts.length;
  if (n !== 6) return null;
  const cx = pts.reduce((s, p) => s + p[0], 0) / n;
  const cy = pts.reduce((s, p) => s + p[1], 0) / n;
  const cz = pts.reduce((s, p) => s + p[2], 0) / n;

  // Pair opposite vertices (max distance from each other among pairs through center)
  const used = new Set<number>();
  const poles: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    if (used.has(i)) continue;
    let best = -1;
    let bestDot = 1;
    const vi: [number, number, number] = [
      pts[i][0] - cx,
      pts[i][1] - cy,
      pts[i][2] - cz,
    ];
    const li = Math.hypot(...vi) || 1;
    for (let j = 0; j < n; j++) {
      if (j === i || used.has(j)) continue;
      const vj: [number, number, number] = [
        pts[j][0] - cx,
        pts[j][1] - cy,
        pts[j][2] - cz,
      ];
      const lj = Math.hypot(...vj) || 1;
      const d =
        (vi[0] * vj[0] + vi[1] * vj[1] + vi[2] * vj[2]) / (li * lj);
      if (d < bestDot) {
        bestDot = d;
        best = j;
      }
    }
    if (best < 0 || bestDot > -0.15) return null;
    used.add(i);
    used.add(best);
    poles.push([i, best]);
  }
  if (poles.length !== 3) return null;

  // Equatorial ring: the four endpoints of two axes; order by angle around third
  const [axA, axB, axC] = poles;
  // Use axis C as "up", order A+, B+, A−, B− around
  const up = axC;
  const ring = [axA[0], axB[0], axA[1], axB[1]];
  // Sort ring by angle around center with up direction
  const upV: [number, number, number] = [
    pts[up[0]][0] - pts[up[1]][0],
    pts[up[0]][1] - pts[up[1]][1],
    pts[up[0]][2] - pts[up[1]][2],
  ];
  const upN = Math.hypot(...upV) || 1;
  upV[0] /= upN;
  upV[1] /= upN;
  upV[2] /= upN;

  // pick ref in plane
  const r0: [number, number, number] = [
    pts[ring[0]][0] - cx,
    pts[ring[0]][1] - cy,
    pts[ring[0]][2] - cz,
  ];
  const angles = ring.map((idx) => {
    const v: [number, number, number] = [
      pts[idx][0] - cx,
      pts[idx][1] - cy,
      pts[idx][2] - cz,
    ];
    // project orthogonal to up
    const dotU = v[0] * upV[0] + v[1] * upV[1] + v[2] * upV[2];
    const px = v[0] - dotU * upV[0];
    const py = v[1] - dotU * upV[1];
    const pz = v[2] - dotU * upV[2];
    const rx = r0[0] - (r0[0] * upV[0] + r0[1] * upV[1] + r0[2] * upV[2]) * upV[0];
    const ry = r0[1] - (r0[0] * upV[0] + r0[1] * upV[1] + r0[2] * upV[2]) * upV[1];
    const rz = r0[2] - (r0[0] * upV[0] + r0[1] * upV[1] + r0[2] * upV[2]) * upV[2];
    const cross = [
      ry * pz - rz * py,
      rz * px - rx * pz,
      rx * py - ry * px,
    ];
    const sign =
      cross[0] * upV[0] + cross[1] * upV[1] + cross[2] * upV[2] >= 0
        ? 1
        : -1;
    const dp = px * rx + py * ry + pz * rz;
    const lp = Math.hypot(px, py, pz) * Math.hypot(rx, ry, rz) || 1;
    return { idx, ang: Math.atan2(sign * Math.sqrt(Math.max(0, 1 - (dp / lp) ** 2)), dp / lp) };
  });
  // simpler angle via atan2 on local basis
  const e1 = normalize(reject(r0, upV));
  const e2 = normalize(cross(upV, e1));
  const ordered = ring
    .map((idx) => {
      const v: [number, number, number] = [
        pts[idx][0] - cx,
        pts[idx][1] - cy,
        pts[idx][2] - cz,
      ];
      const x = v[0] * e1[0] + v[1] * e1[1] + v[2] * e1[2];
      const y = v[0] * e2[0] + v[1] * e2[1] + v[2] * e2[2];
      return { idx, ang: Math.atan2(y, x) };
    })
    .sort((a, b) => a.ang - b.ang)
    .map((x) => x.idx);

  void angles;
  const [p, q, r, s] = ordered;
  const top = up[0];
  const bot = up[1];
  return [
    [top, p, q],
    [top, q, r],
    [top, r, s],
    [top, s, p],
    [bot, q, p],
    [bot, r, q],
    [bot, s, r],
    [bot, p, s],
  ];
}

function reject(
  v: [number, number, number],
  n: [number, number, number],
): [number, number, number] {
  const d = v[0] * n[0] + v[1] * n[1] + v[2] * n[2];
  return [v[0] - d * n[0], v[1] - d * n[1], v[2] - d * n[2]];
}

function cross(
  a: [number, number, number],
  b: [number, number, number],
): [number, number, number] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function normalize(v: [number, number, number]): [number, number, number] {
  const L = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / L, v[1] / L, v[2] / L];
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
