import { getElementInfo, isAnionElement } from './elements';
import { crystToWorld, fracToCart, latticeMatrix } from './geometry';
import type {
  CartAtom,
  CrystalStructure,
  ElementSymbol,
  Polyhedron,
  PolyhedronStats,
} from './types';

/** Typical first-shell CN hard cap for common oxide/halide polyhedra. */
const MAX_CN: Record<string, number> = {
  Be: 4,
  B: 4,
  Si: 4,
  P: 4,
  Mg: 6,
  Al: 6,
  Ga: 6,
  Ti: 6,
  V: 6,
  Cr: 6,
  Mn: 6,
  Fe: 6,
  Co: 6,
  Ni: 6,
  Cu: 6,
  Zn: 6,
  Zr: 8,
  Nb: 6,
  Mo: 6,
  Ru: 6,
  Re: 6,
  Ta: 6,
  W: 6,
  La: 12,
  Sr: 12,
  Ba: 12,
  Ca: 8,
};

/** Calibrated first-shell oxide distance cutoffs (Å). */
const OXIDE_MAX_BOND: Record<string, number> = {
  Si: 1.95,
  P: 1.85,
  B: 1.75,
  Be: 1.95,
  Mg: 2.35,
  Al: 2.25,
  Re: 2.25,
  Ni: 2.48,
  Fe: 2.42,
  Nb: 2.42,
  Mn: 2.52,
  Ti: 2.35,
  V: 2.35,
  Cr: 2.35,
  Co: 2.38,
  Cu: 2.42,
  Zr: 2.55,
  Ta: 2.42,
  W: 2.35,
  La: 3.05,
  Ca: 2.85,
  Sr: 3.0,
  Ba: 3.15,
};

export interface PolyhedraBuildResult {
  polyhedra: Polyhedron[];
  /** Extra periodic vertex ligand atoms needed so boundary polyhedra have vertex spheres */
  vertexLigands: CartAtom[];
  /** Aggregated polyhedral geometry & distortion summary table */
  stats: PolyhedronStats[];
}

/**
 * Build VESTA-grade complete coordination polyhedra for selected center elements.
 *
 * Uses periodic lattice images of the canonical unit-cell anion sites so that
 * EVERY cation (including boundary/corner cations) receives its complete first
 * coordination shell without clipping, plus exact Baur distortion index D and
 * polyhedral volume V_p.
 */
export function buildPolyhedra(
  atoms: CartAtom[],
  structure: CrystalStructure,
  nx: number,
  ny: number,
  nz: number,
  centerCryst: [number, number, number],
  centerElements: ElementSymbol[],
  hiddenElements: ElementSymbol[] = [],
  includeExtraVertices = true,
): PolyhedraBuildResult {
  const centers = new Set(centerElements);
  const hidden = new Set(hiddenElements);
  const polyhedra: Polyhedron[] = [];

  // Identify anion species present in structure (prefer O if present, else any anion)
  const presentAnions = new Set<string>();
  for (const s of structure.sites) {
    if (isAnionElement(s.element) && !hidden.has(s.element)) {
      presentAnions.add(s.element);
    }
  }
  const preferO = presentAnions.has('O');

  const M = latticeMatrix(structure.lattice);

  // Build candidate anion pool across [-1..nx] × [-1..ny] × [-1..nz]
  // using canonical unit-cell sites (much faster & guarantees complete boundary polyhedra!)
  interface LigandCandidate {
    element: ElementSymbol;
    label: string;
    siteIndex: number;
    frac: [number, number, number];
    crystPos: [number, number, number];
    pos: [number, number, number];
    image: [number, number, number];
  }

  const anionSites = structure.sites
    .map((site, siteIndex) => ({ site, siteIndex }))
    .filter(({ site }) =>
      preferO ? site.element === 'O' : presentAnions.has(site.element),
    );

  const candidates: LigandCandidate[] = [];
  for (let ix = -1; ix <= nx; ix++) {
    for (let iy = -1; iy <= ny; iy++) {
      for (let iz = -1; iz <= nz; iz++) {
        for (const { site, siteIndex } of anionSites) {
          const fx = (((site.frac[0] % 1) + 1) % 1) + ix;
          const fy = (((site.frac[1] % 1) + 1) % 1) + iy;
          const fz = (((site.frac[2] % 1) + 1) % 1) + iz;
          // Quick fractional margin filter: within [-0.55, n + 0.55]
          if (
            fx < -0.55 ||
            fx > nx + 0.55 ||
            fy < -0.55 ||
            fy > ny + 0.55 ||
            fz < -0.55 ||
            fz > nz + 0.55
          ) {
            continue;
          }
          const rawCryst = fracToCart([fx, fy, fz], M);
          const crystPos: [number, number, number] = [
            rawCryst[0] - centerCryst[0],
            rawCryst[1] - centerCryst[1],
            rawCryst[2] - centerCryst[2],
          ];
          candidates.push({
            element: site.element,
            label: site.label ?? site.element,
            siteIndex,
            frac: [fx, fy, fz],
            crystPos,
            pos: crystToWorld(crystPos),
            image: [ix, iy, iz],
          });
        }
      }
    }
  }

  // Track existing visible atom positions to avoid duplicating vertex ligands
  const existingPosKey = new Set<string>();
  const posKey = (p: [number, number, number]) =>
    `${Math.round(p[0] * 25)},${Math.round(p[1] * 25)},${Math.round(p[2] * 25)}`;

  for (const a of atoms) {
    if (!hidden.has(a.element)) {
      existingPosKey.add(posKey(a.position));
    }
  }

  const vertexLigands: CartAtom[] = [];
  let extraId = 0;

  for (let i = 0; i < atoms.length; i++) {
    const c = atoms[i];
    if (hidden.has(c.element) || !centers.has(c.element)) continue;

    const cInfo = getElementInfo(c.element);
    const hardMax =
      preferO && OXIDE_MAX_BOND[c.element]
        ? OXIDE_MAX_BOND[c.element]
        : (cInfo.covalentRadius + 0.7) * 1.32;

    type Hit = { cand: LigandCandidate; d: number };
    const hits: Hit[] = [];
    const cx = c.position[0];
    const cy = c.position[1];
    const cz = c.position[2];

    for (let j = 0; j < candidates.length; j++) {
      const cand = candidates[j];
      const dx = cand.pos[0] - cx;
      if (Math.abs(dx) > hardMax) continue;
      const dy = cand.pos[1] - cy;
      if (Math.abs(dy) > hardMax) continue;
      const dz = cand.pos[2] - cz;
      if (Math.abs(dz) > hardMax) continue;
      const d = Math.hypot(dx, dy, dz);
      if (d > 0.5 && d <= hardMax) {
        hits.push({ cand, d });
      }
    }

    if (hits.length < 4) continue;
    hits.sort((a, b) => a.d - b.d);

    // De-duplicate nearly coincident image vertices
    const uniq: Hit[] = [];
    for (const h of hits) {
      if (
        uniq.some(
          (u) =>
            Math.hypot(
              u.cand.pos[0] - h.cand.pos[0],
              u.cand.pos[1] - h.cand.pos[1],
              u.cand.pos[2] - h.cand.pos[2],
            ) < 0.14,
        )
      ) {
        continue;
      }
      uniq.push(h);
    }

    // Special case: Mg in MgAl2O4 is tetrahedral (CN=4)
    const cnCap =
      structure.id === 'mgal2o4' && c.element === 'Mg'
        ? 4
        : (MAX_CN[c.element] ?? 8);

    const shell: Hit[] = [];
    for (let k = 0; k < uniq.length && shell.length < cnCap; k++) {
      if (shell.length === 0) {
        shell.push(uniq[k]);
        continue;
      }
      const d0 = shell[0].d;
      const dPrev = shell[shell.length - 1].d;
      const d = uniq[k].d;
      if (d - dPrev > 0.42 && shell.length >= 4) break;
      if (d > d0 * 1.32 && shell.length >= 4) break;
      shell.push(uniq[k]);
    }

    if (shell.length < 4) continue;

    const vertices = shell.map((h) => h.cand.pos);
    const bondLengths = shell.map((h) => h.d);
    const faces = convexHullFaces(vertices);
    if (!faces.length) continue;

    const edges = extractEdges(faces, vertices);
    const meanBondLength =
      bondLengths.reduce((s, d) => s + d, 0) / bondLengths.length;
    const minBondLength = bondLengths[0];
    const maxBondLength = bondLengths[bondLengths.length - 1];
    const baurDistortion =
      bondLengths.reduce(
        (s, d) => s + Math.abs(d - meanBondLength) / (meanBondLength || 1),
        0,
      ) / bondLengths.length;
    const volume = computePolyhedronVolume(vertices, faces);

    if (includeExtraVertices) {
      for (const h of shell) {
        const k = posKey(h.cand.pos);
        if (!existingPosKey.has(k)) {
          existingPosKey.add(k);
          vertexLigands.push({
            id: `v${extraId++}`,
            element: h.cand.element,
            label: h.cand.label,
            crystPos: h.cand.crystPos,
            position: h.cand.pos,
            frac: h.cand.frac,
            occupancy: 1,
            siteIndex: h.cand.siteIndex,
            image: h.cand.image,
            isBoundary: true,
          });
        }
      }
    }

    polyhedra.push({
      centerIndex: i,
      centerPos: c.position,
      ligandIndices: shell.map((h) => h.cand.siteIndex),
      vertices,
      faces,
      edges,
      element: c.element,
      centerLabel: c.label,
      colorMix: c.colorMix,
      bondLengths,
      meanBondLength,
      minBondLength,
      maxBondLength,
      baurDistortion,
      volume,
    });
  }

  const stats = summarizePolyhedra(polyhedra);
  return { polyhedra, vertexLigands, stats };
}

export function summarizePolyhedra(polyhedra: Polyhedron[]): PolyhedronStats[] {
  const groups = new Map<
    string,
    {
      element: ElementSymbol;
      label: string;
      colorMix?: Polyhedron['colorMix'];
      cn: number;
      count: number;
      meanSum: number;
      minBond: number;
      maxBond: number;
      baurSum: number;
      volSum: number;
    }
  >();

  for (const p of polyhedra) {
    const cn = p.vertices.length;
    const key = `${p.element}:${p.centerLabel}:${cn}`;
    const existing = groups.get(key);
    if (!existing) {
      groups.set(key, {
        element: p.element,
        label: p.centerLabel,
        colorMix: p.colorMix,
        cn,
        count: 1,
        meanSum: p.meanBondLength,
        minBond: p.minBondLength,
        maxBond: p.maxBondLength,
        baurSum: p.baurDistortion,
        volSum: p.volume,
      });
    } else {
      existing.count += 1;
      existing.meanSum += p.meanBondLength;
      existing.minBond = Math.min(existing.minBond, p.minBondLength);
      existing.maxBond = Math.max(existing.maxBond, p.maxBondLength);
      existing.baurSum += p.baurDistortion;
      existing.volSum += p.volume;
    }
  }

  return Array.from(groups.entries()).map(([key, g]) => ({
    key,
    element: g.element,
    label: g.label,
    colorMix: g.colorMix,
    count: g.count,
    cn: g.cn,
    meanBond: g.meanSum / g.count,
    minBond: g.minBond,
    maxBond: g.maxBond,
    baurDistortion: g.baurSum / g.count,
    volume: g.volSum / g.count,
  }));
}

/** Extract clean unique polyhedral edges, omitting coplanar triangulation diagonals. */
function extractEdges(
  faces: [number, number, number][],
  pts: [number, number, number][],
): [number, number][] {
  // Map undirected edge -> adjacent face normals
  const edgeMap = new Map<string, { pair: [number, number]; normals: [number, number, number][] }>();

  for (const [i, j, k] of faces) {
    const n = normal(pts[i], pts[j], pts[k]);
    const pairs: [number, number][] = [
      [i, j],
      [j, k],
      [k, i],
    ];
    for (const [u, v] of pairs) {
      const a = Math.min(u, v);
      const b = Math.max(u, v);
      const key = `${a}-${b}`;
      const entry = edgeMap.get(key);
      if (entry) {
        entry.normals.push(n);
      } else {
        edgeMap.set(key, { pair: [a, b], normals: [n] });
      }
    }
  }

  const edges: [number, number][] = [];
  for (const { pair, normals } of edgeMap.values()) {
    if (normals.length === 2) {
      const d = dot(normals[0], normals[1]);
      // Skip internal diagonal dividing a coplanar polygon face
      if (d > 0.999) continue;
    }
    edges.push(pair);
  }
  return edges;
}

/** Exact signed tetrahedral sum volume of a closed convex polyhedron (Å^3). */
function computePolyhedronVolume(
  pts: [number, number, number][],
  faces: [number, number, number][],
): number {
  const n = pts.length;
  if (n < 4 || faces.length < 4) return 0;
  const cx = pts.reduce((s, p) => s + p[0], 0) / n;
  const cy = pts.reduce((s, p) => s + p[1], 0) / n;
  const cz = pts.reduce((s, p) => s + p[2], 0) / n;

  let vol = 0;
  for (const [i, j, k] of faces) {
    const ax = pts[i][0] - cx,
      ay = pts[i][1] - cy,
      az = pts[i][2] - cz;
    const bx = pts[j][0] - cx,
      by = pts[j][1] - cy,
      bz = pts[j][2] - cz;
    const dx = pts[k][0] - cx,
      dy = pts[k][1] - cy,
      dz = pts[k][2] - cz;
    const cxp = by * dz - bz * dy;
    const cyp = bz * dx - bx * dz;
    const czp = bx * dy - by * dx;
    vol += Math.abs(ax * cxp + ay * cyp + az * czp) / 6;
  }
  return vol;
}

function convexHullFaces(
  pts: [number, number, number][],
): [number, number, number][] {
  const n = pts.length;
  if (n < 3) return [];
  if (n === 3) return [[0, 1, 2]];

  const cx = pts.reduce((s, p) => s + p[0], 0) / n;
  const cy = pts.reduce((s, p) => s + p[1], 0) / n;
  const cz = pts.reduce((s, p) => s + p[2], 0) / n;

  const orient = (i: number, j: number, k: number): [number, number, number] => {
    const ni = normal(pts[i], pts[j], pts[k]);
    const mid: [number, number, number] = [
      (pts[i][0] + pts[j][0] + pts[k][0]) / 3 - cx,
      (pts[i][1] + pts[j][1] + pts[k][1]) / 3 - cy,
      (pts[i][2] + pts[j][2] + pts[k][2]) / 3 - cz,
    ];
    return dot(ni, mid) < 0 ? [i, k, j] : [i, j, k];
  };

  if (n === 4) {
    return [
      orient(0, 1, 2),
      orient(0, 1, 3),
      orient(0, 2, 3),
      orient(1, 2, 3),
    ];
  }

  if (n === 6) {
    const oct = octahedronFaces(pts);
    if (oct) return oct.map(([i, j, k]) => orient(i, j, k));
  }

  // General 3D convex hull via plane-side test + coplanar polygon fan triangulation
  interface PlaneGroup {
    n: [number, number, number];
    verts: Set<number>;
  }
  const planes: PlaneGroup[] = [];

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        let ni = normal(pts[i], pts[j], pts[k]);
        if (ni[0] === 0 && ni[1] === 0 && ni[2] === 0) continue;
        const d0 = dot(ni, pts[i]);
        let pos = 0;
        let neg = 0;
        const coplanar = [i, j, k];
        for (let t = 0; t < n; t++) {
          if (t === i || t === j || t === k) continue;
          const s = dot(ni, pts[t]) - d0;
          if (s > 1e-3) pos++;
          else if (s < -1e-3) neg++;
          else coplanar.push(t);
        }
        if (pos === 0 || neg === 0) {
          // Point normal outward
          const toCent: [number, number, number] = [
            pts[i][0] - cx,
            pts[i][1] - cy,
            pts[i][2] - cz,
          ];
          if (dot(ni, toCent) < 0) ni = [-ni[0], -ni[1], -ni[2]];

          // Merge with existing coplanar face plane
          const existing = planes.find((pl) => dot(pl.n, ni) > 0.998);
          if (existing) {
            for (const v of coplanar) existing.verts.add(v);
          } else {
            planes.push({ n: ni, verts: new Set(coplanar) });
          }
        }
      }
    }
  }

  const faces: [number, number, number][] = [];
  for (const pl of planes) {
    const idxs = Array.from(pl.verts);
    if (idxs.length < 3) continue;
    if (idxs.length === 3) {
      faces.push(orient(idxs[0], idxs[1], idxs[2]));
      continue;
    }
    // Sort polygon vertices cyclically in the face plane
    const fc: [number, number, number] = [
      idxs.reduce((s, id) => s + pts[id][0], 0) / idxs.length,
      idxs.reduce((s, id) => s + pts[id][1], 0) / idxs.length,
      idxs.reduce((s, id) => s + pts[id][2], 0) / idxs.length,
    ];
    const ref: [number, number, number] = [
      pts[idxs[0]][0] - fc[0],
      pts[idxs[0]][1] - fc[1],
      pts[idxs[0]][2] - fc[2],
    ];
    const e1 = normalize(reject(ref, pl.n));
    const e2 = normalize(cross(pl.n, e1));
    const ordered = idxs
      .map((id) => {
        const v: [number, number, number] = [
          pts[id][0] - fc[0],
          pts[id][1] - fc[1],
          pts[id][2] - fc[2],
        ];
        return { id, ang: Math.atan2(dot(v, e2), dot(v, e1)) };
      })
      .sort((a, b) => a.ang - b.ang)
      .map((x) => x.id);

    for (let m = 1; m < ordered.length - 1; m++) {
      faces.push(orient(ordered[0], ordered[m], ordered[m + 1]));
    }
  }
  return faces;
}

/** Build 8 triangular faces of a (possibly distorted) 6-coordinate octahedron. */
function octahedronFaces(
  pts: [number, number, number][],
): [number, number, number][] | null {
  if (pts.length !== 6) return null;
  const cx = pts.reduce((s, p) => s + p[0], 0) / 6;
  const cy = pts.reduce((s, p) => s + p[1], 0) / 6;
  const cz = pts.reduce((s, p) => s + p[2], 0) / 6;

  const used = new Set<number>();
  const poles: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    if (used.has(i)) continue;
    let best = -1;
    let bestDot = 1;
    const vi = normalize([pts[i][0] - cx, pts[i][1] - cy, pts[i][2] - cz]);
    for (let j = 0; j < 6; j++) {
      if (j === i || used.has(j)) continue;
      const vj = normalize([pts[j][0] - cx, pts[j][1] - cy, pts[j][2] - cz]);
      const d = dot(vi, vj);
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

  const [axA, axB, axC] = poles;
  const up = axC;
  const ring = [axA[0], axB[0], axA[1], axB[1]];
  const upV = normalize([
    pts[up[0]][0] - pts[up[1]][0],
    pts[up[0]][1] - pts[up[1]][1],
    pts[up[0]][2] - pts[up[1]][2],
  ]);

  const r0: [number, number, number] = [
    pts[ring[0]][0] - cx,
    pts[ring[0]][1] - cy,
    pts[ring[0]][2] - cz,
  ];
  const e1 = normalize(reject(r0, upV));
  const e2 = normalize(cross(upV, e1));
  const ordered = ring
    .map((idx) => {
      const v: [number, number, number] = [
        pts[idx][0] - cx,
        pts[idx][1] - cy,
        pts[idx][2] - cz,
      ];
      return { idx, ang: Math.atan2(dot(v, e2), dot(v, e1)) };
    })
    .sort((a, b) => a.ang - b.ang)
    .map((x) => x.idx);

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
  const d = dot(v, n);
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
  const len = Math.hypot(nx, ny, nz);
  if (len < 1e-9) return [0, 0, 0];
  return [nx / len, ny / len, nz / len];
}

function dot(
  a: [number, number, number],
  b: [number, number, number],
): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
