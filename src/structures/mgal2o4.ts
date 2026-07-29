import type { CrystalStructure, Site } from '../crystal/types';

/**
 * MgAl₂O₄ spinel — Fd-3m origin choice 2.
 * a = 8.0831 Å, u(O) ≈ 0.2624
 * Mg (8a) tetrahedral, Al (16d) octahedral.
 */
const aSites: [number, number, number][] = [
  // 8a: (1/8,1/8,1/8) + F translations + diamond glide set
  [0.125, 0.125, 0.125],
  [0.875, 0.375, 0.375],
  [0.375, 0.875, 0.375],
  [0.375, 0.375, 0.875],
  [0.625, 0.625, 0.625],
  [0.125, 0.875, 0.875],
  [0.875, 0.125, 0.875],
  [0.875, 0.875, 0.125],
];

// 16d octahedral Al
const dSites: [number, number, number][] = [
  [0.5, 0.5, 0.5],
  [0.5, 0.0, 0.0],
  [0.0, 0.5, 0.0],
  [0.0, 0.0, 0.5],
  [0.75, 0.25, 0.0],
  [0.25, 0.75, 0.0],
  [0.0, 0.75, 0.25],
  [0.0, 0.25, 0.75],
  [0.25, 0.0, 0.75],
  [0.75, 0.0, 0.25],
  [0.75, 0.75, 0.5],
  [0.25, 0.25, 0.5],
  [0.5, 0.75, 0.75],
  [0.5, 0.25, 0.25],
  [0.75, 0.5, 0.75],
  [0.25, 0.5, 0.25],
];

function uniqueFrac(list: [number, number, number][]): [number, number, number][] {
  const s = new Set<string>();
  const out: [number, number, number][] = [];
  for (const p of list) {
    const key = p.map((v) => ((v % 1) + 1) % 1).map((v) => v.toFixed(5)).join(',');
    if (!s.has(key)) {
      s.add(key);
      out.push([
        ((p[0] % 1) + 1) % 1,
        ((p[1] % 1) + 1) % 1,
        ((p[2] % 1) + 1) % 1,
      ]);
    }
  }
  return out;
}

/** Fd-3m generators applied to (u,u,u) for 32e oxygen. */
function expand32e(u: number): [number, number, number][] {
  const base: [number, number, number][] = [];
  // seed positions for 32e with parameter u
  const seeds: [number, number, number][] = [
    [u, u, u],
    [u, -u, -u],
    [-u, u, -u],
    [-u, -u, u],
    [0.25 + u, 0.25 + u, 0.25 + u],
    [0.25 + u, 0.25 - u, 0.25 - u],
    [0.25 - u, 0.25 + u, 0.25 - u],
    [0.25 - u, 0.25 - u, 0.25 + u],
  ];
  // F-centering (0,0,0), (1/2,1/2,0), (1/2,0,1/2), (0,1/2,1/2)
  const F: [number, number, number][] = [
    [0, 0, 0],
    [0.5, 0.5, 0],
    [0.5, 0, 0.5],
    [0, 0.5, 0.5],
  ];
  for (const s of seeds) {
    for (const f of F) {
      base.push([s[0] + f[0], s[1] + f[1], s[2] + f[2]]);
    }
  }
  return uniqueFrac(base);
}

const u = 0.2624;
const sites: Site[] = [
  ...aSites.map((frac) => ({ element: 'Mg' as const, frac, label: 'Mg' })),
  ...dSites.map((frac) => ({ element: 'Al' as const, frac, label: 'Al' })),
  ...expand32e(u).map((frac) => ({ element: 'O' as const, frac, label: 'O' })),
];

export const MgAl2O4: CrystalStructure = {
  id: 'mgal2o4',
  formula: 'MgAl₂O₄',
  name: 'Spinel',
  nameZh: '尖晶石',
  spaceGroup: 'Fd-3m (227)',
  lattice: {
    a: 8.0831,
    b: 8.0831,
    c: 8.0831,
    alpha: 90,
    beta: 90,
    gamma: 90,
  },
  sites,
  polyhedraCenters: ['Mg', 'Al'],
  description:
    'Normal spinel: MgO₄ tetrahedra and AlO₆ octahedra share corners/edges in a cubic close-packed oxide lattice.',
  descriptionZh:
    '正尖晶石：Mg 占据四面体 8a 位，Al 占据八面体 16d 位，氧近似立方密堆积。',
  references: ['ICSD spinel prototype'],
};
