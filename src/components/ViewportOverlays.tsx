import type { RenderStyle, ViewPreset } from '../crystal/types';
import type { CrystalComputedData } from '../hooks/useCrystalComputation';
import { useAppStore } from '../store';
import { formatSpinelFormula } from '../structures/mgal2o4';
import { AxisTriad } from './AxisTriad';

const VIEW_PRESETS: { id: ViewPreset; label: string; keyHint: string }[] = [
  { id: 'a', label: 'a [100]', keyHint: '1' },
  { id: 'b', label: 'b [010]', keyHint: '2' },
  { id: 'c', label: 'c [001]', keyHint: '3' },
  { id: '110', label: '[110]', keyHint: '4' },
  { id: '111', label: '[111]', keyHint: '5' },
  { id: 'iso', label: 'Iso', keyHint: '6' },
];

const STYLE_PILLS: { id: RenderStyle; en: string; zh: string }[] = [
  { id: 'polyhedral', en: 'Polyhedral', zh: '多面体' },
  { id: 'ball-stick', en: 'Ball & Stick', zh: '球棍' },
  { id: 'space-filling', en: 'Space-Fill', zh: '空间填充' },
  { id: 'wireframe', en: 'Wire', zh: '线框' },
];

export function ViewportOverlays({ data }: { data: CrystalComputedData }) {
  const cleanMode = useAppStore((s) => s.cleanMode);
  const toggleCleanMode = useAppStore((s) => s.toggleCleanMode);
  const theme = useAppStore((s) => s.theme);
  const lang = useAppStore((s) => s.lang);
  const viewPreset = useAppStore((s) => s.viewPreset);
  const triggerViewPreset = useAppStore((s) => s.triggerViewPreset);
  const projectionMode = useAppStore((s) => s.projectionMode);
  const setProjectionMode = useAppStore((s) => s.setProjectionMode);
  const renderStyle = useAppStore((s) => s.renderStyle);
  const setRenderStyle = useAppStore((s) => s.setRenderStyle);
  const autoRotate = useAppStore((s) => s.autoRotate);
  const setAutoRotate = useAppStore((s) => s.setAutoRotate);

  const laP = useAppStore((s) => s.la3ni2o7Pressure);
  const setLaP = useAppStore((s) => s.setLa3Ni2O7Pressure);
  const reP = useAppStore((s) => s.reo3Pressure);
  const setReP = useAppStore((s) => s.setReO3Pressure);
  const mgX = useAppStore((s) => s.mgal2o4Inversion);
  const setMgX = useAppStore((s) => s.setMgAl2O4Inversion);
  const showPolarization = useAppStore((s) => s.showPolarization);
  const setShowPolarization = useAppStore((s) => s.setShowPolarization);
  const isPlayingSweep = useAppStore((s) => s.isPlayingSweep);
  const setIsPlayingSweep = useAppStore((s) => s.setIsPlayingSweep);
  const polyhedraElements = useAppStore((s) => s.polyhedraElements);
  const setPolyhedraElements = useAppStore((s) => s.setPolyhedraElements);
  const cifError = useAppStore((s) => s.cifError);
  const setCifError = useAppStore((s) => s.setCifError);

  const bi = lang === 'bilingual';
  const s = data.structure;

  if (cleanMode) {
    return (
      <>
        <AxisTriad lattice={s.lattice} theme={theme} showScaleBar />
        <button
          type="button"
          className="clean-exit-pill"
          onClick={toggleCleanMode}
        >
          {bi ? '退出纯净模式 (H)' : 'Exit Clean Mode (H)'}
        </button>
      </>
    );
  }

  const sgAccent =
    s.id === 'la3ni2o7' && laP >= 14
      ? 'badge-sc'
      : s.id === 'reo3' && reP > 0.52
        ? 'badge-collapse'
        : s.id === 'mn2fenbo6'
          ? 'badge-polar'
          : '';

  return (
    <>
      {/* Top Overlay Row: Hero Card (left) & Projection/Style Toolbar (right) with guaranteed gap */}
      <div className="viewport-top-row">
        <div className="hero-hud">
          <div className="hero-head">
            <h1 className="hero-formula">{s.formula}</h1>
            <span className={`sg-badge ${sgAccent}`}>{s.spaceGroup}</span>
          </div>
          <div className="hero-subtitle">
            {s.name}
            {bi && <span className="hero-zh"> · {s.nameZh}</span>}
          </div>
          {s.liveMetrics && s.liveMetrics.length > 0 && (
            <div className="hero-metrics">
              {s.liveMetrics.map((m) => (
                <div
                  key={m.labelEn}
                  className={`metric-chip ${m.accent ? `accent-${m.accent}` : ''}`}
                >
                  <span className="metric-k">{m.labelEn}</span>
                  <span className="metric-v">{m.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="proj-toolbar">
          <div className="proj-group" role="group" aria-label="Crystallographic views">
            {VIEW_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`proj-btn ${viewPreset === p.id ? 'active' : ''}`}
                onClick={() => triggerViewPreset(p.id)}
                title={`View along ${p.label} (Key ${p.keyHint})`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <span className="proj-sep" aria-hidden="true" />

          <div className="proj-group" role="group" aria-label="Camera projection">
            <button
              type="button"
              className={`proj-btn ${projectionMode === 'ortho' ? 'active' : ''}`}
              onClick={() => setProjectionMode('ortho')}
              title="Orthographic Crystallographic Projection (O)"
            >
              Ortho
            </button>
            <button
              type="button"
              className={`proj-btn ${projectionMode === 'persp' ? 'active' : ''}`}
              onClick={() => setProjectionMode('persp')}
              title="Perspective Projection (O)"
            >
              Persp
            </button>
          </div>

          <span className="proj-sep" aria-hidden="true" />

          <div className="proj-group" role="group" aria-label="Render style">
            {STYLE_PILLS.map((st) => (
              <button
                key={st.id}
                type="button"
                className={`proj-btn ${renderStyle === st.id ? 'active' : ''}`}
                onClick={() => setRenderStyle(st.id)}
              >
                {bi ? st.zh : st.en}
              </button>
            ))}
          </div>

          <span className="proj-sep" aria-hidden="true" />

          <button
            type="button"
            className={`proj-btn ${autoRotate ? 'active' : ''}`}
            onClick={() => setAutoRotate(!autoRotate)}
            title={bi ? 'Toggle Auto-Spin 旋转' : 'Toggle Auto-Spin'}
          >
            {autoRotate ? '⏸ Spin' : '↻ Spin'}
          </button>
        </div>
      </div>

      {/* CIF Parse Error Toast */}
      {cifError && (
        <div className="cif-toast" role="alert">
          <span>{cifError}</span>
          <button type="button" onClick={() => setCifError(null)}>
            ✕
          </button>
        </div>
      )}

      {/* Bottom-Left: Synchronized 3D Lattice Triad + Calibrated Scale Bar */}
      <AxisTriad lattice={s.lattice} theme={theme} showScaleBar />

      {/* Bottom-Center: Interactive Structure Physics Control Dock */}
      {s.id === 'la3ni2o7' && (
        <div className="physics-dock">
          <div className="dock-head">
            <span className="dock-title">
              {bi ? '静水压 Hydrostatic Pressure' : 'Hydrostatic Pressure'}
            </span>
            <span className={`dock-readout ${laP >= 14 ? 'is-sc' : ''}`}>
              {laP.toFixed(1)} GPa ·{' '}
              {laP >= 14 ? 'Fmmm (SC Tc ≈ 80 K)' : 'Amam (Tilted)'}
            </span>
          </div>
          <div className="dock-slider-row">
            <button
              type="button"
              className={`play-btn ${isPlayingSweep ? 'playing' : ''}`}
              onClick={() => setIsPlayingSweep(!isPlayingSweep)}
              title={bi ? '自动加压动画 Play/Pause' : 'Play/Pause pressure sweep'}
            >
              {isPlayingSweep ? '⏸' : '▶'}
            </button>
            <div className="slider-track-wrap">
              <input
                type="range"
                min={0}
                max={20}
                step={0.1}
                value={laP}
                onChange={(e) => {
                  setIsPlayingSweep(false);
                  setLaP(Number(e.target.value));
                }}
              />
              <div
                className="transition-tick"
                style={{ left: '70%' }}
                title="14 GPa Amam → Fmmm transition"
              >
                <span>14 GPa</span>
              </div>
            </div>
            <div className="dock-presets">
              {[
                { p: 0, lbl: '0 GPa' },
                { p: 14, lbl: '14 GPa SC' },
                { p: 20, lbl: '20 GPa' },
              ].map((b) => (
                <button
                  key={b.p}
                  type="button"
                  className={Math.abs(laP - b.p) < 0.25 ? 'on' : ''}
                  onClick={() => {
                    setIsPlayingSweep(false);
                    setLaP(b.p);
                  }}
                >
                  {b.lbl}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {s.id === 'reo3' && (
        <div className="physics-dock">
          <div className="dock-head">
            <span className="dock-title">
              {bi
                ? '高压压缩塌缩 Pressure Collapse (a⁺a⁺a⁺)'
                : 'High-Pressure Collapse (a⁺a⁺a⁺)'}
            </span>
            <span className={`dock-readout ${reP > 0.52 ? 'is-collapse' : ''}`}>
              {reP.toFixed(2)} GPa · {reP > 0.52 ? 'Im-3 (Tilted)' : 'Pm-3m'}
            </span>
          </div>
          <div className="dock-slider-row">
            <button
              type="button"
              className={`play-btn ${isPlayingSweep ? 'playing' : ''}`}
              onClick={() => setIsPlayingSweep(!isPlayingSweep)}
              title="Play/Pause pressure sweep"
            >
              {isPlayingSweep ? '⏸' : '▶'}
            </button>
            <div className="slider-track-wrap">
              <input
                type="range"
                min={0}
                max={10}
                step={0.05}
                value={reP}
                onChange={(e) => {
                  setIsPlayingSweep(false);
                  setReP(Number(e.target.value));
                }}
              />
              <div
                className="transition-tick"
                style={{ left: '5.2%' }}
                title="0.52 GPa Pm-3m → Im-3 collapse"
              >
                <span>0.52</span>
              </div>
            </div>
            <div className="dock-presets">
              {[
                { p: 0, lbl: '0 GPa' },
                { p: 2, lbl: '2 GPa' },
                { p: 10, lbl: '10 GPa' },
              ].map((b) => (
                <button
                  key={b.p}
                  type="button"
                  className={Math.abs(reP - b.p) < 0.15 ? 'on' : ''}
                  onClick={() => {
                    setIsPlayingSweep(false);
                    setReP(b.p);
                  }}
                >
                  {b.lbl}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {s.id === 'mgal2o4' && (
        <div className="physics-dock">
          <div className="dock-head">
            <span className="dock-title">
              {bi ? '阳离子反演度 Cation Inversion x' : 'Cation Inversion x'}
            </span>
            <span className="dock-readout">
              x = {mgX.toFixed(2)} · {formatSpinelFormula(mgX)}
            </span>
          </div>
          <div className="dock-slider-row">
            <div className="slider-track-wrap">
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={mgX}
                onChange={(e) => setMgX(Number(e.target.value))}
              />
              <div className="transition-tick" style={{ left: '66.7%' }}>
                <span>2/3</span>
              </div>
            </div>
            <div className="dock-presets">
              {[
                { x: 0, lbl: bi ? 'Normal 正(0)' : 'Normal (0)' },
                { x: 2 / 3, lbl: bi ? 'Random (2/3)' : 'Random (2/3)' },
                { x: 1, lbl: bi ? 'Inverse 反(1)' : 'Inverse (1)' },
              ].map((b) => (
                <button
                  key={b.lbl}
                  type="button"
                  className={Math.abs(mgX - b.x) < 0.03 ? 'on' : ''}
                  onClick={() => setMgX(Number(b.x.toFixed(3)))}
                >
                  {b.lbl}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {s.id === 'mn2fenbo6' && (
        <div className="physics-dock compact-dock">
          <label className="polar-toggle">
            <input
              type="checkbox"
              checked={showPolarization}
              onChange={(e) => setShowPolarization(e.target.checked)}
            />
            <span>
              {bi ? '自发极化矢量 P ∥ [001]' : 'Polarization Vector P ∥ [001]'}
            </span>
          </label>
          <span className="dock-sep" />
          <div className="dock-presets">
            <button
              type="button"
              className={
                polyhedraElements.length === 3 ? 'on' : ''
              }
              onClick={() => setPolyhedraElements(['Mn', 'Fe', 'Nb'])}
            >
              {bi ? '全部 All' : 'All'}
            </button>
            <button
              type="button"
              className={
                polyhedraElements.length === 1 && polyhedraElements[0] === 'Mn'
                  ? 'on'
                  : ''
              }
              onClick={() => setPolyhedraElements(['Mn'])}
            >
              Mn (A-site)
            </button>
            <button
              type="button"
              className={
                polyhedraElements.length === 2 &&
                polyhedraElements.includes('Fe') &&
                polyhedraElements.includes('Nb')
                  ? 'on'
                  : ''
              }
              onClick={() => setPolyhedraElements(['Fe', 'Nb'])}
            >
              Fe/Nb (B-site)
            </button>
          </div>
        </div>
      )}
    </>
  );
}
