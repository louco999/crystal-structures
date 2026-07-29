import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Line } from '@react-three/drei';
import * as THREE from 'three';
import { expandStructure, latticeMatrix, fracToCart } from '../crystal/geometry';
import { findBonds } from '../crystal/bonds';
import { buildPolyhedra } from '../crystal/polyhedra';
import {
  DISPLAY_RADIUS,
  ELEMENT_COLOR,
  ELEMENT_EMISSIVE,
} from '../crystal/elements';
import type { CartAtom, Polyhedron } from '../crystal/types';
import { getStructure } from '../structures';
import { useAppStore } from '../store';

function AtomMesh({
  atom,
  scale,
}: {
  atom: CartAtom;
  scale: number;
}) {
  const r = DISPLAY_RADIUS[atom.element] * scale;
  const color = ELEMENT_COLOR[atom.element];
  const emissive = ELEMENT_EMISSIVE[atom.element];
  return (
    <mesh position={atom.position} castShadow>
      <sphereGeometry args={[r, 28, 28]} />
      <meshStandardMaterial
        color={color}
        emissive={emissive}
        emissiveIntensity={0.35}
        metalness={atom.element === 'O' ? 0.08 : 0.55}
        roughness={atom.element === 'O' ? 0.42 : 0.28}
        envMapIntensity={1.1}
      />
    </mesh>
  );
}

function BondMesh({
  a,
  b,
  radius = 0.06,
}: {
  a: [number, number, number];
  b: [number, number, number];
  radius?: number;
}) {
  const { mid, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const dir = new THREE.Vector3().subVectors(vb, va);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(va, vb).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize(),
    );
    return { mid, quat, len };
  }, [a, b]);

  // Two-tone bond: split by midpoint colors of endpoints — simple gold stick
  return (
    <mesh position={mid.toArray()} quaternion={quat}>
      <cylinderGeometry args={[radius, radius, len, 10]} />
      <meshStandardMaterial
        color="#c8d0d8"
        metalness={0.65}
        roughness={0.32}
        emissive="#1a2030"
        emissiveIntensity={0.15}
      />
    </mesh>
  );
}

function PolyhedronMesh({
  poly,
  opacity,
  color,
}: {
  poly: Polyhedron;
  opacity: number;
  color: string;
}) {
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const positions: number[] = [];
    const normals: number[] = [];
    for (const face of poly.faces) {
      if (face.length < 3) continue;
      // fan triangulate
      for (let i = 1; i < face.length - 1; i++) {
        const ia = face[0],
          ib = face[i],
          ic = face[i + 1];
        const a = poly.vertices[ia];
        const b = poly.vertices[ib];
        const c = poly.vertices[ic];
        positions.push(...a, ...b, ...c);
        const ab = new THREE.Vector3(
          b[0] - a[0],
          b[1] - a[1],
          b[2] - a[2],
        );
        const ac = new THREE.Vector3(
          c[0] - a[0],
          c[1] - a[1],
          c[2] - a[2],
        );
        const n = new THREE.Vector3().crossVectors(ab, ac).normalize();
        for (let k = 0; k < 3; k++) normals.push(n.x, n.y, n.z);
      }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    return g;
  }, [poly]);

  return (
    <mesh geometry={geom}>
      <meshPhysicalMaterial
        color={color}
        transparent
        opacity={opacity}
        metalness={0.15}
        roughness={0.35}
        transmission={0.15}
        thickness={0.4}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}

function UnitCellBox({
  lattice,
  nx,
  ny,
  nz,
  center,
}: {
  lattice: ReturnType<typeof getStructure>['lattice'];
  nx: number;
  ny: number;
  nz: number;
  /** Same centering offset applied to atoms (Å). */
  center: [number, number, number];
}) {
  const points = useMemo(() => {
    // Supercell corners in fractional units of the *primitive* cell
    const M = latticeMatrix(lattice);
    const c = (fx: number, fy: number, fz: number) =>
      fracToCart([fx, fy, fz], M);
    const o = c(0, 0, 0);
    const a = c(nx, 0, 0);
    const b = c(0, ny, 0);
    const cc = c(0, 0, nz);
    const ab = c(nx, ny, 0);
    const ac = c(nx, 0, nz);
    const bc = c(0, ny, nz);
    const abc = c(nx, ny, nz);
    const sh = (p: [number, number, number]): [number, number, number] => [
      p[0] - center[0],
      p[1] - center[1],
      p[2] - center[2],
    ];
    const edges: [[number, number, number], [number, number, number]][] = [
      [o, a],
      [o, b],
      [o, cc],
      [a, ab],
      [a, ac],
      [b, ab],
      [b, bc],
      [cc, ac],
      [cc, bc],
      [ab, abc],
      [ac, abc],
      [bc, abc],
    ];
    return edges.map(([p, q]) => [sh(p), sh(q)] as const);
  }, [lattice, nx, ny, nz, center]);

  return (
    <group>
      {points.map(([p, q], i) => (
        <Line
          key={i}
          points={[p, q]}
          color="#8b9bb4"
          lineWidth={1.2}
          transparent
          opacity={0.55}
        />
      ))}
    </group>
  );
}

function CrystalModel() {
  const structureId = useAppStore((s) => s.structureId);
  const nx = useAppStore((s) => s.nx);
  const ny = useAppStore((s) => s.ny);
  const nz = useAppStore((s) => s.nz);
  const showAtoms = useAppStore((s) => s.showAtoms);
  const showBonds = useAppStore((s) => s.showBonds);
  const showPolyhedra = useAppStore((s) => s.showPolyhedra);
  const showUnitCell = useAppStore((s) => s.showUnitCell);
  const atomScale = useAppStore((s) => s.atomScale);
  const polyOpacity = useAppStore((s) => s.polyOpacity);
  const hiddenElements = useAppStore((s) => s.hiddenElements);
  const polyhedraElements = useAppStore((s) => s.polyhedraElements);

  const structure = getStructure(structureId);

  const { atoms, center } = useMemo(
    () => expandStructure(structure, nx, ny, nz),
    [structure, nx, ny, nz],
  );

  const visibleAtoms = useMemo(
    () => atoms.filter((a) => !hiddenElements.includes(a.element)),
    [atoms, hiddenElements],
  );

  const bonds = useMemo(
    () => findBonds(visibleAtoms, structure, nx, ny, nz, 1.18),
    [visibleAtoms, structure, nx, ny, nz],
  );

  const polyhedra = useMemo(
    () =>
      showPolyhedra
        ? buildPolyhedra(
            visibleAtoms,
            structure,
            nx,
            ny,
            nz,
            polyhedraElements,
            1.28,
          )
        : [],
    [visibleAtoms, structure, nx, ny, nz, polyhedraElements, showPolyhedra],
  );

  const group = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (group.current) {
      // very subtle idle spin
      group.current.rotation.y += dt * 0.08;
    }
  });

  return (
    <group ref={group}>
      {showUnitCell && (
        <UnitCellBox
          lattice={structure.lattice}
          nx={nx}
          ny={ny}
          nz={nz}
          center={center}
        />
      )}
      {showPolyhedra &&
        polyhedra.map((p, i) => (
          <PolyhedronMesh
            key={`p${i}`}
            poly={p}
            opacity={polyOpacity}
            color={ELEMENT_COLOR[p.element]}
          />
        ))}
      {showBonds &&
        bonds.map((b, i) => (
          <BondMesh
            key={`b${i}`}
            a={visibleAtoms[b.a].position}
            b={b.bPos}
            radius={0.055 * atomScale}
          />
        ))}
      {showAtoms &&
        visibleAtoms.map((atom) => (
          <AtomMesh key={atom.id} atom={atom} scale={atomScale} />
        ))}
    </group>
  );
}

function Lights() {
  return (
    <>
      <ambientLight intensity={0.42} color="#e8eef8" />
      <hemisphereLight args={['#dfe8f5', '#1a1e28', 0.55]} />
      <directionalLight
        position={[8, 12, 6]}
        intensity={1.45}
        color="#fff6ee"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-6, 4, -4]} intensity={0.45} color="#9eb6d0" />
      <directionalLight position={[2, -4, 5]} intensity={0.28} color="#ffd4b8" />
    </>
  );
}

export function CrystalScene() {
  return (
    <Canvas
      className="crystal-canvas"
      shadows
      dpr={[1, 2]}
      camera={{ position: [9, 7, 11], fov: 36, near: 0.1, far: 200 }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.15,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
    >
      <color attach="background" args={['#12151c']} />
      <fog attach="fog" args={['#12151c', 28, 55]} />
      <Lights />
      <CrystalModel />
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={2}
        maxDistance={60}
        target={[0, 0, 0]}
      />
    </Canvas>
  );
}
