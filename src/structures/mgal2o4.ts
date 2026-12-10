import type { CrystalStructure, Site } from '../crystal/types';

/**
 * MgAl₂O₄ — Normal / Inverse Spinel (Fd-3m, No. 227, origin choice 1).
 *
 *   8a  (0,0,0)          Tetrahedral T-site (CN = 4): Mg_{1-x} Al_x
 *   16d (5/8,5/8,5/8)    Octahedral M-site  (CN = 6): Al_{2-x} Mg_x
 *   32e (u,u,u) u=0.3876 Oxygen cubic close-packed sublattice
 *
 * Z = 8 → 56 atoms/cell (a = 8.0831 Å).
 * Supports continuous cation inversion parameter x ∈ [0, 1]:
 *   x = 0    : Normal spinel  [Mg]^{IV}[Al₂]^{VI}O₄
 *   x = 2/3  : Random spinel  [Mg_{0.33}Al_{0.67}]^{IV}[Al_{1.33}Mg_{0.67}]^{VI}O₄
 *   x = 1    : Inverse spinel [Al]^{IV}[MgAl]^{VI}O₄
 */

const TET_FRACS: [number, number, number][] = [
  [0.0, 0.0, 0.0],
  [0.0, 0.5, 0.5],
  [0.5, 0.5, 0.0],
  [0.5, 0.0, 0.5],
  [0.75, 0.25, 0.75],
  [0.25, 0.25, 0.25],
  [0.25, 0.75, 0.75],
  [0.75, 0.75, 0.25],
];

const OCT_FRACS: [number, number, number][] = [
  [0.625, 0.625, 0.625],
  [0.375, 0.875, 0.125],
  [0.875, 0.125, 0.375],
  [0.125, 0.375, 0.875],
  [0.875, 0.375, 0.125],
  [0.375, 0.125, 0.875],
  [0.125, 0.875, 0.375],
  [0.625, 0.125, 0.125],
  [0.375, 0.375, 0.625],
  [0.875, 0.625, 0.875],
  [0.875, 0.875, 0.625],
  [0.375, 0.625, 0.375],
  [0.125, 0.625, 0.125],
  [0.625, 0.375, 0.375],
  [0.625, 0.875, 0.875],
  [0.125, 0.125, 0.625],
];

const O_FRACS: [number, number, number][] = [
  [0.3876, 0.3876, 0.3876],
  [0.6124, 0.1124, 0.8876],
  [0.1124, 0.8876, 0.6124],
  [0.8876, 0.6124, 0.1124],
  [0.1376, 0.6376, 0.3624],
  [0.8624, 0.8624, 0.8624],
  [0.6376, 0.3624, 0.1376],
  [0.3624, 0.1376, 0.6376],
  [0.6376, 0.1376, 0.3624],
  [0.1376, 0.3624, 0.6376],
  [0.3624, 0.6376, 0.1376],
  [0.1124, 0.6124, 0.8876],
  [0.6124, 0.8876, 0.1124],
  [0.8876, 0.1124, 0.6124],
  [0.3876, 0.8876, 0.8876],
  [0.6124, 0.6124, 0.3876],
  [0.1124, 0.3876, 0.1124],
  [0.1376, 0.1376, 0.8624],
  [0.8624, 0.3624, 0.3624],
  [0.6376, 0.8624, 0.6376],
  [0.6376, 0.6376, 0.8624],
  [0.1376, 0.8624, 0.1376],
  [0.1124, 0.1124, 0.3876],
  [0.6124, 0.3876, 0.6124],
  [0.8876, 0.3876, 0.8876],
  [0.3876, 0.6124, 0.6124],
  [0.3624, 0.8624, 0.3624],
  [0.8624, 0.1376, 0.1376],
  [0.8624, 0.6376, 0.6376],
  [0.3876, 0.1124, 0.1124],
  [0.8876, 0.8876, 0.3876],
  [0.3624, 0.3624, 0.8624],
];

const SUB_MAP: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
  '.': '.',
};

function toSub(val: number): string {
  const s =
    Math.abs(val - Math.round(val)) < 0.005
      ? String(Math.round(val))
      : val.toFixed(2);
  if (s === '1') return '';
  return s
    .split('')
    .map((c) => SUB_MAP[c] ?? c)
    .join('');
}

export function formatSpinelFormula(x: number): string {
  const mgTet = Math.max(0, 1 - x);
  const alTet = Math.max(0, x);
  const alOct = Math.max(0, 2 - x);
  const mgOct = Math.max(0, x);

  const tetPart =
    alTet < 0.005
      ? 'Mg'
      : mgTet < 0.005
        ? 'Al'
        : `Mg${toSub(mgTet)}Al${toSub(alTet)}`;

  const octPart =
    mgOct < 0.005
      ? 'Al₂'
      : `Al${toSub(alOct)}Mg${toSub(mgOct)}`;

  return `(${tetPart})ᴵⱽ(${octPart})ⱽᴵO₄`;
}

export function buildMgAl2O4(inversionX = 0): CrystalStructure {
  const x = Math.max(0, Math.min(1, inversionX));
  const mgTet = Math.max(0, 1 - x);
  const alTet = Math.max(0, x);
  const alOct = Math.max(0, 2 - x);
  const mgOct = Math.max(0, x);

  const tetComp =
    alTet < 0.005
      ? 'Mg'
      : mgTet < 0.005
        ? 'Al'
        : `Mg${toSub(mgTet)}Al${toSub(alTet)}`;
  const octComp =
    mgOct < 0.005
      ? 'Al₂'
      : `Al${toSub(alOct)}Mg${toSub(mgOct)}`;

  const tetLabel = `T-8a (${tetComp})`;
  const octLabel = `O-16d (${octComp})`;

  const sites: Site[] = [
    ...TET_FRACS.map((frac) => ({
      element: 'Mg',
      frac,
      label: tetLabel,
      wyckoff: '8a',
      colorMix: x > 0.001 ? { secondaryElement: 'Al', weight: x } : undefined,
    })),
    ...OCT_FRACS.map((frac) => ({
      element: 'Al',
      frac,
      label: octLabel,
      wyckoff: '16d',
      colorMix:
        x > 0.001 ? { secondaryElement: 'Mg', weight: x * 0.5 } : undefined,
    })),
    ...O_FRACS.map((frac) => ({
      element: 'O',
      frac,
      label: 'O',
      wyckoff: '32e',
    })),
  ];

  const regimeEn =
    x < 0.05
      ? 'Normal Spinel'
      : x > 0.95
        ? 'Inverse Spinel'
        : Math.abs(x - 2 / 3) < 0.06
          ? 'Random Spinel'
          : 'Partially Inverted';

  const regimeZh =
    x < 0.05
      ? '正尖晶石'
      : x > 0.95
        ? '反尖晶石'
        : Math.abs(x - 2 / 3) < 0.06
          ? '完全无序尖晶石'
          : '部分反演尖晶石';

  const chemFormula = formatSpinelFormula(x);

  return {
    id: 'mgal2o4',
    formula: 'MgAl₂O₄',
    formulaPlain: 'MgAl2O4',
    name: `${regimeEn}`,
    nameZh: `${regimeZh}`,
    spaceGroup: 'Fd-3m (227)',
    spaceGroupNumber: 227,
    z: 8,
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
    defaultBondCenters: ['Mg', 'Al'],
    description: `Cubic spinel (Fd-3m, u = 0.3876): tetrahedral 8a sites (CN=4) share corners with edge-sharing 16d octahedral chains (CN=6). Inversion x = ${x.toFixed(2)}: ${chemFormula}.`,
    descriptionZh: `立方尖晶石结构（Fd-3m，氧参数 u = 0.3876）：8a 四面体（CN=4）与共棱 16d 八面体链（CN=6）共顶相连。反演度 x = ${x.toFixed(2)}：${chemFormula}。`,
    references: [
      'Sickafus, Wills & Grimes, J. Am. Ceram. Soc. 82, 3279 (1999): Structure of Spinel',
    ],
    defaultView: 'iso',
    liveMetrics: [
      {
        labelEn: 'Cation Formula',
        labelZh: '阳离子分布',
        value: chemFormula,
      },
      {
        labelEn: 'Inversion x',
        labelZh: '反演度 x',
        value: x.toFixed(2),
      },
      {
        labelEn: 'O parameter u',
        labelZh: '氧参数 u',
        value: '0.3876',
      },
    ],
  };
}

export const MgAl2O4: CrystalStructure = buildMgAl2O4(0);
