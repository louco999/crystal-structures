import type { CrystalStructure } from '../crystal/types';

/**
 * ReO₃ — cubic Pm-3m, corner-sharing ReO₆ octahedra.
 * a = 3.748 Å (standard).
 */
export const ReO3: CrystalStructure = {
  id: 'reo3',
  formula: 'ReO₃',
  name: 'Rhenium trioxide',
  nameZh: '三氧化铼',
  spaceGroup: 'Pm-3m (221)',
  lattice: {
    a: 3.748,
    b: 3.748,
    c: 3.748,
    alpha: 90,
    beta: 90,
    gamma: 90,
  },
  sites: [
    { element: 'Re', frac: [0, 0, 0], label: 'Re' },
    { element: 'O', frac: [0.5, 0, 0], label: 'O' },
    { element: 'O', frac: [0, 0.5, 0], label: 'O' },
    { element: 'O', frac: [0, 0, 0.5], label: 'O' },
  ],
  polyhedraCenters: ['Re'],
  description:
    'Archetypal ReO₃ network: linear Re–O–Re linkages and empty A-site cages of the perovskite framework.',
  descriptionZh:
    '经典 ReO₃ 骨架：角顶共享 ReO₆ 八面体，Re–O–Re 近直线，钙钛矿空 A 位腔。',
  references: ['Wyckoff, Crystal Structures'],
};
