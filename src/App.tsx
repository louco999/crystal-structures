import { useCallback, useEffect, useRef, useState } from 'react';
import { CrystalScene } from './components/CrystalScene';
import { Panel } from './components/Panel';
import { TopBar } from './components/TopBar';
import { ViewportOverlays } from './components/ViewportOverlays';
import { parseCif } from './crystal/cifParser';
import type { ViewPreset } from './crystal/types';
import { useCrystalComputation } from './hooks/useCrystalComputation';
import { useAppStore } from './store';
import './App.css';

export default function App() {
  const data = useCrystalComputation();
  const theme = useAppStore((s) => s.theme);
  const cleanMode = useAppStore((s) => s.cleanMode);
  const loadCustomCif = useAppStore((s) => s.loadCustomCif);
  const setCifError = useAppStore((s) => s.setCifError);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const viewportRef = useRef<HTMLElement | null>(null);
  const [isDraggingCif, setIsDraggingCif] = useState(false);

  const handleCifFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = parseCif(text, file.name);
        loadCustomCif(parsed);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Failed to parse .cif file.';
        setCifError(`CIF Import Error (${file.name}): ${msg}`);
      }
    },
    [loadCustomCif, setCifError],
  );

  // Global keyboard shortcuts (H, O, 1-6, Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      const st = useAppStore.getState();
      const k = e.key.toLowerCase();
      if (k === 'h') {
        st.toggleCleanMode();
      } else if (k === 'o') {
        st.setProjectionMode(st.projectionMode === 'ortho' ? 'persp' : 'ortho');
      } else if (k === 'escape') {
        st.clearSelection();
      } else {
        const map: Record<string, ViewPreset> = {
          '1': 'a',
          '2': 'b',
          '3': 'c',
          '4': '110',
          '5': '111',
          '6': 'iso',
        };
        if (map[k]) {
          st.triggerViewPreset(map[k]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isDraggingCif) setIsDraggingCif(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget === e.target) setIsDraggingCif(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingCif(false);
    const file = Array.from(e.dataTransfer.files).find((f) =>
      f.name.toLowerCase().endsWith('.cif'),
    );
    if (file) {
      void handleCifFile(file);
    } else if (e.dataTransfer.files.length > 0) {
      setCifError('Please drop a valid crystallographic .cif file.');
    }
  };

  return (
    <div
      className={`studio-shell theme-${theme} ${cleanMode ? 'clean-mode' : ''}`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".cif,text/plain"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleCifFile(f);
          e.target.value = '';
        }}
      />

      {!cleanMode && (
        <TopBar
          data={data}
          onOpenCifDialog={() => fileInputRef.current?.click()}
          viewportRef={viewportRef}
        />
      )}

      <div className="studio-main">
        <main ref={viewportRef} className="viewport">
          <CrystalScene data={data} />
          <ViewportOverlays data={data} />
        </main>

        <Panel
          data={data}
          onOpenCifDialog={() => fileInputRef.current?.click()}
        />
      </div>

      {isDraggingCif && (
        <div className="cif-drop-overlay">
          <div className="cif-drop-card">
            <div className="drop-icon">◇</div>
            <div className="drop-title">Drop .cif Crystal Structure File</div>
            <div className="drop-sub">
              Automatic symmetry expansion, polyhedra &amp; bond analysis
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
