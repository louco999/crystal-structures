import { useEffect, useRef, useState } from 'react';
import type { ExportBg } from '../crystal/types';
import type { CrystalComputedData } from '../hooks/useCrystalComputation';
import { useAppStore } from '../store';
import { BUILT_IN_LIST } from '../structures';
import {
  exportPublicationFigure,
  type ExportOptions,
} from '../utils/exportFigure';

const SUITE_LINKS = [
  {
    id: 'dac',
    label: 'DAC',
    href: 'https://louco999.github.io/diamond-anvil-cell/',
    active: false,
  },
  {
    id: 'walker',
    label: 'Walker 6-8',
    href: 'https://louco999.github.io/walker-multi-anvil/',
    active: false,
  },
  {
    id: 'crystals',
    label: 'Crystals',
    href: 'https://louco999.github.io/crystal-structures/',
    active: true,
  },
  {
    id: 'vlab-ma',
    label: '大压机仿真',
    href: 'https://louco999.github.io/multi-anvil-vlab/',
    active: false,
  },
  {
    id: 'vlab-sxrd',
    label: '同步辐射仿真',
    href: 'https://louco999.github.io/synchrotron-xrd-vlab/',
    active: false,
  },
] as const;

export function TopBar({
  data,
  onOpenCifDialog,
  viewportRef,
}: {
  data: CrystalComputedData;
  onOpenCifDialog: () => void;
  viewportRef: React.RefObject<HTMLElement | null>;
}) {
  const structureId = useAppStore((s) => s.structureId);
  const customCif = useAppStore((s) => s.customCif);
  const setStructureId = useAppStore((s) => s.setStructureId);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const lang = useAppStore((s) => s.lang);
  const setLang = useAppStore((s) => s.setLang);
  const toggleCleanMode = useAppStore((s) => s.toggleCleanMode);
  const inspectorOpen = useAppStore((s) => s.inspectorOpen);
  const setInspectorOpen = useAppStore((s) => s.setInspectorOpen);
  const palette = useAppStore((s) => s.palette);
  const viewPreset = useAppStore((s) => s.viewPreset);

  const [exportOpen, setExportOpen] = useState(false);
  const [exportOpts, setExportOpts] = useState<ExportOptions>({
    scale: 2,
    bg: theme === 'paper' ? 'paper' : 'dark',
    includeScaleBar: true,
    includeLegend: true,
    includeTitleBadge: true,
  });
  const [exportFlash, setExportFlash] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);

  const bi = lang === 'bilingual';

  // Close export popover on outside click
  useEffect(() => {
    if (!exportOpen) return;
    const onDown = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [exportOpen]);

  // Sync default export background with active theme when popover is closed
  useEffect(() => {
    if (!exportOpen && exportOpts.bg !== 'transparent') {
      setExportOpts((prev) => ({
        ...prev,
        bg: theme === 'paper' ? 'paper' : 'dark',
      }));
    }
  }, [theme, exportOpen, exportOpts.bg]);

  const handleExport = () => {
    const cssWidth = viewportRef.current?.clientWidth ?? 1200;
    const ok = exportPublicationFigure(exportOpts, {
      structure: data.structure,
      palette,
      viewPreset,
      elements: data.elementsInStructure,
      cssWidth,
    });
    if (ok) {
      setExportFlash(true);
      window.setTimeout(() => setExportFlash(false), 1400);
      setExportOpen(false);
    }
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="suite-brand">
          <span className="brand-gem" aria-hidden="true">
            ◈
          </span>
          <span className="brand-name">
            Crystal Studio
            {bi && <span className="brand-zh">晶体结构</span>}
          </span>
        </div>

        <nav className="suite-nav" aria-label="High-Pressure Visualization Suite">
          {SUITE_LINKS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              className={`suite-link ${item.active ? 'active' : ''}`}
              aria-current={item.active ? 'page' : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>

      <div className="topbar-center" role="tablist" aria-label="Crystal structures">
        {BUILT_IN_LIST.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={structureId === item.id}
            className={`struct-tab ${structureId === item.id ? 'active' : ''}`}
            onClick={() => setStructureId(item.id)}
            title={bi ? `${item.name} · ${item.nameZh}` : item.name}
          >
            <span className="struct-tab-formula">{item.formula}</span>
          </button>
        ))}

        {customCif && (
          <button
            type="button"
            role="tab"
            aria-selected={structureId === customCif.id}
            className={`struct-tab custom-tab ${structureId === customCif.id ? 'active' : ''}`}
            onClick={() => setStructureId(customCif.id)}
          >
            <span className="struct-tab-formula">{customCif.formula}</span>
            <span className="cif-pill">CIF</span>
          </button>
        )}

        <button
          type="button"
          className="import-cif-btn"
          onClick={onOpenCifDialog}
          title={bi ? 'Import .cif file (or drag & drop)' : 'Import .cif file'}
        >
          + {bi ? 'CIF 导入' : 'Import CIF'}
        </button>
      </div>

      <div className="topbar-right">
        {/* Dual Studio Theme Toggle */}
        <div className="seg-toggle" role="group" aria-label="Studio theme">
          <button
            type="button"
            className={theme === 'paper' ? 'on' : ''}
            onClick={() => setTheme('paper')}
            title="Publication Paper White Studio"
          >
            {bi ? 'Paper 白底' : 'Paper'}
          </button>
          <button
            type="button"
            className={theme === 'dark' ? 'on' : ''}
            onClick={() => setTheme('dark')}
            title="Obsidian Presentation Studio"
          >
            {bi ? 'Dark 暗黑' : 'Dark'}
          </button>
        </div>

        {/* Bilingual Toggle */}
        <button
          type="button"
          className="icon-pill"
          onClick={() => setLang(lang === 'bilingual' ? 'en' : 'bilingual')}
          title="Toggle EN / Bilingual"
        >
          {lang === 'bilingual' ? '中英' : 'EN'}
        </button>

        {/* Clean Figure Mode */}
        <button
          type="button"
          className="icon-pill"
          onClick={toggleCleanMode}
          title={bi ? 'Clean Figure Mode (H)' : 'Clean Figure Mode (H)'}
        >
          {bi ? '纯净 H' : 'Clean H'}
        </button>

        {/* Publication Export PNG Popover */}
        <div className="export-wrap" ref={popRef}>
          <button
            type="button"
            className={`export-btn ${exportFlash ? 'saved' : ''}`}
            onClick={() => setExportOpen((v) => !v)}
          >
            {exportFlash
              ? bi
                ? '已保存 ✓'
                : 'Saved ✓'
              : bi
                ? '导出 PNG'
                : 'Export PNG'}
          </button>

          {exportOpen && (
            <div className="export-popover">
              <div className="pop-title">
                {bi ? '出版级图片导出 · Figure Export' : 'Publication Figure Export'}
              </div>

              <div className="pop-row">
                <span>{bi ? '分辨率 Scale' : 'Resolution'}</span>
                <div className="seg-toggle compact">
                  <button
                    type="button"
                    className={exportOpts.scale === 2 ? 'on' : ''}
                    onClick={() => setExportOpts((o) => ({ ...o, scale: 2 }))}
                  >
                    2× HD
                  </button>
                  <button
                    type="button"
                    className={exportOpts.scale === 4 ? 'on' : ''}
                    onClick={() => setExportOpts((o) => ({ ...o, scale: 4 }))}
                  >
                    4× 300-DPI
                  </button>
                </div>
              </div>

              <div className="pop-row">
                <span>{bi ? '背景 Background' : 'Background'}</span>
                <div className="seg-toggle compact">
                  {(
                    [
                      ['paper', bi ? '白底' : 'White'],
                      ['transparent', bi ? '透明' : 'Alpha'],
                      ['dark', bi ? '暗黑' : 'Dark'],
                    ] as [ExportBg, string][]
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      className={exportOpts.bg === val ? 'on' : ''}
                      onClick={() => setExportOpts((o) => ({ ...o, bg: val }))}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pop-checks">
                <label>
                  <input
                    type="checkbox"
                    checked={exportOpts.includeScaleBar}
                    onChange={(e) =>
                      setExportOpts((o) => ({
                        ...o,
                        includeScaleBar: e.target.checked,
                      }))
                    }
                  />
                  {bi ? '校准标尺 Scale Bar (Å)' : 'Calibrated Scale Bar (Å)'}
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={exportOpts.includeLegend}
                    onChange={(e) =>
                      setExportOpts((o) => ({
                        ...o,
                        includeLegend: e.target.checked,
                      }))
                    }
                  />
                  {bi ? '元素图例 Element Legend' : 'Element Legend'}
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={exportOpts.includeTitleBadge}
                    onChange={(e) =>
                      setExportOpts((o) => ({
                        ...o,
                        includeTitleBadge: e.target.checked,
                      }))
                    }
                  />
                  {bi ? '化学式/投影角标 Formula Badge' : 'Formula & Projection Badge'}
                </label>
              </div>

              <button
                type="button"
                className="pop-download"
                onClick={handleExport}
              >
                {bi
                  ? `下载 ${exportOpts.scale}× PNG 出版图`
                  : `Download ${exportOpts.scale}× PNG`}
              </button>
            </div>
          )}
        </div>

        {/* Toggle Inspector Drawer */}
        <button
          type="button"
          className={`icon-pill ${inspectorOpen ? 'active-pill' : ''}`}
          onClick={() => setInspectorOpen(!inspectorOpen)}
          title={bi ? 'Toggle Inspector 面板' : 'Toggle Inspector'}
        >
          {inspectorOpen ? (bi ? '收起面板' : 'Hide') : bi ? '检查器' : 'Inspector'}
        </button>
      </div>
    </header>
  );
}
