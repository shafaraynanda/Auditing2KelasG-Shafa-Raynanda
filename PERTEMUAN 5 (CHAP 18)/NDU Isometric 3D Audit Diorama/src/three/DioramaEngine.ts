import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ANOMALIES,
  FlowMode,
  LightingPreset,
  STAFF_NPCS,
  ZoneId,
  ZONES,
} from '../data/auditData';
import { createDioramaMaterials } from './materials';
import { buildDioramaScene, InteractiveTarget } from './dioramaModels';

export interface NearbyPrompt {
  kind: 'npc' | 'anomaly';
  id: string;
  label: string;
}

export interface EngineCallbacks {
  onSelectTarget: (target: { kind: InteractiveTarget['kind']; id: string; label: string } | null) => void;
  onHoverTarget: (label: string | null) => void;
  onNearbyTargetChange: (nearby: NearbyPrompt | null) => void;
  onWalkStarted: () => void;
  onContextLost: (lost: boolean) => void;
}

export interface EngineState {
  activeZone: ZoneId;
  flowMode: FlowMode;
  lighting: LightingPreset;
  exploded: number; // 0..1
  autoRotate: boolean;
  followAuditor: boolean;
  resolvedIds: Set<string>;
  selectedAnomalyId: string | null;
  phase3CutoffExpanded: boolean;
}

// Pre-allocated scratch helpers (zero per-frame GC)
const _v3Pos = new THREE.Vector3();
const _v3Target = new THREE.Vector3();
const _v3Forward = new THREE.Vector3();
const _v3Right = new THREE.Vector3();
const _v3Move = new THREE.Vector3();
const _emerald = new THREE.Color(0x10b981);
const _skyBlue = new THREE.Color(0x38bdf8);
const _indigo = new THREE.Color(0x6366f1);
const _skyFogDay = new THREE.Color(0xdbe6f2);
const _skyFogSunset = new THREE.Color(0x2d2438);
const _skyFogNight = new THREE.Color(0x0b111a);

export class DioramaEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private controls: OrbitControls;
  private pmremGenerator: THREE.PMREMGenerator;
  private envRenderTarget: THREE.WebGLRenderTarget;

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;

  private mats: ReturnType<typeof createDioramaMaterials>;
  private diorama: ReturnType<typeof buildDioramaScene>;

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private lastRaycastMs = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private hoveredId: string | null = null;

  private frameId = 0;
  private lastTimeMs = performance.now();
  private elapsed = 0;
  private disposed = false;

  // Transition state
  private transitioningCamera = false;
  private desiredCamOffset = new THREE.Vector3(21, 17, 21);
  private desiredTarget = new THREE.Vector3(0, 0.8, 0);
  private desiredZoom = 1;
  private frustumHalf = 10.5;

  private state: EngineState = {
    activeZone: 'overview',
    flowMode: 'full',
    lighting: 'night_audit',
    exploded: 0,
    autoRotate: true,
    followAuditor: false,
    resolvedIds: new Set<string>(),
    selectedAnomalyId: null,
    phase3CutoffExpanded: true,
  };

  private currentExploded = 0;
  private currentTruckOffset = 0;
  private currentGateAngle = 0.42;
  private currentCutoffScale = 1;
  private currentVaultSpin = 0;

  // Lead Auditor movement & proximity state
  private heldKeys = new Set<string>();
  private walkTarget: THREE.Vector3 | null = null;
  private walkMarkerMesh: THREE.Mesh;
  private auditorWalkPhase = 0;
  private lastNearbyId: string | null = null;
  private floorRaycaster = new THREE.Raycaster();

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = _skyFogNight.clone();
    this.fog = new THREE.FogExp2(_skyFogNight.getHex(), 0.011);
    this.scene.fog = this.fog;

    // Mandatory studio environment reflection (RoomEnvironment)
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;

    // Orthographic Isometric Camera
    const aspect = width / height;
    this.camera = new THREE.OrthographicCamera(
      -this.frustumHalf * aspect,
      this.frustumHalf * aspect,
      this.frustumHalf,
      -this.frustumHalf,
      -60,
      140,
    );
    this.camera.position.set(21, 17, 21);
    this.camera.lookAt(0, 0.8, 0);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.8, 0);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.minPolarAngle = 0.34;
    this.controls.maxPolarAngle = Math.PI / 2.28;
    this.controls.minZoom = 0.65;
    this.controls.maxZoom = 3.2;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.55;

    // Never fight manual user camera movement
    this.controls.addEventListener('start', () => {
      this.transitioningCamera = false;
    });

    // 3-Point Warm/Cool Studio Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1db, 1.85);
    this.keyLight.position.set(16, 24, 14);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.left = -16;
    this.keyLight.shadow.camera.right = 16;
    this.keyLight.shadow.camera.top = 16;
    this.keyLight.shadow.camera.bottom = -16;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 65;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x60a5fa, 0.75);
    this.rimLight.position.set(-16, 12, -16);
    this.scene.add(this.rimLight);

    // Build Diorama
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.mats = createDioramaMaterials(this.isSoftwareGl);
    this.diorama = buildDioramaScene(this.mats, maxAniso);
    this.scene.add(this.diorama.root);

    this.raycaster.layers.set(1);

    // Subtle click-to-walk destination indicator ring on the floor
    this.walkMarkerMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.34, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      }),
    );
    this.walkMarkerMesh.rotation.x = -Math.PI / 2;
    this.walkMarkerMesh.position.y = 0.05;
    this.walkMarkerMesh.visible = false;
    this.scene.add(this.walkMarkerMesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.applyLighting('night_audit');
    this.bindEvents();
    this.lastTimeMs = performance.now();
    this.tick();
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      if (!this.heldKeys.has(e.code)) {
        this.heldKeys.add(e.code);
        this.walkTarget = null;
        this.walkMarkerMesh.visible = false;
        this.callbacks.onWalkStarted();
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private onWindowBlur = () => {
    this.heldKeys.clear();
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private onContextRestored = () => {
    this.callbacks.onContextLost(false);
  };

  private onResize = () => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    const aspect = width / height;
    this.camera.left = -this.frustumHalf * aspect;
    this.camera.right = this.frustumHalf * aspect;
    this.camera.top = this.frustumHalf;
    this.camera.bottom = -this.frustumHalf;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private updateNdc(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastRaycastMs < 48) return;
    this.lastRaycastMs = now;

    this.updateNdc(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hitList = this.diorama.interactiveTargets.map((t) => t.hitMesh);
    const intersects = this.raycaster.intersectObjects(hitList, false);

    if (intersects.length > 0) {
      // Prioritize anomaly beacons and NPCs over encompassing zone boxes
      const npcHit = intersects.find((i) => i.object.userData.kind === 'npc');
      const anomalyHit = intersects.find((i) => i.object.userData.kind === 'anomaly');
      const clientHit = intersects.find((i) => i.object.userData.kind === 'client');
      const chosen = npcHit ?? anomalyHit ?? clientHit ?? intersects[0];
      const { id, label } = chosen.object.userData as { id: string; label: string };
      if (this.hoveredId !== id) {
        this.hoveredId = id;
        this.callbacks.onHoverTarget(label);
      }
      this.renderer.domElement.style.cursor = 'pointer';
    } else {
      if (this.hoveredId !== null) {
        this.hoveredId = null;
        this.callbacks.onHoverTarget(null);
      }
      this.renderer.domElement.style.cursor = 'grab';
    }
  };

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private onPointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return;

    this.updateNdc(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hitList = this.diorama.interactiveTargets.map((t) => t.hitMesh);
    const intersects = this.raycaster.intersectObjects(hitList, false);

    if (intersects.length > 0) {
      const npcHit = intersects.find((i) => i.object.userData.kind === 'npc');
      const anomalyHit = intersects.find((i) => i.object.userData.kind === 'anomaly');
      const clientHit = intersects.find((i) => i.object.userData.kind === 'client');
      const chosen = npcHit ?? anomalyHit ?? clientHit ?? intersects[0];
      const { kind, id, label } = chosen.object.userData as {
        kind: InteractiveTarget['kind'];
        id: string;
        label: string;
      };
      // Walk Lead Auditor toward NPC or Anomaly when clicked
      if (kind === 'npc') {
        const npc = STAFF_NPCS.find((n) => n.id === id);
        if (npc) this.walkAuditorNear(npc.position[0], npc.position[2], 1.25);
      } else if (kind === 'anomaly') {
        const anom = ANOMALIES.find((a) => a.id === id);
        if (anom) this.walkAuditorNear(anom.position[0], anom.position[2], 1.3);
      }
      this.callbacks.onSelectTarget({ kind, id, label });
      return;
    }

    // Otherwise check click-to-walk on the main floor deck
    this.floorRaycaster.setFromCamera(this.pointerNdc, this.camera);
    const floorHits = this.floorRaycaster.intersectObject(this.diorama.mainDeckMesh, false);
    if (floorHits.length > 0) {
      const pt = floorHits[0].point;
      this.walkAuditorTo(pt.x, pt.z);
    }
  };

  public walkAuditorTo(x: number, z: number) {
    const clampedX = THREE.MathUtils.clamp(x, -9.3, 9.3);
    const clampedZ = THREE.MathUtils.clamp(z, -7.3, 7.3);
    if (!this.walkTarget) this.walkTarget = new THREE.Vector3();
    this.walkTarget.set(clampedX, 0.02, clampedZ);
    this.walkMarkerMesh.position.set(clampedX, 0.05, clampedZ);
    this.walkMarkerMesh.visible = true;
    this.callbacks.onWalkStarted();
  }

  public walkAuditorNear(x: number, z: number, standoff = 1.25) {
    const cur = this.diorama.auditorRig.root.position;
    const dx = cur.x - x;
    const dz = cur.z - z;
    const len = Math.hypot(dx, dz) || 1;
    this.walkAuditorTo(x + (dx / len) * standoff, z + (dz / len) * standoff);
  }

  public focusZone(zoneId: ZoneId) {
    const z = ZONES[zoneId];
    this.desiredTarget.set(...z.target);
    this.desiredCamOffset.set(...z.cameraOffset);
    this.desiredZoom = z.zoom;
    this.transitioningCamera = true;
  }

  public focusAnomaly(anomalyId: string) {
    const anom = ANOMALIES.find((a) => a.id === anomalyId);
    if (!anom) return;
    this.desiredTarget.set(anom.position[0], 1.1, anom.position[2]);
    this.desiredCamOffset.set(11, 10, 11);
    this.desiredZoom = 2.05;
    this.transitioningCamera = true;
    this.walkAuditorNear(anom.position[0], anom.position[2], 1.35);
  }

  public focusNpc(npcId: string) {
    const npc = STAFF_NPCS.find((n) => n.id === npcId);
    if (!npc) return;
    this.desiredTarget.set(npc.position[0], 1.0, npc.position[2]);
    this.desiredCamOffset.set(11, 10, 11);
    this.desiredZoom = 2.15;
    this.transitioningCamera = true;
    this.walkAuditorNear(npc.position[0], npc.position[2], 1.25);
  }

  public focusPoint(pos: [number, number, number], zoom = 1.9) {
    this.desiredTarget.set(pos[0], 0.9, pos[2]);
    this.desiredCamOffset.set(12, 10.5, 12);
    this.desiredZoom = zoom;
    this.transitioningCamera = true;
  }

  public syncState(next: Partial<EngineState>) {
    const prevLighting = this.state.lighting;
    this.state = {
      ...this.state,
      ...next,
      resolvedIds: next.resolvedIds ? new Set(next.resolvedIds) : this.state.resolvedIds,
    };

    if (next.lighting && next.lighting !== prevLighting) {
      this.applyLighting(next.lighting);
    }

    this.controls.autoRotate = this.state.autoRotate && !this.isSoftwareGl;

    // Flow visibility
    const fm = this.state.flowMode;
    this.diorama.vouchingGroup.visible = fm === 'full' || fm === 'vouching';
    this.diorama.tracingGroup.visible = fm === 'full' || fm === 'tracing';
    this.diorama.phase3Group.visible = fm === 'full' || fm === 'phase3';

    // Update anomaly beacon materials & resolved scene states
    this.updateResolvedVisuals();
  }

  private applyLighting(preset: LightingPreset) {
    if (preset === 'daylight') {
      this.scene.background = _skyFogDay.clone();
      this.fog.color.copy(_skyFogDay);
      this.fog.density = 0.008;
      this.keyLight.color.setHex(0xfff8eb);
      this.keyLight.intensity = 2.0;
      this.hemiLight.color.setHex(0xdbeafe);
      this.hemiLight.groundColor.setHex(0x94a3b8);
      this.hemiLight.intensity = 1.05;
      this.rimLight.intensity = 0.5;
      this.renderer.toneMappingExposure = 1.08;
    } else if (preset === 'sunset') {
      this.scene.background = _skyFogSunset.clone();
      this.fog.color.copy(_skyFogSunset);
      this.fog.density = 0.011;
      this.keyLight.color.setHex(0xffb36b);
      this.keyLight.intensity = 2.1;
      this.hemiLight.color.setHex(0xc084fc);
      this.hemiLight.groundColor.setHex(0x312e47);
      this.hemiLight.intensity = 0.85;
      this.rimLight.color.setHex(0x38bdf8);
      this.rimLight.intensity = 0.9;
      this.renderer.toneMappingExposure = 1.12;
    } else {
      this.scene.background = _skyFogNight.clone();
      this.fog.color.copy(_skyFogNight);
      this.fog.density = 0.011;
      this.keyLight.color.setHex(0xfff1db);
      this.keyLight.intensity = 1.75;
      this.hemiLight.color.setHex(0x93c5fd);
      this.hemiLight.groundColor.setHex(0x1e293b);
      this.hemiLight.intensity = 0.85;
      this.rimLight.color.setHex(0x60a5fa);
      this.rimLight.intensity = 0.8;
      this.renderer.toneMappingExposure = 1.14;
    }
  }

  private updateResolvedVisuals() {
    const resolved = this.state.resolvedIds;

    // Anomali 1: ERP Gate Bar lowers & turns emerald when resolved
    const a1Done = resolved.has('anomali-1');
    const gateMat = this.diorama.erpGateBar.material as THREE.MeshStandardMaterial;
    gateMat.color.setHex(a1Done ? 0x10b981 : 0xef4444);
    gateMat.emissive.setHex(a1Done ? 0x059669 : 0xdc2626);

    // Anomali 2: Discount Lock turns emerald when resolved
    const a2Done = resolved.has('anomali-2');
    const lockMat = this.diorama.discountLockMesh.material as THREE.MeshStandardMaterial;
    lockMat.color.setHex(a2Done ? 0x10b981 : 0xf59e0b);
    lockMat.emissive.setHex(a2Done ? 0x059669 : 0xd97706);

    // Anomali 4: Held checks stack clears from cashier desk
    this.diorama.heldChecksGroup.visible = !resolved.has('anomali-4');

    // Anomali 5: Verified Remittance Advice slips appear in tray
    const a5Done = resolved.has('anomali-5');
    this.diorama.remittanceSlipsGroup.children.forEach((child) => {
      if (child.name === 'remittance-slip') {
        child.visible = a5Done;
      }
    });

    // Update each beacon appearance
    this.diorama.beacons.forEach((b, id) => {
      const isResolved = resolved.has(id);
      const cMat = b.crystal.material as THREE.MeshStandardMaterial;
      const rMat = b.ring.material as THREE.MeshStandardMaterial;
      const sMat = b.stem.material as THREE.MeshStandardMaterial;
      if (isResolved) {
        cMat.color.copy(_emerald);
        cMat.emissive.copy(_emerald);
        cMat.emissiveIntensity = 0.55;
        rMat.color.copy(_emerald);
        rMat.emissive.copy(_emerald);
        sMat.color.copy(_emerald);
        sMat.emissive.copy(_emerald);
      } else {
        cMat.color.copy(b.originalColor);
        cMat.emissive.copy(b.originalColor);
        cMat.emissiveIntensity = 0.85;
        rMat.color.copy(b.originalColor);
        rMat.emissive.copy(b.originalColor);
        sMat.color.copy(b.originalColor);
        sMat.emissive.copy(b.originalColor);
      }
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTimeMs) / 1000;
    this.lastTimeMs = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;

    // 1. Lead Auditor Movement (WASD/Arrows or Click-to-Walk)
    this.updateLeadAuditor(dt);

    // 2. Smooth Camera Preset Damping OR Follow-Auditor Camera
    if (this.state.followAuditor && !this.transitioningCamera) {
      const audPos = this.diorama.auditorRig.root.position;
      const prevTx = this.controls.target.x;
      const prevTz = this.controls.target.z;
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, audPos.x, 6.5, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, 0.85, 6.5, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, audPos.z, 6.5, dt);
      this.camera.position.x += this.controls.target.x - prevTx;
      this.camera.position.z += this.controls.target.z - prevTz;
    } else if (this.transitioningCamera) {
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.desiredTarget.x, 5.5, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.desiredTarget.y, 5.5, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.desiredTarget.z, 5.5, dt);

      _v3Pos.copy(this.controls.target).add(this.desiredCamOffset);
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _v3Pos.x, 5.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _v3Pos.y, 5.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _v3Pos.z, 5.5, dt);

      const nextZoom = THREE.MathUtils.damp(this.camera.zoom, this.desiredZoom, 5.5, dt);
      if (Math.abs(nextZoom - this.camera.zoom) > 0.0005) {
        this.camera.zoom = nextZoom;
        this.camera.updateProjectionMatrix();
      }

      if (
        this.camera.position.distanceTo(_v3Pos) < 0.04 &&
        this.controls.target.distanceTo(this.desiredTarget) < 0.04 &&
        Math.abs(this.camera.zoom - this.desiredZoom) < 0.01
      ) {
        this.transitioningCamera = false;
      }
    }

    this.controls.update();

    // 2. Exploded Architectural Layers
    this.currentExploded = THREE.MathUtils.damp(this.currentExploded, this.state.exploded, 7, dt);
    this.diorama.opsLayer.position.y = this.currentExploded * 0.75;
    this.diorama.flowLayer.position.y = this.currentExploded * 2.25;
    this.diorama.anomalyLayer.position.y = this.currentExploded * 3.55;

    // 3. Warehouse Conveyor Crates
    for (const crate of this.diorama.conveyorCrates) {
      crate.t = (crate.t + dt * 0.18) % 1;
      crate.mesh.position.z = -2.65 + crate.t * 2.9;
    }

    // 4. Delivery Truck BL-7995 (dispatches forward along road when Anomali 3 Cutoff AJE is posted)
    const a3Done = this.state.resolvedIds.has('anomali-3');
    const desiredTruckOffset = a3Done ? 4.2 : 0;
    this.currentTruckOffset = THREE.MathUtils.damp(this.currentTruckOffset, desiredTruckOffset, 2.8, dt);
    this.diorama.deliveryTruck.position.x = -4.2 + this.currentTruckOffset;

    // 5. ERP Gate Bar rotation (lowers when Anomali 1 Sham Sales is blocked)
    const a1Done = this.state.resolvedIds.has('anomali-1');
    this.currentGateAngle = THREE.MathUtils.damp(this.currentGateAngle, a1Done ? 0 : 0.44, 6, dt);
    this.diorama.erpGateBar.rotation.z = this.currentGateAngle;

    // 6. Discount Lock & Atrium Spire rotation
    this.diorama.discountLockMesh.rotation.y += dt * 1.1;
    this.diorama.atriumSpire.rotation.y += dt * 0.8;
    this.diorama.atriumSpire.position.y = 2.75 + Math.sin(this.elapsed * 2.1) * 0.1;

    // 7. Phase III 15-Day Cutoff Ring Scale
    const wantExpanded = this.state.flowMode === 'phase3' || this.state.phase3CutoffExpanded;
    this.currentCutoffScale = THREE.MathUtils.damp(this.currentCutoffScale, wantExpanded ? 1.32 : 0.92, 5, dt);
    this.diorama.cutoffRing.scale.set(this.currentCutoffScale, this.currentCutoffScale, 1);
    const cutoffMat = this.diorama.cutoffRing.material as THREE.MeshStandardMaterial;
    cutoffMat.color.copy(_indigo);

    // 8. Flow Pulses along TubeGeometry splines
    for (const pulse of this.diorama.pulses) {
      if (
        (pulse.category === 'vouching' && !this.diorama.vouchingGroup.visible) ||
        (pulse.category === 'tracing' && !this.diorama.tracingGroup.visible) ||
        (pulse.category === 'phase3' && !this.diorama.phase3Group.visible)
      ) {
        continue;
      }
      const u = (this.elapsed * pulse.speed + pulse.offset) % 1;
      pulse.curve.getPointAt(u, _v3Target);
      pulse.mesh.position.copy(_v3Target);
    }

    // 9. Anomaly Beacons hover & highlight
    this.diorama.beacons.forEach((b, id) => {
      const isSelected = this.state.selectedAnomalyId === id;
      const isHovered = this.hoveredId === id;
      const isResolved = this.state.resolvedIds.has(id);
      b.crystal.rotation.y += dt * (isSelected ? 2.4 : 1.1);
      const baseH = ANOMALIES.find((a) => a.id === id)?.position[1] ?? 2.35;
      b.crystal.position.y = baseH + Math.sin(this.elapsed * 2.6 + b.group.position.x) * 0.1;
      const targetScale = isSelected ? 1.32 : isHovered ? 1.18 : isResolved ? 0.86 : 1.0;
      const s = THREE.MathUtils.damp(b.crystal.scale.x, targetScale, 8, dt);
      b.crystal.scale.setScalar(s);
    });

    // 10. Animated People (Role NPCs + Patrol Walkers) & Interactive Props
    this.animateNpcsAndPatrols(dt);

    // Forklift pallet gentle lift & Vault wheel spin on Anomali 4 resolution
    this.diorama.forkliftLiftGroup.position.y = Math.sin(this.elapsed * 1.15) * 0.22 + 0.24;
    const targetVaultSpin = this.state.resolvedIds.has('anomali-4') ? Math.PI * 2 : 0;
    this.currentVaultSpin = THREE.MathUtils.damp(this.currentVaultSpin, targetVaultSpin, 4, dt);
    this.diorama.vaultWheelGroup.rotation.z = this.currentVaultSpin;

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateLeadAuditor(dt: number) {
    const rig = this.diorama.auditorRig;
    const pos = rig.root.position;

    _v3Move.set(0, 0, 0);
    const hasKeyInput =
      this.heldKeys.has('KeyW') ||
      this.heldKeys.has('KeyS') ||
      this.heldKeys.has('KeyA') ||
      this.heldKeys.has('KeyD') ||
      this.heldKeys.has('ArrowUp') ||
      this.heldKeys.has('ArrowDown') ||
      this.heldKeys.has('ArrowLeft') ||
      this.heldKeys.has('ArrowRight');

    if (hasKeyInput) {
      this.camera.getWorldDirection(_v3Forward);
      _v3Forward.y = 0;
      _v3Forward.normalize();
      _v3Right.set(-_v3Forward.z, 0, _v3Forward.x);

      if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) _v3Move.add(_v3Forward);
      if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) _v3Move.sub(_v3Forward);
      if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) _v3Move.add(_v3Right);
      if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) _v3Move.sub(_v3Right);
    } else if (this.walkTarget) {
      _v3Move.subVectors(this.walkTarget, pos);
      _v3Move.y = 0;
      if (_v3Move.length() < 0.14) {
        this.walkTarget = null;
        this.walkMarkerMesh.visible = false;
        _v3Move.set(0, 0, 0);
      }
    }

    const isMoving = _v3Move.lengthSq() > 0.0001;
    if (isMoving) {
      _v3Move.normalize();
      const walkSpeed = 4.4;
      let nx = THREE.MathUtils.clamp(pos.x + _v3Move.x * walkSpeed * dt, -9.4, 9.4);
      let nz = THREE.MathUtils.clamp(pos.z + _v3Move.z * walkSpeed * dt, -7.4, 7.4);

      // Keep clear of central Atrium dais cylinder (r = 2.45)
      const distCenter = Math.hypot(nx, nz);
      if (distCenter < 2.45 && distCenter > 0.001) {
        nx = (nx / distCenter) * 2.45;
        nz = (nz / distCenter) * 2.45;
      }

      pos.x = nx;
      pos.z = nz;

      // Smoothly rotate character toward movement direction
      const targetAngle = Math.atan2(_v3Move.x, _v3Move.z);
      let diff = targetAngle - rig.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      rig.root.rotation.y += diff * Math.min(1, dt * 12);

      // Walking limb cycle
      this.auditorWalkPhase += dt * 10.5;
      const swing = Math.sin(this.auditorWalkPhase) * 0.58;
      rig.leftLegPivot.rotation.x = swing;
      rig.rightLegPivot.rotation.x = -swing;
      rig.leftArmPivot.rotation.x = -swing * 0.7;
      rig.rightArmPivot.rotation.x = -0.65 + swing * 0.15;
      rig.bodyPivot.position.y = Math.abs(Math.sin(this.auditorWalkPhase)) * 0.045;
    } else {
      // Idle relaxation
      rig.leftLegPivot.rotation.x = THREE.MathUtils.damp(rig.leftLegPivot.rotation.x, 0, 10, dt);
      rig.rightLegPivot.rotation.x = THREE.MathUtils.damp(rig.rightLegPivot.rotation.x, 0, 10, dt);
      rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(rig.leftArmPivot.rotation.x, 0, 10, dt);
      rig.rightArmPivot.rotation.x = THREE.MathUtils.damp(rig.rightArmPivot.rotation.x, -0.7, 10, dt);
      rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, 0, 10, dt);
    }

    if (this.walkMarkerMesh.visible) {
      const pulseScale = 0.9 + Math.sin(this.elapsed * 5) * 0.12;
      this.walkMarkerMesh.scale.setScalar(pulseScale);
    }

    // Proximity check for nearby NPC or Anomaly
    let nearest: NearbyPrompt | null = null;
    let bestDist = 2.45;

    for (const npc of this.diorama.npcRefs) {
      const d = Math.hypot(pos.x - npc.basePos.x, pos.z - npc.basePos.z);
      if (d < bestDist) {
        bestDist = d;
        const meta = STAFF_NPCS.find((s) => s.id === npc.id);
        nearest = {
          kind: 'npc',
          id: npc.id,
          label: meta ? `Wawancara ${meta.name}` : npc.id,
        };
      }
    }

    for (const anom of ANOMALIES) {
      const d = Math.hypot(pos.x - anom.position[0], pos.z - anom.position[2]);
      if (d < bestDist) {
        bestDist = d;
        nearest = {
          kind: 'anomaly',
          id: anom.id,
          label: `Inspeksi ${anom.code}`,
        };
      }
    }

    const nextKey = nearest ? `${nearest.kind}:${nearest.id}` : null;
    if (nextKey !== this.lastNearbyId) {
      this.lastNearbyId = nextKey;
      this.callbacks.onNearbyTargetChange(nearest);
    }
  }

  private animateNpcsAndPatrols(dt: number) {
    const audPos = this.diorama.auditorRig.root.position;

    for (const npc of this.diorama.npcRefs) {
      const allResolved = npc.relatedAnomalyIds.every((id) => this.state.resolvedIds.has(id));
      const distToAuditor = Math.hypot(audPos.x - npc.basePos.x, audPos.z - npc.basePos.z);

      // Subtle breathing & gesture
      npc.rig.bodyPivot.position.y = Math.sin(this.elapsed * 2.2 + npc.phase) * 0.015;
      if (!allResolved) {
        // Concerned/active gesture on left arm
        npc.rig.leftArmPivot.rotation.x = -0.35 + Math.sin(this.elapsed * 3.1 + npc.phase) * 0.18;
      } else {
        npc.rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(npc.rig.leftArmPivot.rotation.x, 0, 6, dt);
      }

      // Turn to face Lead Auditor when standing nearby
      const targetYaw =
        distToAuditor < 3.0
          ? Math.atan2(audPos.x - npc.basePos.x, audPos.z - npc.basePos.z)
          : npc.baseFacingY;
      let diff = targetYaw - npc.rig.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      npc.rig.root.rotation.y += diff * Math.min(1, dt * 5);

      if (npc.rig.statusHalo) {
        const hm = npc.rig.statusHalo.material as THREE.MeshStandardMaterial;
        hm.color.copy(allResolved ? _emerald : _skyBlue);
        hm.emissive.copy(allResolved ? _emerald : _skyBlue);
      }
    }

    // Walking patrol staff loops
    for (const patrol of this.diorama.patrolRefs) {
      const pts = patrol.waypoints;
      const n = pts.length;
      patrol.progress = (patrol.progress + dt * patrol.speed) % 1;
      const scaled = patrol.progress * n;
      const seg = Math.floor(scaled) % n;
      const nextSeg = (seg + 1) % n;
      const frac = scaled - Math.floor(scaled);

      const pA = pts[seg];
      const pB = pts[nextSeg];
      patrol.rig.root.position.lerpVectors(pA, pB, frac);

      const yaw = Math.atan2(pB.x - pA.x, pB.z - pA.z);
      let diff = yaw - patrol.rig.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      patrol.rig.root.rotation.y += diff * Math.min(1, dt * 10);

      const phase = this.elapsed * 7.5 + patrol.progress * 12;
      const swing = Math.sin(phase) * 0.48;
      patrol.rig.leftLegPivot.rotation.x = swing;
      patrol.rig.rightLegPivot.rotation.x = -swing;
      patrol.rig.bodyPivot.position.y = Math.abs(Math.sin(phase)) * 0.03;
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.controls.dispose();
    this.mats.dispose();
    this.diorama.disposables.geometries.forEach((g) => g.dispose());
    this.diorama.disposables.textures.forEach((t) => t.dispose());
    this.diorama.disposables.materials.forEach((m) => m.dispose());
    this.walkMarkerMesh.geometry.dispose();
    (this.walkMarkerMesh.material as THREE.Material).dispose();
    this.envRenderTarget.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
    if (dom.parentElement) {
      dom.parentElement.removeChild(dom);
    }
  }
}
