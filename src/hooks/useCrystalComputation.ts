import { useMemo } from 'react';
import { findBonds } from '../crystal/bonds';
import { expandStructure } from '../crystal/geometry';
import { buildPolyhedra } from '../crystal/polyhedra';
import type {
  BondSegment,
  CartAtom,
  CrystalStructure,
  ElementSymbol,
  Polyhedron,
  PolyhedronStats,
} from '../crystal/types';
import { useAppStore } from '../store';
import { resolveStructure } from '../structures';

export interface CrystalComputedData {
  structure: CrystalStructure;
  baseAtoms: CartAtom[];
  renderAtoms: CartAtom[];
  centerCryst: [number, number, number];
  boundingRadius: number;
  polyhedra: Polyhedron[];
  stats: PolyhedronStats[];
  bonds: BondSegment[];
  elementsInStructure: ElementSymbol[];
  /** Coordination count per renderAtom ID */
  cnByAtomId: Map<string, number>;
}

export function useCrystalComputation(): CrystalComputedData {
  const structureId = useAppStore((s) => s.structureId);
  const customCif = useAppStore((s) => s.customCif);
  const la3ni2o7Pressure = useAppStore((s) => s.la3ni2o7Pressure);
  const reo3Pressure = useAppStore((s) => s.reo3Pressure);
  const mgal2o4Inversion = useAppStore((s) => s.mgal2o4Inversion);
  const nx = useAppStore((s) => s.nx);
  const ny = useAppStore((s) => s.ny);
  const nz = useAppStore((s) => s.nz);
  const includeBoundary = useAppStore((s) => s.includeBoundary);
  const hiddenElements = useAppStore((s) => s.hiddenElements);
  const polyhedraElements = useAppStore((s) => s.polyhedraElements);
  const renderStyle = useAppStore((s) => s.renderStyle);

  const structure = useMemo(
    () =>
      resolveStructure(structureId, {
        la3ni2o7Pressure,
        reo3Pressure,
        mgal2o4Inversion,
        customCif,
      }),
    [structureId, la3ni2o7Pressure, reo3Pressure, mgal2o4Inversion, customCif],
  );

  const elementsInStructure = useMemo(
    () => Array.from(new Set(structure.sites.map((s) => s.element))),
    [structure],
  );

  const { atoms: baseAtoms, centerCryst, boundingRadius } = useMemo(
    () => expandStructure(structure, nx, ny, nz, includeBoundary),
    [structure, nx, ny, nz, includeBoundary],
  );

  const { polyhedra, vertexLigands, stats } = useMemo(
    () =>
      buildPolyhedra(
        baseAtoms,
        structure,
        nx,
        ny,
        nz,
        centerCryst,
        polyhedraElements,
        hiddenElements,
        includeBoundary,
      ),
    [
      baseAtoms,
      structure,
      nx,
      ny,
      nz,
      centerCryst,
      polyhedraElements,
      hiddenElements,
      includeBoundary,
    ],
  );

  const renderAtoms = useMemo(() => {
    const hidden = new Set(hiddenElements);
    const visBase = baseAtoms.filter((a) => !hidden.has(a.element));
    // Include boundary polyhedron vertex ligands in polyhedral/ball-stick/wireframe
    // so boundary octahedra and sticks always terminate on clean oxygen spheres
    if (includeBoundary && renderStyle !== 'space-filling') {
      return [...visBase, ...vertexLigands];
    }
    return visBase;
  }, [baseAtoms, vertexLigands, hiddenElements, includeBoundary, renderStyle]);

  const bonds = useMemo(
    () => findBonds(renderAtoms, structure, polyhedraElements),
    [renderAtoms, structure, polyhedraElements],
  );

  const cnByAtomId = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of bonds) {
      const idA = renderAtoms[b.a]?.id;
      const idB = renderAtoms[b.b]?.id;
      if (idA) map.set(idA, (map.get(idA) ?? 0) + 1);
      if (idB) map.set(idB, (map.get(idB) ?? 0) + 1);
    }
    return map;
  }, [bonds, renderAtoms]);

  return {
    structure,
    baseAtoms,
    renderAtoms,
    centerCryst,
    boundingRadius,
    polyhedra,
    stats,
    bonds,
    elementsInStructure,
    cnByAtomId,
  };
}
