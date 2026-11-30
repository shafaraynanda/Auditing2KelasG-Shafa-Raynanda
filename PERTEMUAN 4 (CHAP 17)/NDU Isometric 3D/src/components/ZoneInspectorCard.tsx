import React from 'react';
import {
  AUDIT_STATION_DETAILS,
  BUILDABLE_CATALOG,
  ComputedAuditModel,
  formatIdr,
  formatUsd,
  NDU_ANOMALIES,
  NDU_ZONES,
  PERSONNEL_PROFILES,
  PersonnelKind,
  PlacedItem,
  ROAMING_PERSONNEL_DEFS,
  RoamingPersonDef,
  ZoneKey,
} from '../data/auditData';
import { LabTab } from './AuditLabDrawer';
import {
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  Trash2,
  X,
  ClipboardCheck,
  SlidersHorizontal,
  UserCheck,
  Navigation,
} from 'lucide-react';

interface ZoneInspectorCardProps {
  selectedItem: PlacedItem | null;
  selectedRoamingPerson: RoamingPersonDef | null;
  auditModel: ComputedAuditModel;
  tm: number;
  resolvedAnomalies: string[];
  testedZones: string[];
  onClose: () => void;
  onRotateItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onResolveAnomaly: (anomalyId: string) => void;
  onRunZoneTest: (zoneKey: string) => void;
  onFocusZone: (zoneKey: ZoneKey) => void;
  onFocusRoaming: (roamingId: string) => void;
  onTriggerPersonDuty: (label: string, zoneKey: ZoneKey) => void;
  onOpenLabTab: (tab: LabTab) => void;
}

export const ZoneInspectorCard: React.FC<ZoneInspectorCardProps> = ({
  selectedItem,
  selectedRoamingPerson,
  auditModel,
  tm,
  resolvedAnomalies,
  testedZones,
  onClose,
  onRotateItem,
  onDeleteItem,
  onResolveAnomaly,
  onRunZoneTest,
  onFocusZone,
  onFocusRoaming,
  onTriggerPersonDuty,
  onOpenLabTab,
}) => {
  if (!selectedItem && !selectedRoamingPerson) return null;

  if (selectedRoamingPerson) {
    const profile = PERSONNEL_PROFILES[selectedRoamingPerson.kind];
    const targetZoneDetail = NDU_ZONES[selectedRoamingPerson.targetZone];
    const isDutyDone = testedZones.includes(selectedRoamingPerson.targetZone);

    return (
      <aside className="pointer-events-auto fixed right-4 top-24 z-20 max-h-[calc(100vh-14rem)] w-[355px] max-w-[calc(100vw-2rem)] overflow-y-auto custom-scroll rounded-xl border border-[#243642] bg-[#0e151b]/95 p-4 shadow-2xl">
        <div className="flex items-start justify-between gap-2 border-b border-[#243642] pb-3">
          <div>
            <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#59c8d8]">
              PERSONEL PATROLI AKTIF · {profile.badgeCode}
            </div>
            <h2 className="font-display mt-0.5 text-base font-bold text-[#eef4f7]">
              {selectedRoamingPerson.name}
            </h2>
            <div className="mt-0.5 text-xs font-medium text-[#98aebc]">
              {selectedRoamingPerson.roleLabel}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#98aebc] hover:bg-[#142029] hover:text-[#eef4f7]"
            aria-label="Tutup inspektor personel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 space-y-3 text-xs">
          <div className="rounded-lg border border-[#243642] bg-[#0b1116] p-2.5">
            <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#98aebc]">
              Tugas Lapangan Berjalan
            </div>
            <p className="mt-1 leading-relaxed text-[#eef4f7]">{selectedRoamingPerson.statusMsg}</p>
          </div>

          <div className="rounded-lg border border-[#243642] bg-[#0b1116] p-2.5">
            <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#98aebc]">
              Departemen & Fokus Audit
            </div>
            <div className="mt-1 font-medium text-[#59c8d8]">{profile.department}</div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#98aebc]">{profile.activeDuty}</p>
            <div className="mt-2 font-mono-num text-[11px] text-[#e6b44c]">
              Target Zona: {targetZoneDetail.code} — {targetZoneDetail.name}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onFocusRoaming(selectedRoamingPerson.id)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#375162] bg-[#142029] px-2.5 py-2 text-[11px] font-semibold text-[#eef4f7] hover:border-[#59c8d8]"
            >
              <Navigation className="h-3.5 w-3.5 text-[#59c8d8]" />
              Lacak Personel
            </button>
            <button
              type="button"
              onClick={() => onFocusZone(selectedRoamingPerson.targetZone)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#375162] bg-[#142029] px-2.5 py-2 text-[11px] font-semibold text-[#eef4f7] hover:border-[#59c8d8]"
            >
              Buka {targetZoneDetail.code}
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              onTriggerPersonDuty(selectedRoamingPerson.name, selectedRoamingPerson.targetZone)
            }
            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              isDutyDone
                ? 'border-[#6bd490]/50 bg-[#13291d] text-[#6bd490]'
                : 'border-[#59c8d8] bg-[#163840] text-[#c7f0f7] hover:bg-[#1e4c56]'
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" />
            {isDutyDone
              ? `Inspeksi ${targetZoneDetail.code} Selesai Diverifikasi`
              : `Jalankan Inspeksi Personel (${targetZoneDetail.code})`}
          </button>

          <button
            type="button"
            onClick={() => onOpenLabTab(selectedRoamingPerson.labTab)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#243642] bg-[#0b1116] px-3 py-2 text-xs font-semibold text-[#eef4f7] hover:border-[#59c8d8]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#59c8d8]" />
            Buka Modul Bab 17 Terkait
          </button>

          <div className="border-t border-[#243642] pt-2.5">
            <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#98aebc]">
              Personel Patroli Lainnya
            </div>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              {ROAMING_PERSONNEL_DEFS.filter((r) => r.id !== selectedRoamingPerson.id).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onFocusRoaming(r.id)}
                  className="rounded-md border border-[#243642] bg-[#111a21] px-2 py-1.5 text-left text-[11px] font-medium text-[#eef4f7] hover:border-[#59c8d8]"
                >
                  <div className="truncate font-semibold">{r.name.split(',')[0]}</div>
                  <div className="truncate text-[10px] text-[#98aebc]">{r.targetZone.toUpperCase()}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>
    );
  }

  if (!selectedItem) return null;

  const catalog = BUILDABLE_CATALOG.find((c) => c.kind === selectedItem.kind);
  const zoneInfo = catalog?.zoneKey ? NDU_ZONES[catalog.zoneKey] : null;
  const stationInfo = catalog?.stationKey ? AUDIT_STATION_DETAILS[catalog.stationKey] : null;
  const personnelProfile =
    selectedItem.kind in PERSONNEL_PROFILES
      ? PERSONNEL_PROFILES[selectedItem.kind as PersonnelKind]
      : null;
  const zoneAnomalies = zoneInfo
    ? NDU_ANOMALIES.filter((a) => a.zoneKey === zoneInfo.zoneKey)
    : [];
  const isZoneTested = zoneInfo ? testedZones.includes(zoneInfo.zoneKey) : false;

  return (
    <aside className="pointer-events-auto fixed right-4 top-24 z-20 max-h-[calc(100vh-14rem)] w-[355px] max-w-[calc(100vw-2rem)] overflow-y-auto custom-scroll rounded-xl border border-[#243642] bg-[#0e151b]/95 p-4 shadow-2xl">
      <div className="flex items-start justify-between gap-2 border-b border-[#243642] pb-3">
        <div>
          <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#59c8d8]">
            {zoneInfo
              ? `${zoneInfo.code} · ${zoneInfo.dept}`
              : stationInfo
                ? `${stationInfo.code} · ${stationInfo.phaseRef}`
                : personnelProfile
                  ? personnelProfile.badgeCode
                  : 'OBJEK DIORAMA 3D'}
          </div>
          <h2 className="font-display mt-0.5 text-base font-bold text-[#eef4f7]">
            {zoneInfo
              ? zoneInfo.name
              : stationInfo
                ? stationInfo.name
                : personnelProfile
                  ? personnelProfile.roleTitle
                  : catalog?.label || selectedItem.kind}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1.5 text-[#98aebc] hover:bg-[#142029] hover:text-[#eef4f7]"
          aria-label="Tutup inspektor"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Position & Builder Actions */}
      <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-[#243642] bg-[#0b1116] px-3 py-2 text-xs">
        <span className="font-mono-num text-[#98aebc]">
          Grid ({selectedItem.gx}, {selectedItem.gz}) · Rotasi {selectedItem.rotation * 90}°
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onRotateItem(selectedItem.id)}
            className="inline-flex items-center gap-1 rounded border border-[#375162] bg-[#142029] px-2 py-1 text-[11px] font-medium text-[#eef4f7] hover:border-[#59c8d8]"
            title="Putar 90° (R)"
          >
            <RotateCw className="h-3 w-3" />
            Putar
          </button>
          <button
            type="button"
            onClick={() => onDeleteItem(selectedItem.id)}
            className="inline-flex items-center gap-1 rounded border border-[#5a2929] bg-[#241315] px-2 py-1 text-[11px] font-medium text-[#f06565] hover:border-[#f06565]"
            title="Hapus objek (Del)"
          >
            <Trash2 className="h-3 w-3" />
            Hapus
          </button>
        </div>
      </div>

      {!zoneInfo && !stationInfo && !personnelProfile && catalog && (
        <p className="mt-3 text-xs leading-relaxed text-[#98aebc]">{catalog.description}</p>
      )}

      {personnelProfile && (
        <div className="mt-3 space-y-3 text-xs">
          <div className="rounded-lg border border-[#243642] bg-[#0b1116] p-2.5">
            <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#98aebc]">
              Unit Kerja & Tugas Aktif
            </div>
            <div className="mt-1 font-medium text-[#59c8d8]">{personnelProfile.department}</div>
            <p className="mt-1 leading-relaxed text-[#eef4f7]">{personnelProfile.activeDuty}</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onFocusZone(personnelProfile.targetZone)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#375162] bg-[#142029] px-2.5 py-2 text-[11px] font-semibold text-[#eef4f7] hover:border-[#59c8d8]"
            >
              Fokus {NDU_ZONES[personnelProfile.targetZone].code}
            </button>
            <button
              type="button"
              onClick={() => onOpenLabTab(personnelProfile.labTab)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#375162] bg-[#142029] px-2.5 py-2 text-[11px] font-semibold text-[#eef4f7] hover:border-[#59c8d8]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#59c8d8]" />
              Lab Bab 17
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              onTriggerPersonDuty(personnelProfile.roleTitle, personnelProfile.targetZone)
            }
            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              testedZones.includes(personnelProfile.targetZone)
                ? 'border-[#6bd490]/50 bg-[#13291d] text-[#6bd490]'
                : 'border-[#59c8d8] bg-[#163840] text-[#c7f0f7] hover:bg-[#1e4c56]'
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" />
            {testedZones.includes(personnelProfile.targetZone)
              ? `Prosedur Zona ${NDU_ZONES[personnelProfile.targetZone].code} Selesai`
              : `Tugaskan Cek Lapangan (${NDU_ZONES[personnelProfile.targetZone].code})`}
          </button>
        </div>
      )}

      {stationInfo && (
        <div className="mt-3 space-y-3 text-xs">
          <p className="leading-relaxed text-[#eef4f7]">{stationInfo.summary}</p>

          <div className="rounded-lg border border-[#243642] bg-[#0b1116] p-2.5">
            <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#98aebc]">
              Telemetri Langsung Diorama 3D
            </div>
            {stationInfo.stationKey === 'arm_hub' && (
              <div className="font-mono-num mt-1.5 grid grid-cols-3 gap-1.5 text-center">
                <div className="rounded bg-[#142029] p-1.5">
                  <div className="text-[10px] text-[#98aebc]">PDR</div>
                  <div className="font-bold text-[#59c8d8]">{auditModel.pdr}%</div>
                </div>
                <div className="rounded bg-[#142029] p-1.5">
                  <div className="text-[10px] text-[#98aebc]">ARIA</div>
                  <div className="font-bold text-[#eef4f7]">{auditModel.aria}%</div>
                </div>
                <div className="rounded bg-[#142029] p-1.5">
                  <div className="text-[10px] text-[#98aebc]">CF</div>
                  <div className="font-bold text-[#6bd490]">{auditModel.cf.toFixed(2)}</div>
                </div>
              </div>
            )}
            {stationInfo.stationKey === 'stratum_vault' && (
              <div className="font-mono-num mt-1.5 grid grid-cols-3 gap-1.5 text-center">
                <div className="rounded bg-[#142029] p-1.5">
                  <div className="text-[10px] text-[#e6b44c]">S1 ({auditModel.s1Count})</div>
                  <div className="font-bold text-[#eef4f7]">{formatUsd(auditModel.s1Total)}</div>
                </div>
                <div className="rounded bg-[#142029] p-1.5">
                  <div className="text-[10px] text-[#59c8d8]">S2 ({auditModel.s2Count})</div>
                  <div className="font-bold text-[#eef4f7]">{formatUsd(auditModel.s2Total)}</div>
                </div>
                <div className="rounded bg-[#142029] p-1.5">
                  <div className="text-[10px] text-[#6bd490]">S3 ({auditModel.s3Count})</div>
                  <div className="font-bold text-[#eef4f7]">{formatUsd(auditModel.s3Total)}</div>
                </div>
              </div>
            )}
            {stationInfo.stationKey === 'sampling_lab' && (
              <div className="font-mono-num mt-1.5 grid grid-cols-3 gap-1.5 text-center">
                <div className="rounded bg-[#142029] p-1.5">
                  <div className="text-[10px] text-[#98aebc]">Sampel n</div>
                  <div className="font-bold text-[#6bd490]">{auditModel.n}</div>
                </div>
                <div className="rounded bg-[#142029] p-1.5">
                  <div className="text-[10px] text-[#98aebc]">S2 / S3</div>
                  <div className="font-bold text-[#59c8d8]">
                    {auditModel.nS2} / {auditModel.nS3}
                  </div>
                </div>
                <div className="rounded bg-[#142029] p-1.5">
                  <div className="text-[10px] text-[#98aebc]">Netto Uji</div>
                  <div className="font-bold text-[#e6b44c]">$389</div>
                </div>
              </div>
            )}
            {stationInfo.stationKey === 'eval_gate' && (
              <div className="font-mono-num mt-1.5 grid grid-cols-2 gap-1.5 text-center">
                <div className="rounded bg-[#142029] p-1.5">
                  <div className="text-[10px] text-[#98aebc]">Batas Atas (UMB)</div>
                  <div
                    className={`font-bold ${
                      auditModel.isAccepted ? 'text-[#6bd490]' : 'text-[#f06565]'
                    }`}
                  >
                    {formatUsd(auditModel.upperBound)}
                  </div>
                </div>
                <div className="rounded bg-[#142029] p-1.5">
                  <div className="text-[10px] text-[#98aebc]">Ambang TM</div>
                  <div className="font-bold text-[#59c8d8]">{formatUsd(tm)}</div>
                </div>
              </div>
            )}
          </div>

          <ul className="list-disc space-y-1 pl-4 text-[11px] text-[#98aebc]">
            {stationInfo.keyMetrics.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => onOpenLabTab(stationInfo.labTab)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#59c8d8] bg-[#163840] px-3 py-2 text-xs font-semibold text-[#c7f0f7] hover:bg-[#1e4c56]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Buka Modul di Lab Audit
          </button>
        </div>
      )}

      {zoneInfo && (
        <div className="mt-3 space-y-3 text-xs">
          <p className="leading-relaxed text-[#eef4f7]">{zoneInfo.activities}</p>

          <div className="rounded-lg border border-[#243642] bg-[#0b1116] p-2.5">
            <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#98aebc]">
              Siklus & Asersi Audit Arens
            </div>
            <div className="mt-1 font-medium text-[#59c8d8]">{zoneInfo.cycle}</div>
            <div className="mt-1 text-[#98aebc]">Asersi: {zoneInfo.assertions.join(' · ')}</div>
          </div>

          <div className="rounded-lg border border-[#243642] bg-[#0b1116] p-2.5">
            <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#98aebc]">
              Dokumen & Rekam Data Utama
            </div>
            <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[#eef4f7]">
              {zoneInfo.documents.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-[#243642] bg-[#0b1116] p-2.5">
            <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#98aebc]">
              Prosedur Audit Lapangan
            </div>
            <p className="mt-1 text-[#98aebc]">{zoneInfo.auditProcedure}</p>
            <button
              type="button"
              onClick={() => onRunZoneTest(zoneInfo.zoneKey)}
              className={`mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                isZoneTested
                  ? 'border-[#6bd490]/50 bg-[#13291d] text-[#6bd490]'
                  : 'border-[#59c8d8] bg-[#163840] text-[#c7f0f7] hover:bg-[#1e4c56]'
              }`}
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              {isZoneTested ? 'Prosedur Uji Zona Selesai' : 'Jalankan Prosedur Uji Zona'}
            </button>
          </div>

          {zoneAnomalies.length > 0 && (
            <div className="space-y-2 border-t border-[#243642] pt-2.5">
              <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#e6b44c]">
                Temuan Anomali Audit PT NDU
              </div>
              {zoneAnomalies.map((anom) => {
                const resolved = resolvedAnomalies.includes(anom.id);
                return (
                  <div
                    key={anom.id}
                    className={`rounded-lg border p-2.5 ${
                      resolved
                        ? 'border-[#6bd490]/40 bg-[#112219]'
                        : 'border-[#f06565]/50 bg-[#251316]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-[#eef4f7]">{anom.customer}</span>
                      <span className="font-mono-num whitespace-nowrap font-bold text-[#e6b44c]">
                        {formatIdr(anom.amountIdr)}
                      </span>
                    </div>
                    <div className="mt-0.5 font-medium text-[#98aebc]">{anom.title}</div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#98aebc]">{anom.detail}</p>
                    <button
                      type="button"
                      onClick={() => onResolveAnomaly(anom.id)}
                      className={`mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-semibold ${
                        resolved
                          ? 'border-[#6bd490]/40 bg-[#153122] text-[#6bd490]'
                          : 'border-[#e6b44c] bg-[#362811] text-[#f5d37d] hover:bg-[#473416]'
                      }`}
                    >
                      {resolved ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Koreksi Audit Dicatat (Klik untuk Buka Lagi)
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Catat Penyesuaian Audit ({formatIdr(anom.amountIdr)})
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
