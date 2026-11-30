import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  Layers,
  RotateCcw,
  Sun,
  Sunset,
  Moon,
  Volume2,
  VolumeX,
  Compass,
  GitCompareArrows,
  AlertTriangle,
  CheckCircle2,
  Users,
  LocateFixed,
} from 'lucide-react';
import {
  ANOMALIES,
  FlowMode,
  LightingPreset,
  STAFF_NPCS,
  ZoneId,
  ZONES,
} from '../data/auditData';

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeZone: ZoneId;
  onSelectZone: (zone: ZoneId) => void;
  flowMode: FlowMode;
  onChangeFlowMode: (mode: FlowMode) => void;
  lighting: LightingPreset;
  onChangeLighting: (preset: LightingPreset) => void;
  exploded: number;
  onChangeExploded: (val: number) => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  followAuditor: boolean;
  onToggleFollowAuditor: () => void;
  resolvedIds: Set<string>;
  selectedAnomalyId: string | null;
  selectedNpcId: string | null;
  onSelectAnomaly: (id: string) => void;
  onSelectNpc: (id: string) => void;
  onOpenDossier: () => void;
  onResetAudit: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

type DockTab = 'zones' | 'staff' | 'anomalies' | 'flows' | 'display';

const ZONE_BUTTONS: { id: ZoneId; label: string }[] = [
  { id: 'overview', label: 'Utama' },
  { id: 'sales_erp', label: '01 Sales ERP' },
  { id: 'billing_core', label: '02 Billing' },
  { id: 'warehouse_dock', label: '03 Gudang' },
  { id: 'treasury_cashier', label: '04 Kasir' },
  { id: 'financial_atrium', label: '05 Atrium' },
];

const FLOW_BUTTONS: { id: FlowMode; label: string }[] = [
  { id: 'full', label: 'Siklus Penuh' },
  { id: 'vouching', label: 'Vouching (Mundur)' },
  { id: 'tracing', label: 'Tracing (Maju)' },
  { id: 'phase3', label: 'Phase III Konfirmasi' },
];

export const ControlDock: React.FC<ControlDockProps> = ({
  collapsed,
  onToggleCollapse,
  activeZone,
  onSelectZone,
  flowMode,
  onChangeFlowMode,
  lighting,
  onChangeLighting,
  exploded,
  onChangeExploded,
  autoRotate,
  onToggleAutoRotate,
  followAuditor,
  onToggleFollowAuditor,
  resolvedIds,
  selectedAnomalyId,
  selectedNpcId,
  onSelectAnomaly,
  onSelectNpc,
  onOpenDossier,
  onResetAudit,
  muted,
  onToggleMute,
}) => {
  const [tab, setTab] = useState<DockTab>('zones');

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none transition-transform duration-200"
      style={{ width: 'min(940px, 94vw)' }}
    >
      {/* Collapse / Expand Handle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="pointer-events-auto flex items-center gap-2 px-4 py-1.5 rounded-t-xl bg-[#111824] border border-b-0 border-slate-700/80 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? 'Tampilkan Kontrol (H)' : 'Sembunyikan Kontrol (H)'}</span>
      </button>

      {!collapsed && (
        <div className="pointer-events-auto w-full rounded-2xl rounded-t-xl bg-[#111824] border border-slate-700/80 shadow-2xl p-3 sm:p-3.5">
          {/* Top Row: Mode Tabs + Primary Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-800">
            <div className="flex items-center gap-1 bg-[#0b111a] p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setTab('zones')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === 'zones'
                    ? 'bg-slate-800 text-amber-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Zona</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('staff')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === 'staff'
                    ? 'bg-slate-800 text-amber-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Personel (5)</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('anomalies')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === 'anomalies'
                    ? 'bg-slate-800 text-amber-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Anomali ({resolvedIds.size}/5)</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('flows')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === 'flows'
                    ? 'bg-slate-800 text-amber-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <GitCompareArrows className="w-3.5 h-3.5" />
                <span>Aliran &amp; Lapisan</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('display')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === 'display'
                    ? 'bg-slate-800 text-amber-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Atmosfer</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenDossier}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>KKP &amp; Keuangan</span>
              </button>
              <button
                type="button"
                onClick={onResetAudit}
                title="Reset Simulasi Audit"
                className="p-2 rounded-lg bg-[#0b111a] border border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-500 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                title={muted ? 'Aktifkan Audio' : 'Bisukan Audio'}
                className="p-2 rounded-lg bg-[#0b111a] border border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-500 transition-colors cursor-pointer"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Bottom Row: Active Tab Controls */}
          {tab === 'zones' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {ZONE_BUTTONS.map((zb) => {
                  const active = activeZone === zb.id;
                  return (
                    <button
                      key={zb.id}
                      type="button"
                      onClick={() => onSelectZone(zb.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-sky-500 text-slate-950 font-semibold'
                          : 'bg-[#0b111a] text-slate-300 border border-slate-800 hover:border-slate-600 hover:text-white'
                      }`}
                    >
                      {zb.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleFollowAuditor}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                    followAuditor
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-[#0b111a] border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  <span>Ikuti Auditor (F)</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleAutoRotate}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                    autoRotate
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : 'bg-[#0b111a] border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {autoRotate ? 'Auto-Orbit: Aktif' : 'Auto-Orbit: Mati'}
                </button>
              </div>
            </div>
          )}

          {tab === 'staff' && (
            <div className="flex flex-wrap items-center gap-2">
              {STAFF_NPCS.map((npc) => {
                const allResolved = npc.relatedAnomalyIds.every((id) => resolvedIds.has(id));
                const selected = selectedNpcId === npc.id;
                return (
                  <button
                    key={npc.id}
                    type="button"
                    onClick={() => onSelectNpc(npc.id)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                      selected
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : allResolved
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                        : 'bg-[#0b111a] border-slate-800 text-slate-200 hover:border-slate-600'
                    }`}
                  >
                    <span className="font-semibold">{npc.name.replace(/^(Bapak|Ibu|Saudari)\s+/, '')}</span>
                    <span className="text-slate-400 hidden sm:inline">· {npc.role.split(' · ')[0]}</span>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'anomalies' && (
            <div className="flex flex-wrap items-center gap-2">
              {ANOMALIES.map((a) => {
                const resolved = resolvedIds.has(a.id);
                const selected = selectedAnomalyId === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onSelectAnomaly(a.id)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                      selected
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : resolved
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                        : 'bg-[#0b111a] border-slate-800 text-slate-200 hover:border-slate-600'
                    }`}
                  >
                    {resolved ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: a.accentColor }}
                      />
                    )}
                    <span className="font-mono-tabular">{a.code}</span>
                    <span className="text-slate-400 hidden sm:inline">· {a.metodologiAudit}</span>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'flows' && (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {FLOW_BUTTONS.map((fb) => {
                  const active = flowMode === fb.id;
                  return (
                    <button
                      key={fb.id}
                      type="button"
                      onClick={() => onChangeFlowMode(fb.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-indigo-500 text-white font-semibold'
                          : 'bg-[#0b111a] text-slate-300 border border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {fb.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 min-w-[210px]">
                <span className="text-xs text-slate-300 whitespace-nowrap">
                  Lapisan Terpisah
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={exploded}
                  onChange={(e) => onChangeExploded(parseFloat(e.target.value))}
                  className="w-28 accent-amber-400 cursor-pointer"
                  aria-label="Separasi lapisan diorama"
                />
                <span className="text-xs font-mono-tabular text-amber-300 w-9 text-right">
                  {Math.round(exploded * 100)}%
                </span>
              </div>
            </div>
          )}

          {tab === 'display' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400 mr-1">Pencahayaan:</span>
                <button
                  type="button"
                  onClick={() => onChangeLighting('daylight')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    lighting === 'daylight'
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'bg-[#0b111a] text-slate-300 border border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Siang Studio</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLighting('sunset')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    lighting === 'sunset'
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'bg-[#0b111a] text-slate-300 border border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <Sunset className="w-3.5 h-3.5" />
                  <span>Senja Audit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLighting('night_audit')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    lighting === 'night_audit'
                      ? 'bg-indigo-500 text-white font-semibold'
                      : 'bg-[#0b111a] text-slate-300 border border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Malam Forensik</span>
                </button>
              </div>
              <div className="text-xs text-slate-400">
                Zona aktif: <span className="text-slate-200 font-medium">{ZONES[activeZone].name}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
