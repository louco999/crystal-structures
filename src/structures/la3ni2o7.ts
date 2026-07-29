import type { CrystalStructure, Site } from '../crystal/types';

/**
 * La₃Ni₂O₇ — Ruddlesden–Popper n=2 bilayer nickelate.
 * Idealized I4/mmm (high-symmetry teaching model).
 *
 *   a ≈ 3.835 Å, c ≈ 20.52 Å, Z = 2 → La₆ Ni₄ O₁₄
 *
 * Corrected z-coordinates so La and apical O do not collide:
 *   Ni–O₆: 4 eq O1 + outer apical O2 + inner apical O3
 *   La1 well above O2 (rock-salt block)
 */
const a = 3.835;
const c = 20.519;

function wrap01(v: number): number {
  const r = v % 1;
  return r < 0 ? r + 1 : r;
}

function uniqueFrac(list: [number, number, number][]): [number, number, number][] {
  const s = new Set<string>();
  const out: [number, number, number][] = [];
  for (const p of list) {
    const q: [number, number, number] = [
      wrap01(p[0]),
      wrap01(p[1]),
      wrap01(p[2]),
    ];
    const key = q.map((v) => v.toFixed(5)).join(',');
    if (!s.has(key)) {
      s.add(key);
      out.push(q);
    }
  }
  return out;
}

function expandI4mmm(): Site[] {
  // RP n=2 ideal I4/mmm (Sr₃Ti₂O₇-type z's adapted for La₃Ni₂O₇)
  const zLa1 = 0.323; // rock-salt La — well separated from apical O
  const zNi = 0.094;
  const zO2 = 0.194; // outer apical O (between Ni and La1)
  // O1 equatorial: same z as Ni
  // O3 inner apical / bilayer bridge: 2a (0,0,0)

  // 4e (I4/mmm): (0,0,z) (0,0,−z) (½,½,½+z) (½,½,½−z)
  // NOTE: body-center shifts z by ½ — not (½,½,±z).
  const wyck4e = (z: number): [number, number, number][] =>
    uniqueFrac([
      [0, 0, z],
      [0, 0, -z],
      [0.5, 0.5, 0.5 + z],
      [0.5, 0.5, 0.5 - z],
    ]);

  // 2a
  const wyck2a: [number, number, number][] = [
    [0, 0, 0],
    [0.5, 0.5, 0.5],
  ];

  // 2b
  const wyck2b: [number, number, number][] = [
    [0, 0, 0.5],
    [0.5, 0.5, 0],
  ];

  // 8g (0, ½, z)
  const wyck8g = (z: number): [number, number, number][] =>
    uniqueFrac([
      [0, 0.5, z],
      [0.5, 0, z],
      [0, 0.5, -z],
      [0.5, 0, -z],
      [0.5, 0, 0.5 + z],
      [0, 0.5, 0.5 + z],
      [0.5, 0, 0.5 - z],
      [0, 0.5, 0.5 - z],
    ]);

  const sites: Site[] = [];
  const push = (
    element: Site['element'],
    fracs: [number, number, number][],
    label: string,
  ) => {
    for (const frac of fracs) sites.push({ element, frac, label });
  };

  push('La', wyck4e(zLa1), 'La1'); // 4
  push('La', wyck2b, 'La2'); // 2
  push('Ni', wyck4e(zNi), 'Ni'); // 4
  push('O', wyck8g(zNi), 'O1'); // 8 equatorial
  push('O', wyck4e(zO2), 'O2'); // 4 outer apical
  push('O', wyck2a, 'O3'); // 2 inner apical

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
  // NiO₆ only by default (clear bilayer octahedra)
  polyhedraCenters: ['Ni'],
  description:
    'Ruddlesden–Popper bilayer: two corner-sharing NiO₆ sheets per block, stacked with rock-salt LaO layers.',
  descriptionZh:
    'Ruddlesden–Popper 双层结构：每个结构块含两层共顶 NiO₆，由岩盐型 LaO 层分隔。',
  references: ['RP n=2 I4/mmm ideal model (Sr₃Ti₂O₇-type z)'],
};
