import { wrap01 } from '../crystal/geometry';
import type { CrystalStructure, Site } from '../crystal/types';

/**
 * La₃Ni₂O₇ — High-Pressure Bilayer Ruddlesden-Popper Nickelate Superconductor
 * Sun et al., Nature 621, 493–498 (2023).
 *
 * Exact √2 × √2 × 1 orthorhombic supercell (Z = 4, La₁₂ Ni₈ O₂₈):
 *   0 GPa ≤ P < 14 GPa : Amam (No. 63), out-of-phase NiO₆ octahedral tilting (φ = 6.0° → 0°)
 *   P ≥ 14 GPa         : Fmmm (No. 69), straightened 180° Ni–O(ap)–Ni apical bridge, Tc ≈ 80 K
 */
export function buildLa3Ni2O7(pressureGPa = 0): CrystalStructure {
  const P = Math.max(0, Math.min(20, pressureGPa));
  const t = Math.max(0, Math.min(1, P / 14));
  const tiltFactor = P < 14 ? Math.sqrt(1 - t) : 0;

  let a: number;
  let b: number;
  let c: number;
  if (P <= 14) {
    a = 5.396 + (5.289 - 5.396) * t;
    b = 5.449 + (5.218 - 5.449) * t;
    c = 20.516 + (19.734 - 20.516) * t;
  } else {
    const u = Math.max(0, Math.min(1, (P - 14) / 16));
    a = 5.289 + (5.16 - 5.289) * u;
    b = 5.218 + (5.09 - 5.218) * u;
    c = 19.734 + (19.05 - 19.734) * u;
  }

  const phiDeg = 6.0 * tiltFactor;
  const phi = (phiDeg * Math.PI) / 180;
  const tanPhi = Math.tan(phi);

  const zNi = 0.0972 - 0.0012 * t;
  const zO2 = 0.2035 - 0.002 * t;
  const zLa2 = 0.3204 + 0.001 * t;

  const dApInZ = zNi * c;
  const dApOutZ = (zO2 - zNi) * c;

  const dy3 = (dApInZ * tanPhi) / b;
  const dy2 = (dApOutZ * tanPhi) / b;
  const dz1 = ((b / 4) * tanPhi) / c;

  const sites: Site[] = [];
  const push = (
    element: string,
    frac: [number, number, number],
    label: string,
    wyckoff: string,
  ) => {
    sites.push({
      element,
      frac: [wrap01(frac[0]), wrap01(frac[1]), wrap01(frac[2])],
      label,
      wyckoff,
    });
  };

  // 4 bilayer blocks (bx, by, bz, sgn)
  const blocks: [number, number, number, number][] = [
    [0, 0, 0, 1],
    [0.5, 0.5, 0, -1],
    [0, 0.5, 0.5, 1],
    [0.5, 0, 0.5, -1],
  ];

  for (const [bx, by, bz, sgn] of blocks) {
    // La1 (inner bilayer perovskite A-site, 4b)
    push('La', [bx, by, bz + 0.5], 'La1', '4b');
    // La2 (outer rock-salt layer, 8i)
    push('La', [bx, by, bz + zLa2], 'La2', '8i');
    push('La', [bx, by, bz - zLa2], 'La2', '8i');
    // Ni (bilayer centers, 8i)
    push('Ni', [bx, by, bz + zNi], 'Ni', '8i');
    push('Ni', [bx, by, bz - zNi], 'Ni', '8i');
    // O3 (inner apical bridge between bilayer Ni sheets, 4a)
    push('O', [bx, by + sgn * dy3, bz], 'O3', '4a');
    // O2 (outer apical oxygen facing rock-salt LaO, 8i)
    push('O', [bx, by - sgn * dy2, bz + zO2], 'O2', '8i');
    push('O', [bx, by - sgn * dy2, bz - zO2], 'O2', '8i');
  }

  // Equatorial O1 (16 sites)
  for (const bz of [0, 0.5]) {
    const yPlus = bz;
    for (const fx of [0.25, 0.75]) {
      for (const fy of [0.25, 0.75]) {
        const relY = (((fy - yPlus) % 1) + 1) % 1;
        const ySign = Math.abs(relY - 0.25) < 0.01 ? 1 : -1;
        push('O', [fx, fy, bz + zNi + ySign * dz1], 'O1', '16k');
        push('O', [fx, fy, bz - zNi - ySign * dz1], 'O1', '16k');
      }
    }
  }

  // Exact analytical bond lengths & apical bridge angle from cell geometry
  const dNiO3 = Math.hypot(dy3 * b, dApInZ);
  const dNiO2 = Math.hypot(dy2 * b, dApOutZ);
  const dNiO1 = Math.hypot(a / 4, b / 4, dz1 * c);
  const angleNiO3Ni = 180 - 2 * phiDeg;
  const isSC = P >= 14;

  return {
    id: 'la3ni2o7',
    formula: 'La₃Ni₂O₇',
    formulaPlain: 'La3Ni2O7',
    name: 'Bilayer Nickelate Superconductor',
    nameZh: '双层镍酸盐高温超导体',
    spaceGroup: isSC ? 'Fmmm (69) · SC Tc ≈ 80 K' : 'Amam (63)',
    spaceGroupNumber: isSC ? 69 : 63,
    z: 4,
    lattice: { a, b, c, alpha: 90, beta: 90, gamma: 90 },
    sites,
    polyhedraCenters: ['Ni'],
    defaultBondCenters: ['Ni'],
    description: isSC
      ? 'High-pressure Fmmm superconducting phase (P ≥ 14 GPa, Tc ≈ 80 K): NiO₆ octahedra straighten to an exact 180° Ni–O3–Ni apical bridge, metallizing the Ni 3dz² σ-bonding band.'
      : 'Ambient Amam Ruddlesden–Popper n=2 bilayer nickelate: corner-sharing NiO₆ bilayers separated by rock-salt LaO slabs exhibit out-of-phase tilting (∠Ni–O3–Ni = 168.0° at 0 GPa).',
    descriptionZh: isSC
      ? '高压 Fmmm 超导相（P ≥ 14 GPa，Tc ≈ 80 K）：NiO₆ 八面体顶角桥键拉直为 180°，Ni 3dz² σ 成键带金属化并诱发 80 K 高温超导。'
      : '常压 Amam 双层 Ruddlesden–Popper 镍酸盐：双层共顶 NiO₆ 八面体与岩盐型 LaO 层交替堆叠，常压下存在反相倾斜（0 GPa 时 ∠Ni–O3–Ni = 168.0°）。',
    references: [
      'Sun et al., Nature 621, 493–498 (2023): Signatures of superconductivity near 80 K in a nickelate under high pressure',
    ],
    defaultView: 'iso',
    liveMetrics: [
      {
        labelEn: '∠Ni–O(ap)–Ni',
        labelZh: '顶角键角',
        value: `${angleNiO3Ni.toFixed(1)}°`,
        accent: isSC ? 'sc' : 'default',
      },
      {
        labelEn: 'd(Ni–O3) in',
        labelZh: '内顶氧键长',
        value: `${dNiO3.toFixed(3)} Å`,
      },
      {
        labelEn: 'd(Ni–O2) out',
        labelZh: '外顶氧键长',
        value: `${dNiO2.toFixed(3)} Å`,
      },
      {
        labelEn: 'd(Ni–O1) eq',
        labelZh: '赤道键长',
        value: `${dNiO1.toFixed(3)} Å`,
      },
    ],
  };
}

export const La3Ni2O7: CrystalStructure = buildLa3Ni2O7(0);
