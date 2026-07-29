import type { CrystalStructure, Site } from '../crystal/types';

/**
 * MgAl₂O₄ spinel — Fd-3m, origin choice 1 (ASE / ITC).
 *
 *   Mg  8a  (0,0,0)           tetrahedral CN=4
 *   Al 16d  (5/8,5/8,5/8)     octahedral CN=6
 *   O  32e  (u,u,u) u≈0.3876
 *
 * Z=8 → Mg₈Al₁₆O₃₂. Coordinates expanded by space group 227.
 */

const sites: Site[] = [
  { element: 'Mg', frac: [0.0, 0.0, 0.0], label: 'Mg' },
  { element: 'Mg', frac: [0.0, 0.5, 0.5], label: 'Mg' },
  { element: 'Mg', frac: [0.5, 0.5, 0.0], label: 'Mg' },
  { element: 'Mg', frac: [0.5, 0.0, 0.5], label: 'Mg' },
  { element: 'Mg', frac: [0.75, 0.25, 0.75], label: 'Mg' },
  { element: 'Mg', frac: [0.25, 0.25, 0.25], label: 'Mg' },
  { element: 'Mg', frac: [0.25, 0.75, 0.75], label: 'Mg' },
  { element: 'Mg', frac: [0.75, 0.75, 0.25], label: 'Mg' },
  { element: 'Al', frac: [0.625, 0.625, 0.625], label: 'Al' },
  { element: 'Al', frac: [0.375, 0.875, 0.125], label: 'Al' },
  { element: 'Al', frac: [0.875, 0.125, 0.375], label: 'Al' },
  { element: 'Al', frac: [0.125, 0.375, 0.875], label: 'Al' },
  { element: 'Al', frac: [0.875, 0.375, 0.125], label: 'Al' },
  { element: 'Al', frac: [0.375, 0.125, 0.875], label: 'Al' },
  { element: 'Al', frac: [0.125, 0.875, 0.375], label: 'Al' },
  { element: 'Al', frac: [0.625, 0.125, 0.125], label: 'Al' },
  { element: 'Al', frac: [0.375, 0.375, 0.625], label: 'Al' },
  { element: 'Al', frac: [0.875, 0.625, 0.875], label: 'Al' },
  { element: 'Al', frac: [0.875, 0.875, 0.625], label: 'Al' },
  { element: 'Al', frac: [0.375, 0.625, 0.375], label: 'Al' },
  { element: 'Al', frac: [0.125, 0.625, 0.125], label: 'Al' },
  { element: 'Al', frac: [0.625, 0.375, 0.375], label: 'Al' },
  { element: 'Al', frac: [0.625, 0.875, 0.875], label: 'Al' },
  { element: 'Al', frac: [0.125, 0.125, 0.625], label: 'Al' },
  { element: 'O', frac: [0.3876, 0.3876, 0.3876], label: 'O' },
  { element: 'O', frac: [0.6124, 0.1124, 0.8876], label: 'O' },
  { element: 'O', frac: [0.1124, 0.8876, 0.6124], label: 'O' },
  { element: 'O', frac: [0.8876, 0.6124, 0.1124], label: 'O' },
  { element: 'O', frac: [0.1376, 0.6376, 0.3624], label: 'O' },
  { element: 'O', frac: [0.8624, 0.8624, 0.8624], label: 'O' },
  { element: 'O', frac: [0.6376, 0.3624, 0.1376], label: 'O' },
  { element: 'O', frac: [0.3624, 0.1376, 0.6376], label: 'O' },
  { element: 'O', frac: [0.6376, 0.1376, 0.3624], label: 'O' },
  { element: 'O', frac: [0.1376, 0.3624, 0.6376], label: 'O' },
  { element: 'O', frac: [0.3624, 0.6376, 0.1376], label: 'O' },
  { element: 'O', frac: [0.1124, 0.6124, 0.8876], label: 'O' },
  { element: 'O', frac: [0.6124, 0.8876, 0.1124], label: 'O' },
  { element: 'O', frac: [0.8876, 0.1124, 0.6124], label: 'O' },
  { element: 'O', frac: [0.3876, 0.8876, 0.8876], label: 'O' },
  { element: 'O', frac: [0.6124, 0.6124, 0.3876], label: 'O' },
  { element: 'O', frac: [0.1124, 0.3876, 0.1124], label: 'O' },
  { element: 'O', frac: [0.1376, 0.1376, 0.8624], label: 'O' },
  { element: 'O', frac: [0.8624, 0.3624, 0.3624], label: 'O' },
  { element: 'O', frac: [0.6376, 0.8624, 0.6376], label: 'O' },
  { element: 'O', frac: [0.6376, 0.6376, 0.8624], label: 'O' },
  { element: 'O', frac: [0.1376, 0.8624, 0.1376], label: 'O' },
  { element: 'O', frac: [0.1124, 0.1124, 0.3876], label: 'O' },
  { element: 'O', frac: [0.6124, 0.3876, 0.6124], label: 'O' },
  { element: 'O', frac: [0.8876, 0.3876, 0.8876], label: 'O' },
  { element: 'O', frac: [0.3876, 0.6124, 0.6124], label: 'O' },
  { element: 'O', frac: [0.3624, 0.8624, 0.3624], label: 'O' },
  { element: 'O', frac: [0.8624, 0.1376, 0.1376], label: 'O' },
  { element: 'O', frac: [0.8624, 0.6376, 0.6376], label: 'O' },
  { element: 'O', frac: [0.3876, 0.1124, 0.1124], label: 'O' },
  { element: 'O', frac: [0.8876, 0.8876, 0.3876], label: 'O' },
  { element: 'O', frac: [0.3624, 0.3624, 0.8624], label: 'O' },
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
    'Normal spinel: MgO₄ tetrahedra and AlO₆ octahedra in a cubic close-packed oxide lattice.',
  descriptionZh:
    '正尖晶石：Mg 四面体配位 (CN=4)，Al 八面体配位 (CN=6)，氧近似立方密堆积。',
  references: ['Fd-3m origin choice 1; ASE spacegroup expansion'],
};
