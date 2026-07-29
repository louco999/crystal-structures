import type { CrystalStructure, Site } from '../crystal/types';

/**
 * La₃Ni₂O₇ — Ruddlesden–Popper n=2 bilayer nickelate.
 * Idealized I4/mmm model (ambient teaching coordinates) from
 * common single-crystal refinements (a≈3.835, c≈20.52 Å).
 * Bilayer NiO₆ octahedra separated by rock-salt LaO blocks.
 */
const a = 3.835;
const c = 20.519;

// I4/mmm sites expanded to full cell
function expandI4mmm(): Site[] {
  const sites: Site[] = [];

  // La1 4e (0,0,z) z≈0.179
  const zLa1 = 0.1792;
  // La2 2b (0,0,1/2)
  // Ni 4e (0,0,z) z≈0.0965
  const zNi = 0.0965;
  // O1 equatorial 8g (0,1/2,z) z≈0.0965
  // O2 apical outer 4e (0,0,z) z≈0.204
  const zO2 = 0.2040;
  // O3 inner apical / bridge 2a (0,0,0)

  const add = (
    element: Site['element'],
    fracs: [number, number, number][],
    label: string,
  ) => {
    for (const f of fracs) {
      sites.push({
        element,
        frac: [
          ((f[0] % 1) + 1) % 1,
          ((f[1] % 1) + 1) % 1,
          ((f[2] % 1) + 1) % 1,
        ],
        label,
      });
    }
  };

  // 4e: (0,0,z) (0,0,-z) (1/2,1/2,z) (1/2,1/2,-z)
  const e = (z: number): [number, number, number][] => [
    [0, 0, z],
    [0, 0, 1 - z],
    [0.5, 0.5, z],
    [0.5, 0.5, 1 - z],
  ];

  // 2b: (0,0,1/2) (1/2,1/2,0) — wait 2b is (0,0,1/2) and (1/2,1/2,0)? 
  // I4/mmm 2b: 0,0,1/2 and 1/2,1/2,0
  const b: [number, number, number][] = [
    [0, 0, 0.5],
    [0.5, 0.5, 0],
  ];

  // 2a: 0,0,0 and 1/2,1/2,1/2
  const aa: [number, number, number][] = [
    [0, 0, 0],
    [0.5, 0.5, 0.5],
  ];

  // 8g: (0,1/2,z) + I4/mmm equivalents
  const g = (z: number): [number, number, number][] => [
    [0, 0.5, z],
    [0.5, 0, z],
    [0, 0.5, 1 - z],
    [0.5, 0, 1 - z],
    [0.5, 0, z + 0.5 > 1 ? z - 0.5 : z + 0.5], // better explicit:
    // Full 8g under I4/mmm:
    // (0, 1/2, z), (1/2, 0, z), (0, 1/2, -z), (1/2, 0, -z)
    // + (1/2,0,1/2+z) etc from body center — body center is already in e for some
  ];

  // Clean 8g list
  const g8 = (z: number): [number, number, number][] => {
    const raw: [number, number, number][] = [
      [0, 0.5, z],
      [0.5, 0, z],
      [0, 0.5, -z],
      [0.5, 0, -z],
      [0.5, 0, 0.5 + z],
      [0, 0.5, 0.5 + z],
      [0.5, 0, 0.5 - z],
      [0, 0.5, 0.5 - z],
    ];
    const seen = new Set<string>();
    const out: [number, number, number][] = [];
    for (const p of raw) {
      const q: [number, number, number] = [
        ((p[0] % 1) + 1) % 1,
        ((p[1] % 1) + 1) % 1,
        ((p[2] % 1) + 1) % 1,
      ];
      const k = q.map((v) => v.toFixed(4)).join(',');
      if (!seen.has(k)) {
        seen.add(k);
        out.push(q);
      }
    }
    return out;
  };

  add('La', e(zLa1), 'La1');
  add('La', b, 'La2');
  add('Ni', e(zNi), 'Ni');
  add('O', g8(zNi), 'O1');
  add('O', e(zO2), 'O2');
  add('O', aa, 'O3');

  void g;
  return sites;
}

export const La3Ni2O7: CrystalStructure = {
  id: 'la3ni2o7',
  formula: 'La₃Ni₂O₇',
  name: 'Bilayer nickelate (RP n=2)',
  nameZh: '双层镍酸盐 (RP n=2)',
  spaceGroup: 'I4/mmm (139) idealized',
  lattice: {
    a,
    b: a,
    c,
    alpha: 90,
    beta: 90,
    gamma: 90,
  },
  sites: expandI4mmm(),
  polyhedraCenters: ['Ni', 'La'],
  description:
    'Ruddlesden–Popper bilayer: two corner-sharing NiO₆ sheets per block, stacked with rock-salt LaO layers. High-pressure superconductivity host.',
  descriptionZh:
    'Ruddlesden–Popper 双层结构：每个结构块含两层共顶 NiO₆，由岩盐型 LaO 层分隔；高压超导体母相。',
  references: ['RP n=2 nickelate literature, I4/mmm model'],
};
