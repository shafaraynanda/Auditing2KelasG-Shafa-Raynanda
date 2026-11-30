import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  X,
  ArrowRight,
  ShieldAlert,
  FileCheck2,
  MessageSquare,
  UserCheck,
} from 'lucide-react';
import {
  ANOMALIES,
  AnomalyItem,
  AuditMethod,
  CLIENT_NODES,
  ClientNode,
  formatIDR,
  STAFF_NPCS,
  StaffNpc,
  ZoneId,
  ZONES,
} from '../data/auditData';

export type InspectorTarget =
  | { type: 'anomaly'; anomaly: AnomalyItem }
  | { type: 'zone'; zoneId: ZoneId }
  | { type: 'client'; client: ClientNode }
  | { type: 'npc'; npc: StaffNpc };

interface AnomalyInspectorModalProps {
  target: InspectorTarget | null;
  resolvedIds: Set<string>;
  onClose: () => void;
  onSelectAnomaly: (id: string) => void;
  onSelectNpc: (id: string) => void;
  onResolveAnomaly: (id: string) => void;
  onMethodMismatch: () => void;
  onInquiryAsked: () => void;
}

export const AnomalyInspectorModal: React.FC<AnomalyInspectorModalProps> = ({
  target,
  resolvedIds,
  onClose,
  onSelectAnomaly,
  onSelectNpc,
  onResolveAnomaly,
  onMethodMismatch,
  onInquiryAsked,
}) => {
  const [chosenMethod, setChosenMethod] = useState<AuditMethod | null>(null);
  const [methodFeedback, setMethodFeedback] = useState<string | null>(null);
  const [askedInquiryIds, setAskedInquiryIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    setChosenMethod(null);
    setMethodFeedback(null);
  }, [target]);

  if (!target) return null;

  if (target.type === 'anomaly') {
    const { anomaly } = target;
    const isResolved = resolvedIds.has(anomaly.id);
    const methodVerified = isResolved || chosenMethod === anomaly.metodologiAudit;

    const handleVerifyMethod = (method: AuditMethod) => {
      setChosenMethod(method);
      if (method === anomaly.metodologiAudit) {
        setMethodFeedback(
          `Tepat. ${method} digunakan sesuai arah uji: ${anomaly.arahUji}`,
        );
      } else {
        onMethodMismatch();
        setMethodFeedback(
          `Kurang tepat untuk asersi ${anomaly.asersiMelanggar}. Pilih metodologi ${anomaly.metodologiAudit}.`,
        );
      }
    };

    return (
      <div className="fixed top-20 right-5 z-20 w-[min(410px,92vw)] max-h-[calc(100vh-195px)] overflow-y-auto rounded-2xl bg-[#111824] border border-slate-700/80 shadow-2xl p-5 text-slate-100 pointer-events-auto">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono-tabular mb-1">
              <span
                className="w-2.5 h-2.5 rounded-sm inline-block"
                style={{ backgroundColor: isResolved ? '#10b981' : anomaly.accentColor }}
              />
              <span className={isResolved ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                {anomaly.code}
              </span>
              <span className="text-slate-500">·</span>
              <span className="text-slate-400">
                {isResolved ? 'Terkoreksi (AJE)' : 'Temuan Aktif'}
              </span>
            </div>
            <h2 className="text-base font-bold text-white leading-snug">{anomaly.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="rounded-xl bg-[#0b111a] border border-slate-800 p-3 space-y-2">
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Ref Transaksi</span>
              <span className="font-mono-tabular text-slate-100 text-right">{anomaly.refTransaksi}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Asersi Melanggar</span>
              <span className="text-rose-300 font-medium text-right">{anomaly.asersiMelanggar}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Dampak Moneter</span>
              <span className="font-mono-tabular text-amber-300 font-semibold text-right">
                {formatIDR(anomaly.dampakMoneter)}
              </span>
            </div>
            <div className="text-slate-400 pt-1 border-t border-slate-800/80">
              {anomaly.dampakKeterangan}
            </div>
          </div>

          <div>
            <div className="text-slate-400 font-medium mb-1">Defisiensi Pengendalian ERP</div>
            <p className="text-slate-200 leading-relaxed">{anomaly.defisiensiErp}</p>
          </div>

          {/* Interactive Audit Procedure Verification */}
          <div className="rounded-xl bg-[#0b111a] border border-slate-800 p-3">
            <div className="text-slate-300 font-medium mb-2">
              Langkah 1 · Pilih Metodologi Pengujian (Arens Ch. 14)
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['Vouching', 'Tracing'] as AuditMethod[]).map((m) => {
                const active = chosenMethod === m || (isResolved && anomaly.metodologiAudit === m);
                return (
                  <button
                    key={m}
                    type="button"
                    disabled={isResolved}
                    onClick={() => handleVerifyMethod(m)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      active && m === anomaly.metodologiAudit
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                        : active
                        ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                        : 'bg-[#111824] border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {m} ({m === 'Vouching' ? 'Mundur' : 'Maju'})
                  </button>
                );
              })}
            </div>
            {methodFeedback && (
              <p
                className={`mt-2 text-xs leading-relaxed ${
                  chosenMethod === anomaly.metodologiAudit ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {methodFeedback}
              </p>
            )}
          </div>

          {/* Adjusting Journal Entry (AJE) Preview & Execution */}
          <div className="rounded-xl bg-[#0b111a] border border-slate-800 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-300 font-medium">
                Langkah 2 · Rekomendasi &amp; Jurnal Koreksi (AJE)
              </span>
              <span className="font-mono-tabular text-amber-300">
                {formatIDR(anomaly.jurnalKoreksi.nominal)}
              </span>
            </div>
            <p className="text-slate-400 leading-relaxed">{anomaly.rekomendasi}</p>
            <div className="pt-2 border-t border-slate-800 font-mono-tabular text-[11px] space-y-1">
              <div className="text-sky-300">Dr. {anomaly.jurnalKoreksi.debit}</div>
              <div className="text-emerald-300 pl-3">Cr. {anomaly.jurnalKoreksi.kredit}</div>
            </div>
          </div>

          {isResolved ? (
            <div className="flex items-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Jurnal Koreksi &amp; Perbaikan Kontrol ERP Aktif di Diorama 3D</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onResolveAnomaly(anomaly.id)}
              className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                methodVerified
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
            >
              <FileCheck2 className="w-4 h-4" />
              <span>Terapkan Jurnal Koreksi (AJE) &amp; Kunci Kontrol 3D</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  if (target.type === 'npc') {
    const npc = STAFF_NPCS.find((n) => n.id === target.npc.id) ?? target.npc;
    const allResolved = npc.relatedAnomalyIds.every((id) => resolvedIds.has(id));
    const relatedAnoms = ANOMALIES.filter((a) => npc.relatedAnomalyIds.includes(a.id));

    return (
      <div className="fixed top-20 right-5 z-20 w-[min(410px,92vw)] max-h-[calc(100vh-195px)] overflow-y-auto rounded-2xl bg-[#111824] border border-slate-700/80 shadow-2xl p-5 text-slate-100 pointer-events-auto">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono-tabular mb-1">
              <UserCheck className="w-3.5 h-3.5 text-sky-400" />
              <span className="text-sky-400 font-semibold">WAWANCARA AUDIT (INQUIRY)</span>
            </div>
            <h2 className="text-base font-bold text-white leading-snug">{npc.name}</h2>
            <p className="text-xs text-slate-400">{npc.role}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-xl bg-[#0b111a] border border-slate-800 p-3.5 text-xs text-slate-200 leading-relaxed mb-4">
          “{allResolved ? npc.resolvedGreeting : npc.greeting}”
        </div>

        <div className="space-y-2.5 mb-4">
          <div className="text-xs font-medium text-slate-400">
            Ajukan Pertanyaan Pemeriksaan
          </div>
          {npc.inquiries.map((inq) => {
            const asked = askedInquiryIds.has(inq.id);
            return (
              <div
                key={inq.id}
                className="rounded-xl bg-[#0b111a] border border-slate-800 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => {
                    onInquiryAsked();
                    setAskedInquiryIds((prev) => {
                      const next = new Set(prev);
                      next.add(inq.id);
                      return next;
                    });
                  }}
                  className="w-full flex items-start gap-2.5 p-3 text-left text-xs font-medium text-amber-200 hover:bg-slate-800/60 transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span>{inq.question}</span>
                </button>
                {asked && (
                  <div className="px-3 pb-3 pt-1 border-t border-slate-800/80 space-y-1.5">
                    <p className="text-xs text-slate-200 leading-relaxed">{inq.answer}</p>
                    <div className="text-[11px] font-mono-tabular text-emerald-300">
                      Petunjuk Audit: {inq.clueTag}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-400">
            Temuan Terkait di Area Ini
          </div>
          {relatedAnoms.map((a) => {
            const resolved = resolvedIds.has(a.id);
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => onSelectAnomaly(a.id)}
                className="w-full flex items-center justify-between gap-3 p-3 rounded-xl bg-[#0b111a] border border-slate-800 hover:border-amber-400/60 text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-mono-tabular mb-0.5">
                    <span
                      className="w-2 h-2 rounded-sm"
                      style={{ backgroundColor: resolved ? '#10b981' : a.accentColor }}
                    />
                    <span className="text-white font-semibold">{a.code}</span>
                    <span className="text-slate-400">· {formatIDR(a.dampakMoneter)}</span>
                  </div>
                  <div className="text-xs text-slate-300 truncate">{a.title}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (target.type === 'zone') {
    const z = ZONES[target.zoneId];
    const zoneAnomalies = ANOMALIES.filter((a) => z.anomalyIds.includes(a.id));
    const zoneNpcs = STAFF_NPCS.filter((n) => n.zoneId === target.zoneId);

    return (
      <div className="fixed top-20 right-5 z-20 w-[min(390px,92vw)] max-h-[calc(100vh-195px)] overflow-y-auto rounded-2xl bg-[#111824] border border-slate-700/80 shadow-2xl p-5 text-slate-100 pointer-events-auto">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="text-xs font-mono-tabular text-sky-400 mb-1">
              {z.code} · {z.subtitle}
            </div>
            <h2 className="text-base font-bold text-white leading-snug">{z.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed mb-4">{z.description}</p>

        {zoneNpcs.length > 0 && (
          <div className="space-y-2 mb-4">
            <div className="text-xs font-medium text-slate-400">Personel Bertugas</div>
            {zoneNpcs.map((npc) => (
              <button
                key={npc.id}
                type="button"
                onClick={() => onSelectNpc(npc.id)}
                className="w-full flex items-center justify-between gap-3 p-3 rounded-xl bg-[#0b111a] border border-slate-800 hover:border-sky-400/60 text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-sky-300">{npc.name}</div>
                  <div className="text-[11px] text-slate-400 truncate">{npc.role}</div>
                </div>
                <MessageSquare className="w-4 h-4 text-sky-400 shrink-0" />
              </button>
            ))}
          </div>
        )}

        {zoneAnomalies.length > 0 ? (
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-400">
              Temuan Anomali pada Zona Ini
            </div>
            {zoneAnomalies.map((a) => {
              const resolved = resolvedIds.has(a.id);
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => onSelectAnomaly(a.id)}
                  className="w-full flex items-center justify-between gap-3 p-3 rounded-xl bg-[#0b111a] border border-slate-800 hover:border-amber-400/60 text-left transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-mono-tabular mb-0.5">
                      <span
                        className="w-2 h-2 rounded-sm"
                        style={{ backgroundColor: resolved ? '#10b981' : a.accentColor }}
                      />
                      <span className="text-white font-semibold">{a.code}</span>
                      <span className="text-slate-400">· {formatIDR(a.dampakMoneter)}</span>
                    </div>
                    <div className="text-xs text-slate-300 truncate">{a.title}</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl bg-[#0b111a] border border-slate-800 p-3 text-xs text-slate-300 space-y-1.5">
            <div className="flex items-center gap-2 text-indigo-300 font-semibold">
              <ShieldAlert className="w-4 h-4" />
              <span>Hub Phase III &amp; Neraca Audited 2023</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              Pilar 3D menampilkan Pendapatan Bersih Rp16,45 M, HPP Rp11,20 M, Laba Bersih Rp2,08 M,
              Piutang Bersih Rp3,18 M, dan Total Aset Rp17,86 M.
            </p>
          </div>
        )}
      </div>
    );
  }

  // Client Node Inspector
  const client = CLIENT_NODES.find((c) => c.id === target.client.id) ?? target.client;
  const relatedAnoms = ANOMALIES.filter((a) => client.relatedAnomalies.includes(a.id));

  return (
    <div className="fixed top-20 right-5 z-20 w-[min(390px,92vw)] max-h-[calc(100vh-195px)] overflow-y-auto rounded-2xl bg-[#111824] border border-slate-700/80 shadow-2xl p-5 text-slate-100 pointer-events-auto">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <div className="text-xs font-mono-tabular text-indigo-400 mb-1">
            ENTITAS PELANGGAN · PHASE III SA 505
          </div>
          <h2 className="text-base font-bold text-white">{client.name}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panel"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="rounded-xl bg-[#0b111a] border border-slate-800 p-3 text-xs space-y-2 mb-3">
        <div>
          <span className="text-slate-400">Prosedur Konfirmasi: </span>
          <span className="text-indigo-300 font-medium">{client.confirmationType}</span>
        </div>
        <p className="text-slate-300 leading-relaxed">{client.outstandingNote}</p>
      </div>

      <div className="space-y-2">
        {relatedAnoms.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => onSelectAnomaly(a.id)}
            className="w-full flex items-center justify-between gap-3 p-3 rounded-xl bg-[#0b111a] border border-slate-800 hover:border-amber-400/60 text-left transition-colors cursor-pointer"
          >
            <div>
              <div className="text-xs font-mono-tabular text-amber-300 font-semibold">
                {a.code} · {formatIDR(a.dampakMoneter)}
              </div>
              <div className="text-xs text-slate-300">{a.refTransaksi}</div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
};
