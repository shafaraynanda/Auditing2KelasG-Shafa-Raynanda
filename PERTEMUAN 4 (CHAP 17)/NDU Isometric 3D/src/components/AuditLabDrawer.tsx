import React, { useState } from 'react';
import {
  AuditParams,
  AuditScenarioPreset,
  buildAuditCsv,
  ComputedAuditModel,
  computePpsSelection,
  EvalMethod,
  formatIdr,
  formatUsd,
  NDU_ANOMALIES,
  SAMPLE_MISSTATEMENT_SCHEDULE,
  SapLevel,
  ZoneKey,
} from '../data/auditData';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Play,
  RefreshCw,
  RotateCcw,
  StepForward,
  X,
  Compass,
} from 'lucide-react';

export type LabTab = 'lane1' | 'fase1' | 'fase2' | 'fase3';

interface AuditLabDrawerProps {
  open: boolean;
  activeTab: LabTab;
  params: AuditParams;
  model: ComputedAuditModel;
  resolvedAnomalies: string[];
  testedZones: string[];
  onClose: () => void;
  onChangeTab: (tab: LabTab) => void;
  onUpdateParams: (patch: Partial<AuditParams>) => void;
  onApplyPreset: (preset: AuditScenarioPreset) => void;
  onResetAll: () => void;
  onRerollSample: () => void;
  onResolveAnomaly: (id: string) => void;
  onFocusZone: (zone: ZoneKey) => void;
  onTriggerLoopB: () => void;
  onTriggerLoopC: () => void;
}

const TRACE_14_STEPS: { step: string; title: string; zone: ZoneKey; detail: string }[] = [
  { step: 'Hub ARM', title: 'PDR = AAR / (IR × CR) & SAP/STOT', zone: 'z1', detail: 'Menentukan Planned Detection Risk & ARIA (Langkah 7) serta TM (Langkah 6).' },
  { step: 'L1–L2', title: 'Tujuan Uji & Pisah Pos > TM (Stratum 1)', zone: 'z5', detail: 'Memisahkan 3 akun > $15.000 ($88.955) untuk uji 100% non-sampling.' },
  { step: 'L3–L5', title: 'Definisi Salah Saji, Populasi & Unit Sampling', zone: 'z2', detail: 'Sisa populasi $118.340 (37 akun S2+S3); pilih unit Akun atau $1 PPS.' },
  { step: 'L6–L9', title: 'TM, ARIA, EPM & Ukuran Sampel Awal (n)', zone: 'z1', detail: 'n = ($118.340 / TM) × CF menghasilkan 16 akun sampel (9 S2 + 7 S3).' },
  { step: 'L10', title: 'Seleksi Sampel Representatif', zone: 'z3', detail: 'Acak Terstratifikasi, Sistematis, atau PPS (Interval $1.844) di Zona 3 & 5.' },
  { step: 'L11', title: 'Konfirmasi Positif & Prosedur Alternatif', zone: 'z4', detail: 'Uji konfirmasi piutang, penerimaan kas kemudian, dan dokumen kirim -> salah saji $389.' },
  { step: 'L12–L14', title: 'Proyeksi, Analisis Penyebab & Putusan TM', zone: 'z5', detail: 'Bandingkan Point Estimate + Sampling Risk terhadap TM. Jika > TM, aktifkan Feedback Loop!' },
];

export const AuditLabDrawer: React.FC<AuditLabDrawerProps> = ({
  open,
  activeTab,
  params,
  model,
  resolvedAnomalies,
  testedZones,
  onClose,
  onChangeTab,
  onUpdateParams,
  onApplyPreset,
  onResetAll,
  onRerollSample,
  onResolveAnomaly,
  onFocusZone,
  onTriggerLoopB,
  onTriggerLoopC,
}) => {
  const [tableFilter, setTableFilter] = useState<'all' | '1' | '2' | '3' | 'selected'>('all');
  const [selMethodInfo, setSelMethodInfo] = useState<'stratified' | 'systematic' | 'pps'>('stratified');
  const [traceIdx, setTraceIdx] = useState(0);
  const [confirmStep1Done, setConfirmStep1Done] = useState(true);
  const [altProcDone, setAltProcDone] = useState(true);
  const [timingDiffSeparated, setTimingDiffSeparated] = useState(true);

  if (!open) return null;

  const pps = computePpsSelection(params.ppsStart);

  const filteredAccounts = model.accounts.filter((a) => {
    if (tableFilter === 'all') return true;
    if (tableFilter === 'selected') return a.isSelected;
    return String(a.stratum) === tableFilter;
  });

  const handleDownloadCsv = () => {
    const csv = buildAuditCsv(params, model, resolvedAnomalies);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-audit-ndu-bab17-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleTraceStep = () => {
    const next = (traceIdx + 1) % TRACE_14_STEPS.length;
    setTraceIdx(next);
    onFocusZone(TRACE_14_STEPS[next].zone);
  };

  const s1PctAcct = (model.s1Count / 40) * 100;
  const s2PctAcct = (model.s2Count / 40) * 100;
  const s3PctAcct = (model.s3Count / 40) * 100;
  const s1PctUsd = (model.s1Total / model.totalPop) * 100;
  const s2PctUsd = (model.s2Total / model.totalPop) * 100;
  const s3PctUsd = (model.s3Total / model.totalPop) * 100;

  const gaugeMax = Math.max(params.tm * 1.4, model.upperBound * 1.1, 20000);
  const pePct = Math.min(100, (model.pointEstimate / gaugeMax) * 100);
  const riskPct = Math.min(100 - pePct, (model.samplingRisk / gaugeMax) * 100);
  const tmMarkerPct = Math.min(98, (params.tm / gaugeMax) * 100);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060a0d]/80 p-3 sm:p-6">
      <section
        aria-label="Lab Audit Sampling Bab 17 & Operasional PT NDU"
        className="flex h-full max-h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#375162] bg-[#0d141a] shadow-2xl"
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#243642] bg-[#111a22] px-5 py-3.5">
          <div>
            <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#59c8d8]">
              ARENS BAB 9 & BAB 17 · PT NUSANTARA DISTRIBUSI UTAMA
            </div>
            <h2 className="font-display text-lg font-bold text-[#eef4f7] sm:text-xl">
              Lab Interaktif Audit Sampling, Tabel 17-1, PPS & Feedback Loop
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#375162] bg-[#142029] px-3 py-1.5 text-xs font-semibold text-[#eef4f7] hover:border-[#59c8d8]"
            >
              <Download className="h-3.5 w-3.5 text-[#59c8d8]" />
              Ekspor CSV
            </button>
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#243642] bg-[#142029] px-3 py-1.5 text-xs font-medium text-[#98aebc] hover:text-[#eef4f7]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Acuan
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#59c8d8]/60 bg-[#163840] px-3 py-1.5 text-xs font-semibold text-[#c7f0f7] hover:bg-[#1e4a56]"
            >
              <X className="h-4 w-4" />
              Kembali ke 3D
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#243642] bg-[#0f1820] px-5 py-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['lane1', '1. Lane 1: Hub ARM & Materialitas'],
                ['fase1', '2. Fase I (L1–9) & Tabel 17-1'],
                ['fase2', '3. Fase II (L10–11), PPS & $389'],
                ['fase3', '4. Fase III (L12–14), NDU & Loop'],
              ] as [LabTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTab(id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeTab === id
                    ? 'border-[#59c8d8] bg-[#163840] text-[#c7f0f7]'
                    : 'border-[#243642] bg-[#142029] text-[#98aebc] hover:text-[#eef4f7]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['normal', 'Normal $2.140'],
                ['strata', 'Terstratifikasi $6.589'],
                ['reject_sys', 'Tolak Sistemik'],
                ['reject_mus', 'Tolak MUS $51.299'],
              ] as [AuditScenarioPreset, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onApplyPreset(id)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                  params.preset === id
                    ? id.startsWith('reject')
                      ? 'border-[#f06565] bg-[#2a1518] text-[#f79d9d]'
                      : 'border-[#6bd490] bg-[#142c1e] text-[#8be3aa]'
                    : 'border-[#243642] bg-[#0b1116] text-[#98aebc] hover:text-[#eef4f7]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto custom-scroll p-5">
          {/* TAB 1: LANE 1 HUB ARM & TRACE */}
          {activeTab === 'lane1' && (
            <div className="grid gap-5 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <div className="rounded-xl border border-[#243642] bg-[#111a22] p-4 space-y-4">
                  <h3 className="font-display text-base font-bold text-[#eef4f7]">
                    Parameter Audit Risk Model (Bab 9) & Keyakinan (Langkah 7)
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="space-y-1.5 text-xs">
                      <div className="flex justify-between text-[#98aebc]">
                        <span>Acceptable Audit Risk (AAR)</span>
                        <span className="font-mono-num font-semibold text-[#59c8d8]">{params.aar}%</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={10}
                        step={0.5}
                        value={params.aar}
                        onChange={(e) => onUpdateParams({ aar: Number(e.target.value) })}
                        className="w-full accent-[#59c8d8]"
                      />
                    </label>

                    <label className="space-y-1.5 text-xs">
                      <div className="flex justify-between text-[#98aebc]">
                        <span>Inherent Risk (IR)</span>
                        <span className="font-mono-num font-semibold text-[#eef4f7]">{params.ir}%</span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={100}
                        step={5}
                        value={params.ir}
                        onChange={(e) => onUpdateParams({ ir: Number(e.target.value) })}
                        className="w-full accent-[#59c8d8]"
                      />
                    </label>

                    <label className="space-y-1.5 text-xs">
                      <div className="flex justify-between text-[#98aebc]">
                        <span>Control Risk (CR) · ARO</span>
                        <span className="font-mono-num font-semibold text-[#e6b44c]">{params.cr}%</span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={100}
                        step={5}
                        value={params.cr}
                        onChange={(e) => onUpdateParams({ cr: Number(e.target.value) })}
                        className="w-full accent-[#e6b44c]"
                      />
                    </label>

                    <label className="space-y-1.5 text-xs">
                      <span className="block text-[#98aebc]">Hasil SAP & STOT</span>
                      <select
                        value={params.sap}
                        onChange={(e) => onUpdateParams({ sap: e.target.value as SapLevel })}
                        className="w-full rounded-lg border border-[#375162] bg-[#0b1116] px-3 py-2 text-xs text-[#eef4f7]"
                      >
                        <option value="good">Baik / Memuaskan</option>
                        <option value="moderate">Moderat (Perhatian Minor)</option>
                        <option value="poor">Tidak Memuaskan (Ada Deviasi)</option>
                      </select>
                    </label>
                  </div>

                  <div className="border-t border-[#243642] pt-3 space-y-3">
                    <label className="flex items-center gap-2 text-xs text-[#eef4f7] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={params.autoAria}
                        onChange={(e) => onUpdateParams({ autoAria: e.target.checked })}
                        className="h-4 w-4 accent-[#59c8d8]"
                      />
                      Sinkronkan ARIA & Confidence Factor otomatis dari PDR + SAP
                    </label>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="space-y-1 text-xs">
                        <span className="block text-[#98aebc]">ARIA (Langkah 7)</span>
                        <select
                          disabled={params.autoAria}
                          value={model.aria}
                          onChange={(e) =>
                            onUpdateParams({
                              manualAria: Number(e.target.value) as AuditParams['manualAria'],
                            })
                          }
                          className="w-full rounded-lg border border-[#375162] bg-[#0b1116] px-3 py-2 text-xs text-[#eef4f7] disabled:opacity-55"
                        >
                          <option value={5}>ARIA 5% · CF = 3.00</option>
                          <option value={10}>ARIA 10% · CF = 2.31</option>
                          <option value={14}>ARIA 14% · CF = 2.00</option>
                          <option value={20}>ARIA 20% · CF = 1.61</option>
                          <option value={30}>ARIA 30% · CF = 1.21</option>
                          <option value={50}>ARIA 50% · CF = 0.70</option>
                        </select>
                      </label>

                      <label className="space-y-1 text-xs">
                        <span className="block text-[#98aebc]">ARIR (Efisiensi · Z_R)</span>
                        <select
                          value={params.arir}
                          onChange={(e) =>
                            onUpdateParams({ arir: Number(e.target.value) as AuditParams['arir'] })
                          }
                          className="w-full rounded-lg border border-[#375162] bg-[#0b1116] px-3 py-2 text-xs text-[#eef4f7]"
                        >
                          <option value={5}>ARIR 5% (Z_R = 1.96)</option>
                          <option value={10}>ARIR 10% (Z_R = 1.64)</option>
                          <option value={20}>ARIR 20% (Z_R = 1.28)</option>
                          <option value={25}>ARIR 25% (Z_R = 1.15)</option>
                          <option value={30}>ARIR 30% (Z_R = 1.04)</option>
                        </select>
                      </label>

                      <label className="space-y-1 text-xs">
                        <span className="block text-[#98aebc]">Performance Materiality ($)</span>
                        <input
                          type="number"
                          min={5000}
                          max={100000}
                          step={1000}
                          value={params.pm}
                          onChange={(e) => onUpdateParams({ pm: Number(e.target.value) || 20000 })}
                          className="w-full rounded-lg border border-[#375162] bg-[#0b1116] px-3 py-2 font-mono-num text-xs text-[#eef4f7]"
                        />
                      </label>

                      <label className="space-y-1 text-xs">
                        <span className="block text-[#98aebc]">Tolerable Misstatement / TM ($)</span>
                        <input
                          type="number"
                          min={5000}
                          max={30000}
                          step={1000}
                          value={params.tm}
                          onChange={(e) => onUpdateParams({ tm: Number(e.target.value) || 15000 })}
                          className="w-full rounded-lg border border-[#375162] bg-[#0b1116] px-3 py-2 font-mono-num text-xs text-[#eef4f7]"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Live Formulas & 14-Step 3D Trace */}
              <div className="space-y-4 lg:col-span-5">
                <div className="rounded-xl border border-[#243642] bg-[#111a22] p-4 space-y-3">
                  <h3 className="font-display text-base font-bold text-[#eef4f7]">
                    Kalkulasi Langsung Hub ARM
                  </h3>
                  <div className="rounded-lg border border-[#243642] bg-[#0b1116] p-3 font-mono-num text-xs space-y-2">
                    <div className="flex justify-between">
                      <span className="text-[#98aebc]">PDR = AAR / (IR × CR)</span>
                      <span className="font-bold text-[#59c8d8]">{model.pdr}%</span>
                    </div>
                    <div className="text-[11px] text-[#98aebc]">
                      = {params.aar}% / ({params.ir}% × {params.cr}%)
                    </div>
                    <div className="border-t border-[#243642] pt-2 flex justify-between">
                      <span className="text-[#98aebc]">ARIA / Confidence Factor</span>
                      <span className="font-bold text-[#6bd490]">
                        {model.aria}% (CF = {model.cf.toFixed(2)})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#98aebc]">ARIR (Efisiensi)</span>
                      <span className="text-[#eef4f7]">
                        {params.arir}% (Z_R = {model.zr})
                      </span>
                    </div>
                    <div className="border-t border-[#243642] pt-2 flex justify-between">
                      <span className="text-[#98aebc]">n = (Pop / TM) × CF</span>
                      <span className="font-bold text-[#e6b44c]">{model.n} akun</span>
                    </div>
                  </div>
                </div>

                {/* Live 14-Step Trace Integrated with 3D Zones */}
                <div className="rounded-xl border border-[#243642] bg-[#111a22] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[#eef4f7]">
                      Trace 14 Langkah & Zona 3D
                    </h3>
                    <button
                      type="button"
                      onClick={handleTraceStep}
                      className="inline-flex items-center gap-1 rounded-md border border-[#59c8d8] bg-[#163840] px-2.5 py-1 text-[11px] font-semibold text-[#c7f0f7] hover:bg-[#1e4a56]"
                    >
                      <StepForward className="h-3.5 w-3.5" />
                      Langkah Berikutnya
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {TRACE_14_STEPS.map((st, idx) => (
                      <button
                        key={st.step}
                        type="button"
                        onClick={() => {
                          setTraceIdx(idx);
                          onFocusZone(st.zone);
                        }}
                        className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                          traceIdx === idx
                            ? 'border-[#59c8d8] bg-[#163840]/75'
                            : 'border-[#243642] bg-[#0b1116] hover:border-[#375162]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono-num font-bold text-[#59c8d8]">
                            {st.step} · {st.title}
                          </span>
                          <span className="font-mono-num text-[10px] uppercase text-[#e6b44c]">
                            {st.zone.toUpperCase()}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#98aebc]">{st.detail}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: FASE I & TABLE 17-1 EXPLORER */}
          {activeTab === 'fase1' && (
            <div className="grid gap-5 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <div className="rounded-xl border border-[#243642] bg-[#111a22] p-4 space-y-4">
                  <h3 className="font-display text-base font-bold text-[#eef4f7]">
                    Desain Stratifikasi & Sampel Awal (Langkah 1–9)
                  </h3>

                  <label className="block space-y-1.5 text-xs">
                    <div className="flex justify-between text-[#98aebc]">
                      <span>Tolerable Misstatement / TM (L6)</span>
                      <span className="font-mono-num font-semibold text-[#e6b44c]">
                        {formatUsd(params.tm)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5000}
                      max={30000}
                      step={1000}
                      value={params.tm}
                      onChange={(e) => onUpdateParams({ tm: Number(e.target.value) })}
                      className="w-full accent-[#e6b44c]"
                    />
                  </label>

                  <label className="block space-y-1.5 text-xs">
                    <div className="flex justify-between text-[#98aebc]">
                      <span>Estimasi Salah Saji Populasi / EPM (L8)</span>
                      <span className="font-mono-num font-semibold text-[#59c8d8]">
                        {formatUsd(params.epm)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={5000}
                      step={500}
                      value={params.epm}
                      onChange={(e) => onUpdateParams({ epm: Number(e.target.value) })}
                      className="w-full accent-[#59c8d8]"
                    />
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="text-[#98aebc]">Unit & Metode Sampling (Langkah 5)</span>
                    <select
                      value={params.samplingMode}
                      onChange={(e) =>
                        onUpdateParams({
                          samplingMode: e.target.value as 'nonstat' | 'mus',
                        })
                      }
                      className="w-full rounded-lg border border-[#375162] bg-[#0b1116] px-3 py-2 text-xs text-[#eef4f7]"
                    >
                      <option value="nonstat">Nonstatistis Terstratifikasi (Unit: Akun)</option>
                      <option value="mus">Monetary Unit Sampling (Unit: $1 PPS)</option>
                    </select>
                  </label>

                  <div className="rounded-lg border border-[#243642] bg-[#0b1116] p-3 font-mono-num text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-[#98aebc]">Stratum 1 (&gt; TM · Uji 100%)</span>
                      <span className="text-[#e6b44c]">
                        {model.s1Count} akun ({formatUsd(model.s1Total)})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#98aebc]">Populasi Tersampel (S2 + S3)</span>
                      <span className="text-[#eef4f7]">
                        {model.sampledCount} akun ({formatUsd(model.sampledPop)})
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[#243642] pt-1.5">
                      <span className="text-[#98aebc]">Sampel Awal (L9)</span>
                      <span className="font-bold text-[#6bd490]">
                        n = {model.n} ({model.nS2} S2 + {model.nS3} S3)
                      </span>
                    </div>
                  </div>

                  {/* Stacked Stratum Distribution Bars */}
                  <div className="space-y-2.5 text-[11px]">
                    <div>
                      <div className="mb-1 flex justify-between font-mono-num text-[#98aebc]">
                        <span>Proporsi Akun (40 Akun)</span>
                        <span>
                          S1 {s1PctAcct.toFixed(0)}% · S2 {s2PctAcct.toFixed(0)}% · S3{' '}
                          {s3PctAcct.toFixed(0)}%
                        </span>
                      </div>
                      <div className="flex h-4 overflow-hidden rounded border border-[#243642]">
                        <div style={{ width: `${s1PctAcct}%` }} className="bg-[#e6b44c]" />
                        <div style={{ width: `${s2PctAcct}%` }} className="bg-[#59c8d8]" />
                        <div style={{ width: `${s3PctAcct}%` }} className="bg-[#6bd490]" />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between font-mono-num text-[#98aebc]">
                        <span>Proporsi Dolar ($207.295)</span>
                        <span>
                          S1 {s1PctUsd.toFixed(1)}% · S2 {s2PctUsd.toFixed(1)}% · S3{' '}
                          {s3PctUsd.toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex h-4 overflow-hidden rounded border border-[#243642]">
                        <div style={{ width: `${s1PctUsd}%` }} className="bg-[#e6b44c]" />
                        <div style={{ width: `${s2PctUsd}%` }} className="bg-[#59c8d8]" />
                        <div style={{ width: `${s3PctUsd}%` }} className="bg-[#6bd490]" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Full 40-Account Table 17-1 Explorer */}
              <div className="space-y-3 lg:col-span-7">
                <div className="rounded-xl border border-[#243642] bg-[#111a22] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#eef4f7]">
                        Penjelajah Tabel 17-1 (40 Akun = $207.295)
                      </h3>
                      <p className="text-xs text-[#98aebc]">
                        Otomatis terpartisi ulang setiap batas Tolerable Misstatement (TM) diubah.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onRerollSample}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#59c8d8] bg-[#163840] px-3 py-1.5 text-xs font-semibold text-[#c7f0f7] hover:bg-[#1e4a56]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Acak Ulang Sampel (L10)
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['all', 'Semua (40)'],
                        ['1', `Stratum 1 (${model.s1Count})`],
                        ['2', `Stratum 2 (${model.s2Count})`],
                        ['3', `Stratum 3 (${model.s3Count})`],
                        ['selected', `Terpilih Uji (${model.s1Count + model.nS2 + model.nS3})`],
                      ] as const
                    ).map(([id, lbl]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setTableFilter(id)}
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                          tableFilter === id
                            ? 'border-[#59c8d8] bg-[#163840] text-[#c7f0f7]'
                            : 'border-[#243642] bg-[#0b1116] text-[#98aebc]'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <div className="max-h-96 overflow-auto custom-scroll rounded-lg border border-[#243642]">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-[#142029] font-mono-num text-[11px] uppercase text-[#98aebc]">
                        <tr>
                          <th className="px-3 py-2">Akun #</th>
                          <th className="px-3 py-2">Stratum</th>
                          <th className="px-3 py-2 text-right">Saldo Tercatat</th>
                          <th className="px-3 py-2">Status Uji</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#243642]">
                        {filteredAccounts.map((acc) => (
                          <tr
                            key={acc.id}
                            className={
                              acc.stratum === 1
                                ? 'bg-[#362811]/35'
                                : acc.isSelected
                                  ? 'bg-[#163840]/35'
                                  : 'bg-[#0b1116]'
                            }
                          >
                            <td className="px-3 py-2 font-mono-num font-semibold text-[#eef4f7]">
                              Akun #{acc.id}
                            </td>
                            <td className="px-3 py-2">
                              <span
                                className={`font-mono-num text-[11px] font-semibold ${
                                  acc.stratum === 1
                                    ? 'text-[#e6b44c]'
                                    : acc.stratum === 2
                                      ? 'text-[#59c8d8]'
                                      : 'text-[#6bd490]'
                                }`}
                              >
                                Stratum {acc.stratum}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-right font-mono-num text-[#eef4f7]">
                              {formatUsd(acc.amount)}
                            </td>
                            <td className="px-3 py-2 text-[11px]">
                              {acc.stratum === 1 ? (
                                <span className="font-semibold text-[#e6b44c]">Uji 100% (Non-Sampling)</span>
                              ) : acc.isSelected ? (
                                <span className="font-semibold text-[#59c8d8]">Terpilih Sampel</span>
                              ) : (
                                <span className="text-[#98aebc]">Populasi</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FASE II SELEKSI, PPS TABEL 17-4 & SKEDUL $389 */}
          {activeTab === 'fase2' && (
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Left: PPS Simulator Table 17-4 */}
              <div className="space-y-4 lg:col-span-6">
                <div className="rounded-xl border border-[#243642] bg-[#111a22] p-4 space-y-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#eef4f7]">
                      Simulator Seleksi PPS · Tabel 17-4 ($7.376, Interval $1.844)
                    </h3>
                    <p className="text-xs text-[#98aebc]">
                      Geser titik awal acak (1–1.844) untuk melihat Item 7 ($2.125 &gt; interval) selalu terpilih otomatis.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#243642] bg-[#0b1116] p-3">
                    <label className="flex-1 text-xs">
                      <div className="mb-1 flex justify-between text-[#98aebc]">
                        <span>Titik Awal Acak PPS</span>
                        <span className="font-mono-num font-bold text-[#e6b44c]">
                          ${pps.clampedStart}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={1844}
                        value={pps.clampedStart}
                        onChange={(e) =>
                          onUpdateParams({ ppsStart: Number(e.target.value) })
                        }
                        className="w-full accent-[#e6b44c]"
                      />
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={1844}
                      value={pps.clampedStart}
                      onChange={(e) =>
                        onUpdateParams({ ppsStart: Number(e.target.value) || 822 })
                      }
                      className="w-24 rounded-lg border border-[#375162] bg-[#142029] px-2.5 py-1.5 font-mono-num text-xs text-[#eef4f7]"
                    />
                  </div>

                  <div className="rounded-lg border border-[#243642] bg-[#0b1116] px-3 py-2 font-mono-num text-[11px] text-[#59c8d8]">
                    Dolar Terpilih: {pps.picks.map((p) => `$${p}`).join(' → ')}
                  </div>

                  <div className="max-h-80 overflow-auto custom-scroll rounded-lg border border-[#243642]">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-[#142029] font-mono-num text-[11px] uppercase text-[#98aebc]">
                        <tr>
                          <th className="px-3 py-2">Item</th>
                          <th className="px-3 py-2 text-right">Saldo ($)</th>
                          <th className="px-3 py-2 text-right">Kumulatif ($)</th>
                          <th className="px-3 py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#243642]">
                        {pps.rows.map((r) => (
                          <tr
                            key={r.id}
                            className={
                              r.isAlwaysSelected
                                ? 'bg-[#362811]/45'
                                : r.isSelected
                                  ? 'bg-[#163840]/45'
                                  : 'bg-[#0b1116]'
                            }
                          >
                            <td className="px-3 py-1.5 font-mono-num font-semibold text-[#eef4f7]">
                              Item #{r.id}
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono-num text-[#eef4f7]">
                              {formatUsd(r.amount)}
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono-num text-[#98aebc]">
                              {formatUsd(r.startDollar)} – {formatUsd(r.endDollar)}
                            </td>
                            <td className="px-3 py-1.5 text-[11px]">
                              {r.isSelected ? (
                                <span className="font-semibold text-[#6bd490]">
                                  Terpilih ({r.matchedDollars.map((d) => `$${d}`).join(', ')})
                                </span>
                              ) : (
                                <span className="text-[#98aebc]">Tidak</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Right: Step 10 Methods + Step 11 Execution & $389 Misstatement Schedule */}
              <div className="space-y-4 lg:col-span-6">
                <div className="rounded-xl border border-[#243642] bg-[#111a22] p-4 space-y-3">
                  <h3 className="font-display text-base font-bold text-[#eef4f7]">
                    Metode Seleksi (L10) & Konfirmasi Positif (L11)
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['stratified', 'Acak Terstratifikasi'],
                        ['systematic', 'Sistematis (N/n)'],
                        ['pps', 'PPS (MUS Unit $1)'],
                      ] as const
                    ).map(([id, lbl]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSelMethodInfo(id)}
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                          selMethodInfo === id
                            ? 'border-[#59c8d8] bg-[#163840] text-[#c7f0f7]'
                            : 'border-[#243642] bg-[#0b1116] text-[#98aebc]'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                  <p className="rounded-lg border border-[#243642] bg-[#0b1116] p-3 text-xs leading-relaxed text-[#98aebc]">
                    {selMethodInfo === 'stratified' &&
                      'Memisahkan Stratum 1 (> TM) untuk uji 100%, lalu menarik sampel acak proporsional dari Stratum 2 (9 akun) dan Stratum 3 (7 akun) guna menekan varians saldo.'}
                    {selMethodInfo === 'systematic' &&
                      'Menghitung interval tetap I = N / n dari titik awal acak; efisien tanpa harus memberi nomor urut pada setiap faktur fisik, selama populasi tidak berpola periodik.'}
                    {selMethodInfo === 'pps' &&
                      'Probability Proportional to Size memilih unit dolar $1 secara sistematis dari total kumulatif sehingga akun bernilai besar otomatis memiliki peluang terpilih lebih tinggi.'}
                  </p>

                  {/* Interactive Step 11 Checklist */}
                  <div className="grid gap-2 border-t border-[#243642] pt-3 text-xs">
                    <label className="flex items-center gap-2 text-[#eef4f7] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={confirmStep1Done}
                        onChange={(e) => setConfirmStep1Done(e.target.checked)}
                        className="h-4 w-4 accent-[#6bd490]"
                      />
                      Konfirmasi Positif ke-1 & ke-2 di bawah kendali penuh KAP
                    </label>
                    <label className="flex items-center gap-2 text-[#eef4f7] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={altProcDone}
                        onChange={(e) => setAltProcDone(e.target.checked)}
                        className="h-4 w-4 accent-[#6bd490]"
                      />
                      Prosedur Alternatif Non-Responden: Penerimaan Kas Kemudian & BOL
                    </label>
                    <label className="flex items-center gap-2 text-[#eef4f7] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={timingDiffSeparated}
                        onChange={(e) => setTimingDiffSeparated(e.target.checked)}
                        className="h-4 w-4 accent-[#6bd490]"
                      />
                      Pisahkan Timing Differences (kas/barang dalam perjalanan) dari salah saji
                    </label>
                  </div>
                </div>

                {/* Sample Misstatement Schedule ($389) */}
                <div className="rounded-xl border border-[#243642] bg-[#111a22] p-4 space-y-3">
                  <h3 className="font-display text-base font-bold text-[#eef4f7]">
                    Skedul Salah Saji Sampel Kasus Acuan ($389 Netto)
                  </h3>
                  <div className="overflow-x-auto rounded-lg border border-[#243642]">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#142029] font-mono-num text-[11px] uppercase text-[#98aebc]">
                        <tr>
                          <th className="px-3 py-2">Stratum</th>
                          <th className="px-3 py-2 text-right">n</th>
                          <th className="px-3 py-2 text-right">Tercatat</th>
                          <th className="px-3 py-2 text-right">Audit</th>
                          <th className="px-3 py-2 text-right">Salah Saji</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#243642] font-mono-num">
                        {SAMPLE_MISSTATEMENT_SCHEDULE.map((row) => (
                          <tr key={row.stratum} className="bg-[#0b1116]">
                            <td className="px-3 py-2 font-sans text-[#eef4f7]">{row.stratum}</td>
                            <td className="px-3 py-2 text-right text-[#eef4f7]">{row.nTested}</td>
                            <td className="px-3 py-2 text-right text-[#98aebc]">
                              {formatUsd(row.recorded)}
                            </td>
                            <td className="px-3 py-2 text-right text-[#98aebc]">
                              {formatUsd(row.audited)}
                            </td>
                            <td
                              className={`px-3 py-2 text-right font-semibold ${
                                row.misstatement < 0 ? 'text-[#6bd490]' : 'text-[#f06565]'
                              }`}
                            >
                              {row.misstatement < 0
                                ? `(${formatUsd(Math.abs(row.misstatement))})`
                                : formatUsd(row.misstatement)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="border-t border-[#375162] bg-[#142029] font-mono-num font-bold">
                        <tr>
                          <td className="px-3 py-2 font-sans text-[#eef4f7]">Total 19 Akun</td>
                          <td className="px-3 py-2 text-right text-[#eef4f7]">19</td>
                          <td className="px-3 py-2 text-right text-[#eef4f7]">$146.055</td>
                          <td className="px-3 py-2 text-right text-[#eef4f7]">$145.666</td>
                          <td className="px-3 py-2 text-right text-[#e6b44c]">$389</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: FASE III EVALUATOR, NDU ANOMALIES & FEEDBACK LOOPS */}
          {activeTab === 'fase3' && (
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Left: Step 12-14 Evaluator */}
              <div className="space-y-4 lg:col-span-6">
                <div className="rounded-xl border border-[#243642] bg-[#111a22] p-4 space-y-4">
                  <h3 className="font-display text-base font-bold text-[#eef4f7]">
                    Evaluator Hasil Populasi (Langkah 12–14)
                  </h3>

                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <label className="space-y-1">
                      <span className="text-[#98aebc]">Metode Proyeksi (L12)</span>
                      <select
                        value={params.evalMethod}
                        onChange={(e) =>
                          onUpdateParams({
                            evalMethod: e.target.value as EvalMethod,
                            pointEstimateOverride: null,
                          })
                        }
                        className="w-full rounded-lg border border-[#375162] bg-[#0b1116] px-3 py-2 text-xs text-[#eef4f7]"
                      >
                        <option value="nonstat">Nonstatistis Proporsional ($2.140)</option>
                        <option value="stratified">Tabel 17-1 Terstratifikasi ($6.589)</option>
                        <option value="mus">Monetary Unit Sampling (UMB $51.299)</option>
                        <option value="variables">Variables / Difference Estimation</option>
                      </select>
                    </label>

                    <label className="flex items-center gap-2 pt-5 text-[#eef4f7] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={params.isSystemicError}
                        onChange={(e) =>
                          onUpdateParams({ isSystemicError: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#f06565]"
                      />
                      Langkah 13: Sifat Salah Saji Sistemik
                    </label>
                  </div>

                  <label className="block space-y-1 text-xs">
                    <div className="flex justify-between text-[#98aebc]">
                      <span>Point Estimate Proyeksi ($)</span>
                      <span className="font-mono-num font-semibold text-[#59c8d8]">
                        {formatUsd(model.pointEstimate)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={25000}
                      step={50}
                      value={model.pointEstimate}
                      onChange={(e) =>
                        onUpdateParams({
                          pointEstimateOverride: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[#59c8d8]"
                    />
                  </label>

                  <label className="block space-y-1 text-xs">
                    <div className="flex justify-between text-[#98aebc]">
                      <span>Allowance for Sampling Risk ($)</span>
                      <span className="font-mono-num font-semibold text-[#e6b44c]">
                        {formatUsd(model.samplingRisk)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1000}
                      max={50000}
                      step={250}
                      value={model.samplingRisk}
                      onChange={(e) =>
                        onUpdateParams({
                          samplingRiskAllowance: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[#e6b44c]"
                    />
                  </label>

                  {/* Visual TM Gauge */}
                  <div className="rounded-lg border border-[#243642] bg-[#0b1116] p-3 space-y-2">
                    <div className="flex justify-between font-mono-num text-[11px] text-[#98aebc]">
                      <span>Point Est + Sampling Risk</span>
                      <span>
                        {formatUsd(model.upperBound)} vs TM {formatUsd(params.tm)}
                      </span>
                    </div>
                    <div className="relative h-6 overflow-hidden rounded border border-[#375162] bg-[#142029]">
                      <div
                        style={{ width: `${pePct}%` }}
                        className="absolute inset-y-0 left-0 bg-[#59c8d8]"
                      />
                      <div
                        style={{ left: `${pePct}%`, width: `${riskPct}%` }}
                        className="absolute inset-y-0 bg-[#e6b44c]/75"
                      />
                      <div
                        style={{ left: `${tmMarkerPct}%` }}
                        className="absolute inset-y-0 w-0.5 bg-[#f06565]"
                      />
                    </div>
                  </div>

                  {/* Verdict Banner + Active Feedback Loop Triggers */}
                  <div
                    className={`rounded-xl border p-3.5 text-xs ${
                      model.isAccepted
                        ? 'border-[#6bd490]/50 bg-[#12261b]'
                        : 'border-[#f06565]/60 bg-[#271316]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-display text-sm font-bold ${
                          model.isAccepted ? 'text-[#6bd490]' : 'text-[#f06565]'
                        }`}
                      >
                        {model.isAccepted
                          ? 'PUTUSAN L14: POPULASI DITERIMA (WAJAR)'
                          : 'PUTUSAN L14: POPULASI DITOLAK (> TM)'}
                      </span>
                      <span className="font-mono-num font-bold text-[#eef4f7]">
                        {formatUsd(model.upperBound)}
                      </span>
                    </div>
                    <p className="mt-1 text-[#98aebc]">
                      {model.isAccepted
                        ? `Estimasi total salah saji beserta cadangan risiko sampling masih di bawah batas toleransi ${formatUsd(params.tm)}.`
                        : 'Arc Feedback Loop berwarna merah kini menyala aktif di dunia Isometric 3D! Pilih tindakan korektif di bawah:'}
                    </p>

                    {!model.isAccepted && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={onTriggerLoopB}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6b44c] bg-[#362811] px-3 py-1.5 text-xs font-semibold text-[#f5d37d] hover:bg-[#493617]"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Loop B: Perluas Sampel (Ke Fase II)
                        </button>
                        <button
                          type="button"
                          onClick={onTriggerLoopC}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#f06565] bg-[#3a181c] px-3 py-1.5 text-xs font-semibold text-[#f7a8a8] hover:bg-[#4d1f24]"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Loop C: Revisi CR ↑ & ARIA ↓ (Ke Hub ARM)
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right: PT NDU 3 Real Operational Anomalies */}
              <div className="space-y-4 lg:col-span-6">
                <div className="rounded-xl border border-[#243642] bg-[#111a22] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#eef4f7]">
                        3 Temuan Anomali Operasional PT NDU
                      </h3>
                      <p className="text-xs text-[#98aebc]">
                        Terhubung langsung dengan suar peringatan di Zona 3 & Zona 4 pada adegan 3D.
                      </p>
                    </div>
                    <span className="font-mono-num text-xs font-semibold text-[#59c8d8]">
                      Zona Teruji: {testedZones.length}/5
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {NDU_ANOMALIES.map((anom) => {
                      const resolved = resolvedAnomalies.includes(anom.id);
                      return (
                        <div
                          key={anom.id}
                          className={`rounded-xl border p-3 text-xs ${
                            resolved
                              ? 'border-[#6bd490]/40 bg-[#112219]'
                              : 'border-[#e6b44c]/50 bg-[#1a1812]'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <span className="font-mono-num text-[10px] uppercase text-[#59c8d8]">
                                {anom.zoneKey.toUpperCase()} · {anom.assertion}
                              </span>
                              <div className="font-display text-sm font-bold text-[#eef4f7]">
                                {anom.customer}
                              </div>
                              <div className="font-medium text-[#e6b44c]">{anom.title}</div>
                            </div>
                            <span className="font-mono-num text-sm font-bold text-[#eef4f7]">
                              {formatIdr(anom.amountIdr)}
                            </span>
                          </div>

                          <p className="mt-1.5 leading-relaxed text-[#98aebc]">{anom.detail}</p>
                          <p className="mt-1 text-[11px] text-[#6bd490]">
                            Rekomendasi: {anom.recommendedAction}
                          </p>

                          <div className="mt-2.5 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onFocusZone(anom.zoneKey);
                                onClose();
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-[#375162] bg-[#142029] px-2.5 py-1 text-[11px] font-medium text-[#eef4f7] hover:border-[#59c8d8]"
                            >
                              <Compass className="h-3 w-3 text-[#59c8d8]" />
                              Lihat di 3D ({anom.zoneKey.toUpperCase()})
                            </button>
                            <button
                              type="button"
                              onClick={() => onResolveAnomaly(anom.id)}
                              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                                resolved
                                  ? 'border-[#6bd490]/40 bg-[#153122] text-[#6bd490]'
                                  : 'border-[#e6b44c] bg-[#362811] text-[#f5d37d] hover:bg-[#493617]'
                              }`}
                            >
                              {resolved ? (
                                <>
                                  <CheckCircle2 className="h-3 w-3" />
                                  Penyesuaian Tercatat
                                </>
                              ) : (
                                <>
                                  <AlertTriangle className="h-3 w-3" />
                                  Selesaikan Anomali
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
