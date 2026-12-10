import { wrap01 } from '../crystal/geometry';
import type { CrystalStructure, Site } from '../crystal/types';

/**
 * ReO₃ — Cubic Perovskite-Framework Pm-3m → High-Pressure Im-3 Compressibility Collapse!
 * Jørgensen et al., Phys. Rev. B 33, 4793 (1986); Suzuki et al., Phys. Rev. B (2002).
 *
 * Built on the 2×2×2 conventional Im-3 (No. 204) cell (Z = 8, Re₈ O₂₄):
 *   a₀ = 7.496 Å at 0 GPa (2 × 3.748 Å).
 *   P ≤ 0.52 GPa : Pm-3m (221), linear ∠Re–O–Re = 180.0°
 *   P > 0.52 GPa : Im-3 (204), rigid-unit a⁺a⁺a⁺ Glazer octahedral tilting!
 *
 * Exact rigid-octahedron Im-3 Wyckoff 24g constraint:
 *   O at (0, 1/4 + u, 1/4 + v) with v = -u / (1 - 4u) guarantees every
 *   O–Re–O intra-octahedral angle = exact 90.000° while ∠Re–O–Re collapses
 *   smoothly from 180.0° → ~148° at 10 GPa with near-rigid d(Re–O) ≈ 1.87 → 1.84 Å!
 */

const RE_8C: [number, number, number][] = [
  [0.25, 0.25, 0.25],
  [0.25, 0.75, 0.75],
  [0.75, 0.25, 0.75],
  [0.75, 0.75, 0.25],
  [0.75, 0.75, 0.75],
  [0.75, 0.25, 0.25],
  [0.25, 0.75, 0.25],
  [0.25, 0.25, 0.75],
];

/** Expand Im-3 (No. 204) Wyckoff 24g (0, y, z) orbit -> exact 24 unique O sites. */
function expandIm3_24g(y: number, z: number): [number, number, number][] {
  const signs: [number, number][] = [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ];
  const shifts: [number, number, number][] = [
    [0, 0, 0],
    [0.5, 0.5, 0.5],
  ];
  const out: [number, number, number][] = [];
  const seen = new Set<string>();

  const push = (fx: number, fy: number, fz: number) => {
    const q: [number, number, number] = [wrap01(fx), wrap01(fy), wrap01(fz)];
    const key = `${Math.round(q[0] * 10000)},${Math.round(q[1] * 10000)},${Math.round(q[2] * 10000)}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(q);
    }
  };

  for (const [sx, sy, sz] of shifts) {
    for (const [s1, s2] of signs) {
      const py = s1 * y;
      const pz = s2 * z;
      // 3 cyclic permutations of m-3
      push(0 + sx, py + sy, pz + sz);
      push(pz + sx, 0 + sy, py + sz);
      push(py + sx, pz + sy, 0 + sz);
    }
  }
  return out;
}

export function buildReO3(pressureGPa = 0): CrystalStructure {
  const P = Math.max(0, Math.min(10, pressureGPa));
  const Pc = 0.52;
  const isTilted = P > Pc;

  // Rigid Re-O bond length compresses very gently (~0.18%/GPa)
  const dReO = 1.874 * (1 - 0.0018 * P);

  // Second-order Landau tilt order parameter above Pc = 0.52 GPa
  // At P = 10 GPa -> u = 0.045, v = -0.05488 -> ∠Re-O-Re = 148.2°!
  const u = isTilted ? 0.045 * Math.sqrt((P - Pc) / (10 - Pc)) : 0;
  const v = isTilted ? -u / (1 - 4 * u) : 0;

  const y = 0.25 + u;
  const z = 0.25 + v;

  // Exact lattice constant keeping Re-O bond rigid during a+a+a+ rotation
  const rFrac = Math.sqrt(0.0625 + u * u + v * v);
  const a = dReO / rFrac;
  const a0 = 7.496;
  const volRatio = Math.pow(a / a0, 3);

  // Exact bridge angle ∠Re–O–Re
  const cosTheta = (-0.0625 + u * u + v * v) / (0.0625 + u * u + v * v);
  const angleDeg = (Math.acos(Math.max(-1, Math.min(1, cosTheta))) * 180) / Math.PI;

  const sites: Site[] = [
    ...RE_8C.map((frac) => ({
      element: 'Re',
      frac,
      label: 'Re',
      wyckoff: isTilted ? '8c' : '1a (2×2×2)',
    })),
    ...expandIm3_24g(y, z).map((frac) => ({
      element: 'O',
      frac,
      label: 'O',
      wyckoff: isTilted ? '24g' : '3d (2×2×2)',
    })),
  ];

  return {
    id: 'reo3',
    formula: 'ReO₃',
    formulaPlain: 'ReO3',
    name: isTilted
      ? 'Rhenium Trioxide (Collapsed Im-3)'
      : 'Rhenium Trioxide (Perovskite Framework)',
    nameZh: isTilted ? '三氧化铼 (高压 Im-3 塌缩相)' : '三氧化铼 (钙钛矿空骨架)',
    spaceGroup: isTilted ? 'Im-3 (204) · a⁺a⁺a⁺' : 'Pm-3m (221) [2×2×2]',
    spaceGroupNumber: isTilted ? 204 : 221,
    z: 8,
    lattice: { a, b: a, c: a, alpha: 90, beta: 90, gamma: 90 },
    sites,
    polyhedraCenters: ['Re'],
    defaultBondCenters: ['Re'],
    description: isTilted
      ? `High-pressure Im-3 phase (P > 0.52 GPa): rigid-unit a⁺a⁺a⁺ Glazer rotation of ReO₆ octahedra drives a massive compressibility collapse (∠Re–O–Re = ${angleDeg.toFixed(1)}°, V/V₀ = ${volRatio.toFixed(3)}) while keeping Re–O bonds rigid (${dReO.toFixed(3)} Å).`
      : 'Archetypal A-site-vacant perovskite framework (Pm-3m, 2×2×2 conventional cell): corner-sharing ReO₆ octahedra linked by linear 180° Re–O–Re bridges. Above 0.52 GPa it undergoes a dramatic compressibility collapse into Im-3.',
    descriptionZh: isTilted
      ? `高压 Im-3 塌缩相（P > 0.52 GPa）：刚性 ReO₆ 八面体发生 a⁺a⁺a⁺ Glazer 同相旋转，导致剧烈体积塌缩（∠Re–O–Re = ${angleDeg.toFixed(1)}°，V/V₀ = ${volRatio.toFixed(3)}），而 Re–O 键长几乎保持刚性（${dReO.toFixed(3)} Å）。`
      : '经典 A 位空缺钙钛矿骨架（Pm-3m，2×2×2 常规胞）：共顶 ReO₆ 八面体通过 180° 直线 Re–O–Re 键连接；压力超过 0.52 GPa 时发生著名的可压缩性塌缩相变（→ Im-3）。',
    references: [
      'Jørgensen et al., Phys. Rev. B 33, 4793 (1986): Pressure-induced phase transition in ReO₃',
    ],
    defaultView: 'iso',
    liveMetrics: [
      {
        labelEn: '∠Re–O–Re',
        labelZh: 'Re–O–Re 桥角',
        value: `${angleDeg.toFixed(1)}°`,
        accent: isTilted ? 'collapse' : 'default',
      },
      {
        labelEn: 'd(Re–O)',
        labelZh: 'Re–O 键长',
        value: `${dReO.toFixed(3)} Å`,
      },
      {
        labelEn: 'V / V₀',
        labelZh: '相对体积',
        value: volRatio.toFixed(3),
        accent: isTilted ? 'collapse' : 'default',
      },
    ],
  };
}

export const ReO3: CrystalStructure = buildReO3(0);
