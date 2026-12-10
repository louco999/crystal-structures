import type { CSSProperties } from 'react';
import {
  getElementColor,
  getElementInfo,
  isAnionElement,
} from '../crystal/elements';
import { cellDensity, cellVolume } from '../crystal/geometry';
import type { CartAtom, PaletteId, RenderStyle } from '../crystal/types';
import type { CrystalComputedData } from '../hooks/useCrystalComputation';
import { useAppStore } from '../store';

function Chip({
  active,
  color,
  label,
  onClick,
}: {
  active: boolean;
  color?: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`chip ${active ? 'on' : 'off'}`}
      onClick={onClick}
      style={
        color ? ({ ['--chip' as string]: color } as CSSProperties) : undefined
      }
    >
      {color && <span className="chip-dot" style={{ background: color }} />}
      <span>{label}</span>
    </button>
  );
}

export function Panel({
  data,
  onOpenCifDialog,
}: {
  data: CrystalComputedData;
  onOpenCifDialog: () => void;
}) {
  const inspectorOpen = useAppStore((s) => s.inspectorOpen);
  const cleanMode = useAppStore((s) => s.cleanMode);
  const inspectorTab = useAppStore((s) => s.inspectorTab);
  const setInspectorTab = useAppStore((s) => s.setInspectorTab);
  const lang = useAppStore((s) => s.lang);

  const nx = useAppStore((s) => s.nx);
  const ny = useAppStore((s) => s.ny);
  const nz = useAppStore((s) => s.nz);
  const setNx = useAppStore((s) => s.setNx);
  const setNy = useAppStore((s) => s.setNy);
  const setNz = useAppStore((s) => s.setNz);
  const setSupercell = useAppStore((s) => s.setSupercell);
  const includeBoundary = useAppStore((s) => s.includeBoundary);
  const setIncludeBoundary = useAppStore((s) => s.setIncludeBoundary);

  const renderStyle = useAppStore((s) => s.renderStyle);
  const setRenderStyle = useAppStore((s) => s.setRenderStyle);
  const palette = useAppStore((s) => s.palette);
  const setPalette = useAppStore((s) => s.setPalette);
  const showAtoms = useAppStore((s) => s.showAtoms);
  const showBonds = useAppStore((s) => s.showBonds);
  const showPolyhedra = useAppStore((s) => s.showPolyhedra);
  const showPolyEdges = useAppStore((s) => s.showPolyEdges);
  const showUnitCell = useAppStore((s) => s.showUnitCell);
  const showOriginAxes = useAppStore((s) => s.showOriginAxes);
  const setShowAtoms = useAppStore((s) => s.setShowAtoms);
  const setShowBonds = useAppStore((s) => s.setShowBonds);
  const setShowPolyhedra = useAppStore((s) => s.setShowPolyhedra);
  const setShowPolyEdges = useAppStore((s) => s.setShowPolyEdges);
  const setShowUnitCell = useAppStore((s) => s.setShowUnitCell);
  const setShowOriginAxes = useAppStore((s) => s.setShowOriginAxes);
  const atomScale = useAppStore((s) => s.atomScale);
  const setAtomScale = useAppStore((s) => s.setAtomScale);
  const bondRadius = useAppStore((s) => s.bondRadius);
  const setBondRadius = useAppStore((s) => s.setBondRadius);
  const polyOpacity = useAppStore((s) => s.polyOpacity);
  const setPolyOpacity = useAppStore((s) => s.setPolyOpacity);

  const hiddenElements = useAppStore((s) => s.hiddenElements);
  const toggleElement = useAppStore((s) => s.toggleElement);
  const polyhedraElements = useAppStore((s) => s.polyhedraElements);
  const togglePolyElement = useAppStore((s) => s.togglePolyElement);
  const selectedAtomIds = useAppStore((s) => s.selectedAtomIds);
  const clearSelection = useAppStore((s) => s.clearSelection);
  const resetViewOptions = useAppStore((s) => s.resetViewOptions);

  if (cleanMode || !inspectorOpen) return null;

  const bi = lang === 'bilingual';
  const s = data.structure;
  const vol = cellVolume(s.lattice);
  const rho = cellDensity(s);

  const atomById = new Map(data.renderAtoms.map((a) => [a.id, a]));
  const pickedAtoms: CartAtom[] = selectedAtomIds
    .map((id) => atomById.get(id))
    .filter((a): a is CartAtom => Boolean(a));

  let d12: number | null = null;
  let d23: number | null = null;
  let angle123: number | null = null;

  if (pickedAtoms.length >= 2) {
    const a = pickedAtoms[0].position;
    const b = pickedAtoms[1].position;
    d12 = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  if (pickedAtoms.length >= 3) {
    const a = pickedAtoms[0].position;
    const b = pickedAtoms[1].position;
    const c = pickedAtoms[2].position;
    d23 = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
    const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]];
    const lu = Math.hypot(u[0], u[1], u[2]) || 1;
    const lv = Math.hypot(v[0], v[1], v[2]) || 1;
    const cos = Math.max(
      -1,
      Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (lu * lv)),
    );
    angle123 = (Math.acos(cos) * 180) / Math.PI;
  }

  return (
    <aside className="inspector" aria-label="Crystallography Inspector">
      <div className="inspector-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={inspectorTab === 'view'}
          className={inspectorTab === 'view' ? 'active' : ''}
          onClick={() => setInspectorTab('view')}
        >
          {bi ? '样式 View' : 'View'}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={inspectorTab === 'data'}
          className={inspectorTab === 'data' ? 'active' : ''}
          onClick={() => setInspectorTab('data')}
        >
          {bi ? '数据 Data' : 'Data'}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={inspectorTab === 'measure'}
          className={inspectorTab === 'measure' ? 'active' : ''}
          onClick={() => setInspectorTab('measure')}
        >
          {bi ? '测量 Measure' : 'Measure'}
          {pickedAtoms.length > 0 && (
            <span className="tab-count">{pickedAtoms.length}</span>
          )}
        </button>
      </div>

      <div className="inspector-body">
        {inspectorTab === 'view' && (
          <>
            <section className="insp-sec">
              <h3>{bi ? '渲染风格 Render Style' : 'Render Style'}</h3>
              <div className="grid2">
                {(
                  [
                    ['polyhedral', 'Polyhedral', 'VESTA 多面体'],
                    ['ball-stick', 'Ball & Stick', '双色球棍'],
                    ['space-filling', 'Space-Filling', '范德华堆积'],
                    ['wireframe', 'Wireframe', '骨架线框'],
                  ] as [RenderStyle, string, string][]
                ).map(([id, en, zh]) => (
                  <button
                    key={id}
                    type="button"
                    className={`style-card ${renderStyle === id ? 'active' : ''}`}
                    onClick={() => setRenderStyle(id)}
                  >
                    <span className="style-en">{en}</span>
                    {bi && <span className="style-zh">{zh}</span>}
                  </button>
                ))}
              </div>
            </section>

            <section className="insp-sec">
              <h3>{bi ? '出版配色 Palette' : 'Color Palette'}</h3>
              <div className="seg-toggle full">
                {(
                  [
                    ['vesta', 'VESTA Classic'],
                    ['nature', 'Nature Edit.'],
                    ['cpk', 'CPK / Jmol'],
                  ] as [PaletteId, string][]
                ).map(([id, lbl]) => (
                  <button
                    key={id}
                    type="button"
                    className={palette === id ? 'on' : ''}
                    onClick={() => setPalette(id)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </section>

            <section className="insp-sec">
              <h3>{bi ? '超胞与边界 Supercell & Packing' : 'Supercell & Packing'}</h3>
              <div className="row3">
                {(
                  [
                    ['a', nx, setNx],
                    ['b', ny, setNy],
                    ['c', nz, setNz],
                  ] as const
                ).map(([axis, val, setter]) => (
                  <label key={axis} className="spin-box">
                    <span>n{axis}</span>
                    <input
                      type="number"
                      min={1}
                      max={3}
                      value={val}
                      onChange={(e) => setter(Number(e.target.value) || 1)}
                    />
                  </label>
                ))}
              </div>
              <div className="quick-row">
                {[
                  [1, 1, 1],
                  [2, 1, 1],
                  [2, 2, 1],
                  [2, 2, 2],
                ].map(([a, b, c]) => (
                  <button
                    key={`${a}${b}${c}`}
                    type="button"
                    className={`mini-btn ${nx === a && ny === b && nz === c ? 'on' : ''}`}
                    onClick={() => setSupercell(a, b, c)}
                  >
                    {a}×{b}×{c}
                  </button>
                ))}
              </div>
              <label className="check-row boundary-toggle">
                <input
                  type="checkbox"
                  checked={includeBoundary}
                  onChange={(e) => setIncludeBoundary(e.target.checked)}
                />
                <span>
                  {bi
                    ? '完整边界多面体 Complete Boundary Packing'
                    : 'Complete Boundary Polyhedra'}
                </span>
              </label>
            </section>

            <section className="insp-sec">
              <h3>{bi ? '图层与几何 Layers & Geometry' : 'Layers & Geometry'}</h3>
              <div className="check-grid">
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={showAtoms}
                    onChange={(e) => setShowAtoms(e.target.checked)}
                  />
                  {bi ? '原子 Atoms' : 'Atoms'}
                </label>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={showBonds}
                    onChange={(e) => setShowBonds(e.target.checked)}
                  />
                  {bi ? '双色键 Bonds' : 'Split Bonds'}
                </label>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={showPolyhedra}
                    onChange={(e) => setShowPolyhedra(e.target.checked)}
                  />
                  {bi ? '多面体 Poly.' : 'Polyhedra'}
                </label>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={showPolyEdges}
                    onChange={(e) => setShowPolyEdges(e.target.checked)}
                  />
                  {bi ? '棱线 Edges' : 'Poly Edges'}
                </label>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={showUnitCell}
                    onChange={(e) => setShowUnitCell(e.target.checked)}
                  />
                  {bi ? '晶胞框 Cell' : 'Unit Cell'}
                </label>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={showOriginAxes}
                    onChange={(e) => setShowOriginAxes(e.target.checked)}
                  />
                  {bi ? '原点轴 Axes' : 'Origin Axes'}
                </label>
              </div>

              <label className="slider-row">
                <div className="slider-meta">
                  <span>{bi ? '原子缩放 Atom Scale' : 'Atom Scale'}</span>
                  <span className="mono">{atomScale.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={0.45}
                  max={1.45}
                  step={0.02}
                  value={atomScale}
                  onChange={(e) => setAtomScale(Number(e.target.value))}
                />
              </label>

              <label className="slider-row">
                <div className="slider-meta">
                  <span>{bi ? '化学键半径 Bond Radius' : 'Bond Radius'}</span>
                  <span className="mono">{bondRadius.toFixed(3)} Å</span>
                </div>
                <input
                  type="range"
                  min={0.03}
                  max={0.13}
                  step={0.004}
                  value={bondRadius}
                  onChange={(e) => setBondRadius(Number(e.target.value))}
                />
              </label>

              <label className="slider-row">
                <div className="slider-meta">
                  <span>{bi ? '多面体不透明度 Poly. Opacity' : 'Polyhedra Opacity'}</span>
                  <span className="mono">{Math.round(polyOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={1.0}
                  step={0.02}
                  value={polyOpacity}
                  onChange={(e) => setPolyOpacity(Number(e.target.value))}
                />
              </label>
            </section>

            <section className="insp-sec">
              <h3>{bi ? '元素可见性 Elements' : 'Element Visibility'}</h3>
              <div className="chips">
                {data.elementsInStructure.map((el) => {
                  const info = getElementInfo(el);
                  return (
                    <Chip
                      key={el}
                      active={!hiddenElements.includes(el)}
                      color={getElementColor(el, palette)}
                      label={bi ? `${el} ${info.nameZh}` : `${el} · ${info.name}`}
                      onClick={() => toggleElement(el)}
                    />
                  );
                })}
              </div>
            </section>

            <section className="insp-sec">
              <h3>{bi ? '配位多面体中心 Polyhedra Centers' : 'Polyhedra Centers'}</h3>
              <div className="chips">
                {data.elementsInStructure
                  .filter((el) => !isAnionElement(el))
                  .map((el) => {
                    const siteSample = s.sites.find((st) => st.element === el);
                    const chipColor = getElementColor(
                      el,
                      palette,
                      siteSample?.colorMix,
                    );
                    const chipLabel =
                      s.id === 'mgal2o4' && siteSample?.label
                        ? siteSample.label
                        : `${el}Oₙ`;
                    return (
                      <Chip
                        key={el}
                        active={polyhedraElements.includes(el)}
                        color={chipColor}
                        label={chipLabel}
                        onClick={() => togglePolyElement(el)}
                      />
                    );
                  })}
              </div>
            </section>

            <div className="insp-actions">
              <button
                type="button"
                className="cif-drop-btn"
                onClick={onOpenCifDialog}
              >
                {bi ? '导入或拖放 .cif 文件' : 'Upload or Drop .cif File'}
              </button>
              <button
                type="button"
                className="reset-btn"
                onClick={resetViewOptions}
              >
                {bi ? '重置视图 Reset' : 'Reset View'}
              </button>
            </div>
          </>
        )}

        {inspectorTab === 'data' && (
          <>
            <section className="insp-sec">
              <h3>{bi ? '晶胞参数 Crystallographic Summary' : 'Crystallographic Summary'}</h3>
              <div className="kv-table">
                <div className="kv-row">
                  <span>{bi ? '化学式 Formula' : 'Formula'}</span>
                  <strong className="mono">{s.formula}</strong>
                </div>
                <div className="kv-row">
                  <span>{bi ? '空间群 Space Group' : 'Space Group'}</span>
                  <strong className="mono">{s.spaceGroup}</strong>
                </div>
                <div className="kv-row">
                  <span>a, b, c (Å)</span>
                  <strong className="mono">
                    {s.lattice.a.toFixed(3)}, {s.lattice.b.toFixed(3)},{' '}
                    {s.lattice.c.toFixed(3)}
                  </strong>
                </div>
                <div className="kv-row">
                  <span>α, β, γ (°)</span>
                  <strong className="mono">
                    {s.lattice.alpha.toFixed(1)}, {s.lattice.beta.toFixed(1)},{' '}
                    {s.lattice.gamma.toFixed(1)}
                  </strong>
                </div>
                <div className="kv-row">
                  <span>{bi ? '晶胞体积 Volume V' : 'Cell Volume V'}</span>
                  <strong className="mono">{vol.toFixed(2)} Å³</strong>
                </div>
                <div className="kv-row">
                  <span>{bi ? '分子式数 Z / 密度 ρ' : 'Z / Calc. Density ρ'}</span>
                  <strong className="mono">
                    Z = {s.z} · {rho.toFixed(3)} g/cm³
                  </strong>
                </div>
                <div className="kv-row">
                  <span>{bi ? '原子数 Cell / View' : 'Sites (Cell / Shown)'}</span>
                  <strong className="mono">
                    {s.sites.length} / {data.renderAtoms.length}
                  </strong>
                </div>
              </div>
            </section>

            <section className="insp-sec">
              <h3>
                {bi
                  ? '配位多面体畸变表 Polyhedral Distortion'
                  : 'Polyhedral Distortion Table'}
              </h3>
              {data.stats.length === 0 ? (
                <p className="empty-note">
                  {bi
                    ? '当前未启用任何配位多面体。'
                    : 'No coordination polyhedra active.'}
                </p>
              ) : (
                <div className="poly-table-wrap">
                  <table className="poly-table">
                    <thead>
                      <tr>
                        <th>{bi ? '中心' : 'Site'}</th>
                        <th>CN</th>
                        <th>d̄ (Å)</th>
                        <th>Min–Max</th>
                        <th title="Baur Distortion Index D = (1/n) Σ|di-d̄|/d̄">
                          D
                        </th>
                        <th>Vₚ (Å³)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.stats.map((st) => (
                        <tr key={st.key}>
                          <td>
                            <span
                              className="mini-dot"
                              style={{
                                background: getElementColor(
                                  st.element,
                                  palette,
                                  st.colorMix,
                                ),
                              }}
                            />
                            {st.label}
                          </td>
                          <td className="mono">{st.cn}</td>
                          <td className="mono">{st.meanBond.toFixed(3)}</td>
                          <td className="mono">
                            {st.minBond.toFixed(2)}–{st.maxBond.toFixed(2)}
                          </td>
                          <td className="mono">
                            {st.baurDistortion.toFixed(4)}
                          </td>
                          <td className="mono">{st.volume.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="formula-note">
                Baur D = (1/n) Σ |dᵢ − d̄| / d̄
              </p>
            </section>

            <section className="insp-sec">
              <h3>{bi ? '结构解析 Notes & Reference' : 'Notes & Reference'}</h3>
              <p className="desc-text">{s.description}</p>
              {bi && <p className="desc-text zh-note">{s.descriptionZh}</p>}
              {s.references && s.references.length > 0 && (
                <ul className="ref-list">
                  {s.references.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        {inspectorTab === 'measure' && (
          <>
            <section className="insp-sec">
              <div className="sec-head-row">
                <h3>
                  {bi ? '交互式原子测量 Atom Picker' : 'Interactive Atom Picker'}
                </h3>
                {pickedAtoms.length > 0 && (
                  <button
                    type="button"
                    className="link-clear"
                    onClick={clearSelection}
                  >
                    {bi ? '清除 Clear' : 'Clear'}
                  </button>
                )}
              </div>
              <p className="hint-text">
                {bi
                  ? '点击 1 个原子查看坐标与配位数；点击 2 个原子测键长 d (Å)；点击 3 个原子测键角 ∠ (°)。点击空白处取消。'
                  : 'Click 1 atom for site coordinates & CN; 2 atoms for exact bond length d (Å); 3 atoms for bond angle ∠ (°).'}
              </p>

              {pickedAtoms.length >= 2 && (
                <div className="measure-summary">
                  <div className="ms-item">
                    <span>d(#1 – #2)</span>
                    <strong className="mono">{d12?.toFixed(4)} Å</strong>
                  </div>
                  {d23 !== null && (
                    <div className="ms-item">
                      <span>d(#2 – #3)</span>
                      <strong className="mono">{d23.toFixed(4)} Å</strong>
                    </div>
                  )}
                  {angle123 !== null && (
                    <div className="ms-item angle-hi">
                      <span>∠(#1 – #2 – #3)</span>
                      <strong className="mono">{angle123.toFixed(2)}°</strong>
                    </div>
                  )}
                </div>
              )}

              {pickedAtoms.length === 0 ? (
                <div className="empty-picker">
                  {bi
                    ? '在 3D 视图中点击任意原子球体开始测量'
                    : 'Click any atom in the 3D viewport to inspect & measure'}
                </div>
              ) : (
                <div className="picked-list">
                  {pickedAtoms.map((a, idx) => {
                    const cn = data.cnByAtomId.get(a.id) ?? 0;
                    const col = getElementColor(a.element, palette, a.colorMix);
                    return (
                      <div key={a.id} className="picked-card">
                        <div className="picked-top">
                          <span className="picked-idx">#{idx + 1}</span>
                          <span
                            className="mini-dot"
                            style={{ background: col }}
                          />
                          <strong>{a.label}</strong>
                          <span className="picked-el">
                            {a.element}
                            {a.wyckoff ? ` · ${a.wyckoff}` : ''}
                          </span>
                          <span className="picked-cn">CN = {cn}</span>
                        </div>
                        <div className="picked-coords mono">
                          <span>
                            Frac: ({a.frac[0].toFixed(4)},{' '}
                            {a.frac[1].toFixed(4)}, {a.frac[2].toFixed(4)})
                          </span>
                          <span>
                            Cart: ({a.crystPos[0].toFixed(3)},{' '}
                            {a.crystPos[1].toFixed(3)},{' '}
                            {a.crystPos[2].toFixed(3)}) Å
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="insp-sec">
              <h3>{bi ? '快捷键 Shortcuts' : 'Keyboard Shortcuts'}</h3>
              <div className="kbd-grid">
                <div>
                  <kbd>1</kbd>–<kbd>6</kbd>{' '}
                  <span>{bi ? '晶向投影' : 'Projections'}</span>
                </div>
                <div>
                  <kbd>O</kbd> <span>{bi ? '正交/透视' : 'Ortho/Persp'}</span>
                </div>
                <div>
                  <kbd>H</kbd> <span>{bi ? '纯净出版模式' : 'Clean Figure'}</span>
                </div>
                <div>
                  <kbd>Esc</kbd> <span>{bi ? '清除选区' : 'Clear Picker'}</span>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </aside>
  );
}
