import type { CrystalStructure } from '../crystal/types';
import { ReO3 } from './reo3';
import { MgAl2O4 } from './mgal2o4';
import { La3Ni2O7 } from './la3ni2o7';
import { Mn2FeNbO6 } from './mn2fenbo6';

export const STRUCTURES: CrystalStructure[] = [
  Mn2FeNbO6,
  La3Ni2O7,
  MgAl2O4,
  ReO3,
];

export function getStructure(id: string): CrystalStructure {
  return STRUCTURES.find((s) => s.id === id) ?? STRUCTURES[0];
}

export { ReO3, MgAl2O4, La3Ni2O7, Mn2FeNbO6 };
