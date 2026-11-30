import React, { useMemo, useState } from 'react';
import {
  AuditScenarioPreset,
  BUILDABLE_CATALOG,
  BuildingKind,
  DIORAMA_TOUR_STOPS,
} from '../data/auditData';
import { BuilderTool, CameraPreset } from './IsometricCanvas';
import {
  Box,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eraser,
  Hammer,
  Layers,
  Moon,
  Move,
  MousePointer,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Sun,
  Tag,
  Trash2,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface BottomControlDockProps {
  hudHidden: boolean;
  tool: BuilderTool;
  activeBrush: BuildingKind;
  ghostRotation: number;
  flowPlaying: boolean;
  cutawayAmount: number;
  nightMode: boolean;
  muted: boolean;
  isPerspective: boolean;
  labelsVisible: boolean;
  tourIndex: number;
  activeScenario: AuditScenarioPreset;
  onChangeTool: (t: BuilderTool) => void;
  onSelectBrush: (kind: BuildingKind) => void;
  onRotateGhost: () => void;
  onResetBlueprint: () => void;
  onClearCustom: () => void;
  onFocusPreset: (p: CameraPreset) => void;
  onZoomBy: (f: number) => void;
  onTogglePerspective: () => void;
  onToggleLabels: () => void;
  onStepTour: (dir: -1 | 1) => void;
  onToggleFlow: () => void;
  onChangeCutaway: (v: number) => void;
  onToggleNight: () => void;
  onToggleMute: () => void;
  onCapturePng: () => void;
  onApplyScenario: (s: AuditScenarioPreset) => void;
  onOpenLab: () => void;
}

type DockTab = 'builder' | 'scene' | 'audit';
type PaletteFilter = 'all' | 'zona' | 'audit' | 'infrastruktur' | 'armada' | 'personel';

export const BottomControlDock: React.FC<BottomControlDockProps> = ({
  hudHidden,
  tool,
  activeBrush,
  ghostRotation,
  flowPlaying,
  cutawayAmount,
  nightMode,
  muted,
  isPerspective,
  labelsVisible,
  tourIndex,
  activeScenario,
  onChangeTool,
  onSelectBrush,
  onRotateGhost,
  onResetBlueprint,
  onClearCustom,
  onFocusPreset,
  onZoomBy,
  onTogglePerspective,
  onToggleLabels,
  onStepTour,
  onToggleFlow,
  onChangeCutaway,
  onToggleNight,
  onToggleMute,
  onCapturePng,
  onApplyScenario,
  onOpenLab,
}) => {
  const [dockTab, setDockTab] = useState<DockTab>('builder');
  const [paletteFilter, setPaletteFilter] = useState<PaletteFilter>('all');
  const [collapsed, setCollapsed] = useState(false);

  const filteredCatalog = useMemo(() => {
    if (paletteFilter === 'all') return BUILDABLE_CATALOG;
    return BUILDABLE_CATALOG.filter((item) => item.category === paletteFilter);
  }, [paletteFilter]);

  if (hudHidden) return null;

  const currentTourStop = DIORAMA_TOUR_STOPS[tourIndex] ?? DIORAMA_TOUR_STOPS[0];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center p-3">
      <div className="pointer-events-auto w-full max-w-6xl rounded-xl border border-[#243642] bg-[#0e151b]/95 shadow-2xl">
        {/* Compact Dock Header Tabs + Guided Diorama Tour */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#243642] px-3 py-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setDockTab('builder');
                setCollapsed(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                dockTab === 'builder' && !collapsed
                  ? 'bg-[#163840] text-[#59c8d8]'
                  : 'text-[#98aebc] hover:text-[#eef4f7]'
              }`}
            >
              <Hammer className="h-3.5 w-3.5" />
              Builder 3D
            </button>
            <button
              type="button"
              onClick={() => {
                setDockTab('scene');
                setCollapsed(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                dockTab === 'scene' && !collapsed
                  ? 'bg-[#163840] text-[#59c8d8]'
                  : 'text-[#98aebc] hover:text-[#eef4f7]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Kamera & Aliran
            </button>
            <button
              type="button"
              onClick={() => {
                setDockTab('audit');
                setCollapsed(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                dockTab === 'audit' && !collapsed
                  ? 'bg-[#163840] text-[#59c8d8]'
                  : 'text-[#98aebc] hover:text-[#eef4f7]'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              Skenario Bab 17
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Compact Guided Diorama Tour Stepper */}
            <div
              className="inline-flex items-center rounded-md border border-[#243642] bg-[#0b1116]"
              title={currentTourStop.caption}
            >
              <button
                type="button"
                onClick={() => onStepTour(-1)}
                className="p-1 text-[#98aebc] hover:text-[#59c8d8]"
                aria-label="Titik tur sebelumnya"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono-num px-1.5 text-[11px] font-medium text-[#eef4f7] whitespace-nowrap">
                Tur {tourIndex + 1}/{DIORAMA_TOUR_STOPS.length}: {currentTourStop.label}
              </span>
              <button
                type="button"
                onClick={() => onStepTour(1)}
                className="p-1 text-[#98aebc] hover:text-[#59c8d8]"
                aria-label="Titik tur berikutnya"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleLabels}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium whitespace-nowrap ${
                labelsVisible
                  ? 'border-[#59c8d8]/60 bg-[#163840] text-[#c7f0f7]'
                  : 'border-[#243642] bg-[#142029] text-[#98aebc] hover:text-[#eef4f7]'
              }`}
              title="Tampilkan/Sembunyikan Label 3D Diorama (L)"
            >
              <Tag className="h-3 w-3" />
              Label 3D
            </button>

            <button
              type="button"
              onClick={onToggleFlow}
              className="inline-flex items-center gap-1 rounded-md border border-[#243642] bg-[#142029] px-2 py-1 text-[11px] font-medium text-[#eef4f7] hover:border-[#59c8d8]"
              title="Putar/Jeda Aliran Paket 3D (Space)"
            >
              {flowPlaying ? (
                <Pause className="h-3 w-3 text-[#6bd490]" />
              ) : (
                <Play className="h-3 w-3 text-[#e6b44c]" />
              )}
              <span className="whitespace-nowrap">{flowPlaying ? 'Aliran Aktif' : 'Jeda'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="rounded-md border border-[#243642] bg-[#142029] p-1 text-[#98aebc] hover:text-[#eef4f7]"
              title={muted ? 'Nyalakan Efek Suara' : 'Bisukan Efek Suara'}
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#59c8d8]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="rounded-md border border-[#243642] bg-[#142029] p-1 text-[#98aebc] hover:text-[#eef4f7]"
              title={collapsed ? 'Buka Panel Bawah' : 'Ciutkan Panel Bawah'}
            >
              {collapsed ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Active Dock Content */}
        {!collapsed && (
          <div className="px-3 py-2">
            {dockTab === 'builder' && (
              <div className="flex flex-col gap-2">
                {/* Tools + Category Filters + Blueprint Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1">
                    {(
                      [
                        ['inspect', 'Inspeksi', MousePointer],
                        ['place', 'Bangun', Hammer],
                        ['move', 'Pindah', Move],
                        ['rotate', 'Putar', RotateCw],
                        ['erase', 'Hapus', Eraser],
                      ] as const
                    ).map(([id, label, Icon]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangeTool(id)}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium whitespace-nowrap ${
                          tool === id
                            ? 'border-[#59c8d8] bg-[#163840] text-[#c7f0f7]'
                            : 'border-[#243642] bg-[#142029] text-[#98aebc] hover:text-[#eef4f7]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={onRotateGhost}
                      className="inline-flex items-center gap-1 rounded-md border border-[#243642] bg-[#0b1116] px-2 py-1 font-mono-num text-[11px] text-[#e6b44c] hover:border-[#e6b44c]"
                      title="Putar Arah Modul Baru (Tombol R)"
                    >
                      <RotateCw className="h-3 w-3" />
                      {ghostRotation * 90}° (R)
                    </button>

                    {/* Compact Category Filter */}
                    <div className="ml-1 flex items-center gap-0.5 rounded-md border border-[#243642] bg-[#0b1116] p-0.5 text-[11px]">
                      {(
                        [
                          ['all', 'Semua (25)'],
                          ['zona', 'Zona'],
                          ['audit', 'Bab 17'],
                          ['infrastruktur', 'Infra'],
                          ['armada', 'Armada'],
                          ['personel', 'Personel'],
                        ] as [PaletteFilter, string][]
                      ).map(([fid, flbl]) => (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => setPaletteFilter(fid)}
                          className={`rounded px-2 py-0.5 font-medium whitespace-nowrap ${
                            paletteFilter === fid
                              ? 'bg-[#163840] text-[#59c8d8]'
                              : 'text-[#98aebc] hover:text-[#eef4f7]'
                          }`}
                        >
                          {flbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onResetBlueprint}
                      className="inline-flex items-center gap-1 rounded-md border border-[#243642] bg-[#142029] px-2.5 py-1 text-[11px] font-medium text-[#eef4f7] hover:border-[#59c8d8] whitespace-nowrap"
                    >
                      <RotateCcw className="h-3 w-3 text-[#59c8d8]" />
                      Reset Diorama Lengkap
                    </button>
                    <button
                      type="button"
                      onClick={onClearCustom}
                      className="inline-flex items-center gap-1 rounded-md border border-[#5a2929] bg-[#241315] px-2 py-1 text-[11px] font-medium text-[#f06565] hover:border-[#f06565] whitespace-nowrap"
                    >
                      <Trash2 className="h-3 w-3" />
                      Hanya 5 Zona + 4 Stasiun
                    </button>
                  </div>
                </div>

                {/* Horizontal Scrollable 18-Item Diorama Palette */}
                <div className="flex items-center gap-1.5 overflow-x-auto custom-scroll pb-0.5">
                  {filteredCatalog.map((mod) => {
                    const active = activeBrush === mod.kind && tool === 'place';
                    return (
                      <button
                        key={mod.kind}
                        type="button"
                        onClick={() => {
                          onSelectBrush(mod.kind);
                          onChangeTool('place');
                        }}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                          active
                            ? 'border-[#59c8d8] bg-[#163840] text-[#eef4f7]'
                            : 'border-[#243642] bg-[#111a21] text-[#98aebc] hover:border-[#375162] hover:text-[#eef4f7]'
                        }`}
                        title={mod.description}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: mod.colorHex }}
                        />
                        {mod.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {dockTab === 'scene' && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                {/* Camera Presets covering Panorama + 5 NDU Zones + 4 Chapter 17 Stations */}
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      ['iso', 'Isometrik'],
                      ['top', 'Denah Atas'],
                      ['z1', 'Z1'],
                      ['z2', 'Z2'],
                      ['z3', 'Z3'],
                      ['z4', 'Z4'],
                      ['z5', 'Z5'],
                      ['arm_hub', 'Hub ARM'],
                      ['stratum_vault', 'Strata'],
                      ['sampling_lab', 'Fase II'],
                      ['eval_gate', 'Gerbang L14'],
                    ] as [CameraPreset, string][]
                  ).map(([preset, lbl]) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onFocusPreset(preset)}
                      className="rounded-md border border-[#243642] bg-[#142029] px-2 py-1 text-xs font-medium text-[#eef4f7] hover:border-[#59c8d8] whitespace-nowrap"
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                {/* Cutaway Slider + Zoom + Lighting + PNG */}
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-2 rounded-md border border-[#243642] bg-[#0b1116] px-2.5 py-1 text-[11px] text-[#98aebc]">
                    <span className="whitespace-nowrap">Potongan Atap</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={cutawayAmount}
                      onChange={(e) => onChangeCutaway(Number(e.target.value))}
                      className="w-20 accent-[#59c8d8]"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={onTogglePerspective}
                    className="rounded-md border border-[#243642] bg-[#142029] px-2.5 py-1 text-xs font-medium text-[#eef4f7] hover:border-[#59c8d8] whitespace-nowrap"
                  >
                    {isPerspective ? 'Perspektif 3D' : 'Orto Isometrik'}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onZoomBy(1.18)}
                      className="rounded-md border border-[#243642] bg-[#142029] p-1.5 text-[#eef4f7] hover:border-[#59c8d8]"
                      title="Perbesar (Zoom In)"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onZoomBy(0.84)}
                      className="rounded-md border border-[#243642] bg-[#142029] p-1.5 text-[#eef4f7] hover:border-[#59c8d8]"
                      title="Perkecil (Zoom Out)"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onToggleNight}
                    className="inline-flex items-center gap-1 rounded-md border border-[#243642] bg-[#142029] px-2.5 py-1 text-xs font-medium text-[#eef4f7] hover:border-[#59c8d8] whitespace-nowrap"
                  >
                    {nightMode ? (
                      <Moon className="h-3.5 w-3.5 text-[#59c8d8]" />
                    ) : (
                      <Sun className="h-3.5 w-3.5 text-[#e6b44c]" />
                    )}
                    {nightMode ? 'Malam' : 'Siang'}
                  </button>

                  <button
                    type="button"
                    onClick={onCapturePng}
                    className="inline-flex items-center gap-1 rounded-md border border-[#59c8d8]/60 bg-[#163840] px-2.5 py-1 text-xs font-semibold text-[#c7f0f7] hover:bg-[#1e4a55] whitespace-nowrap"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Simpan PNG
                  </button>
                </div>
              </div>
            )}

            {dockTab === 'audit' && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ['normal', 'Kasus Normal ($2.140 · Diterima)'],
                      ['strata', 'Terstratifikasi ($6.589 · Diterima)'],
                      ['reject_sys', 'Penolakan: Sistemik > TM (Loop C)'],
                      ['reject_mus', 'Penolakan: MUS UMB $51.299 (Loop B)'],
                    ] as [AuditScenarioPreset, string][]
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onApplyScenario(id)}
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                        activeScenario === id
                          ? id.startsWith('reject')
                            ? 'border-[#f06565] bg-[#2a1518] text-[#f79d9d]'
                            : 'border-[#6bd490] bg-[#142c1e] text-[#8be3aa]'
                          : 'border-[#243642] bg-[#142029] text-[#98aebc] hover:text-[#eef4f7]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={onOpenLab}
                  className="rounded-md border border-[#59c8d8] bg-[#59c8d8] px-3 py-1.5 text-xs font-bold text-[#081214] hover:bg-[#77d6e3] whitespace-nowrap"
                >
                  Buka Kalkulator & Tabel Bab 17 Lengkap
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
