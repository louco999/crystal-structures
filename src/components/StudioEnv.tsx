import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { ThemeId } from '../crystal/types';

/**
 * Procedural Studio Softbox PMREM Environment (zero external HDR files).
 * Creates overhead softbox, warm key card, cool fill strip, and bounce deck
 * so ceramic oxygen spheres, metallic cations, and faceted polyhedra render
 * with VESTA / Blender-Cycles publication highlights on both Paper and Dark themes.
 */
export function StudioEnv({ theme }: { theme: ThemeId }) {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    const isPaper = theme === 'paper';

    // Ambient dome backdrop
    const domeGeo = new THREE.SphereGeometry(28, 24, 16);
    const domeMat = new THREE.MeshBasicMaterial({
      color: isPaper ? '#eef2f7' : '#111827',
      side: THREE.BackSide,
    });
    envScene.add(new THREE.Mesh(domeGeo, domeMat));

    const addPanel = (
      pos: [number, number, number],
      look: [number, number, number],
      size: [number, number],
      color: string,
      intensity: number,
    ) => {
      const geo = new THREE.PlaneGeometry(size[0], size[1]);
      const col = new THREE.Color(color).multiplyScalar(intensity);
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        side: THREE.DoubleSide,
      });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...pos);
      m.lookAt(...look);
      envScene.add(m);
    };

    if (isPaper) {
      // High-key publication softbox studio
      addPanel([0, 14, 0], [0, 0, 0], [18, 18], '#ffffff', 2.4); // Overhead main softbox
      addPanel([12, 7, 10], [0, 0, 0], [10, 12], '#fff7ed', 2.6); // Warm key card (specular glint)
      addPanel([-13, 5, -6], [0, 0, 0], [11, 10], '#dbeafe', 1.8); // Cool rim strip
      addPanel([4, -12, 4], [0, 0, 0], [16, 16], '#f1f5f9', 1.15); // White table bounce
      addPanel([0, 3, -15], [0, 0, 0], [14, 7], '#e2e8f0', 1.2); // Back edge fill
    } else {
      // Obsidian jewel studio lighting
      addPanel([0, 14, 0], [0, 0, 0], [16, 16], '#f8fafc', 2.8); // Overhead softbox
      addPanel([11, 8, 10], [0, 0, 0], [9, 12], '#ffedd5', 3.4); // Crisp warm key highlight
      addPanel([-13, 6, -7], [0, 0, 0], [10, 10], '#93c5fd', 2.5); // Cool sapphire rim
      addPanel([0, -13, 3], [0, 0, 0], [14, 14], '#1e293b', 0.9); // Subtle floor bounce
      addPanel([-5, 10, 11], [0, 0, 0], [6, 6], '#ffffff', 3.0); // Catchlight accent
    }

    const envRT = pmrem.fromScene(envScene, 0.035);
    const prevEnv = scene.environment;
    scene.environment = envRT.texture;

    return () => {
      scene.environment = prevEnv;
      envRT.dispose();
      pmrem.dispose();
      envScene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    };
  }, [gl, scene, theme]);

  const isPaper = theme === 'paper';

  return (
    <>
      <ambientLight
        intensity={isPaper ? 0.42 : 0.32}
        color={isPaper ? '#f8fafc' : '#cbd5e1'}
      />
      <hemisphereLight
        args={[
          isPaper ? '#ffffff' : '#dbeafe',
          isPaper ? '#cbd5e1' : '#0f172a',
          isPaper ? 0.58 : 0.48,
        ]}
      />
      {/* Primary studio key light */}
      <directionalLight
        position={[14, 18, 14]}
        intensity={isPaper ? 1.25 : 1.55}
        color="#fffaf3"
      />
      {/* Cool fill / edge separation light */}
      <directionalLight
        position={[-14, 8, -10]}
        intensity={isPaper ? 0.52 : 0.72}
        color="#bfdbfe"
      />
      {/* Subtle underside lift so bottom octahedron facets read clearly */}
      <directionalLight
        position={[4, -14, 8]}
        intensity={isPaper ? 0.34 : 0.35}
        color={isPaper ? '#f1f5f9' : '#fed7aa'}
      />
    </>
  );
}
