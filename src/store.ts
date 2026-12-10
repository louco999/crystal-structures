import { create } from 'zustand';
import type {
  CrystalStructure,
  ElementSymbol,
  LanguageMode,
  PaletteId,
  RenderStyle,
  ThemeId,
  ViewPreset,
} from './crystal/types';
import { La3Ni2O7, resolveStructure } from './structures';

export type InspectorTab = 'view' | 'data' | 'measure';

export interface AppState {
  // Studio chrome
  theme: ThemeId;
  lang: LanguageMode;
  cleanMode: boolean;
  inspectorOpen: boolean;
  inspectorTab: InspectorTab;

  // Structure & dynamic physics
  structureId: string;
  customCif: CrystalStructure | null;
  cifError: string | null;
  la3ni2o7Pressure: number;
  reo3Pressure: number;
  mgal2o4Inversion: number;
  showPolarization: boolean;
  isPlayingSweep: boolean;

  // Packing
  nx: number;
  ny: number;
  nz: number;
  includeBoundary: boolean;

  // Render styling
  renderStyle: RenderStyle;
  palette: PaletteId;
  showAtoms: boolean;
  showBonds: boolean;
  showPolyhedra: boolean;
  showPolyEdges: boolean;
  showUnitCell: boolean;
  showOriginAxes: boolean;
  atomScale: number;
  bondRadius: number;
  polyOpacity: number;
  hiddenElements: ElementSymbol[];
  polyhedraElements: ElementSymbol[];

  // Camera
  projectionMode: 'ortho' | 'persp';
  viewPreset: ViewPreset;
  cameraTrigger: number;
  autoRotate: boolean;

  // Interactive atom picker (up to 3 atoms for distance & angle)
  selectedAtomIds: string[];

  // Actions
  setTheme: (theme: ThemeId) => void;
  setLang: (lang: LanguageMode) => void;
  toggleCleanMode: () => void;
  setCleanMode: (v: boolean) => void;
  setInspectorOpen: (v: boolean) => void;
  setInspectorTab: (tab: InspectorTab) => void;

  setStructureId: (id: string) => void;
  loadCustomCif: (structure: CrystalStructure) => void;
  setCifError: (msg: string | null) => void;
  setLa3Ni2O7Pressure: (p: number) => void;
  setReO3Pressure: (p: number) => void;
  setMgAl2O4Inversion: (x: number) => void;
  setShowPolarization: (v: boolean) => void;
  setIsPlayingSweep: (v: boolean) => void;

  setSupercell: (nx: number, ny: number, nz: number) => void;
  setNx: (n: number) => void;
  setNy: (n: number) => void;
  setNz: (n: number) => void;
  setIncludeBoundary: (v: boolean) => void;

  setRenderStyle: (style: RenderStyle) => void;
  setPalette: (palette: PaletteId) => void;
  setShowAtoms: (v: boolean) => void;
  setShowBonds: (v: boolean) => void;
  setShowPolyhedra: (v: boolean) => void;
  setShowPolyEdges: (v: boolean) => void;
  setShowUnitCell: (v: boolean) => void;
  setShowOriginAxes: (v: boolean) => void;
  setAtomScale: (v: number) => void;
  setBondRadius: (v: number) => void;
  setPolyOpacity: (v: number) => void;
  toggleElement: (el: ElementSymbol) => void;
  togglePolyElement: (el: ElementSymbol) => void;
  setPolyhedraElements: (els: ElementSymbol[]) => void;
  setHiddenElements: (els: ElementSymbol[]) => void;

  setProjectionMode: (m: 'ortho' | 'persp') => void;
  triggerViewPreset: (preset: ViewPreset) => void;
  setAutoRotate: (v: boolean) => void;

  togglePickAtom: (atomId: string) => void;
  clearSelection: () => void;

  resetViewOptions: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  theme: 'paper',
  lang: 'bilingual',
  cleanMode: false,
  inspectorOpen: true,
  inspectorTab: 'view',

  structureId: La3Ni2O7.id,
  customCif: null,
  cifError: null,
  la3ni2o7Pressure: 0,
  reo3Pressure: 0,
  mgal2o4Inversion: 0,
  showPolarization: true,
  isPlayingSweep: false,

  nx: 1,
  ny: 1,
  nz: 1,
  includeBoundary: true,

  renderStyle: 'polyhedral',
  palette: 'vesta',
  showAtoms: true,
  showBonds: true,
  showPolyhedra: true,
  showPolyEdges: true,
  showUnitCell: true,
  showOriginAxes: true,
  atomScale: 0.95,
  bondRadius: 0.068,
  polyOpacity: 0.74,
  hiddenElements: [],
  polyhedraElements: [...La3Ni2O7.polyhedraCenters],

  projectionMode: 'ortho',
  viewPreset: 'iso',
  cameraTrigger: 1,
  autoRotate: false,

  selectedAtomIds: [],

  setTheme: (theme) => set({ theme }),
  setLang: (lang) => set({ lang }),
  toggleCleanMode: () => set((s) => ({ cleanMode: !s.cleanMode })),
  setCleanMode: (cleanMode) => set({ cleanMode }),
  setInspectorOpen: (inspectorOpen) => set({ inspectorOpen }),
  setInspectorTab: (inspectorTab) => set({ inspectorTab }),

  setStructureId: (id) => {
    const state = get();
    const s = resolveStructure(id, {
      la3ni2o7Pressure: state.la3ni2o7Pressure,
      reo3Pressure: state.reo3Pressure,
      mgal2o4Inversion: state.mgal2o4Inversion,
      customCif: state.customCif,
    });
    set({
      structureId: s.id,
      polyhedraElements: [...s.polyhedraCenters],
      hiddenElements: [],
      nx: 1,
      ny: 1,
      nz: 1,
      selectedAtomIds: [],
      isPlayingSweep: false,
      viewPreset: s.defaultView ?? 'iso',
      cameraTrigger: state.cameraTrigger + 1,
      cifError: null,
    });
  },

  loadCustomCif: (structure) =>
    set((s) => ({
      customCif: structure,
      structureId: structure.id,
      polyhedraElements: [...structure.polyhedraCenters],
      hiddenElements: [],
      nx: 1,
      ny: 1,
      nz: 1,
      selectedAtomIds: [],
      isPlayingSweep: false,
      viewPreset: 'iso',
      cameraTrigger: s.cameraTrigger + 1,
      cifError: null,
    })),

  setCifError: (cifError) => set({ cifError }),
  setLa3Ni2O7Pressure: (p) =>
    set({ la3ni2o7Pressure: Math.max(0, Math.min(20, p)) }),
  setReO3Pressure: (p) => set({ reo3Pressure: Math.max(0, Math.min(10, p)) }),
  setMgAl2O4Inversion: (x) =>
    set({ mgal2o4Inversion: Math.max(0, Math.min(1, x)) }),
  setShowPolarization: (showPolarization) => set({ showPolarization }),
  setIsPlayingSweep: (isPlayingSweep) => set({ isPlayingSweep }),

  setSupercell: (nx, ny, nz) =>
    set((s) => ({
      nx: Math.min(3, Math.max(1, nx)),
      ny: Math.min(3, Math.max(1, ny)),
      nz: Math.min(3, Math.max(1, nz)),
      selectedAtomIds: [],
      cameraTrigger: s.cameraTrigger + 1,
    })),
  setNx: (nx) =>
    set({ nx: Math.min(3, Math.max(1, nx)), selectedAtomIds: [] }),
  setNy: (ny) =>
    set({ ny: Math.min(3, Math.max(1, ny)), selectedAtomIds: [] }),
  setNz: (nz) =>
    set({ nz: Math.min(3, Math.max(1, nz)), selectedAtomIds: [] }),
  setIncludeBoundary: (includeBoundary) =>
    set({ includeBoundary, selectedAtomIds: [] }),

  setRenderStyle: (renderStyle) => {
    switch (renderStyle) {
      case 'polyhedral':
        set({
          renderStyle,
          showAtoms: true,
          showBonds: true,
          showPolyhedra: true,
          showPolyEdges: true,
        });
        break;
      case 'ball-stick':
        set({
          renderStyle,
          showAtoms: true,
          showBonds: true,
          showPolyhedra: false,
        });
        break;
      case 'space-filling':
        set({
          renderStyle,
          showAtoms: true,
          showBonds: false,
          showPolyhedra: false,
        });
        break;
      case 'wireframe':
        set({
          renderStyle,
          showAtoms: true,
          showBonds: true,
          showPolyhedra: false,
        });
        break;
    }
  },

  setPalette: (palette) => set({ palette }),
  setShowAtoms: (showAtoms) => set({ showAtoms }),
  setShowBonds: (showBonds) => set({ showBonds }),
  setShowPolyhedra: (showPolyhedra) => set({ showPolyhedra }),
  setShowPolyEdges: (showPolyEdges) => set({ showPolyEdges }),
  setShowUnitCell: (showUnitCell) => set({ showUnitCell }),
  setShowOriginAxes: (showOriginAxes) => set({ showOriginAxes }),
  setAtomScale: (atomScale) => set({ atomScale }),
  setBondRadius: (bondRadius) => set({ bondRadius }),
  setPolyOpacity: (polyOpacity) => set({ polyOpacity }),

  toggleElement: (el) => {
    const h = get().hiddenElements;
    set({
      hiddenElements: h.includes(el) ? h.filter((e) => e !== el) : [...h, el],
      selectedAtomIds: [],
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
  setPolyhedraElements: (polyhedraElements) => set({ polyhedraElements }),
  setHiddenElements: (hiddenElements) =>
    set({ hiddenElements, selectedAtomIds: [] }),

  setProjectionMode: (projectionMode) => set({ projectionMode }),
  triggerViewPreset: (viewPreset) =>
    set((s) => ({ viewPreset, cameraTrigger: s.cameraTrigger + 1 })),
  setAutoRotate: (autoRotate) => set({ autoRotate }),

  togglePickAtom: (atomId) => {
    const cur = get().selectedAtomIds;
    if (cur.includes(atomId)) {
      set({ selectedAtomIds: cur.filter((id) => id !== atomId) });
      return;
    }
    if (cur.length >= 3) {
      set({ selectedAtomIds: [atomId] });
      return;
    }
    set({ selectedAtomIds: [...cur, atomId], inspectorTab: 'measure' });
  },
  clearSelection: () => set({ selectedAtomIds: [] }),

  resetViewOptions: () => {
    const state = get();
    const s = resolveStructure(state.structureId, {
      la3ni2o7Pressure: state.la3ni2o7Pressure,
      reo3Pressure: state.reo3Pressure,
      mgal2o4Inversion: state.mgal2o4Inversion,
      customCif: state.customCif,
    });
    set({
      nx: 1,
      ny: 1,
      nz: 1,
      includeBoundary: true,
      renderStyle: 'polyhedral',
      showAtoms: true,
      showBonds: true,
      showPolyhedra: true,
      showPolyEdges: true,
      showUnitCell: true,
      showOriginAxes: true,
      atomScale: 0.95,
      bondRadius: 0.068,
      polyOpacity: 0.74,
      hiddenElements: [],
      polyhedraElements: [...s.polyhedraCenters],
      autoRotate: false,
      selectedAtomIds: [],
      viewPreset: s.defaultView ?? 'iso',
      cameraTrigger: state.cameraTrigger + 1,
    });
  },
}));
