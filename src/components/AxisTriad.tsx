import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { getWorldLatticeBasis } from '../crystal/geometry';
import type { Lattice, ThemeId } from '../crystal/types';
import { getLastCameraSync, subscribeCameraSync } from '../utils/cameraSync';

/**
 * Live 60-FPS Synchronized 3D Lattice Orientation Triad (a, b, c) +
 * Geometrically Calibrated Ångström Scale Bar.
 * Draws on a crisp HiDPI 2D canvas without triggering React re-renders.
 */
export function AxisTriad({
  lattice,
  theme,
  showScaleBar = true,
}: {
  lattice: Lattice;
  theme: ThemeId;
  showScaleBar?: boolean;
}) {
  const triadCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scaleBarRef = useRef<HTMLDivElement | null>(null);
  const scaleLabelRef = useRef<HTMLSpanElement | null>(null);
  const basisRef = useRef(getWorldLatticeBasis(lattice));

  useEffect(() => {
    basisRef.current = getWorldLatticeBasis(lattice);
  }, [lattice]);

  useEffect(() => {
    const invQ = new THREE.Quaternion();
    const tmp = new THREE.Vector3();

    const drawTriad = (quat: THREE.Quaternion) => {
      const canvas = triadCanvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = 98;
      if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
        canvas.width = size * dpr;
        canvas.height = size * dpr;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const len = 31;

      invQ.copy(quat).invert();
      const basis = basisRef.current;
      const axes: {
        label: string;
        vec: [number, number, number];
        color: string;
      }[] = [
        { label: 'a', vec: basis.a, color: '#dc2626' },
        { label: 'b', vec: basis.b, color: '#16a34a' },
        { label: 'c', vec: basis.c, color: '#2563eb' },
      ];

      // Project lattice unit vectors into camera space
      const projected = axes.map((ax) => {
        tmp.set(ax.vec[0], ax.vec[1], ax.vec[2]).applyQuaternion(invQ);
        return {
          ...ax,
          x: tmp.x,
          y: -tmp.y, // screen Y is down
          z: tmp.z,
        };
      });

      // Painter's algorithm: draw farthest axis first
      projected.sort((u, v) => u.z - v.z);

      // Subtle origin ring
      ctx.beginPath();
      ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = theme === 'paper' ? '#334155' : '#cbd5e1';
      ctx.fill();

      for (const p of projected) {
        const ex = cx + p.x * len;
        const ey = cy + p.y * len;
        const depthAlpha = p.z < -0.25 ? 0.55 : 1;

        ctx.save();
        ctx.globalAlpha = depthAlpha;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // Arrow tip dot/head
        const ang = Math.atan2(ey - cy, ex - cx);
        const segLen = Math.hypot(ex - cx, ey - cy);
        if (segLen > 5) {
          const head = 6.5;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(ex, ey);
          ctx.lineTo(
            ex - head * Math.cos(ang - 0.42),
            ey - head * Math.sin(ang - 0.42),
          );
          ctx.lineTo(
            ex - head * Math.cos(ang + 0.42),
            ey - head * Math.sin(ang + 0.42),
          );
          ctx.closePath();
          ctx.fill();
        }

        // Axis label slightly beyond tip
        const lx = cx + p.x * (len + 11.5);
        const ly = cy + p.y * (len + 11.5);
        ctx.font = '700 12px "Inter", "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = p.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.label, lx, ly);
        ctx.restore();
      }

      ctx.restore();
    };

    const updateScale = (pxPerA: number) => {
      if (!scaleBarRef.current || !scaleLabelRef.current) return;
      if (!Number.isFinite(pxPerA) || pxPerA <= 0.5) return;
      const candidates = [1, 2, 5, 10, 20];
      let best = 2;
      let bestDiff = Infinity;
      for (const c of candidates) {
        const diff = Math.abs(c * pxPerA - 86);
        if (diff < bestDiff) {
          bestDiff = diff;
          best = c;
        }
      }
      const widthPx = Math.max(28, Math.min(180, best * pxPerA));
      scaleBarRef.current.style.width = `${widthPx.toFixed(1)}px`;
      scaleLabelRef.current.textContent = `${best} Å`;
    };

    const onSync = ({
      quaternion,
      pixelsPerAngstrom,
    }: {
      quaternion: THREE.Quaternion;
      pixelsPerAngstrom: number;
    }) => {
      drawTriad(quaternion);
      if (showScaleBar) updateScale(pixelsPerAngstrom);
    };

    const existing = getLastCameraSync();
    if (existing) onSync(existing);

    const unsub = subscribeCameraSync(onSync);
    return unsub;
  }, [lattice, theme, showScaleBar]);

  return (
    <div className="triad-hud" aria-hidden="true">
      <div className="triad-card">
        <canvas
          ref={triadCanvasRef}
          className="triad-canvas"
          style={{ width: 98, height: 98 }}
        />
      </div>
      {showScaleBar && (
        <div className="scalebar-card">
          <span ref={scaleLabelRef} className="scalebar-label">
            2 Å
          </span>
          <div className="scalebar-track">
            <div ref={scaleBarRef} className="scalebar-bar" style={{ width: 76 }} />
          </div>
        </div>
      )}
    </div>
  );
}
