import { getElementInfo, isAnionElement } from './elements';
import type {
  BondSegment,
  CartAtom,
  CrystalStructure,
  ElementSymbol,
} from './types';

/** Calibrated metal–oxygen first-shell cutoffs (Å). */
const OXIDE_BOND_MAX: Record<string, number> = {
  Si: 1.95,
  P: 1.85,
  B: 1.75,
  Mg: 2.32,
  Al: 2.22,
  Re: 2.22,
  Ni: 2.48,
  Fe: 2.42,
  Nb: 2.42,
  Mn: 2.52,
  Ti: 2.35,
  V: 2.35,
  Cr: 2.35,
  Co: 2.38,
  Cu: 2.42,
  La: 2.95,
};

/**
 * Find clean, deduplicated chemical bonds among the displayed atoms.
 * Uses calibrated oxide cutoffs for oxide crystals and covalent-radii sum
 * fallback for arbitrary custom .cif structures (including covalent & alloy CIFs).
 */
export function findBonds(
  atoms: CartAtom[],
  structure: CrystalStructure,
  activeCenters?: ElementSymbol[],
  scale = 1.16,
): BondSegment[] {
  const bonds: BondSegment[] = [];
  const n = atoms.length;
  if (n < 2) return bonds;

  // Determine whether this structure is an anion-coordinated ionic/oxide structure
  const hasAnions = atoms.some((a) => isAnionElement(a.element));
  const hasCations = atoms.some((a) => !isAnionElement(a.element));
  const ionicMode = hasAnions && hasCations;

  // For built-in structures with defaultBondCenters (e.g. Ni in La3Ni2O7),
  // union with user-enabled polyhedra centers so toggling La polyhedra also reveals La-O bonds.
  let allowedCations: Set<string> | null = null;
  if (ionicMode && structure.defaultBondCenters && structure.defaultBondCenters.length > 0) {
    allowedCations = new Set([
      ...structure.defaultBondCenters,
      ...(activeCenters ?? []),
    ]);
  }

  for (let i = 0; i < n; i++) {
    const ai = atoms[i];
    const iAnion = isAnionElement(ai.element);
    const infoI = getElementInfo(ai.element);

    for (let j = i + 1; j < n; j++) {
      const aj = atoms[j];
      const jAnion = isAnionElement(aj.element);

      // In ionic/oxide crystals, draw cation-anion bonds only (avoids O-O or M-M clutter)
      if (ionicMode) {
        if (iAnion === jAnion) continue;
        const cation = iAnion ? aj : ai;
        const anion = iAnion ? ai : aj;
        if (allowedCations && !allowedCations.has(cation.element)) continue;

        const cutoff =
          anion.element === 'O' && OXIDE_BOND_MAX[cation.element]
            ? OXIDE_BOND_MAX[cation.element]
            : (getElementInfo(cation.element).covalentRadius +
                getElementInfo(anion.element).covalentRadius) *
              scale;

        const dx = aj.position[0] - ai.position[0];
        if (Math.abs(dx) > cutoff) continue;
        const dy = aj.position[1] - ai.position[1];
        if (Math.abs(dy) > cutoff) continue;
        const dz = aj.position[2] - ai.position[2];
        if (Math.abs(dz) > cutoff) continue;
        const d = Math.hypot(dx, dy, dz);
        if (d > 0.45 && d <= cutoff) {
          bonds.push({
            a: i,
            b: j,
            aPos: ai.position,
            bPos: aj.position,
            aElement: ai.element,
            bElement: aj.element,
            aColorMix: ai.colorMix,
            bColorMix: aj.colorMix,
            length: d,
          });
        }
      } else {
        // Pure covalent / elemental / intermetallic CIF fallback
        const infoJ = getElementInfo(aj.element);
        const cutoff = Math.min(
          3.2,
          (infoI.covalentRadius + infoJ.covalentRadius) * scale,
        );
        const dx = aj.position[0] - ai.position[0];
        if (Math.abs(dx) > cutoff) continue;
        const dy = aj.position[1] - ai.position[1];
        if (Math.abs(dy) > cutoff) continue;
        const dz = aj.position[2] - ai.position[2];
        if (Math.abs(dz) > cutoff) continue;
        const d = Math.hypot(dx, dy, dz);
        if (d > 0.45 && d <= cutoff) {
          bonds.push({
            a: i,
            b: j,
            aPos: ai.position,
            bPos: aj.position,
            aElement: ai.element,
            bElement: aj.element,
            aColorMix: ai.colorMix,
            bColorMix: aj.colorMix,
            length: d,
          });
        }
      }
    }
  }

  return bonds;
}
