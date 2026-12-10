import { wrap01 } from '../crystal/geometry';
import type { CrystalStructure, Site } from '../crystal/types';

/**
 * Mn₂FeNbO₆ — Polar LiNbO₃-type multiferroic oxide.
 * Li et al., Chem. Mater. 25, 3601–3608 (2013) (Mn₂FeMO₆, M = Nb, Ta).
 *
 * TRUE R3c (No. 161, obverse hexagonal) symmetry operations:
 *   6 point/glide generators:
 *     (x, y, z), (-y, x-y, z), (y-x, -x, z),
 *     (-y, -x, z+1/2), (y-x, y, z+1/2), (x, x-y, z+1/2)
 *   × 3 R-centering translations:
 *     (0, 0, 0), (2/3, 1/3, 1/3), (1/3, 2/3, 2/3)
 *
 * Z = 3 → Mn₆ Fe₃ Nb₃ O₁₈ (a = b = 5.274 Å, c = 14.020 Å, γ = 120°).
 * Note: Ordered Fe/Nb alternation on the 6a B-site sublattice lowers R3c → R3.
 */
const a = 5.274;
const c = 14.02;

const R_SHIFTS: [number, number, number][] = [
  [0, 0, 0],
  [2 / 3, 1 / 3, 1 / 3],
  [1 / 3, 2 / 3, 2 / 3],
];

function applyR3cGenerators(
  x: number,
  y: number,
  z: number,
): [number, number, number][] {
  const base: [number, number, number][] = [
    [x, y, z],
    [-y, x - y, z],
    [y - x, -x, z],
    [-y, -x, z + 0.5],
    [y - x, y, z + 0.5],
    [x, x - y, z + 0.5],
  ];
  const out: [number, number, number][] = [];
  const seen = new Set<string>();
  for (const [rx, ry, rz] of R_SHIFTS) {
    for (const [gx, gy, gz] of base) {
      const q: [number, number, number] = [
        wrap01(gx + rx),
        wrap01(gy + ry),
        wrap01(gz + rz),
      ];
      const key = `${Math.round(q[0] * 10000)},${Math.round(q[1] * 10000)},${Math.round(q[2] * 10000)}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push(q);
      }
    }
  }
  return out;
}

function buildSites(): Site[] {
  const sites: Site[] = [];

  // Mn (6a): (0, 0, 0.2829) -> 6 sites
  for (const frac of applyR3cGenerators(0, 0, 0.2829)) {
    sites.push({ element: 'Mn', frac, label: 'Mn', wyckoff: '6a' });
  }

  // B-site (6a): (0, 0, 0) -> ordered Fe on (0,0,0)+R, Nb on (0,0,1/2)+R
  // Preserves R-centering (subspace group R3) while revealing Fe/Nb octahedra cleanly
  for (const [rx, ry, rz] of R_SHIFTS) {
    sites.push({
      element: 'Fe',
      frac: [wrap01(rx), wrap01(ry), wrap01(rz)],
      label: 'Fe',
      wyckoff: '3a (B)',
    });
    sites.push({
      element: 'Nb',
      frac: [wrap01(rx), wrap01(ry), wrap01(rz + 0.5)],
      label: 'Nb',
      wyckoff: '3a (B)',
    });
  }

  // O (18b): (0.0492, 0.3446, 0.0647) -> 18 sites
  for (const frac of applyR3cGenerators(0.0492, 0.3446, 0.0647)) {
    sites.push({ element: 'O', frac, label: 'O', wyckoff: '18b' });
  }

  return sites;
}

export const Mn2FeNbO6: CrystalStructure = {
  id: 'mn2fenbo6',
  formula: 'Mn₂FeNbO₆',
  formulaPlain: 'Mn2FeNbO6',
  name: 'Polar LiNbO₃-Type Multiferroic',
  nameZh: '极性 LiNbO₃ 型多铁氧化物',
  spaceGroup: 'R3c (161) [R3 B-ordered]',
  spaceGroupNumber: 161,
  z: 3,
  lattice: {
    a,
    b: a,
    c,
    alpha: 90,
    beta: 90,
    gamma: 120,
  },
  sites: buildSites(),
  polyhedraCenters: ['Mn', 'Fe', 'Nb'],
  defaultBondCenters: ['Mn', 'Fe', 'Nb'],
  polarizationAxis: [0, 0, 1],
  description:
    'Polar corundum-derivative LiNbO₃-type multiferroic: face- and corner-sharing MnO₆ (A-site) and (Fe/Nb)O₆ (B-site) octahedra displaced along [001] generate spontaneous polarization P ∥ [001]. B-site Fe/Nb ordering illustrated here lowers R3c → R3.',
  descriptionZh:
    '极性 LiNbO₃ 型多铁氧化物：A 位 MnO₆ 与 B 位 (Fe/Nb)O₆ 共面/共顶八面体沿 c 轴极性位移产生自发极化 P ∥ [001]。注：图中 B 位 Fe/Nb 交替有序排布将对称性由 R3c 降至 R3。',
  references: [
    'Li et al., Chem. Mater. 25, 3601–3608 (2013): Polar Magnets Mn₂FeMO₆ (M = Nb, Ta)',
  ],
  defaultView: 'iso',
  liveMetrics: [
    {
      labelEn: 'Mn–O (3+3)',
      labelZh: 'Mn–O 键长',
      value: '2.116 / 2.278 Å',
    },
    {
      labelEn: 'Fe/Nb–O (3+3)',
      labelZh: 'B位键长',
      value: '1.929 / 2.152 Å',
    },
    {
      labelEn: 'Polarization',
      labelZh: '自发极化',
      value: 'P ∥ [001]',
      accent: 'polar',
    },
  ],
};
