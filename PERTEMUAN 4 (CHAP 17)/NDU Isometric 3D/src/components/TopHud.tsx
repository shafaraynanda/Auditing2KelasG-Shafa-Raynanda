import React from 'react';
import { ComputedAuditModel, formatUsd, NDU_ANOMALIES } from '../data/auditData';
import { EyeOff, Eye, SlidersHorizontal } from 'lucide-react';

interface TopHudProps {
  model: ComputedAuditModel;
  tm: number;
  resolvedAnomalies: string[];
  hudHidden: boolean;
  labOpen: boolean;
  onToggleHud: () => void;
  onToggleLab: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  model,
  tm,
  resolvedAnomalies,
  hudHidden,
  labOpen,
  onToggleHud,
  onToggleLab,
}) => {
  const remainingAnomalies = NDU_ANOMALIES.length - resolvedAnomalies.length;

  if (hudHidden) {
    return (
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex justify-end p-4">
        <button
          type="button"
          onClick={onToggleHud}
          className="pointer-events-auto inline-flex h-10 items-center gap-2 rounded-lg border border-[#375162] bg-[#0e151b]/95 px-3.5 text-xs font-semibold text-[#eef4f7] hover:border-[#59c8d8]"
          title="Tampilkan Panel HUD (H)"
        >
          <Eye className="h-4 w-4 text-[#59c8d8]" />
          <span className="whitespace-nowrap">Tampilkan Kontrol (H)</span>
        </button>
      </div>
    );
  }

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-3 p-4">
      {/* Top-Left Title & Live Tabular Telemetry */}
      <div className="pointer-events-auto flex flex-col gap-2 rounded-xl border border-[#243642] bg-[#0e151b]/94 px-4 py-3 shadow-xl">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h1 className="font-display text-base font-bold tracking-tight text-[#eef4f7] sm:text-lg">
            PT Nusantara Distribusi Utama · Isometric 3D
          </h1>
          <span className="text-xs text-[#98aebc]">
            5 Zona Operasional · Lab Sampling Bab 17
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#243642] pt-2 text-xs">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[#98aebc]">PDR</span>
            <span className="font-mono-num font-semibold text-[#59c8d8]">{model.pdr}%</span>
          </div>
          <span className="text-[#375162]">·</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[#98aebc]">ARIA / CF</span>
            <span className="font-mono-num font-semibold text-[#eef4f7]">
              {model.aria}% ({model.cf.toFixed(2)})
            </span>
          </div>
          <span className="text-[#375162]">·</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[#98aebc]">Sampel (n)</span>
            <span className="font-mono-num font-semibold text-[#6bd490]">
              {model.n} akun + {model.s1Count} (100%)
            </span>
          </div>
          <span className="text-[#375162]">·</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[#98aebc]">Putusan L14</span>
            <span
              className={`font-mono-num font-semibold ${
                model.isAccepted ? 'text-[#6bd490]' : 'text-[#f06565]'
              }`}
            >
              {model.isAccepted
                ? `DITERIMA (${formatUsd(model.upperBound)} ≤ ${formatUsd(tm)})`
                : `DITOLAK (${formatUsd(model.upperBound)} > ${formatUsd(tm)})`}
            </span>
          </div>
          <span className="text-[#375162]">·</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[#98aebc]">Anomali NDU</span>
            <span
              className={`font-mono-num font-semibold ${
                remainingAnomalies === 0 ? 'text-[#6bd490]' : 'text-[#e6b44c]'
              }`}
            >
              {remainingAnomalies === 0 ? '3/3 Tuntas' : `${remainingAnomalies} Aktif`}
            </span>
          </div>
        </div>
      </div>

      {/* Top-Right Primary Workspace Actions */}
      <div className="pointer-events-auto flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleLab}
          className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
            labOpen
              ? 'border-[#59c8d8] bg-[#163840] text-[#c7f0f7]'
              : 'border-[#375162] bg-[#0e151b]/94 text-[#eef4f7] hover:border-[#59c8d8]'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4 text-[#59c8d8]" />
          <span className="whitespace-nowrap">
            {labOpen ? 'Tutup Lab Audit Bab 17' : 'Buka Lab Audit Bab 17'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleHud}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#243642] bg-[#0e151b]/94 px-3 text-xs font-medium text-[#98aebc] hover:border-[#375162] hover:text-[#eef4f7]"
          title="Sembunyikan HUD (H)"
        >
          <EyeOff className="h-4 w-4" />
          <span className="hidden sm:inline whitespace-nowrap">Sembunyikan (H)</span>
        </button>
      </div>
    </header>
  );
};
