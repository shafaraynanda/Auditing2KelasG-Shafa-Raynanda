import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AuditParams,
  AuditScenarioPreset,
  BuildingKind,
  computeAuditModel,
  DEFAULT_AUDIT_PARAMS,
  DEFAULT_NDU_BLUEPRINT,
  DIORAMA_TOUR_STOPS,
  NDU_ANOMALIES,
  PlacedItem,
  ROAMING_PERSONNEL_DEFS,
  RoamingPersonDef,
  ZoneKey,
} from './data/auditData';
import { soundEngine } from './audio/soundEngine';
import {
  BuilderTool,
  CameraPreset,
  IsometricCanvas,
  IsometricCanvasHandle,
} from './components/IsometricCanvas';
import { TopHud } from './components/TopHud';
import { ZoneInspectorCard } from './components/ZoneInspectorCard';
import { BottomControlDock } from './components/BottomControlDock';
import { AuditLabDrawer, LabTab } from './components/AuditLabDrawer';

const STORAGE_KEY = 'ndu-iso-diorama-layout-v4';

function loadInitialItems(): PlacedItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_NDU_BLUEPRINT;
    const parsed = JSON.parse(raw) as PlacedItem[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Fallback cleanly to complete NDU diorama blueprint
  }
  return DEFAULT_NDU_BLUEPRINT;
}

const PROTECTED_DIORAMA_KINDS = new Set<BuildingKind>([
  'zone_office',
  'zone_warehouse',
  'zone_dock',
  'zone_retail',
  'zone_finance',
  'arm_hub',
  'stratum_vault',
  'sampling_lab',
  'eval_gate',
]);

export default function App() {
  const canvasRef = useRef<IsometricCanvasHandle | null>(null);

  // 3D Diorama & Builder State
  const [items, setItems] = useState<PlacedItem[]>(loadInitialItems);
  const [tool, setTool] = useState<BuilderTool>('inspect');
  const [activeBrush, setActiveBrush] = useState<BuildingKind>('road_tile');
  const [ghostRotation, setGhostRotation] = useState<number>(0);
  const [selectedItemId, setSelectedItemId] = useState<string | null>('ndu-z1');
  const [selectedRoamingPerson, setSelectedRoamingPerson] = useState<RoamingPersonDef | null>(null);
  const [flowPlaying, setFlowPlaying] = useState<boolean>(true);
  const [cutawayAmount, setCutawayAmount] = useState<number>(0);
  const [nightMode, setNightMode] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [isPerspective, setIsPerspective] = useState<boolean>(false);
  const [labelsVisible, setLabelsVisible] = useState<boolean>(true);
  const [tourIndex, setTourIndex] = useState<number>(0);

  // UI Visibility & Lab Modal
  const [hudHidden, setHudHidden] = useState<boolean>(false);
  const [labOpen, setLabOpen] = useState<boolean>(false);
  const [labTab, setLabTab] = useState<LabTab>('lane1');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Chapter 17 & NDU Operational Audit State
  const [auditParams, setAuditParams] = useState<AuditParams>(DEFAULT_AUDIT_PARAMS);
  const [resolvedAnomalies, setResolvedAnomalies] = useState<string[]>([]);
  const [testedZones, setTestedZones] = useState<string[]>([]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3400);
    return () => clearTimeout(t);
  }, [toastMsg]);

  // Persist builder grid layout
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const unresolvedAnomalies = useMemo(
    () => NDU_ANOMALIES.filter((a) => !resolvedAnomalies.includes(a.id)),
    [resolvedAnomalies]
  );

  const unresolvedZones = useMemo(
    () => Array.from(new Set(unresolvedAnomalies.map((a) => a.zoneKey))),
    [unresolvedAnomalies]
  );

  const auditModel = useMemo(
    () => computeAuditModel(auditParams, unresolvedAnomalies),
    [auditParams, unresolvedAnomalies]
  );

  const stratumShares = useMemo<[number, number, number]>(() => {
    const denom = Math.max(1, auditModel.totalPop);
    return [
      auditModel.s1Total / denom,
      auditModel.s2Total / denom,
      auditModel.s3Total / denom,
    ];
  }, [auditModel.s1Total, auditModel.s2Total, auditModel.s3Total, auditModel.totalPop]);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedItemId) || null,
    [items, selectedItemId]
  );

  // Builder Mutations
  const handlePlaceAt = useCallback(
    (gx: number, gz: number) => {
      const newItem: PlacedItem = {
        id: `item-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        kind: activeBrush,
        gx,
        gz,
        rotation: ghostRotation,
      };
      setItems((prev) => [...prev, newItem]);
      setSelectedRoamingPerson(null);
      setSelectedItemId(newItem.id);
      soundEngine.playPlace();
    },
    [activeBrush, ghostRotation]
  );

  const handleMoveItemTo = useCallback(
    (id: string, gx: number, gz: number) => {
      setItems((prev) => prev.map((it) => (it.id === id ? { ...it, gx, gz } : it)));
      soundEngine.playPlace();
      showToast(`Objek dipindahkan ke koordinat (${gx}, ${gz}).`);
    },
    [showToast]
  );

  const handleRotateItem = useCallback((id: string) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, rotation: (it.rotation + 1) % 4 } : it))
    );
    soundEngine.playRotate();
  }, []);

  const handleDeleteItem = useCallback(
    (id: string) => {
      setItems((prev) => prev.filter((it) => it.id !== id));
      if (selectedItemId === id) setSelectedItemId(null);
      soundEngine.playDelete();
    },
    [selectedItemId]
  );

  const handleResetBlueprint = useCallback(() => {
    setItems(DEFAULT_NDU_BLUEPRINT);
    setSelectedRoamingPerson(null);
    setSelectedItemId('ndu-z1');
    setTourIndex(0);
    canvasRef.current?.focusPreset('iso');
    soundEngine.playSuccess();
    showToast('Diorama lengkap 5 Zona PT NDU, 4 Stasiun Bab 17 & Tim Personel dipulihkan.');
  }, [showToast]);

  const handleClearCustom = useCallback(() => {
    setItems((prev) => prev.filter((it) => PROTECTED_DIORAMA_KINDS.has(it.kind)));
    soundEngine.playDelete();
    showToast('Infrastruktur & armada kustom dibersihkan; 5 Zona & 4 Stasiun Bab 17 dipertahankan.');
  }, [showToast]);

  // Guided Diorama Tour
  const handleStepTour = useCallback(
    (dir: -1 | 1) => {
      const nextIdx = (tourIndex + dir + DIORAMA_TOUR_STOPS.length) % DIORAMA_TOUR_STOPS.length;
      setTourIndex(nextIdx);
      const stop = DIORAMA_TOUR_STOPS[nextIdx];
      setSelectedRoamingPerson(null);
      canvasRef.current?.focusPreset(stop.preset);
      if (stop.itemId) {
        const found = items.find((it) => it.id === stop.itemId);
        setSelectedItemId(found ? found.id : null);
      } else {
        setSelectedItemId(null);
      }
      soundEngine.playSelect();
      showToast(`${stop.label}: ${stop.caption}`);
    },
    [tourIndex, items, showToast]
  );

  // Audit & Scenario Actions
  const handleUpdateParams = useCallback((patch: Partial<AuditParams>) => {
    setAuditParams((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleApplyScenario = useCallback(
    (preset: AuditScenarioPreset) => {
      if (preset === 'normal') {
        setAuditParams({
          ...DEFAULT_AUDIT_PARAMS,
          preset: 'normal',
        });
        soundEngine.playSuccess();
        showToast('Skenario Normal Acuan Bab 17 aktif ($2.140 ≤ $15.000).');
      } else if (preset === 'strata') {
        setAuditParams({
          ...DEFAULT_AUDIT_PARAMS,
          preset: 'strata',
          evalMethod: 'stratified',
          pointEstimateOverride: 6589,
          samplingRiskAllowance: 5000,
        });
        soundEngine.playSuccess();
        showToast('Skenario Terstratifikasi Tabel 17-1 aktif ($6.589 + $5.000 ≤ $15.000).');
      } else if (preset === 'reject_sys') {
        setAuditParams({
          ...DEFAULT_AUDIT_PARAMS,
          preset: 'reject_sys',
          cr: 85,
          sap: 'poor',
          evalMethod: 'stratified',
          pointEstimateOverride: 9800,
          samplingRiskAllowance: 6400,
          isSystemicError: true,
        });
        soundEngine.playAlert();
        showToast('Populasi DITOLAK (> TM): Gerbang L14 & Feedback Loop C menyala aktif di 3D!');
      } else if (preset === 'reject_mus') {
        setAuditParams({
          ...DEFAULT_AUDIT_PARAMS,
          preset: 'reject_mus',
          samplingMode: 'mus',
          evalMethod: 'mus',
          pointEstimateOverride: 2140,
          samplingRiskAllowance: 49159,
          isSystemicError: false,
        });
        soundEngine.playAlert();
        showToast('MUS UMB $51.299 > TM $15.000: Feedback Loop B ke Pos Fase II aktif di 3D!');
      }
    },
    [showToast]
  );

  const handleResolveAnomaly = useCallback(
    (id: string) => {
      setResolvedAnomalies((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
        if (exists) {
          soundEngine.playAlert();
          showToast('Status anomali dibuka kembali untuk inspeksi.');
        } else {
          soundEngine.playSuccess();
          showToast('Jurnal penyesuaian audit dicatat; suar peringatan 3D diperbarui.');
        }
        return next;
      });
    },
    [showToast]
  );

  const handleRunZoneTest = useCallback(
    (zoneKey: string) => {
      setTestedZones((prev) => (prev.includes(zoneKey) ? prev : [...prev, zoneKey]));
      soundEngine.playSuccess();
      showToast(`Prosedur pengujian audit ${zoneKey.toUpperCase()} selesai dieksekusi.`);
    },
    [showToast]
  );

  const handleTriggerLoopB = useCallback(() => {
    setAuditParams((prev) => ({
      ...prev,
      preset: 'normal',
      samplingMode: 'nonstat',
      evalMethod: 'nonstat',
      tm: Math.max(12000, prev.tm),
      epm: 500,
      pointEstimateOverride: 2140,
      samplingRiskAllowance: 3800,
      isSystemicError: false,
      sampleSeed: prev.sampleSeed + 7,
    }));
    setLabTab('fase2');
    soundEngine.playSuccess();
    showToast('Loop B Dieksekusi: Sampel Fase II diperluas & ditarik ulang -> UMB turun di bawah TM.');
  }, [showToast]);

  const handleTriggerLoopC = useCallback(() => {
    setAuditParams((prev) => ({
      ...prev,
      cr: 100,
      autoAria: false,
      manualAria: 5,
      sap: 'poor',
    }));
    setLabTab('lane1');
    soundEngine.playAlert();
    showToast('Loop C Dieksekusi: CR direvisi naik 100%, ARIA diturunkan ke 5% (CF = 3.00) di Hub ARM.');
  }, [showToast]);

  const handleFocusZone = useCallback(
    (zk: ZoneKey) => {
      setSelectedRoamingPerson(null);
      canvasRef.current?.focusPreset(zk);
      const zoneBuilding = items.find((i) => i.kind === ZONE_TO_KIND[zk]);
      if (zoneBuilding) setSelectedItemId(zoneBuilding.id);
      soundEngine.playSelect();
    },
    [items]
  );

  const handleFocusRoaming = useCallback(
    (roamingId: string) => {
      const def = ROAMING_PERSONNEL_DEFS.find((r) => r.id === roamingId) || null;
      setSelectedItemId(null);
      setSelectedRoamingPerson(def);
      canvasRef.current?.focusRoaming(roamingId);
      soundEngine.playSelect();
    },
    []
  );

  const handleTriggerPersonDuty = useCallback(
    (label: string, zk: ZoneKey) => {
      setTestedZones((prev) => (prev.includes(zk) ? prev : [...prev, zk]));
      soundEngine.playSuccess();
      showToast(`${label} mengeksekusi prosedur inspeksi lapangan di ${zk.toUpperCase()}.`);
    },
    [showToast]
  );

  const handleOpenLabTab = useCallback((tab: LabTab) => {
    setLabTab(tab);
    setLabOpen(true);
    soundEngine.playSelect();
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'h') {
        setHudHidden((v) => !v);
      } else if (key === 'l') {
        setLabelsVisible((v) => !v);
      } else if (key === ' ') {
        e.preventDefault();
        setFlowPlaying((v) => !v);
      } else if (key === 'r') {
        if (tool === 'place') {
          setGhostRotation((r) => (r + 1) % 4);
          soundEngine.playRotate();
        } else if (selectedItemId) {
          handleRotateItem(selectedItemId);
        }
      } else if (key === 'delete' || key === 'backspace') {
        if (selectedItemId && !labOpen) {
          handleDeleteItem(selectedItemId);
        }
      } else if (key === 'escape') {
        if (labOpen) setLabOpen(false);
        else {
          setSelectedItemId(null);
          setSelectedRoamingPerson(null);
        }
      } else if (key === '0') {
        canvasRef.current?.focusPreset('iso');
      } else if (key === '1') {
        handleFocusZone('z1');
      } else if (key === '2') {
        handleFocusZone('z2');
      } else if (key === '3') {
        handleFocusZone('z3');
      } else if (key === '4') {
        handleFocusZone('z4');
      } else if (key === '5') {
        handleFocusZone('z5');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tool, selectedItemId, labOpen, handleRotateItem, handleDeleteItem, handleFocusZone]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0b1116] select-none">
      {/* Full-Bleed Interactive 3D Isometric Diorama */}
      <IsometricCanvas
        ref={canvasRef}
        items={items}
        tool={tool}
        activeBrush={activeBrush}
        ghostRotation={ghostRotation}
        selectedItemId={selectedItemId}
        selectedRoamingId={selectedRoamingPerson?.id ?? null}
        flowPlaying={flowPlaying}
        cutawayAmount={cutawayAmount}
        nightMode={nightMode}
        isPerspective={isPerspective}
        labelsVisible={labelsVisible && !hudHidden && !labOpen}
        aar={auditParams.aar}
        ir={auditParams.ir}
        cr={auditParams.cr}
        stratumShares={stratumShares}
        isPopulationAccepted={auditModel.isAccepted}
        feedbackMode={auditModel.feedbackMode}
        unresolvedZones={unresolvedZones}
        onSelectItem={(item) => {
          setSelectedItemId(item ? item.id : null);
          if (item) {
            setSelectedRoamingPerson(null);
            soundEngine.playSelect();
          }
        }}
        onSelectRoamingPerson={(person) => {
          setSelectedRoamingPerson(person);
          if (person) {
            setSelectedItemId(null);
            soundEngine.playSelect();
          }
        }}
        onPlaceAt={handlePlaceAt}
        onMoveItemTo={handleMoveItemTo}
        onRotateItem={handleRotateItem}
        onDeleteItem={handleDeleteItem}
      />

      {/* Top HUD */}
      <TopHud
        model={auditModel}
        tm={auditParams.tm}
        resolvedAnomalies={resolvedAnomalies}
        hudHidden={hudHidden}
        labOpen={labOpen}
        onToggleHud={() => setHudHidden((v) => !v)}
        onToggleLab={() => setLabOpen((v) => !v)}
      />

      {/* Non-blocking Status Feedback Toast */}
      {toastMsg && !hudHidden && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed left-1/2 top-24 z-30 -translate-x-1/2 rounded-lg border border-[#59c8d8]/60 bg-[#0e151b]/95 px-4 py-2 text-xs font-medium text-[#eef4f7] shadow-xl"
        >
          {toastMsg}
        </div>
      )}

      {/* Contextual Zone / Audit Station / Personnel Inspector */}
      {!hudHidden && !labOpen && (
        <ZoneInspectorCard
          selectedItem={selectedItem}
          selectedRoamingPerson={selectedRoamingPerson}
          auditModel={auditModel}
          tm={auditParams.tm}
          resolvedAnomalies={resolvedAnomalies}
          testedZones={testedZones}
          onClose={() => {
            setSelectedItemId(null);
            setSelectedRoamingPerson(null);
          }}
          onRotateItem={handleRotateItem}
          onDeleteItem={handleDeleteItem}
          onResolveAnomaly={handleResolveAnomaly}
          onRunZoneTest={handleRunZoneTest}
          onFocusZone={handleFocusZone}
          onFocusRoaming={handleFocusRoaming}
          onTriggerPersonDuty={handleTriggerPersonDuty}
          onOpenLabTab={handleOpenLabTab}
        />
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      <BottomControlDock
        hudHidden={hudHidden}
        tool={tool}
        activeBrush={activeBrush}
        ghostRotation={ghostRotation}
        flowPlaying={flowPlaying}
        cutawayAmount={cutawayAmount}
        nightMode={nightMode}
        muted={muted}
        isPerspective={isPerspective}
        labelsVisible={labelsVisible}
        tourIndex={tourIndex}
        activeScenario={auditParams.preset}
        onChangeTool={setTool}
        onSelectBrush={setActiveBrush}
        onRotateGhost={() => {
          setGhostRotation((r) => (r + 1) % 4);
          soundEngine.playRotate();
        }}
        onResetBlueprint={handleResetBlueprint}
        onClearCustom={handleClearCustom}
        onFocusPreset={(p: CameraPreset) => {
          canvasRef.current?.focusPreset(p);
          soundEngine.playSelect();
        }}
        onZoomBy={(f) => canvasRef.current?.zoomBy(f)}
        onTogglePerspective={() => setIsPerspective((v) => !v)}
        onToggleLabels={() => setLabelsVisible((v) => !v)}
        onStepTour={handleStepTour}
        onToggleFlow={() => setFlowPlaying((v) => !v)}
        onChangeCutaway={setCutawayAmount}
        onToggleNight={() => setNightMode((v) => !v)}
        onToggleMute={() => {
          const next = !muted;
          setMuted(next);
          soundEngine.setMuted(next);
        }}
        onCapturePng={() => canvasRef.current?.capturePng()}
        onApplyScenario={handleApplyScenario}
        onOpenLab={() => setLabOpen(true)}
      />

      {/* Comprehensive Interactive Chapter 17 & NDU Audit Lab Modal */}
      <AuditLabDrawer
        open={labOpen}
        activeTab={labTab}
        params={auditParams}
        model={auditModel}
        resolvedAnomalies={resolvedAnomalies}
        testedZones={testedZones}
        onClose={() => setLabOpen(false)}
        onChangeTab={setLabTab}
        onUpdateParams={handleUpdateParams}
        onApplyPreset={handleApplyScenario}
        onResetAll={() => {
          setAuditParams(DEFAULT_AUDIT_PARAMS);
          setResolvedAnomalies([]);
          setTestedZones([]);
          soundEngine.playSuccess();
          showToast('Seluruh parameter Bab 17 & anomali NDU dikembalikan ke acuan awal.');
        }}
        onRerollSample={() => {
          setAuditParams((prev) => ({ ...prev, sampleSeed: prev.sampleSeed + 13 }));
          soundEngine.playSelect();
        }}
        onResolveAnomaly={handleResolveAnomaly}
        onFocusZone={handleFocusZone}
        onTriggerLoopB={handleTriggerLoopB}
        onTriggerLoopC={handleTriggerLoopC}
      />
    </main>
  );
}

const ZONE_TO_KIND: Record<ZoneKey, BuildingKind> = {
  z1: 'zone_office',
  z2: 'zone_warehouse',
  z3: 'zone_dock',
  z4: 'zone_retail',
  z5: 'zone_finance',
};
