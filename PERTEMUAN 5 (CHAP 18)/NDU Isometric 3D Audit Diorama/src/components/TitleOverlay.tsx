import React from 'react';
import { AUDIT_HEADER, formatIDR } from '../data/auditData';

interface TitleOverlayProps {
  onStart: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({ onStart }) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-6 pointer-events-auto bg-[#0b111a]/70">
      <div className="w-full max-w-2xl rounded-2xl bg-[#111824] border border-slate-700/80 p-8 sm:p-10 shadow-2xl text-slate-100">
        <div className="flex items-start gap-5 mb-6">
          <div className="shrink-0 w-14 h-14 rounded-xl bg-[#192334] border border-amber-500/40 flex items-center justify-center">
            <svg
              viewBox="0 0 48 48"
              className="w-9 h-9"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M24 6L40 15V33L24 42L8 33V15L24 6Z"
                stroke="#F59E0B"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M24 6V24M24 24L40 15M24 24L8 15M24 24V42"
                stroke="#38BDF8"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <circle cx="24" cy="24" r="3.5" fill="#F59E0B" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-mono-tabular text-amber-400 tracking-wide mb-1.5">
              Kertas Kerja Pemeriksaan 3D · {AUDIT_HEADER.periode}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance leading-tight">
              Diorama Isometrik Siklus Penjualan &amp; Penagihan PT NDU
            </h1>
          </div>
        </div>

        <p className="text-sm sm:text-base text-slate-300 leading-relaxed mb-7">
          Eksplorasi spasial interaktif atas 5 zona operasional ERP, pengujian Vouching dan Tracing,
          penelusuran 5 temuan anomali senilai{' '}
          <span className="font-mono-tabular font-semibold text-amber-300">
            {formatIDR(AUDIT_HEADER.totalPotensiSalahSaji)}
          </span>
          , serta implikasi risiko Phase III dan laporan keuangan audited.
        </p>

        <div className="grid grid-cols-3 gap-4 py-4 px-5 rounded-xl bg-[#0b111a] border border-slate-800 mb-7">
          <div>
            <div className="text-xs text-slate-400 mb-1">Temuan Anomali</div>
            <div className="text-base sm:text-lg font-mono-tabular font-semibold text-white">
              5 Kasus (A1–A5)
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400 mb-1">Risiko Pengendalian</div>
            <div className="text-base sm:text-lg font-mono-tabular font-semibold text-rose-400">
              CR HIGH · PDR LOW
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400 mb-1">Total Salah Saji</div>
            <div className="text-base sm:text-lg font-mono-tabular font-semibold text-amber-400">
              Rp480.050.000
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <button
            type="button"
            onClick={onStart}
            className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Mulai Inspeksi Diorama 3D
          </button>
          <p className="text-xs text-slate-400 font-mono-tabular">
            WASD Gerak Auditor · Klik Lantai Jalan · E Interaksi · Klik Orang/Anomali
          </p>
        </div>
      </div>
    </div>
  );
};
