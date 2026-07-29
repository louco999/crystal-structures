import { create } from 'zustand';
import type { ElementSymbol } from './crystal/types';
import { STRUCTURES } from './structures';

export interface AppState {
  structureId: string;
  nx: number;
  ny: number;
  nz: number;
  showAtoms: boolean;
  showBonds: boolean;
  showPolyhedra: boolean;
  showUnitCell: boolean;
  atomScale: number;
  bondScale: number;
  polyOpacity: number;
  hiddenElements: ElementSymbol[];
  polyhedraElements: ElementSymbol[];

  setStructureId: (id: string) => void;
  setSupercell: (nx: number, ny: number, nz: number) => void;
  setNx: (n: number) => void;
  setNy: (n: number) => void;
  setNz: (n: number) => void;
  setShowAtoms: (v: boolean) => void;
  setShowBonds: (v: boolean) => void;
  setShowPolyhedra: (v: boolean) => void;
  setShowUnitCell: (v: boolean) => void;
  setAtomScale: (v: number) => void;
  setBondScale: (v: number) => void;
  setPolyOpacity: (v: number) => void;
  toggleElement: (el: ElementSymbol) => void;
  togglePolyElement: (el: ElementSymbol) => void;
  resetViewOptions: () => void;
}

const first = STRUCTURES[0];

export const useAppStore = create<AppState>((set, get) => ({
  structureId: first.id,
  nx: 1,
  ny: 1,
  nz: 1,
  showAtoms: true,
  showBonds: true,
  showPolyhedra: true,
  showUnitCell: true,
  atomScale: 0.92,
  bondScale: 1.0,
  polyOpacity: 0.38,
  hiddenElements: [],
  polyhedraElements: [...first.polyhedraCenters],

  setStructureId: (id) => {
    const s = STRUCTURES.find((x) => x.id === id) ?? first;
    set({
      structureId: s.id,
      polyhedraElements: [...s.polyhedraCenters],
      hiddenElements: [],
      nx: 1,
      ny: 1,
      nz: 1,
    });
  },
  setSupercell: (nx, ny, nz) => set({ nx, ny, nz }),
  setNx: (nx) => set({ nx: Math.min(4, Math.max(1, nx)) }),
  setNy: (ny) => set({ ny: Math.min(4, Math.max(1, ny)) }),
  setNz: (nz) => set({ nz: Math.min(4, Math.max(1, nz)) }),
  setShowAtoms: (showAtoms) => set({ showAtoms }),
  setShowBonds: (showBonds) => set({ showBonds }),
  setShowPolyhedra: (showPolyhedra) => set({ showPolyhedra }),
  setShowUnitCell: (showUnitCell) => set({ showUnitCell }),
  setAtomScale: (atomScale) => set({ atomScale }),
  setBondScale: (bondScale) => set({ bondScale }),
  setPolyOpacity: (polyOpacity) => set({ polyOpacity }),
  toggleElement: (el) => {
    const h = get().hiddenElements;
    set({
      hiddenElements: h.includes(el) ? h.filter((e) => e !== el) : [...h, el],
    });
  },
  togglePolyElement: (el) => {
    const p = get().polyhedraElements;
    set({
      polyhedraElements: p.includes(el)
        ? p.filter((e) => e !== el)
        : [...p, el],
    });
  },
  resetViewOptions: () => {
    const s = STRUCTURES.find((x) => x.id === get().structureId) ?? first;
    set({
      nx: 1,
      ny: 1,
      nz: 1,
      showAtoms: true,
      showBonds: true,
      showPolyhedra: true,
      showUnitCell: true,
      atomScale: 0.92,
      bondScale: 1.0,
      polyOpacity: 0.38,
      hiddenElements: [],
      polyhedraElements: [...s.polyhedraCenters],
    });
  },
}));
