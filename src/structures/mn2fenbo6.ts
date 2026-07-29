import type { CrystalStructure, Site } from '../crystal/types';

/**
 * Mn₂FeNbO₆ — LiNbO₃-type polar structure (R3c, hexagonal).
 * After Li et al., Chem. Mater. 2013 (Mn₂FeMO₆, M=Nb,Ta).
 *
 * Z = 3 for Mn₂FeNbO₆ in the hexagonal cell:
 *   Mn₆ Fe₃ Nb₃ O₁₈  (Fe/Nb ordered on alternating B sites for clarity)
 *
 * a ≈ 5.274 Å, c ≈ 14.02 Å
 */
const a = 5.274;
const c = 14.02;

function wrap(p: [number, number, number]): [number, number, number] {
  return [
    ((p[0] % 1) + 1) % 1,
    ((p[1] % 1) + 1) % 1,
    ((p[2] % 1) + 1) % 1,
  ];
}

function unique(list: [number, number, number][]): [number, number, number][] {
  const s = new Set<string>();
  const out: [number, number, number][] = [];
  for (const p of list) {
    const q = wrap(p);
    const k = q.map((v) => v.toFixed(5)).join(',');
    if (!s.has(k)) {
      s.add(k);
      out.push(q);
    }
  }
  return out;
}

/**
 * Classic LiNbO₃ R3c hexagonal coordinates (Wyckoff):
 *  Mn (6a): 0, 0, z   with z ≈ 0.282
 *  B  (6a): 0, 0, 0
 *  O (18b): x, y, z
 *
 * R lattice translations + 3₁ screw / c-glide generate the full set.
 */
function expandR3c(): Site[] {
  const zMn = 0.282;
  const ox = 0.0492;
  const oy = 0.3446;
  const oz = 0.0647;

  // R-centering
  const R: [number, number, number][] = [
    [0, 0, 0],
    [2 / 3, 1 / 3, 1 / 3],
    [1 / 3, 2 / 3, 2 / 3],
  ];

  // 6a: (0,0,z) and (0,0,z+1/2) under R3c, × R
  const wyck6a = (z: number) =>
    unique(
      R.flatMap(([rx, ry, rz]) => [
        [rx, ry, rz + z] as [number, number, number],
        [rx, ry, rz + z + 0.5] as [number, number, number],
      ]),
    );

  /**
   * 18b oxygen general position in R3c (hexagonal).
   * Generators: 3-fold about c, c-glide (x,y,z)→(-y,-x,z+1/2), R lattice.
   */
  const o0: [number, number, number][] = [
    [ox, oy, oz],
    [-oy, ox - oy, oz],
    [oy - ox, -ox, oz],
    // c-glide related (approx R3c set used in LiNbO3 CIFs)
    [-ox, -oy, oz + 0.5],
    [oy, oy - ox, oz + 0.5],
    [ox - oy, ox, oz + 0.5],
  ];

  const oxygens = unique(
    R.flatMap(([rx, ry, rz]) =>
      o0.map(([x, y, z]) => [x + rx, y + ry, z + rz] as [number, number, number]),
    ),
  );

  const sites: Site[] = [];

  for (const f of wyck6a(zMn)) {
    sites.push({ element: 'Mn', frac: f, label: 'Mn' });
  }

  // B site at z=0: alternate Fe / Nb so both cations are visible
  const bSites = wyck6a(0);
  bSites.forEach((f, i) => {
    sites.push({
      element: i % 2 === 0 ? 'Fe' : 'Nb',
      frac: f,
      label: i % 2 === 0 ? 'Fe' : 'Nb',
    });
  });

  for (const f of oxygens) {
    sites.push({ element: 'O', frac: f, label: 'O' });
  }

  return sites;
}

export const Mn2FeNbO6: CrystalStructure = {
  id: 'mn2fenbo6',
  formula: 'Mn₂FeNbO₆',
  name: 'LiNbO₃-type manganite',
  nameZh: '铌酸铁锰 (LiNbO₃ 型)',
  spaceGroup: 'R3c (161)',
  lattice: {
    a,
    b: a,
    c,
    alpha: 90,
    beta: 90,
    gamma: 120,
  },
  sites: expandR3c(),
  polyhedraCenters: ['Mn', 'Fe', 'Nb'],
  description:
    'Polar LiNbO₃-type oxide: face/edge-sharing octahedra with Mn on A and Fe/Nb on B. Multiferroic candidate (Li et al. 2013).',
  descriptionZh:
    '极性 LiNbO₃ 型结构：Mn 占据 A 位八面体，Fe/Nb 占据 B 位；多铁候选材料。',
  references: ['Li et al., Chem. Mater. 2013, Mn₂FeMO₆'],
};
