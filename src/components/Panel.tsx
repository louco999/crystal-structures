import type { CSSProperties } from 'react';
import { STRUCTURES, getStructure } from '../structures';
import { ELEMENT_COLOR, ELEMENT_NAME } from '../crystal/elements';
import type { ElementSymbol } from '../crystal/types';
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
        color
          ? ({
              ['--chip' as string]: color,
            } as CSSProperties)
          : undefined
      }
    >
      {color && <span className="dot" style={{ background: color }} />}
      {label}
    </button>
  );
}

export function Panel() {
  const structureId = useAppStore((s) => s.structureId);
  const setStructureId = useAppStore((s) => s.setStructureId);
  const nx = useAppStore((s) => s.nx);
  const ny = useAppStore((s) => s.ny);
  const nz = useAppStore((s) => s.nz);
  const setNx = useAppStore((s) => s.setNx);
  const setNy = useAppStore((s) => s.setNy);
  const setNz = useAppStore((s) => s.setNz);
  const showAtoms = useAppStore((s) => s.showAtoms);
  const showBonds = useAppStore((s) => s.showBonds);
  const showPolyhedra = useAppStore((s) => s.showPolyhedra);
  const showUnitCell = useAppStore((s) => s.showUnitCell);
  const setShowAtoms = useAppStore((s) => s.setShowAtoms);
  const setShowBonds = useAppStore((s) => s.setShowBonds);
  const setShowPolyhedra = useAppStore((s) => s.setShowPolyhedra);
  const setShowUnitCell = useAppStore((s) => s.setShowUnitCell);
  const atomScale = useAppStore((s) => s.atomScale);
  const setAtomScale = useAppStore((s) => s.setAtomScale);
  const polyOpacity = useAppStore((s) => s.polyOpacity);
  const setPolyOpacity = useAppStore((s) => s.setPolyOpacity);
  const hiddenElements = useAppStore((s) => s.hiddenElements);
  const toggleElement = useAppStore((s) => s.toggleElement);
  const polyhedraElements = useAppStore((s) => s.polyhedraElements);
  const togglePolyElement = useAppStore((s) => s.togglePolyElement);
  const resetViewOptions = useAppStore((s) => s.resetViewOptions);

  const structure = getStructure(structureId);
  const elementsInStructure = Array.from(
    new Set(structure.sites.map((s) => s.element)),
  ) as ElementSymbol[];

  return (
    <aside className="panel">
      <header className="panel-head">
        <div className="brand">Crystal Lab</div>
        <div className="brand-sub">立体晶体结构 · 交互可视化</div>
      </header>

      <section>
        <h3>结构 Structure</h3>
        <div className="struct-list">
          {STRUCTURES.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`struct-btn ${s.id === structureId ? 'active' : ''}`}
              onClick={() => setStructureId(s.id)}
            >
              <span className="formula">{s.formula}</span>
              <span className="meta">
                {s.nameZh} · {s.spaceGroup}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="info-card">
        <div className="info-title">{structure.formula}</div>
        <div className="info-row">
          <span>空间群</span>
          <span>{structure.spaceGroup}</span>
        </div>
        <div className="info-row">
          <span>晶胞 (Å)</span>
          <span>
            {structure.lattice.a.toFixed(3)}
            {structure.lattice.a !== structure.lattice.b ||
            structure.lattice.b !== structure.lattice.c
              ? ` × ${structure.lattice.b.toFixed(3)} × ${structure.lattice.c.toFixed(3)}`
              : ''}
            {structure.lattice.gamma !== 90
              ? ` · γ=${structure.lattice.gamma}°`
              : structure.lattice.a === structure.lattice.b &&
                  structure.lattice.b === structure.lattice.c
                ? ' (cubic)'
                : ''}
          </span>
        </div>
        <p className="info-desc">{structure.descriptionZh}</p>
      </section>

      <section>
        <h3>扩胞 Supercell</h3>
        <div className="row3">
          {(['nx', 'ny', 'nz'] as const).map((key, i) => {
            const val = [nx, ny, nz][i];
            const set = [setNx, setNy, setNz][i];
            return (
              <label key={key} className="spin">
                <span>{key.slice(1).toUpperCase()}</span>
                <input
                  type="number"
                  min={1}
                  max={4}
                  value={val}
                  onChange={(e) => set(Number(e.target.value) || 1)}
                />
              </label>
            );
          })}
        </div>
        <div className="quick-supercell">
          {[
            [1, 1, 1],
            [2, 2, 2],
            [2, 2, 1],
            [3, 3, 1],
          ].map(([a, b, c]) => (
            <button
              key={`${a}${b}${c}`}
              type="button"
              className="mini"
              onClick={() => {
                setNx(a);
                setNy(b);
                setNz(c);
              }}
            >
              {a}×{b}×{c}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3>显示 Display</h3>
        <div className="toggles">
          <label>
            <input
              type="checkbox"
              checked={showAtoms}
              onChange={(e) => setShowAtoms(e.target.checked)}
            />
            原子 Atoms
          </label>
          <label>
            <input
              type="checkbox"
              checked={showBonds}
              onChange={(e) => setShowBonds(e.target.checked)}
            />
            化学键 Bonds
          </label>
          <label>
            <input
              type="checkbox"
              checked={showPolyhedra}
              onChange={(e) => setShowPolyhedra(e.target.checked)}
            />
            多面体 Polyhedra
          </label>
          <label>
            <input
              type="checkbox"
              checked={showUnitCell}
              onChange={(e) => setShowUnitCell(e.target.checked)}
            />
            晶胞 Unit cell
          </label>
        </div>
        <label className="slider">
          <span>原子比例 Atom scale · {atomScale.toFixed(2)}</span>
          <input
            type="range"
            min={0.4}
            max={1.4}
            step={0.02}
            value={atomScale}
            onChange={(e) => setAtomScale(Number(e.target.value))}
          />
        </label>
        <label className="slider">
          <span>多面体透明度 · {polyOpacity.toFixed(2)}</span>
          <input
            type="range"
            min={0.1}
            max={0.85}
            step={0.01}
            value={polyOpacity}
            onChange={(e) => setPolyOpacity(Number(e.target.value))}
          />
        </label>
      </section>

      <section>
        <h3>隐藏原子 Hide elements</h3>
        <p className="hint">点击关闭/开启该元素（高亮 = 显示中）</p>
        <div className="chips">
          {elementsInStructure.map((el) => (
            <Chip
              key={el}
              active={!hiddenElements.includes(el)}
              color={ELEMENT_COLOR[el]}
              label={`${el} · ${ELEMENT_NAME[el]}`}
              onClick={() => toggleElement(el)}
            />
          ))}
        </div>
      </section>

      <section>
        <h3>多面体中心 Polyhedra</h3>
        <p className="hint">选择作为配位多面体中心的阳离子</p>
        <div className="chips">
          {elementsInStructure
            .filter((el) => el !== 'O')
            .map((el) => (
              <Chip
                key={el}
                active={polyhedraElements.includes(el)}
                color={ELEMENT_COLOR[el]}
                label={el}
                onClick={() => togglePolyElement(el)}
              />
            ))}
        </div>
      </section>

      <button type="button" className="reset" onClick={resetViewOptions}>
        重置视图选项
      </button>

      <footer className="panel-foot">
        拖拽旋转 · 滚轮缩放 · 右键平移
      </footer>
    </aside>
  );
}
