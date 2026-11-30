import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ANOMALIES,
  AUDIT_HEADER,
  CLIENT_NODES,
  FlowMode,
  formatIDR,
  LightingPreset,
  STAFF_NPCS,
  ZoneId,
  ZONES,
} from './data/auditData';
import { auditAudio } from './audio/auditAudio';
import { DioramaEngine, NearbyPrompt } from './three/DioramaEngine';
import { TitleOverlay } from './components/TitleOverlay';
import { ControlDock } from './components/ControlDock';
import {
  AnomalyInspectorModal,
  InspectorTarget,
} from './components/AnomalyInspectorModal';
import { FinancialDossierModal } from './components/FinancialDossierModal';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DioramaEngine | null>(null);

  const [started, setStarted] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [dossierOpen, setDossierOpen] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const [activeZone, setActiveZone] = useState<ZoneId>('overview');
  const [flowMode, setFlowMode] = useState<FlowMode>('full');
  const [lighting, setLighting] = useState<LightingPreset>('night_audit');
  const [exploded, setExploded] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [followAuditor, setFollowAuditor] = useState(false);
  const [muted, setMuted] = useState(false);

  const [resolvedIds, setResolvedIds] = useState<Set<string>>(() => new Set());
  const [inspectorTarget, setInspectorTarget] = useState<InspectorTarget | null>(null);
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const [nearbyPrompt, setNearbyPrompt] = useState<NearbyPrompt | null>(null);

  const handleSelectAnomaly = useCallback((anomalyId: string) => {
    const anom = ANOMALIES.find((a) => a.id === anomalyId);
    if (!anom) return;
    auditAudio.playAnomalyInspect();
    setActiveZone(anom.zoneId);
    setAutoRotate(false);
    setInspectorTarget({ type: 'anomaly', anomaly: anom });
    engineRef.current?.focusAnomaly(anom.id);
  }, []);

  const handleSelectNpc = useCallback((npcId: string) => {
    const npc = STAFF_NPCS.find((n) => n.id === npcId);
    if (!npc) return;
    auditAudio.playZoneFocus();
    setActiveZone(npc.zoneId);
    setAutoRotate(false);
    setInspectorTarget({ type: 'npc', npc });
    engineRef.current?.focusNpc(npc.id);
  }, []);

  const handleSelectZone = useCallback((zoneId: ZoneId) => {
    auditAudio.playZoneFocus();
    setActiveZone(zoneId);
    if (zoneId === 'overview') {
      setInspectorTarget(null);
    } else {
      setInspectorTarget({ type: 'zone', zoneId });
    }
    engineRef.current?.focusZone(zoneId);
  }, []);

  const handleSelectTargetFrom3D = useCallback(
    (target: { kind: 'anomaly' | 'zone' | 'client' | 'npc'; id: string; label: string } | null) => {
      if (!target) return;
      if (target.kind === 'anomaly') {
        handleSelectAnomaly(target.id);
      } else if (target.kind === 'npc') {
        handleSelectNpc(target.id);
      } else if (target.kind === 'zone') {
        handleSelectZone(target.id as ZoneId);
      } else if (target.kind === 'client') {
        const client = CLIENT_NODES.find((c) => c.id === target.id);
        if (client) {
          auditAudio.playZoneFocus();
          setAutoRotate(false);
          setInspectorTarget({ type: 'client', client });
          engineRef.current?.focusPoint(client.position, 1.95);
        }
      }
    },
    [handleSelectAnomaly, handleSelectNpc, handleSelectZone],
  );

  // Mount Three.js engine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new DioramaEngine(mount, {
      onSelectTarget: handleSelectTargetFrom3D,
      onHoverTarget: (label) => setHoverLabel(label),
      onNearbyTargetChange: (nearby) => setNearbyPrompt(nearby),
      onWalkStarted: () => setAutoRotate(false),
      onContextLost: (lost) => setContextLost(lost),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleSelectTargetFrom3D]);

  // Sync React state -> Three.js engine
  useEffect(() => {
    const selectedAnomalyId =
      inspectorTarget?.type === 'anomaly' ? inspectorTarget.anomaly.id : null;
    engineRef.current?.syncState({
      activeZone,
      flowMode,
      lighting,
      exploded,
      autoRotate,
      followAuditor,
      resolvedIds,
      selectedAnomalyId,
      phase3CutoffExpanded: flowMode === 'phase3' || flowMode === 'full',
    });
  }, [activeZone, flowMode, lighting, exploded, autoRotate, followAuditor, resolvedIds, inspectorTarget]);

  const handleTriggerNearby = useCallback(() => {
    if (!nearbyPrompt) return;
    if (nearbyPrompt.kind === 'npc') handleSelectNpc(nearbyPrompt.id);
    else handleSelectAnomaly(nearbyPrompt.id);
  }, [nearbyPrompt, handleSelectNpc, handleSelectAnomaly]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!started) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          auditAudio.playZoneFocus();
          setStarted(true);
        }
        return;
      }

      if (e.key === 'Escape') {
        if (dossierOpen) setDossierOpen(false);
        else if (inspectorTarget) setInspectorTarget(null);
      } else if (e.key.toLowerCase() === 'h') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key.toLowerCase() === 'e') {
        handleTriggerNearby();
      } else if (e.key.toLowerCase() === 'f') {
        auditAudio.playClick();
        setFollowAuditor((prev) => !prev);
      } else if (e.key === '0') {
        handleSelectZone('overview');
      } else if (['1', '2', '3', '4', '5'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (ANOMALIES[idx]) handleSelectAnomaly(ANOMALIES[idx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [started, dossierOpen, inspectorTarget, handleSelectZone, handleSelectAnomaly, handleTriggerNearby]);

  const handleResolveAnomaly = (id: string) => {
    auditAudio.playResolveChord();
    setResolvedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const handleResolveAll = () => {
    auditAudio.playResolveChord();
    setResolvedIds(new Set(ANOMALIES.map((a) => a.id)));
  };

  const handleResetAudit = () => {
    auditAudio.playClick();
    setResolvedIds(new Set());
    setExploded(0);
    setFlowMode('full');
    setAutoRotate(true);
    setFollowAuditor(false);
    setInspectorTarget(null);
    setActiveZone('overview');
    engineRef.current?.focusZone('overview');
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    auditAudio.setMuted(next);
    if (!next) auditAudio.playClick();
  };

  const resolvedAmount = ANOMALIES.filter((a) => resolvedIds.has(a.id)).reduce(
    (sum, a) => sum + a.dampakMoneter,
    0,
  );
  const remainingSalahSaji = AUDIT_HEADER.totalPotensiSalahSaji - resolvedAmount;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0b111a]">
      {/* Isolated WebGL Mount Container */}
      <div ref={canvasMountRef} className="fixed inset-0 w-full h-full" />

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b111a]/90 p-6">
          <div className="max-w-md rounded-2xl bg-[#111824] border border-slate-700 p-6 text-center space-y-3">
            <h2 className="text-base font-bold text-white">Konteks WebGL Terhenti</h2>
            <p className="text-xs text-slate-300">
              Peramban menangguhkan konteks grafis 3D. Muat ulang halaman atau tunggu pemulihan GPU.
            </p>
          </div>
        </div>
      )}

      {/* Title Screen Overlay */}
      {!started && (
        <TitleOverlay
          onStart={() => {
            auditAudio.playZoneFocus();
            setStarted(true);
          }}
        />
      )}

      {/* Active HUD (only when started) */}
      {started && (
        <>
          {/* Top-Left Minimal Brand & Risk Spec */}
          <div className="fixed top-4 left-5 z-20 pointer-events-none flex flex-col gap-0.5 rounded-xl bg-[#111824]/95 border border-slate-700/80 px-4 py-2.5 shadow-lg">
            <div className="text-xs font-semibold text-white whitespace-nowrap">
              {AUDIT_HEADER.entitas}
            </div>
            <div className="text-[11px] font-mono-tabular text-slate-400 whitespace-nowrap">
              {ZONES[activeZone].code} · CR {AUDIT_HEADER.controlRisk} · PDR{' '}
              {AUDIT_HEADER.plannedDetectionRisk}
            </div>
          </div>

          {/* Top-Right Compact Audit Tally */}
          <div className="fixed top-4 right-5 z-20 pointer-events-none flex items-center gap-4 rounded-xl bg-[#111824]/95 border border-slate-700/80 px-4 py-2.5 shadow-lg">
            <div>
              <div className="text-[10px] text-slate-400">Anomali Terkoreksi</div>
              <div className="text-xs font-mono-tabular font-semibold text-emerald-400">
                {resolvedIds.size} / 5 Temuan
              </div>
            </div>
            <div className="w-px h-6 bg-slate-800" />
            <div>
              <div className="text-[10px] text-slate-400">Sisa Salah Saji</div>
              <div className="text-xs font-mono-tabular font-semibold text-amber-300">
                {formatIDR(remainingSalahSaji)}
              </div>
            </div>
          </div>

          {/* Top-Center Hover Indicator */}
          {hoverLabel && (
            <div className="fixed top-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none rounded-lg bg-[#111824]/95 border border-amber-500/50 px-3.5 py-1.5 text-xs font-medium text-amber-200 shadow-lg whitespace-nowrap">
              {hoverLabel}
            </div>
          )}

          {/* Contextual Nearby Prompt when Lead Auditor walks near a Person or Anomaly */}
          {nearbyPrompt && !inspectorTarget && (
            <button
              type="button"
              onClick={handleTriggerNearby}
              className="fixed left-1/2 -translate-x-1/2 z-20 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs px-4 py-2 shadow-xl transition-all cursor-pointer whitespace-nowrap pointer-events-auto"
              style={{ bottom: dockCollapsed ? '60px' : '152px' }}
            >
              [E] {nearbyPrompt.label}
            </button>
          )}

          {/* Contextual 3D Target Inspector */}
          <AnomalyInspectorModal
            target={inspectorTarget}
            resolvedIds={resolvedIds}
            onClose={() => setInspectorTarget(null)}
            onSelectAnomaly={handleSelectAnomaly}
            onSelectNpc={handleSelectNpc}
            onResolveAnomaly={handleResolveAnomaly}
            onMethodMismatch={() => auditAudio.playErrorTone()}
            onInquiryAsked={() => auditAudio.playClick()}
          />

          {/* Collapsible Bottom Control Dock */}
          <ControlDock
            collapsed={dockCollapsed}
            onToggleCollapse={() => {
              auditAudio.playClick();
              setDockCollapsed((p) => !p);
            }}
            activeZone={activeZone}
            onSelectZone={handleSelectZone}
            flowMode={flowMode}
            onChangeFlowMode={(mode) => {
              auditAudio.playClick();
              setFlowMode(mode);
            }}
            lighting={lighting}
            onChangeLighting={(preset) => {
              auditAudio.playClick();
              setLighting(preset);
            }}
            exploded={exploded}
            onChangeExploded={setExploded}
            autoRotate={autoRotate}
            onToggleAutoRotate={() => {
              auditAudio.playClick();
              setAutoRotate((p) => !p);
            }}
            followAuditor={followAuditor}
            onToggleFollowAuditor={() => {
              auditAudio.playClick();
              setFollowAuditor((p) => !p);
            }}
            resolvedIds={resolvedIds}
            selectedAnomalyId={
              inspectorTarget?.type === 'anomaly' ? inspectorTarget.anomaly.id : null
            }
            selectedNpcId={inspectorTarget?.type === 'npc' ? inspectorTarget.npc.id : null}
            onSelectAnomaly={handleSelectAnomaly}
            onSelectNpc={handleSelectNpc}
            onOpenDossier={() => {
              auditAudio.playClick();
              setDossierOpen(true);
            }}
            onResetAudit={handleResetAudit}
            muted={muted}
            onToggleMute={handleToggleMute}
          />

          {/* Full KKP & Financial Statements Modal */}
          <FinancialDossierModal
            open={dossierOpen}
            onClose={() => setDossierOpen(false)}
            resolvedIds={resolvedIds}
            onJumpToAnomaly={handleSelectAnomaly}
            onResolveAll={handleResolveAll}
          />
        </>
      )}
    </div>
  );
}
