import type { CrystalStructure } from '../crystal/types';
import { buildLa3Ni2O7, La3Ni2O7 } from './la3ni2o7';
import { Mn2FeNbO6 } from './mn2fenbo6';
import { buildMgAl2O4, MgAl2O4 } from './mgal2o4';
import { buildReO3, ReO3 } from './reo3';

export interface BuiltInMeta {
  id: string;
  formula: string;
  name: string;
  nameZh: string;
  tagEn: string;
  tagZh: string;
}

/** La₃Ni₂O₇ is the default hero structure! */
export const BUILT_IN_LIST: BuiltInMeta[] = [
  {
    id: 'la3ni2o7',
    formula: 'La₃Ni₂O₇',
    name: 'Bilayer Nickelate SC',
    nameZh: '双层镍酸盐超导体',
    tagEn: '0–20 GPa · Amam → Fmmm',
    tagZh: '0–20 GPa · Amam → Fmmm',
  },
  {
    id: 'mn2fenbo6',
    formula: 'Mn₂FeNbO₆',
    name: 'LiNbO₃ Multiferroic',
    nameZh: 'LiNbO₃ 型多铁体',
    tagEn: 'R3c · P ∥ [001]',
    tagZh: 'R3c · 自发极化',
  },
  {
    id: 'mgal2o4',
    formula: 'MgAl₂O₄',
    name: 'Spinel',
    nameZh: '尖晶石',
    tagEn: 'Fd-3m · Inversion x',
    tagZh: 'Fd-3m · 反演度 x',
  },
  {
    id: 'reo3',
    formula: 'ReO₃',
    name: 'Perovskite Framework',
    nameZh: '三氧化铼骨架',
    tagEn: '0–10 GPa · Pm-3m → Im-3',
    tagZh: '0–10 GPa · 压缩塌缩',
  },
];

export const STRUCTURES: CrystalStructure[] = [
  La3Ni2O7,
  Mn2FeNbO6,
  MgAl2O4,
  ReO3,
];

export interface DynamicStructureParams {
  la3ni2o7Pressure: number;
  reo3Pressure: number;
  mgal2o4Inversion: number;
  customCif: CrystalStructure | null;
}

export function resolveStructure(
  id: string,
  params: DynamicStructureParams,
): CrystalStructure {
  if (params.customCif && params.customCif.id === id) {
    return params.customCif;
  }
  switch (id) {
    case 'la3ni2o7':
      return buildLa3Ni2O7(params.la3ni2o7Pressure);
    case 'mn2fenbo6':
      return Mn2FeNbO6;
    case 'mgal2o4':
      return buildMgAl2O4(params.mgal2o4Inversion);
    case 'reo3':
      return buildReO3(params.reo3Pressure);
    default:
      return buildLa3Ni2O7(params.la3ni2o7Pressure);
  }
}

export {
  La3Ni2O7,
  Mn2FeNbO6,
  MgAl2O4,
  ReO3,
  buildLa3Ni2O7,
  buildMgAl2O4,
  buildReO3,
};
