import React, { useState } from 'react';
import { X, CheckCircle2, ArrowRight } from 'lucide-react';
import {
  ANOMALIES,
  AUDIT_HEADER,
  FINANCIAL_STATEMENT,
  formatIDR,
  PHASE3_IMPLICATIONS,
} from '../data/auditData';

interface FinancialDossierModalProps {
  open: boolean;
  onClose: () => void;
  resolvedIds: Set<string>;
  onJumpToAnomaly: (id: string) => void;
  onResolveAll: () => void;
}

type DossierTab = 'ringkasan' | 'matriks' | 'arbitrase' | 'keuangan';

export const FinancialDossierModal: React.FC<FinancialDossierModalProps> = ({
  open,
  onClose,
  resolvedIds,
  onJumpToAnomaly,
  onResolveAll,
}) => {
  const [tab, setTab] = useState<DossierTab>('ringkasan');

  if (!open) return null;

  const resolvedAmount = ANOMALIES.filter((a) => resolvedIds.has(a.id)).reduce(
    (sum, a) => sum + a.dampakMoneter,
    0,
  );
  const remainingAmount = AUDIT_HEADER.totalPotensiSalahSaji - resolvedAmount;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-[#070b12]/80 pointer-events-auto">
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl bg-[#111824] border border-slate-700/80 shadow-2xl text-slate-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-800">
          <div>
            <div className="text-xs font-mono-tabular text-amber-400 mb-1">
              {AUDIT_HEADER.auditor} · {AUDIT_HEADER.tanggalKkp}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white">
              Kertas Kerja Pemeriksaan (KKP) &amp; Laporan Keuangan {AUDIT_HEADER.entitas}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {AUDIT_HEADER.periode} · {AUDIT_HEADER.standar}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup KKP"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 bg-[#0b111a] border-b border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ringkasan', label: '01. Ringkasan & Phase III' },
                { id: 'matriks', label: '02. Matriks Anomali 1–5' },
                { id: 'arbitrase', label: '03. Vouching vs Tracing' },
                { id: 'keuangan', label: '04. Keuangan Audited 2023' },
              ] as { id: DossierTab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === t.id
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {resolvedIds.size < 5 && (
            <button
              type="button"
              onClick={onResolveAll}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 hover:bg-emerald-500/25 text-emerald-300 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Terapkan Semua AJE (5/5)
            </button>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm">
          {tab === 'ringkasan' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl bg-[#0b111a] border border-slate-800 p-4">
                  <div className="text-xs text-slate-400 mb-1">Total Potensi Salah Saji</div>
                  <div className="text-xl font-mono-tabular font-bold text-amber-400">
                    {formatIDR(AUDIT_HEADER.totalPotensiSalahSaji)}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Terkoreksi: {formatIDR(resolvedAmount)} · Sisa: {formatIDR(remainingAmount)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#0b111a] border border-slate-800 p-4">
                  <div className="text-xs text-slate-400 mb-1">Model Risiko Audit</div>
                  <div className="text-base font-mono-tabular font-bold text-white">
                    PDR = AAR / (IR × CR)
                  </div>
                  <div className="text-xs text-rose-300 mt-1 font-mono-tabular">
                    CR: {AUDIT_HEADER.controlRisk} · PDR: {AUDIT_HEADER.plannedDetectionRisk}
                  </div>
                </div>
                <div className="rounded-xl bg-[#0b111a] border border-slate-800 p-4">
                  <div className="text-xs text-slate-400 mb-1">Status Pengujian TOC/STOT</div>
                  <div className="text-xl font-mono-tabular font-bold text-emerald-400">
                    {resolvedIds.size} / 5 Selesai
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Mengharuskan perluasan sampel Phase III
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-white mb-3">
                  Implikasi Risiko Audit Phase II terhadap Phase III (Arens Bab 16)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {PHASE3_IMPLICATIONS.map((imp) => (
                    <div
                      key={imp.code}
                      className="rounded-xl bg-[#0b111a] border border-slate-800 p-4"
                    >
                      <div className="text-xs font-mono-tabular text-indigo-400 mb-1">
                        {imp.code}. Prosedur Phase III
                      </div>
                      <div className="text-sm font-semibold text-white mb-2">{imp.title}</div>
                      <p className="text-xs text-slate-300 leading-relaxed">{imp.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'matriks' && (
            <div className="space-y-3">
              {ANOMALIES.map((a) => {
                const resolved = resolvedIds.has(a.id);
                return (
                  <div
                    key={a.id}
                    className="rounded-xl bg-[#0b111a] border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
                        <span
                          className="w-2.5 h-2.5 rounded-sm inline-block"
                          style={{ backgroundColor: resolved ? '#10b981' : a.accentColor }}
                        />
                        <span className="font-semibold text-white">{a.code}</span>
                        <span className="text-slate-500">·</span>
                        <span className="text-sky-300">{a.refTransaksi}</span>
                        <span className="text-slate-500">·</span>
                        <span className="text-amber-300">{a.metodologiAudit}</span>
                      </div>
                      <div className="text-sm font-semibold text-white">{a.title}</div>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Asersi: {a.asersiMelanggar} — {a.defisiensiErp}
                      </p>
                      <p className="text-xs text-emerald-300/90">
                        Rekomendasi: {a.rekomendasi}
                      </p>
                    </div>
                    <div className="flex sm:flex-col items-end justify-between gap-2 shrink-0">
                      <div className="text-sm font-mono-tabular font-bold text-amber-300">
                        {formatIDR(a.dampakMoneter)}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onJumpToAnomaly(a.id);
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {resolved ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Lihat di 3D</span>
                          </>
                        ) : (
                          <>
                            <span>Inspeksi 3D</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
              <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs">
                <span className="font-semibold text-amber-200">
                  REKAPITULASI MONETER TOTAL POTENSI SALAH SAJI
                </span>
                <span className="font-mono-tabular text-base font-bold text-amber-300">
                  {formatIDR(AUDIT_HEADER.totalPotensiSalahSaji)}
                </span>
              </div>
            </div>
          )}

          {tab === 'arbitrase' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-xl bg-[#0b111a] border border-amber-500/30 p-5 space-y-3">
                <div className="text-xs font-mono-tabular text-amber-400">
                  ARENS CHAPTER 14 · PENGUJIAN MUNDUR
                </div>
                <h3 className="text-base font-bold text-white">1. VOUCHING (Pengujian Mundur)</h3>
                <div className="text-xs font-mono-tabular text-slate-200 bg-[#111824] p-3 rounded-lg border border-slate-800">
                  Jurnal Penjualan → Faktur → Bill of Lading → Sales Order
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  <strong>Tujuan:</strong> Memastikan Asersi Keberadaan / Keterjadian (Occurrence)
                  untuk mendeteksi kecurangan penjualan fiktif atau overstatement.
                </p>
                <div className="text-xs text-amber-200">
                  Diterapkan pada: <strong>Anomali 1</strong> (INV-2023-1150 Sham Sales),{' '}
                  <strong>Anomali 2</strong> (INV-2023-1202 Diskon Manual), &amp;{' '}
                  <strong>Anomali 5</strong> (Jurnal Kas CR-2023-1105 ke Remittance Advice).
                </div>
              </div>

              <div className="rounded-xl bg-[#0b111a] border border-cyan-500/30 p-5 space-y-3">
                <div className="text-xs font-mono-tabular text-cyan-400">
                  ARENS CHAPTER 14 · PENGUJIAN MAJU
                </div>
                <h3 className="text-base font-bold text-white">2. TRACING (Pengujian Maju)</h3>
                <div className="text-xs font-mono-tabular text-slate-200 bg-[#111824] p-3 rounded-lg border border-slate-800">
                  Dokumen Pengiriman (BL) → Faktur → Jurnal Penjualan
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  <strong>Tujuan:</strong> Memastikan Asersi Kelengkapan (Completeness) &amp;
                  Timing untuk mendeteksi pengiriman yang belum difakturkan (unbilled /
                  understatement) serta keterlambatan penyetoran kas.
                </p>
                <div className="text-xs text-cyan-200">
                  Diterapkan pada: <strong>Anomali 3</strong> (BL-7995 Cutoff 31 Des 2023) &amp;{' '}
                  <strong>Anomali 4</strong> (Prelisting Kas CR-2023-1012 ke Deposit Slip Bank).
                </div>
              </div>
            </div>
          )}

          {tab === 'keuangan' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-xl bg-[#0b111a] border border-slate-800 p-4">
                <h3 className="text-sm font-bold text-white mb-3">
                  Laporan Laba Rugi Komprehensif (2023)
                </h3>
                <table className="w-full text-xs">
                  <tbody className="divide-y divide-slate-800/70">
                    {FINANCIAL_STATEMENT.labaRugi.map((row) => (
                      <tr
                        key={row.label}
                        className={
                          row.type === 'total'
                            ? 'bg-emerald-500/10 font-bold text-emerald-300'
                            : row.type === 'subtotal'
                            ? 'font-semibold text-white'
                            : 'text-slate-300'
                        }
                      >
                        <td className="py-2 pr-2">{row.label}</td>
                        <td className="py-2 text-right font-mono-tabular whitespace-nowrap">
                          {formatIDR(row.value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl bg-[#0b111a] border border-slate-800 p-4">
                <h3 className="text-sm font-bold text-white mb-3">
                  Laporan Posisi Keuangan — Aset Lancar (2023)
                </h3>
                <table className="w-full text-xs">
                  <tbody className="divide-y divide-slate-800/70">
                    {FINANCIAL_STATEMENT.neracaAsetLancar.map((row) => (
                      <tr
                        key={row.label}
                        className={
                          row.type === 'grand_total'
                            ? 'bg-amber-500/10 font-bold text-amber-300'
                            : row.type === 'total' || row.type === 'subtotal'
                            ? 'font-semibold text-white'
                            : 'text-slate-300'
                        }
                      >
                        <td className="py-2 pr-2">{row.label}</td>
                        <td className="py-2 text-right font-mono-tabular whitespace-nowrap">
                          {formatIDR(row.value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
