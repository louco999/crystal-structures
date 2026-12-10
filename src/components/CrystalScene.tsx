import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import {
  Html,
  Line,
  OrbitControls,
  OrthographicCamera,
  PerspectiveCamera,
} from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import {
  getElementColor,
  getElementInfo,
  isAnionElement,
} from '../crystal/elements';
import {
  fracToWorld,
  getProjectionDirection,
  latticeMatrix,
} from '../crystal/geometry';
import type {
  BondSegment,
  CartAtom,
  CrystalStructure,
  ExportBg,
  PaletteId,
  Polyhedron,
  RenderStyle,
  ThemeId,
} from '../crystal/types';
import type { CrystalComputedData } from '../hooks/useCrystalComputation';
import { useAppStore } from '../store';
import {
  registerSceneExporter,
  setLivePixelsPerAngstrom,
} from '../utils/exportFigure';
import { emitCameraSync } from '../utils/cameraSync';
import { StudioEnv } from './StudioEnv';

const UP_Y = new THREE.Vector3(0, 1, 0);
const ORIGIN = new THREE.Vector3(0, 0, 0);

/**
 * Instanced glossy ceramic/metallic atoms separated into Anions (porcelain)
 * and Cations (satin-metallic enamel) for true Blender-Cycles material response.
 */
function InstancedAtoms({
  atoms,
  renderStyle,
  atomScale,
  palette,
  polyhedraSet,
  onPick,
}: {
  atoms: CartAtom[];
  renderStyle: RenderStyle;
  atomScale: number;
  palette: PaletteId;
  polyhedraSet: Set<string>;
  onPick: (id: string) => void;
}) {
  const { anions, cations } = useMemo(() => {
    const an: CartAtom[] = [];
    const cat: CartAtom[] = [];
    for (const a of atoms) {
      if (isAnionElement(a.element)) an.push(a);
      else cat.push(a);
    }
    return { anions: an, cations: cat };
  }, [atoms]);

  const computeRadius = (a: CartAtom): number => {
    const info = getElementInfo(a.element);
    switch (renderStyle) {
      case 'space-filling':
        return info.vdwRadius * atomScale;
      case 'wireframe':
        return 0.14 * atomScale;
      case 'ball-stick':
        return info.displayRadius * 0.68 * atomScale;
      case 'polyhedral':
      default: {
        // VESTA Polyhedral style: compact crisp ruby O vertices, full A-site spheres (e.g. La), visible central cations
        if (isAnionElement(a.element)) {
          return info.displayRadius * 0.5 * atomScale;
        }
        if (polyhedraSet.has(a.element)) {
          return info.displayRadius * 0.56 * atomScale;
        }
        return info.displayRadius * 0.88 * atomScale;
      }
    }
  };

  return (
    <group>
      {anions.length > 0 && (
        <AtomBatch
          items={anions}
          palette={palette}
          radiusFn={computeRadius}
          metalness={0.08}
          roughness={0.24}
          envMapIntensity={1.08}
          onPick={onPick}
        />
      )}
      {cations.length > 0 && (
        <AtomBatch
          items={cations}
          palette={palette}
          radiusFn={computeRadius}
          metalness={0.38}
          roughness={0.24}
          envMapIntensity={1.1}
          onPick={onPick}
        />
      )}
    </group>
  );
}

function AtomBatch({
  items,
  palette,
  radiusFn,
  metalness,
  roughness,
  envMapIntensity,
  onPick,
}: {
  items: CartAtom[];
  palette: PaletteId;
  radiusFn: (a: CartAtom) => number;
  metalness: number;
  roughness: number;
  envMapIntensity: number;
  onPick: (id: string) => void;
}) {
  const { invalidate } = useThree();
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const sphereGeo = useMemo(() => new THREE.SphereGeometry(1, 24, 18), []);

  useEffect(() => () => sphereGeo.dispose(), [sphereGeo]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    for (let i = 0; i < items.length; i++) {
      const a = items[i];
      const r = Math.max(0.05, radiusFn(a));
      dummy.position.set(a.position[0], a.position[1], a.position[2]);
      dummy.scale.set(r, r, r);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      col.set(getElementColor(a.element, palette, a.colorMix));
      mesh.setColorAt(i, col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    invalidate();
  }, [items, palette, radiusFn, invalidate]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (typeof e.instanceId === 'number' && items[e.instanceId]) {
      onPick(items[e.instanceId].id);
    }
  };

  return (
    <instancedMesh
      key={items.length}
      ref={meshRef}
      args={[sphereGeo, undefined, items.length]}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <meshStandardMaterial
        color="#ffffff"
        metalness={metalness}
        roughness={roughness}
        envMapIntensity={envMapIntensity}
      />
    </instancedMesh>
  );
}

/**
 * True VESTA Two-Tone Split Covalent Bonds via single InstancedMesh!
 * Each bond A–B is split cleanly at its midpoint into half-cylinders colored
 * by element A and element B respectively.
 */
function TwoToneBonds({
  bonds,
  radius,
  palette,
}: {
  bonds: BondSegment[];
  radius: number;
  palette: PaletteId;
}) {
  const { invalidate } = useThree();
  const count = bonds.length * 2;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(1, 1, 1, 10, 1), []);

  useEffect(() => () => cylGeo.dispose(), [cylGeo]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || count === 0) return;

    const dummy = new THREE.Object3D();
    const va = new THREE.Vector3();
    const vb = new THREE.Vector3();
    const mid = new THREE.Vector3();
    const halfMid = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const col = new THREE.Color();

    for (let i = 0; i < bonds.length; i++) {
      const b = bonds[i];
      va.set(b.aPos[0], b.aPos[1], b.aPos[2]);
      vb.set(b.bPos[0], b.bPos[1], b.bPos[2]);
      dir.subVectors(vb, va);
      const len = dir.length();
      if (len < 1e-5) continue;
      const halfLen = len * 0.5;
      dir.divideScalar(len);
      quat.setFromUnitVectors(UP_Y, dir);
      mid.addVectors(va, vb).multiplyScalar(0.5);

      // Half A (va -> mid)
      halfMid.addVectors(va, mid).multiplyScalar(0.5);
      dummy.position.copy(halfMid);
      dummy.quaternion.copy(quat);
      dummy.scale.set(radius, halfLen, radius);
      dummy.updateMatrix();
      mesh.setMatrixAt(i * 2, dummy.matrix);
      col.set(getElementColor(b.aElement, palette, b.aColorMix));
      mesh.setColorAt(i * 2, col);

      // Half B (mid -> vb)
      halfMid.addVectors(mid, vb).multiplyScalar(0.5);
      dummy.position.copy(halfMid);
      dummy.quaternion.copy(quat);
      dummy.scale.set(radius, halfLen, radius);
      dummy.updateMatrix();
      mesh.setMatrixAt(i * 2 + 1, dummy.matrix);
      col.set(getElementColor(b.bElement, palette, b.bColorMix));
      mesh.setColorAt(i * 2 + 1, col);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    invalidate();
  }, [bonds, count, radius, palette, invalidate]);

  if (count === 0) return null;

  return (
    <instancedMesh
      key={count}
      ref={meshRef}
      args={[cylGeo, undefined, count]}
    >
      <meshStandardMaterial
        color="#ffffff"
        metalness={0.28}
        roughness={0.28}
        envMapIntensity={1.0}
      />
    </instancedMesh>
  );
}

/**
 * Iconic VESTA Coordination Polyhedra:
 * Merged faceted mesh (vertex-colored per polyhedron cation color) +
 * crisp non-z-fighting edge wireframe LineSegments on EVERY polyhedron edge!
 */
function PolyhedraLayer({
  polyhedra,
  opacity,
  palette,
  showEdges,
  theme,
}: {
  polyhedra: Polyhedron[];
  opacity: number;
  palette: PaletteId;
  showEdges: boolean;
  theme: ThemeId;
}) {
  const { faceGeo, edgeGeo } = useMemo(() => {
    const facePos: number[] = [];
    const faceNorm: number[] = [];
    const faceCol: number[] = [];
    const edgePos: number[] = [];

    const col = new THREE.Color();
    const ab = new THREE.Vector3();
    const ac = new THREE.Vector3();
    const n = new THREE.Vector3();

    for (const p of polyhedra) {
      col.set(getElementColor(p.element, palette, p.colorMix));
      for (const [ia, ib, ic] of p.faces) {
        const a = p.vertices[ia];
        const b = p.vertices[ib];
        const c = p.vertices[ic];
        facePos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);

        ab.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        ac.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
        n.crossVectors(ab, ac).normalize();

        for (let k = 0; k < 3; k++) {
          faceNorm.push(n.x, n.y, n.z);
          faceCol.push(col.r, col.g, col.b);
        }
      }

      if (showEdges) {
        for (const [iu, iv] of p.edges) {
          const u = p.vertices[iu];
          const v = p.vertices[iv];
          edgePos.push(u[0], u[1], u[2], v[0], v[1], v[2]);
        }
      }
    }

    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.Float32BufferAttribute(facePos, 3));
    fGeo.setAttribute('normal', new THREE.Float32BufferAttribute(faceNorm, 3));
    fGeo.setAttribute('color', new THREE.Float32BufferAttribute(faceCol, 3));

    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePos, 3));

    return { faceGeo: fGeo, edgeGeo: eGeo };
  }, [polyhedra, palette, showEdges]);

  useEffect(() => {
    return () => {
      faceGeo.dispose();
      edgeGeo.dispose();
    };
  }, [faceGeo, edgeGeo]);

  if (polyhedra.length === 0) return null;

  const isOpaque = opacity >= 0.96;

  return (
    <group>
      <mesh geometry={faceGeo} renderOrder={2}>
        <meshStandardMaterial
          vertexColors
          transparent={!isOpaque}
          opacity={opacity}
          metalness={0.08}
          roughness={0.28}
          flatShading
          side={THREE.DoubleSide}
          depthWrite={opacity > 0.78}
          polygonOffset
          polygonOffsetFactor={1}
          polygonOffsetUnits={1}
          envMapIntensity={1.0}
        />
      </mesh>
      {showEdges && (
        <lineSegments geometry={edgeGeo} renderOrder={3}>
          <lineBasicMaterial
            color={theme === 'paper' ? '#172030' : '#e2e8f0'}
            transparent
            opacity={theme === 'paper' ? 0.84 : 0.62}
          />
        </lineSegments>
      )}
    </group>
  );
}

/** Crisp unit cell + supercell wireframe box with colored origin vectors a, b, c. */
function UnitCellBox({
  structure,
  nx,
  ny,
  nz,
  centerCryst,
  showOriginAxes,
  theme,
}: {
  structure: CrystalStructure;
  nx: number;
  ny: number;
  nz: number;
  centerCryst: [number, number, number];
  showOriginAxes: boolean;
  theme: ThemeId;
}) {
  const { superEdges, unitSubEdges, originArrows } = useMemo(() => {
    const M = latticeMatrix(structure.lattice);
    const pt = (fx: number, fy: number, fz: number) =>
      fracToWorld([fx, fy, fz], M, centerCryst);

    const boxEdges = (mx: number, my: number, mz: number) => {
      const o = pt(0, 0, 0);
      const a = pt(mx, 0, 0);
      const b = pt(0, my, 0);
      const c = pt(0, 0, mz);
      const ab = pt(mx, my, 0);
      const ac = pt(mx, 0, mz);
      const bc = pt(0, my, mz);
      const abc = pt(mx, my, mz);
      return [
        [o, a],
        [o, b],
        [o, c],
        [a, ab],
        [a, ac],
        [b, ab],
        [b, bc],
        [c, ac],
        [c, bc],
        [ab, abc],
        [ac, abc],
        [bc, abc],
      ] as [[number, number, number], [number, number, number]][];
    };

    const sEdges = boxEdges(nx, ny, nz);
    const uEdges = nx > 1 || ny > 1 || nz > 1 ? boxEdges(1, 1, 1) : [];

    // Origin colored vectors along a, b, c (28% of axis or capped to 2.2 Å)
    const o = pt(0, 0, 0);
    const makeAxis = (
      fracEnd: [number, number, number],
      color: string,
      label: string,
    ) => {
      const endFull = pt(fracEnd[0], fracEnd[1], fracEnd[2]);
      const dv = new THREE.Vector3(
        endFull[0] - o[0],
        endFull[1] - o[1],
        endFull[2] - o[2],
      );
      const fullLen = dv.length();
      const len = Math.min(2.3, fullLen * 0.36);
      const dir = dv.clone().normalize();
      const tip: [number, number, number] = [
        o[0] + dir.x * len,
        o[1] + dir.y * len,
        o[2] + dir.z * len,
      ];
      const quat = new THREE.Quaternion().setFromUnitVectors(UP_Y, dir);
      return { start: o, tip, len, quat, color, label };
    };

    return {
      superEdges: sEdges,
      unitSubEdges: uEdges,
      originArrows: [
        makeAxis([1, 0, 0], '#dc2626', 'a'),
        makeAxis([0, 1, 0], '#16a34a', 'b'),
        makeAxis([0, 0, 1], '#2563eb', 'c'),
      ],
    };
  }, [structure.lattice, nx, ny, nz, centerCryst]);

  const boxColor = theme === 'paper' ? '#1e293b' : '#94a3b8';

  return (
    <group>
      {superEdges.map(([p, q], i) => (
        <Line
          key={`s${i}`}
          points={[p, q]}
          color={boxColor}
          lineWidth={1.35}
          transparent
          opacity={theme === 'paper' ? 0.72 : 0.6}
        />
      ))}
      {unitSubEdges.map(([p, q], i) => (
        <Line
          key={`u${i}`}
          points={[p, q]}
          color={theme === 'paper' ? '#64748b' : '#475569'}
          lineWidth={1}
          dashed
          dashSize={0.22}
          gapSize={0.14}
          transparent
          opacity={0.45}
        />
      ))}
      {showOriginAxes &&
        originArrows.map((ax) => (
          <group key={ax.label}>
            <Line
              points={[ax.start, ax.tip]}
              color={ax.color}
              lineWidth={2.8}
            />
            <mesh position={ax.tip} quaternion={ax.quat}>
              <coneGeometry args={[0.12, 0.34, 14]} />
              <meshStandardMaterial
                color={ax.color}
                roughness={0.3}
                metalness={0.15}
              />
            </mesh>
          </group>
        ))}
    </group>
  );
}

/** Spontaneous Polarization Vector P || [001] for polar multiferroic Mn2FeNbO6. */
function PolarizationArrow({
  structure,
  nx,
  ny,
  nz,
  centerCryst,
  theme,
}: {
  structure: CrystalStructure;
  nx: number;
  ny: number;
  nz: number;
  centerCryst: [number, number, number];
  theme: ThemeId;
}) {
  const arrow = useMemo(() => {
    if (!structure.polarizationAxis) return null;
    const M = latticeMatrix(structure.lattice);
    // Position cleanly beside the unit cell along +a offset
    const start = fracToWorld([nx + 0.38, ny * 0.5, nz * 0.14], M, centerCryst);
    const end = fracToWorld([nx + 0.38, ny * 0.5, nz * 0.86], M, centerCryst);
    const vs = new THREE.Vector3(...start);
    const ve = new THREE.Vector3(...end);
    const dir = new THREE.Vector3().subVectors(ve, vs);
    const len = dir.length();
    dir.normalize();
    const mid = new THREE.Vector3().addVectors(vs, ve).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(UP_Y, dir);
    return {
      start,
      end,
      mid: mid.toArray() as [number, number, number],
      len,
      quat,
    };
  }, [structure, nx, ny, nz, centerCryst]);

  if (!arrow) return null;

  const col = theme === 'paper' ? '#b91c1c' : '#fb7185';
  const shaftLen = Math.max(0.5, arrow.len - 0.72);

  return (
    <group>
      <mesh position={arrow.mid} quaternion={arrow.quat}>
        <cylinderGeometry args={[0.11, 0.11, shaftLen, 12]} />
        <meshStandardMaterial color={col} metalness={0.28} roughness={0.26} />
      </mesh>
      <mesh position={arrow.end} quaternion={arrow.quat}>
        <coneGeometry args={[0.28, 0.76, 14]} />
        <meshStandardMaterial color={col} metalness={0.28} roughness={0.24} />
      </mesh>
      <Html
        position={[arrow.mid[0] + 0.65, arrow.mid[1], arrow.mid[2]]}
        center
        style={{ pointerEvents: 'none' }}
      >
        <div className="polar-3d-tag">P ∥ [001]</div>
      </Html>
    </group>
  );
}

/** 3D Interactive Atom Selection Halos + Distance Line + Bond Angle Arc. */
function MeasurementOverlay({
  selectedAtoms,
  theme,
}: {
  selectedAtoms: CartAtom[];
  theme: ThemeId;
}) {
  const accent = theme === 'paper' ? '#0f172a' : '#38bdf8';
  const lineCol = theme === 'paper' ? '#0284c7' : '#38bdf8';

  const geomInfo = useMemo(() => {
    if (selectedAtoms.length < 2) return null;
    const p1 = new THREE.Vector3(...selectedAtoms[0].position);
    const p2 = new THREE.Vector3(...selectedAtoms[1].position);
    const d12 = p1.distanceTo(p2);
    const mid12 = new THREE.Vector3()
      .addVectors(p1, p2)
      .multiplyScalar(0.5)
      .toArray() as [number, number, number];

    if (selectedAtoms.length < 3) {
      return {
        p1: selectedAtoms[0].position,
        p2: selectedAtoms[1].position,
        d12,
        mid12,
        angleDeg: null as number | null,
        arcPoints: null as [number, number, number][] | null,
        arcLabelPos: null as [number, number, number] | null,
        p3: null as [number, number, number] | null,
        d23: null as number | null,
        mid23: null as [number, number, number] | null,
      };
    }

    const p3 = new THREE.Vector3(...selectedAtoms[2].position);
    const d23 = p2.distanceTo(p3);
    const mid23 = new THREE.Vector3()
      .addVectors(p2, p3)
      .multiplyScalar(0.5)
      .toArray() as [number, number, number];

    const u = new THREE.Vector3().subVectors(p1, p2).normalize();
    const v = new THREE.Vector3().subVectors(p3, p2).normalize();
    const cosAng = Math.max(-1, Math.min(1, u.dot(v)));
    const rad = Math.acos(cosAng);
    const angleDeg = (rad * 180) / Math.PI;

    // Build smooth 3D circular angle arc at vertex p2
    const arcR = Math.min(0.85, Math.min(d12, d23) * 0.42);
    const arcPoints: [number, number, number][] = [];
    const steps = 28;
    const perp = new THREE.Vector3().subVectors(v, u.clone().multiplyScalar(cosAng));
    if (perp.lengthSq() < 1e-6) {
      // Collinear 180° fallback arc perpendicular axis
      perp.set(0, 1, 0).cross(u);
      if (perp.lengthSq() < 1e-6) perp.set(1, 0, 0).cross(u);
    }
    perp.normalize();

    for (let k = 0; k <= steps; k++) {
      const th = (rad * k) / steps;
      const pt = new THREE.Vector3()
        .copy(p2)
        .addScaledVector(u, Math.cos(th) * arcR)
        .addScaledVector(perp, Math.sin(th) * arcR);
      arcPoints.push(pt.toArray() as [number, number, number]);
    }
    const midTh = rad * 0.5;
    const arcLabelPos = new THREE.Vector3()
      .copy(p2)
      .addScaledVector(u, Math.cos(midTh) * (arcR + 0.36))
      .addScaledVector(perp, Math.sin(midTh) * (arcR + 0.36))
      .toArray() as [number, number, number];

    return {
      p1: selectedAtoms[0].position,
      p2: selectedAtoms[1].position,
      p3: selectedAtoms[2].position,
      d12,
      d23,
      mid12,
      mid23,
      angleDeg,
      arcPoints,
      arcLabelPos,
    };
  }, [selectedAtoms]);

  if (selectedAtoms.length === 0) return null;

  return (
    <group>
      {selectedAtoms.map((a, idx) => (
        <group key={a.id} position={a.position}>
          <mesh>
            <sphereGeometry args={[0.56, 20, 16]} />
            <meshBasicMaterial
              color={accent}
              wireframe
              transparent
              opacity={0.48}
            />
          </mesh>
          <Html
            position={[0, 0.72, 0]}
            center
            style={{ pointerEvents: 'none' }}
          >
            <div className="measure-atom-tag">
              #{idx + 1} {a.label}
            </div>
          </Html>
        </group>
      ))}

      {geomInfo && (
        <>
          <Line
            points={[geomInfo.p1, geomInfo.p2]}
            color={lineCol}
            lineWidth={2.4}
            dashed
            dashSize={0.18}
            gapSize={0.1}
          />
          <Html
            position={geomInfo.mid12}
            center
            style={{ pointerEvents: 'none' }}
          >
            <div className="measure-val-tag">{geomInfo.d12.toFixed(3)} Å</div>
          </Html>

          {geomInfo.p3 && geomInfo.mid23 && geomInfo.d23 !== null && (
            <>
              <Line
                points={[geomInfo.p2, geomInfo.p3]}
                color={lineCol}
                lineWidth={2.4}
                dashed
                dashSize={0.18}
                gapSize={0.1}
              />
              <Html
                position={geomInfo.mid23}
                center
                style={{ pointerEvents: 'none' }}
              >
                <div className="measure-val-tag">
                  {geomInfo.d23.toFixed(3)} Å
                </div>
              </Html>
            </>
          )}

          {geomInfo.arcPoints && geomInfo.arcLabelPos && geomInfo.angleDeg !== null && (
            <>
              <Line
                points={geomInfo.arcPoints}
                color="#e11d48"
                lineWidth={2.6}
              />
              <Html
                position={geomInfo.arcLabelPos}
                center
                style={{ pointerEvents: 'none' }}
              >
                <div className="measure-angle-tag">
                  ∠ {geomInfo.angleDeg.toFixed(1)}°
                </div>
              </Html>
            </>
          )}
        </>
      )}
    </group>
  );
}

/**
 * Camera Rig + Projection Animator + High-Res PNG Exporter Bridge +
 * Live 60-FPS Camera Sync (for Axis Triad & Calibrated Ångström Scale Bar).
 */
function SceneController({
  data,
  theme,
}: {
  data: CrystalComputedData;
  theme: ThemeId;
}) {
  const { camera, gl, scene, size, invalidate } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const projectionMode = useAppStore((s) => s.projectionMode);
  const viewPreset = useAppStore((s) => s.viewPreset);
  const cameraTrigger = useAppStore((s) => s.cameraTrigger);
  const autoRotate = useAppStore((s) => s.autoRotate);
  const isPlayingSweep = useAppStore((s) => s.isPlayingSweep);

  // Smooth camera transition targets
  const animGoal = useRef<{
    pos: THREE.Vector3;
    zoom: number;
    active: boolean;
  }>({
    pos: new THREE.Vector3(16, 8, 12),
    zoom: 21,
    active: false,
  });

  // Strict dirty-check cache to prevent idle 60 Hz camera sync emissions
  const lastSyncRef = useRef<{
    qx: number;
    qy: number;
    qz: number;
    qw: number;
    pxPerA: number;
    initialized: boolean;
  }>({ qx: 0, qy: 0, qz: 0, qw: 1, pxPerA: -1, initialized: false });

  const latestRadiusRef = useRef(data.boundingRadius);
  const latestLatticeRef = useRef(data.structure.lattice);
  const latestSizeRef = useRef(size);
  latestRadiusRef.current = data.boundingRadius;
  latestLatticeRef.current = data.structure.lattice;
  latestSizeRef.current = size;

  const computeFitZoom = (
    radius: number,
    lattice: CrystalStructure['lattice'],
    vp: { width: number; height: number },
  ) => {
    const minDim = Math.max(240, Math.min(vp.width, vp.height));
    const aspectC = lattice.c / Math.max(lattice.a, lattice.b, 1);
    const fitFactor = aspectC > 1.6 ? 3.05 : 2.86;
    return minDim / (Math.max(4.2, radius) * fitFactor);
  };

  // Compute ideal fit distance & orthographic zoom ONLY when projection preset,
  // explicit camera trigger, or structure ID changes.
  useEffect(() => {
    const dir = getProjectionDirection(viewPreset, latestLatticeRef.current);
    const radius = Math.max(4.2, latestRadiusRef.current);
    const aspectC =
      latestLatticeRef.current.c /
      Math.max(latestLatticeRef.current.a, latestLatticeRef.current.b, 1);
    const dist = radius * (aspectC > 1.6 ? 3.85 : 3.6);
    const idealZoom = computeFitZoom(
      radius,
      latestLatticeRef.current,
      latestSizeRef.current,
    );

    animGoal.current = {
      pos: new THREE.Vector3(dir[0] * dist, dir[1] * dist, dir[2] * dist),
      zoom: idealZoom,
      active: true,
    };
    invalidate();
  }, [viewPreset, cameraTrigger, data.structure.id, invalidate]);

  // Keep Orthographic / Perspective scale visually consistent when toggling mode
  useEffect(() => {
    if (camera instanceof THREE.OrthographicCamera) {
      camera.zoom = computeFitZoom(
        latestRadiusRef.current,
        latestLatticeRef.current,
        size,
      );
      camera.updateProjectionMatrix();
    }
    lastSyncRef.current.initialized = false;
    invalidate();
  }, [projectionMode, camera, size, invalidate]);

  // Kick demand loop when autoRotate or sweep playback starts
  useEffect(() => {
    if (autoRotate || isPlayingSweep) {
      invalidate();
    }
  }, [autoRotate, isPlayingSweep, invalidate]);

  // Register publication 2× / 4× WebGL capture hook (renders synchronously before readback)
  useEffect(() => {
    registerSceneExporter((scale: number, bg: ExportBg) => {
      const prevBg = scene.background;
      const prevAlpha = gl.getClearAlpha();
      const prevClearColor = new THREE.Color();
      gl.getClearColor(prevClearColor);
      const prevDpr = gl.getPixelRatio();

      try {
        if (bg === 'transparent') {
          scene.background = null;
          gl.setClearColor(0x000000, 0);
        } else if (bg === 'paper') {
          scene.background = new THREE.Color('#ffffff');
          gl.setClearColor(0xffffff, 1);
        } else {
          scene.background = new THREE.Color('#090d16');
          gl.setClearColor(0x090d16, 1);
        }

        const maxDim = Math.min(gl.capabilities.maxTextureSize || 4096, 6144);
        const effScale = Math.min(
          scale,
          maxDim / Math.max(size.width, size.height, 1),
        );
        gl.setPixelRatio(Math.max(1, effScale));
        gl.setSize(size.width, size.height, false);
        gl.render(scene, camera);

        const snap = document.createElement('canvas');
        snap.width = gl.domElement.width;
        snap.height = gl.domElement.height;
        const ctx = snap.getContext('2d');
        if (ctx) {
          ctx.drawImage(gl.domElement, 0, 0);
        }
        return snap;
      } finally {
        scene.background = prevBg;
        gl.setClearColor(prevClearColor, prevAlpha);
        gl.setPixelRatio(prevDpr);
        gl.setSize(size.width, size.height, false);
        gl.render(scene, camera);
      }
    });

    return () => registerSceneExporter(null);
  }, [gl, scene, camera, size.width, size.height]);

  // Update background on theme change and request a crisp redraw
  useEffect(() => {
    scene.background = new THREE.Color(
      theme === 'paper' ? '#ffffff' : '#090d16',
    );
    invalidate();
  }, [scene, theme, invalidate]);

  // Demand-driven camera transition + dirty-checked Triad & Scale Bar sync
  useFrame((_, dt) => {
    const controls = controlsRef.current;
    const stepDt = Math.min(dt, 0.05);

    if (animGoal.current.active) {
      const k = 1 - Math.exp(-stepDt * 9.5);
      camera.position.lerp(animGoal.current.pos, k);
      if (controls) {
        controls.target.lerp(ORIGIN, k);
      }
      if (camera instanceof THREE.OrthographicCamera) {
        camera.zoom = THREE.MathUtils.lerp(
          camera.zoom,
          animGoal.current.zoom,
          k,
        );
        camera.updateProjectionMatrix();
      }
      if (
        camera.position.distanceTo(animGoal.current.pos) < 0.04 &&
        (!(camera instanceof THREE.OrthographicCamera) ||
          Math.abs(camera.zoom - animGoal.current.zoom) < 0.15)
      ) {
        camera.position.copy(animGoal.current.pos);
        if (camera instanceof THREE.OrthographicCamera) {
          camera.zoom = animGoal.current.zoom;
          camera.updateProjectionMatrix();
        }
        animGoal.current.active = false;
      }
      controls?.update();
    }

    // Request next frame ONLY when an active camera/physics animation is running
    if (animGoal.current.active || autoRotate || isPlayingSweep) {
      invalidate();
    }

    // Compute exact live CSS pixels per Ångström for calibrated scale bar
    let pxPerA = 40;
    if (camera instanceof THREE.OrthographicCamera) {
      pxPerA = camera.zoom;
    } else if (camera instanceof THREE.PerspectiveCamera) {
      const dist = camera.position.distanceTo(controls ? controls.target : ORIGIN);
      const visH = 2 * dist * Math.tan((camera.fov * Math.PI) / 360);
      pxPerA = size.height / Math.max(0.1, visH);
    }

    // Strict dirty-check: emit ONLY when camera orientation or zoom actually changed
    const q = camera.quaternion;
    const prev = lastSyncRef.current;
    const changed =
      !prev.initialized ||
      Math.abs(q.x - prev.qx) > 1e-4 ||
      Math.abs(q.y - prev.qy) > 1e-4 ||
      Math.abs(q.z - prev.qz) > 1e-4 ||
      Math.abs(q.w - prev.qw) > 1e-4 ||
      Math.abs(pxPerA - prev.pxPerA) > 1e-4;

    if (changed) {
      prev.qx = q.x;
      prev.qy = q.y;
      prev.qz = q.z;
      prev.qw = q.w;
      prev.pxPerA = pxPerA;
      prev.initialized = true;
      setLivePixelsPerAngstrom(pxPerA);
      emitCameraSync({
        quaternion: q,
        pixelsPerAngstrom: pxPerA,
      });
    }
  });

  // Cancel scripted glide immediately if user grabs the canvas & trigger demand frames on orbit
  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    const stopAnim = () => {
      animGoal.current.active = false;
    };
    const onChange = () => {
      invalidate();
    };
    ctrl.addEventListener('start', stopAnim);
    ctrl.addEventListener('change', onChange);
    return () => {
      ctrl.removeEventListener('start', stopAnim);
      ctrl.removeEventListener('change', onChange);
    };
  }, [projectionMode, invalidate]);

  return (
    <>
      {projectionMode === 'ortho' ? (
        <OrthographicCamera
          makeDefault
          position={[28, 10, 15]}
          zoom={21}
          near={-200}
          far={400}
        />
      ) : (
        <PerspectiveCamera
          makeDefault
          position={[28, 10, 15]}
          fov={32}
          near={0.1}
          far={400}
        />
      )}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.09}
        autoRotate={autoRotate}
        autoRotateSpeed={1.2}
        minZoom={6}
        maxZoom={240}
        minDistance={3}
        maxDistance={120}
      />
    </>
  );
}

/** Optional pressure sweep animation loop (for La3Ni2O7 & ReO3 Play button). */
function PressureSweepDriver() {
  const { invalidate } = useThree();
  const isPlayingSweep = useAppStore((s) => s.isPlayingSweep);
  const structureId = useAppStore((s) => s.structureId);
  const setLa = useAppStore((s) => s.setLa3Ni2O7Pressure);
  const setRe = useAppStore((s) => s.setReO3Pressure);
  const phaseRef = useRef(0);

  useEffect(() => {
    if (isPlayingSweep) invalidate();
  }, [isPlayingSweep, invalidate]);

  useFrame((_, dt) => {
    if (!isPlayingSweep) return;
    const stepDt = Math.min(dt, 0.05);
    phaseRef.current += stepDt * 0.42;
    const wave = 0.5 - 0.5 * Math.cos(phaseRef.current);
    if (structureId === 'la3ni2o7') {
      setLa(Number((wave * 20).toFixed(2)));
    } else if (structureId === 'reo3') {
      setRe(Number((wave * 10).toFixed(2)));
    }
    invalidate();
  });

  return null;
}

/** Inner 3D Crystal assembly. */
function CrystalAssembly({ data }: { data: CrystalComputedData }) {
  const { invalidate } = useThree();
  const theme = useAppStore((s) => s.theme);
  const nx = useAppStore((s) => s.nx);
  const ny = useAppStore((s) => s.ny);
  const nz = useAppStore((s) => s.nz);
  const renderStyle = useAppStore((s) => s.renderStyle);
  const palette = useAppStore((s) => s.palette);
  const showAtoms = useAppStore((s) => s.showAtoms);
  const showBonds = useAppStore((s) => s.showBonds);
  const showPolyhedra = useAppStore((s) => s.showPolyhedra);
  const showPolyEdges = useAppStore((s) => s.showPolyEdges);
  const showUnitCell = useAppStore((s) => s.showUnitCell);
  const showOriginAxes = useAppStore((s) => s.showOriginAxes);
  const showPolarization = useAppStore((s) => s.showPolarization);
  const atomScale = useAppStore((s) => s.atomScale);
  const bondRadius = useAppStore((s) => s.bondRadius);
  const polyOpacity = useAppStore((s) => s.polyOpacity);
  const polyhedraElements = useAppStore((s) => s.polyhedraElements);
  const selectedAtomIds = useAppStore((s) => s.selectedAtomIds);
  const togglePickAtom = useAppStore((s) => s.togglePickAtom);

  // Trigger a clean demand-mode frame whenever any visual state or structure data updates
  useEffect(() => {
    invalidate();
  }, [
    invalidate,
    data,
    theme,
    nx,
    ny,
    nz,
    renderStyle,
    palette,
    showAtoms,
    showBonds,
    showPolyhedra,
    showPolyEdges,
    showUnitCell,
    showOriginAxes,
    showPolarization,
    atomScale,
    bondRadius,
    polyOpacity,
    polyhedraElements,
    selectedAtomIds,
  ]);

  const polyhedraSet = useMemo(
    () => new Set(polyhedraElements),
    [polyhedraElements],
  );

  const selectedAtoms = useMemo(() => {
    const map = new Map(data.renderAtoms.map((a) => [a.id, a]));
    return selectedAtomIds
      .map((id) => map.get(id))
      .filter((a): a is CartAtom => Boolean(a));
  }, [data.renderAtoms, selectedAtomIds]);

  const effBondRadius =
    renderStyle === 'wireframe'
      ? Math.max(0.04, bondRadius * 0.72)
      : renderStyle === 'ball-stick'
        ? bondRadius * 1.15
        : bondRadius * 0.85;

  return (
    <group>
      {showUnitCell && (
        <UnitCellBox
          structure={data.structure}
          nx={nx}
          ny={ny}
          nz={nz}
          centerCryst={data.centerCryst}
          showOriginAxes={showOriginAxes}
          theme={theme}
        />
      )}

      {showPolarization && data.structure.polarizationAxis && (
        <PolarizationArrow
          structure={data.structure}
          nx={nx}
          ny={ny}
          nz={nz}
          centerCryst={data.centerCryst}
          theme={theme}
        />
      )}

      {showPolyhedra && renderStyle !== 'space-filling' && (
        <PolyhedraLayer
          polyhedra={data.polyhedra}
          opacity={polyOpacity}
          palette={palette}
          showEdges={showPolyEdges}
          theme={theme}
        />
      )}

      {showBonds && renderStyle !== 'space-filling' && (
        <TwoToneBonds
          bonds={data.bonds}
          radius={effBondRadius}
          palette={palette}
        />
      )}

      {showAtoms && (
        <InstancedAtoms
          atoms={data.renderAtoms}
          renderStyle={renderStyle}
          atomScale={atomScale}
          palette={palette}
          polyhedraSet={polyhedraSet}
          onPick={togglePickAtom}
        />
      )}

      <MeasurementOverlay selectedAtoms={selectedAtoms} theme={theme} />
    </group>
  );
}

export function CrystalScene({ data }: { data: CrystalComputedData }) {
  const theme = useAppStore((s) => s.theme);
  const clearSelection = useAppStore((s) => s.clearSelection);

  return (
    <Canvas
      className="crystal-canvas"
      frameloop="demand"
      dpr={[1, 1.5]}
      gl={{
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: theme === 'paper' ? 1.04 : 1.12,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      onPointerMissed={() => clearSelection()}
    >
      <StudioEnv theme={theme} />
      <SceneController data={data} theme={theme} />
      <PressureSweepDriver />
      <CrystalAssembly data={data} />
    </Canvas>
  );
}
