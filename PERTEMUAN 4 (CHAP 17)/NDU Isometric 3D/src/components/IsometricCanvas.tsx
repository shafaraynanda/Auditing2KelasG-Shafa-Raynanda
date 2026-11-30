import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AuditStationKey,
  BUILDABLE_CATALOG,
  BuildingKind,
  GRID_SIZE,
  PlacedItem,
  ROAMING_PERSONNEL_DEFS,
  RoamingPersonDef,
  TILE_SIZE,
  ZoneKey,
} from '../data/auditData';
import {
  buildPersonRig,
  buildPlacedAsset,
  disposeObjectSubtree,
  PersonRig,
} from '../three/models';
import { createProceduralTextures, ProceduralTextureSet } from '../three/textures';

export type BuilderTool = 'inspect' | 'place' | 'move' | 'rotate' | 'erase';
export type CameraPreset = 'iso' | 'top' | ZoneKey | AuditStationKey;

export interface IsometricCanvasHandle {
  focusPreset: (preset: CameraPreset) => void;
  focusRoaming: (roamingId: string) => void;
  zoomBy: (factor: number) => void;
  capturePng: () => void;
}

interface IsometricCanvasProps {
  items: PlacedItem[];
  tool: BuilderTool;
  activeBrush: BuildingKind;
  ghostRotation: number;
  selectedItemId: string | null;
  selectedRoamingId: string | null;
  flowPlaying: boolean;
  cutawayAmount: number; // 0..1
  nightMode: boolean;
  isPerspective: boolean;
  labelsVisible: boolean;
  aar: number;
  ir: number;
  cr: number;
  stratumShares: [number, number, number];
  isPopulationAccepted: boolean;
  feedbackMode: 'none' | 'expand_f2' | 'revise_arm';
  unresolvedZones: ZoneKey[];
  onSelectItem: (item: PlacedItem | null) => void;
  onSelectRoamingPerson: (person: RoamingPersonDef | null) => void;
  onPlaceAt: (gx: number, gz: number) => void;
  onMoveItemTo: (id: string, gx: number, gz: number) => void;
  onRotateItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return true;
  }
}

function gridToWorld(gx: number, gz: number, out: THREE.Vector3): THREE.Vector3 {
  const half = ((GRID_SIZE - 1) * TILE_SIZE) / 2;
  out.set(gx * TILE_SIZE - half, 0, gz * TILE_SIZE - half);
  return out;
}

function worldToGrid(wx: number, wz: number): { gx: number; gz: number } | null {
  const half = ((GRID_SIZE - 1) * TILE_SIZE) / 2;
  const gx = Math.round((wx + half) / TILE_SIZE);
  const gz = Math.round((wz + half) / TILE_SIZE);
  if (gx < 0 || gx >= GRID_SIZE || gz < 0 || gz >= GRID_SIZE) return null;
  return { gx, gz };
}

interface AssetEntry {
  item: PlacedItem;
  group: THREE.Group;
  cutawayParts: THREE.Object3D[];
  beaconMesh?: THREE.Mesh;
  zoneKey?: ZoneKey;
  stationKey?: AuditStationKey;
  dynamicBars?: Record<string, THREE.Mesh>;
  spinners?: THREE.Object3D[];
  personRigs?: PersonRig[];
  rigBaseAngles?: { leftArmX: number; rightArmX: number }[];
  basePos: THREE.Vector3;
  baseYMap: Map<THREE.Object3D, number>;
}

interface RoamingEntry {
  def: RoamingPersonDef;
  rig: PersonRig;
  curve: THREE.CatmullRomCurve3;
  baseLeftArmX: number;
  baseRightArmX: number;
}

interface FlowRoute {
  curve: THREE.CatmullRomCurve3;
  line: THREE.Line;
  packets: THREE.Mesh[];
  isFeedback: boolean;
}

interface LabelAnchorMeta {
  id: string;
  shortLabel: string;
  colorHex: string;
  yOffset: number;
  hasAlert: boolean;
  isRoaming?: boolean;
  roamingDef?: RoamingPersonDef;
}

export const IsometricCanvas = React.forwardRef<IsometricCanvasHandle, IsometricCanvasProps>(
  function IsometricCanvas(props, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const labelDomMapRef = useRef<Map<string, HTMLButtonElement>>(new Map());
    const [contextLost, setContextLost] = useState(false);

    // Keep latest props in a ref so the Three.js loop never triggers remounts
    const propsRef = useRef(props);
    propsRef.current = props;

    const labelAnchors = useMemo<LabelAnchorMeta[]>(() => {
      const list: LabelAnchorMeta[] = [];
      for (const item of props.items) {
        const cat = BUILDABLE_CATALOG.find((c) => c.kind === item.kind);
        if (!cat) continue;
        if (
          cat.zoneKey ||
          cat.stationKey ||
          item.kind === 'checkpoint' ||
          item.kind === 'data_tower' ||
          item.kind === 'weighbridge'
        ) {
          const isAlert =
            (cat.zoneKey && props.unresolvedZones.includes(cat.zoneKey)) ||
            (cat.stationKey === 'eval_gate' && !props.isPopulationAccepted);
          list.push({
            id: item.id,
            shortLabel: cat.shortLabel,
            colorHex: isAlert ? '#f06565' : cat.colorHex,
            yOffset: cat.zoneKey ? 3.2 : cat.stationKey ? 2.75 : 2.15,
            hasAlert: Boolean(isAlert),
          });
        }
      }
      for (const r of ROAMING_PERSONNEL_DEFS) {
        list.push({
          id: r.id,
          shortLabel: r.name.split(',')[0],
          colorHex: r.vestHex ?? '#59c8d8',
          yOffset: 1.45,
          hasAlert: false,
          isRoaming: true,
          roamingDef: r,
        });
      }
      return list;
    }, [props.items, props.unresolvedZones, props.isPopulationAccepted]);

    const worldApiRef = useRef<{
      syncItems: () => void;
      rebuildRoutes: () => void;
      focusPreset: (preset: CameraPreset) => void;
      focusRoaming: (roamingId: string) => void;
      zoomBy: (factor: number) => void;
      capturePng: () => void;
      updateGhost: () => void;
      setCameraMode: (persp: boolean) => void;
    } | null>(null);

    const movingIdRef = useRef<string | null>(null);

    useImperativeHandle(ref, () => ({
      focusPreset: (preset) => worldApiRef.current?.focusPreset(preset),
      focusRoaming: (roamingId) => worldApiRef.current?.focusRoaming(roamingId),
      zoomBy: (factor) => worldApiRef.current?.zoomBy(factor),
      capturePng: () => worldApiRef.current?.capturePng(),
    }));

    // Mount WebGL world once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareWebGL();
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      const aspect = width / height;

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => {
        setContextLost(false);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      const scene = new THREE.Scene();
      const dayBg = new THREE.Color('#0f1a23');
      const nightBg = new THREE.Color('#091017');
      scene.background = dayBg.clone();
      scene.fog = new THREE.FogExp2('#0f1a23', 0.0112);

      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;

      // Cameras (Orthographic Isometric + Perspective 3D)
      const frustumSize = 30;
      const orthoCam = new THREE.OrthographicCamera(
        (-frustumSize * aspect) / 2,
        (frustumSize * aspect) / 2,
        frustumSize / 2,
        -frustumSize / 2,
        0.1,
        240
      );
      orthoCam.position.set(32, 29, 32);
      orthoCam.zoom = 1.02;
      orthoCam.updateProjectionMatrix();

      const perspCam = new THREE.PerspectiveCamera(36, aspect, 0.2, 240);
      perspCam.position.set(32, 27, 32);

      let activeCam: THREE.OrthographicCamera | THREE.PerspectiveCamera = propsRef.current.isPerspective
        ? perspCam
        : orthoCam;

      const controls = new OrbitControls(activeCam, renderer.domElement);
      controls.target.set(0, 0.5, 0);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.08;
      controls.maxPolarAngle = Math.PI / 2 - 0.14;
      controls.minPolarAngle = 0.18;
      controls.minZoom = 0.52;
      controls.maxZoom = 3.2;
      controls.minDistance = 12;
      controls.maxDistance = 82;
      controls.update();

      // Lighting rig
      const hemiLight = new THREE.HemisphereLight('#bfe4ff', '#1b2833', 0.78);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight('#fff2dc', 2.1);
      keyLight.position.set(24, 34, 18);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 4;
      keyLight.shadow.camera.far = 96;
      const d = 28;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight('#59c8d8', 0.58);
      rimLight.position.set(-22, 14, -20);
      scene.add(rimLight);

      const textures: ProceduralTextureSet = createProceduralTextures(
        renderer.capabilities.getMaxAnisotropy()
      );

      // Extended environment ground apron
      const outerGround = new THREE.Mesh(
        new THREE.PlaneGeometry(240, 240),
        new THREE.MeshStandardMaterial({
          color: '#0c141b',
          roughness: 0.95,
          metalness: 0.02,
        })
      );
      outerGround.rotation.x = -Math.PI / 2;
      outerGround.position.y = -0.62;
      outerGround.receiveShadow = true;
      scene.add(outerGround);

      // Multi-layered Architectural Diorama Plinth
      const boardSpan = GRID_SIZE * TILE_SIZE;
      const buildBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(boardSpan, boardSpan),
        new THREE.MeshStandardMaterial({
          map: textures.groundTile,
          roughness: 0.86,
          metalness: 0.08,
        })
      );
      buildBoard.rotation.x = -Math.PI / 2;
      buildBoard.position.y = 0;
      buildBoard.receiveShadow = true;
      scene.add(buildBoard);

      // Upper chamfered plinth slab
      const upperPlinth = new THREE.Mesh(
        new THREE.BoxGeometry(boardSpan + 0.72, 0.34, boardSpan + 0.72),
        new THREE.MeshStandardMaterial({ color: '#1b2b36', roughness: 0.6, metalness: 0.38 })
      );
      upperPlinth.position.y = -0.18;
      upperPlinth.receiveShadow = true;
      scene.add(upperPlinth);

      // Recessed glowing telemetry seam around diorama plinth
      const plinthGlow = new THREE.Mesh(
        new THREE.BoxGeometry(boardSpan + 0.78, 0.08, boardSpan + 0.78),
        new THREE.MeshStandardMaterial({
          color: '#3ba2b2',
          emissive: '#1e6e7a',
          emissiveIntensity: 0.75,
          roughness: 0.3,
        })
      );
      plinthGlow.position.y = -0.37;
      scene.add(plinthGlow);

      // Lower foundation base
      const lowerPlinth = new THREE.Mesh(
        new THREE.BoxGeometry(boardSpan + 1.25, 0.28, boardSpan + 1.25),
        new THREE.MeshStandardMaterial({ color: '#111c24', roughness: 0.72, metalness: 0.28 })
      );
      lowerPlinth.position.y = -0.5;
      lowerPlinth.receiveShadow = true;
      scene.add(lowerPlinth);

      // Brushed steel corner brackets & mid-span calibration notches on diorama base
      const bracketMat = new THREE.MeshStandardMaterial({
        color: '#4f6878',
        roughness: 0.34,
        metalness: 0.82,
      });
      const halfSpan = boardSpan / 2 + 0.38;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const corner = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.48, 0.92), bracketMat);
          corner.position.set(sx * halfSpan, -0.22, sz * halfSpan);
          scene.add(corner);
        }
      }
      for (const mid of [-boardSpan * 0.25, 0, boardSpan * 0.25]) {
        const tickN = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.18), bracketMat);
        tickN.position.set(mid, -0.22, -halfSpan);
        const tickS = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.18), bracketMat);
        tickS.position.set(mid, -0.22, halfSpan);
        const tickE = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.32), bracketMat);
        tickE.position.set(halfSpan, -0.22, mid);
        const tickW = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.32), bracketMat);
        tickW.position.set(-halfSpan, -0.22, mid);
        scene.add(tickN, tickS, tickE, tickW);
      }

      // Grid lines overlay for crisp builder snapping feedback
      const gridHelper = new THREE.GridHelper(boardSpan, GRID_SIZE, '#324a59', '#22333f');
      gridHelper.position.y = 0.006;
      scene.add(gridHelper);

      // Perimeter Instanced Trees (36 instances) + Distant Industrial District Silhouettes (44 blocks)
      const treeCount = 36;
      const trunkGeo = new THREE.CylinderGeometry(0.11, 0.16, 0.88, 7);
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4230', roughness: 0.9 });
      const crownGeo = new THREE.DodecahedronGeometry(0.64, 1);
      const crownMat = new THREE.MeshStandardMaterial({ color: '#2f6b47', roughness: 0.78 });
      const instTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
      const instCrowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
      instTrunks.castShadow = !isSoftwareGl;
      instCrowns.castShadow = !isSoftwareGl;

      const dummy = new THREE.Object3D();
      const ringRadius = boardSpan / 2 + 3.6;
      for (let i = 0; i < treeCount; i++) {
        const angle = (i / treeCount) * Math.PI * 2;
        const r = ringRadius + ((i * 17) % 5) * 1.1;
        const tx = Math.cos(angle) * r;
        const tz = Math.sin(angle) * r;
        const scale = 0.88 + ((i * 13) % 7) * 0.08;
        dummy.position.set(tx, -0.58 + 0.44 * scale, tz);
        dummy.scale.setScalar(scale);
        dummy.rotation.y = i * 0.7;
        dummy.updateMatrix();
        instTrunks.setMatrixAt(i, dummy.matrix);

        dummy.position.set(tx, -0.58 + 1.18 * scale, tz);
        dummy.scale.set(scale * 1.05, scale * 1.15, scale * 1.05);
        dummy.updateMatrix();
        instCrowns.setMatrixAt(i, dummy.matrix);
      }
      instTrunks.instanceMatrix.needsUpdate = true;
      instCrowns.instanceMatrix.needsUpdate = true;
      instTrunks.computeBoundingSphere();
      instCrowns.computeBoundingSphere();
      scene.add(instTrunks, instCrowns);

      // Distant surrounding business/industrial district silhouettes faded into fog
      const cityCount = 44;
      const cityGeo = new THREE.BoxGeometry(1, 1, 1);
      const cityMat = new THREE.MeshStandardMaterial({
        color: '#16232e',
        roughness: 0.85,
        metalness: 0.12,
      });
      const instCity = new THREE.InstancedMesh(cityGeo, cityMat, cityCount);
      const cityRadius = boardSpan / 2 + 12.5;
      for (let i = 0; i < cityCount; i++) {
        const angle = (i / cityCount) * Math.PI * 2 + 0.08;
        const r = cityRadius + ((i * 29) % 14);
        const w = 2.4 + ((i * 11) % 4) * 1.1;
        const dLen = 2.4 + ((i * 7) % 4) * 1.1;
        const h = 2.2 + ((i * 19) % 8) * 0.95;
        dummy.position.set(Math.cos(angle) * r, -0.62 + h / 2, Math.sin(angle) * r);
        dummy.scale.set(w, h, dLen);
        dummy.rotation.y = (i % 4) * (Math.PI / 4);
        dummy.updateMatrix();
        instCity.setMatrixAt(i, dummy.matrix);
      }
      instCity.instanceMatrix.needsUpdate = true;
      instCity.computeBoundingSphere();
      scene.add(instCity);

      // Subtle floating ambient telemetry data motes over the central Audit Plaza
      const moteCount = 42;
      const motePos = new Float32Array(moteCount * 3);
      for (let i = 0; i < moteCount; i++) {
        motePos[i * 3] = (((i * 37) % 100) / 100 - 0.5) * 14;
        motePos[i * 3 + 1] = 1.4 + ((i * 23) % 100) / 30;
        motePos[i * 3 + 2] = (((i * 53) % 100) / 100 - 0.5) * 14;
      }
      const moteGeo = new THREE.BufferGeometry();
      moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
      const moteMat = new THREE.PointsMaterial({
        color: '#59c8d8',
        size: 0.16,
        transparent: true,
        opacity: 0.55,
      });
      const dataMotes = new THREE.Points(moteGeo, moteMat);
      scene.add(dataMotes);

      // Dual Animated Diorama Courier Patrol Trucks along the 14x14 logistics ring road
      const patrolBuilt1 = buildPlacedAsset('truck', textures);
      const patrolTruck1 = patrolBuilt1.group;
      patrolTruck1.scale.setScalar(0.84);
      const patrolBuilt2 = buildPlacedAsset('truck', textures);
      const patrolTruck2 = patrolBuilt2.group;
      patrolTruck2.scale.setScalar(0.84);
      scene.add(patrolTruck1, patrolTruck2);

      const patrolWaypoints: [number, number][] = [
        [11.5, 2.5],
        [12.0, 6.0],
        [12.0, 10.8],
        [10.8, 12.0],
        [6.5, 12.0],
        [1.8, 11.8],
        [1.0, 6.2],
        [1.2, 2.5],
        [6.0, 2.4],
      ];
      const patrolCurve = new THREE.CatmullRomCurve3(
        patrolWaypoints.map(([gx, gz]) => {
          const p = new THREE.Vector3();
          gridToWorld(gx, gz, p);
          p.y = 0.08;
          return p;
        }),
        true
      );

      // Groups for placed assets, autonomous roaming personnel, flow routes
      const assetsRoot = new THREE.Group();
      const roamingRoot = new THREE.Group();
      const routesRoot = new THREE.Group();
      scene.add(assetsRoot, roamingRoot, routesRoot);

      // Instantiate 4 autonomous clickable roaming staff patrolling NDU & Chapter 17 paths
      const roamingEntries: RoamingEntry[] = [];
      const roamingMap = new Map<string, RoamingEntry>();
      for (const def of ROAMING_PERSONNEL_DEFS) {
        const rig = buildPersonRig({
          outfitHex: def.outfitHex,
          vestHex: def.vestHex,
          hatHex: def.hatHex,
          propType: def.propType,
          scale: 1.08,
          phase: def.phaseOffset * Math.PI * 2,
          mode: 'walk',
        });
        rig.root.traverse((obj) => {
          obj.userData.roamingPersonId = def.id;
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = !isSoftwareGl;
            obj.receiveShadow = !isSoftwareGl;
          }
        });
        const curve = new THREE.CatmullRomCurve3(
          def.waypoints.map(([gx, gz]) => {
            const p = new THREE.Vector3();
            gridToWorld(gx, gz, p);
            p.y = 0.03;
            return p;
          }),
          true
        );
        roamingRoot.add(rig.root);
        const entry: RoamingEntry = {
          def,
          rig,
          curve,
          baseLeftArmX: rig.leftArm.rotation.x,
          baseRightArmX: rig.rightArm.rotation.x,
        };
        roamingEntries.push(entry);
        roamingMap.set(def.id, entry);
      }

      const selectionRing = new THREE.Mesh(
        new THREE.RingGeometry(TILE_SIZE * 0.44, TILE_SIZE * 0.5, 4),
        new THREE.MeshBasicMaterial({
          color: '#59c8d8',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9,
        })
      );
      selectionRing.rotation.x = -Math.PI / 2;
      selectionRing.rotation.z = Math.PI / 4;
      selectionRing.position.y = 0.025;
      selectionRing.visible = false;
      scene.add(selectionRing);

      // Hover tile cursor + ghost group
      const hoverCursor = new THREE.Mesh(
        new THREE.PlaneGeometry(TILE_SIZE * 0.94, TILE_SIZE * 0.94),
        new THREE.MeshBasicMaterial({
          color: '#6bd490',
          transparent: true,
          opacity: 0.25,
          depthWrite: false,
        })
      );
      hoverCursor.rotation.x = -Math.PI / 2;
      hoverCursor.position.y = 0.02;
      hoverCursor.visible = false;
      scene.add(hoverCursor);

      let ghostGroup: THREE.Group | null = null;
      let ghostKind: BuildingKind | null = null;
      let hoveredTile: { gx: number; gz: number } | null = null;

      const assetEntries = new Map<string, AssetEntry>();
      let flowRoutes: FlowRoute[] = [];

      // Pre-allocated scratch math objects (zero allocations inside RAF)
      const _v1 = new THREE.Vector3();
      const _v2 = new THREE.Vector3();
      const _v3 = new THREE.Vector3();
      const _tangent = new THREE.Vector3();
      const _projVec = new THREE.Vector3();
      const _color = new THREE.Color();
      const raycaster = new THREE.Raycaster();
      const pointerNdc = new THREE.Vector2();
      const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

      // Camera transition damping state
      let isTransitioning = false;
      const desiredCamPos = new THREE.Vector3(29, 26, 29);
      const desiredTarget = new THREE.Vector3(0, 0.5, 0);
      let desiredZoom = 1.02;

      controls.addEventListener('start', () => {
        isTransitioning = false;
      });

      const updateGhost = () => {
        const { tool, activeBrush, ghostRotation, items } = propsRef.current;
        const showPlace = tool === 'place' || (tool === 'move' && movingIdRef.current !== null);
        if (!showPlace || !hoveredTile) {
          hoverCursor.visible = false;
          if (ghostGroup) ghostGroup.visible = false;
          return;
        }

        const occupied = items.some(
          (it) =>
            it.gx === hoveredTile!.gx &&
            it.gz === hoveredTile!.gz &&
            it.id !== movingIdRef.current
        );

        const movingItem =
          tool === 'move' && movingIdRef.current
            ? items.find((i) => i.id === movingIdRef.current)
            : null;
        const targetKind = movingItem ? movingItem.kind : activeBrush;
        const targetRot = movingItem ? movingItem.rotation : ghostRotation;

        gridToWorld(hoveredTile.gx, hoveredTile.gz, _v1);
        hoverCursor.position.set(_v1.x, 0.022, _v1.z);
        (hoverCursor.material as THREE.MeshBasicMaterial).color.set(
          occupied ? '#f06565' : '#6bd490'
        );
        hoverCursor.visible = true;

        if (!ghostGroup || ghostKind !== targetKind) {
          if (ghostGroup) {
            scene.remove(ghostGroup);
            disposeObjectSubtree(ghostGroup);
          }
          const built = buildPlacedAsset(targetKind, textures);
          ghostGroup = built.group;
          ghostKind = targetKind;
          ghostGroup.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const m = obj as THREE.Mesh;
              m.castShadow = false;
              m.receiveShadow = false;
              m.material = new THREE.MeshStandardMaterial({
                color: '#59c8d8',
                transparent: true,
                opacity: 0.42,
                roughness: 0.4,
              });
            }
          });
          scene.add(ghostGroup);
        }

        ghostGroup.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            ((obj as THREE.Mesh).material as THREE.MeshStandardMaterial).color.set(
              occupied ? '#f06565' : '#6bd490'
            );
          }
        });
        ghostGroup.position.set(_v1.x, 0, _v1.z);
        ghostGroup.rotation.y = (targetRot * Math.PI) / 2;
        ghostGroup.visible = true;
      };

      const addFlowCurve = (
        pA: THREE.Vector3,
        pB: THREE.Vector3,
        hex: string,
        archHeight: number,
        isFeedback: boolean
      ) => {
        const mid = pA.clone().lerp(pB, 0.5);
        mid.y = archHeight;
        const start = pA.clone().setY(isFeedback ? 2.2 : 0.9);
        const end = pB.clone().setY(isFeedback ? 2.3 : 0.9);
        const curve = new THREE.CatmullRomCurve3([start, mid, end]);
        const pts = curve.getPoints(36);
        const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
        const lineMat = new THREE.LineBasicMaterial({
          color: hex,
          transparent: true,
          opacity: isFeedback ? 0.95 : 0.52,
        });
        const line = new THREE.Line(lineGeo, lineMat);
        routesRoot.add(line);

        const packetCount = isFeedback ? 3 : 2;
        const packets: THREE.Mesh[] = [];
        for (let k = 0; k < packetCount; k++) {
          const pMesh = new THREE.Mesh(
            isFeedback ? new THREE.OctahedronGeometry(0.24, 0) : new THREE.SphereGeometry(0.17, 12, 12),
            new THREE.MeshStandardMaterial({
              color: hex,
              emissive: hex,
              emissiveIntensity: isFeedback ? 1.85 : 1.35,
              roughness: 0.2,
            })
          );
          routesRoot.add(pMesh);
          packets.push(pMesh);
        }
        flowRoutes.push({ curve, line, packets, isFeedback });
      };

      const rebuildRoutes = () => {
        for (const r of flowRoutes) {
          routesRoot.remove(r.line);
          r.line.geometry.dispose();
          (r.line.material as THREE.Material).dispose();
          for (const p of r.packets) {
            routesRoot.remove(p);
            p.geometry.dispose();
            (p.material as THREE.Material).dispose();
          }
        }
        flowRoutes = [];

        const zonePositions = new Map<ZoneKey, THREE.Vector3>();
        const stationPositions = new Map<AuditStationKey, THREE.Vector3>();
        for (const entry of assetEntries.values()) {
          if (entry.zoneKey) zonePositions.set(entry.zoneKey, entry.basePos.clone());
          if (entry.stationKey) stationPositions.set(entry.stationKey, entry.basePos.clone());
        }

        // Operational 5-Zone Ring
        const zonePairs: [ZoneKey, ZoneKey, string][] = [
          ['z1', 'z2', '#59c8d8'],
          ['z2', 'z3', '#6bd490'],
          ['z3', 'z4', '#e6b44c'],
          ['z4', 'z5', '#ee8466'],
          ['z5', 'z1', '#9d8df1'],
        ];
        for (const [a, b, hex] of zonePairs) {
          const pA = zonePositions.get(a);
          const pB = zonePositions.get(b);
          if (pA && pB) addFlowCurve(pA, pB, hex, 1.7, false);
        }

        // Chapter 17 Audit Architecture Chain (Lane 1 -> Strata -> Fase II -> Evaluasi L14)
        const pArm = stationPositions.get('arm_hub');
        const pStrata = stationPositions.get('stratum_vault');
        const pFase2 = stationPositions.get('sampling_lab');
        const pEval = stationPositions.get('eval_gate');
        const pZ1 = zonePositions.get('z1');
        const pZ5 = zonePositions.get('z5');

        if (pZ1 && pArm) addFlowCurve(pZ1, pArm, '#b49ef7', 1.85, false);
        if (pArm && pStrata) addFlowCurve(pArm, pStrata, '#59c8d8', 1.75, false);
        if (pStrata && pFase2) addFlowCurve(pStrata, pFase2, '#6bd490', 1.75, false);
        if (pFase2 && pEval) addFlowCurve(pFase2, pEval, '#e6b44c', 1.75, false);
        if (pZ5 && pEval) addFlowCurve(pZ5, pEval, '#9d8df1', 1.85, false);

        // Active Feedback Loop Arcs when Fase III rejects population
        const { feedbackMode } = propsRef.current;
        if (feedbackMode !== 'none') {
          const sourcePos = pEval ?? pZ5;
          const targetPos =
            feedbackMode === 'revise_arm'
              ? pArm ?? pZ1
              : pFase2 ?? zonePositions.get('z2');

          if (sourcePos && targetPos) {
            addFlowCurve(sourcePos, targetPos, '#f06565', 4.6, true);
          }
          // Also connect eval_gate -> outer operational zone if both exist
          if (pEval && feedbackMode === 'revise_arm' && pZ1) {
            addFlowCurve(pEval, pZ1, '#f06565', 5.2, true);
          } else if (pEval && feedbackMode === 'expand_f2' && zonePositions.get('z2')) {
            addFlowCurve(pEval, zonePositions.get('z2')!, '#f06565', 5.2, true);
          }
        }
      };

      const syncItems = () => {
        const { items } = propsRef.current;
        const incomingIds = new Set(items.map((i) => i.id));

        for (const [id, entry] of assetEntries.entries()) {
          if (!incomingIds.has(id)) {
            assetsRoot.remove(entry.group);
            disposeObjectSubtree(entry.group);
            assetEntries.delete(id);
          }
        }

        for (const item of items) {
          const existing = assetEntries.get(item.id);
          if (!existing || existing.item.kind !== item.kind) {
            if (existing) {
              assetsRoot.remove(existing.group);
              disposeObjectSubtree(existing.group);
            }
            const built = buildPlacedAsset(item.kind, textures);
            built.group.userData.itemId = item.id;
            built.group.traverse((o) => {
              o.userData.itemId = item.id;
            });
            const baseYMap = new Map<THREE.Object3D, number>();
            built.cutawayParts.forEach((p) => baseYMap.set(p, p.position.y));

            gridToWorld(item.gx, item.gz, _v1);
            built.group.position.copy(_v1);
            built.group.rotation.y = (item.rotation * Math.PI) / 2;
            assetsRoot.add(built.group);

            assetEntries.set(item.id, {
              item: { ...item },
              group: built.group,
              cutawayParts: built.cutawayParts,
              beaconMesh: built.beaconMesh,
              zoneKey: built.zoneKey,
              stationKey: built.stationKey,
              dynamicBars: built.dynamicBars,
              spinners: built.spinners,
              personRigs: built.personRigs,
              rigBaseAngles: built.personRigs?.map((r) => ({
                leftArmX: r.leftArm.rotation.x,
                rightArmX: r.rightArm.rotation.x,
              })),
              basePos: _v1.clone(),
              baseYMap,
            });
          } else {
            existing.item = { ...item };
            gridToWorld(item.gx, item.gz, _v1);
            existing.basePos.copy(_v1);
            existing.group.position.copy(_v1);
            existing.group.rotation.y = (item.rotation * Math.PI) / 2;
          }
        }

        rebuildRoutes();
      };

      const focusPreset = (preset: CameraPreset) => {
        isTransitioning = true;
        if (preset === 'iso') {
          desiredTarget.set(0, 0.5, 0);
          desiredCamPos.set(32, 29, 32);
          desiredZoom = 1.02;
          return;
        }
        if (preset === 'top') {
          desiredTarget.set(0, 0, 0);
          desiredCamPos.set(0.01, 48, 0.01);
          desiredZoom = 0.96;
          return;
        }

        for (const entry of assetEntries.values()) {
          if (entry.zoneKey === preset || entry.stationKey === preset) {
            desiredTarget.copy(entry.basePos).add(new THREE.Vector3(0, 0.95, 0));
            desiredCamPos.copy(desiredTarget).add(new THREE.Vector3(14, 13, 14));
            desiredZoom = 1.9;
            return;
          }
        }
      };

      const zoomBy = (factor: number) => {
        if (activeCam === orthoCam) {
          orthoCam.zoom = THREE.MathUtils.clamp(orthoCam.zoom * factor, 0.55, 3.2);
          orthoCam.updateProjectionMatrix();
        } else {
          const offset = perspCam.position.clone().sub(controls.target);
          const len = offset.length();
          const newLen = THREE.MathUtils.clamp(len / factor, 12, 75);
          offset.setLength(newLen);
          perspCam.position.copy(controls.target).add(offset);
        }
        controls.update();
      };

      const capturePng = () => {
        renderer.render(scene, activeCam);
        const url = renderer.domElement.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = `ndu-diorama-3d-${Date.now()}.png`;
        link.href = url;
        link.click();
      };

      const focusRoaming = (roamingId: string) => {
        const entry = roamingMap.get(roamingId);
        if (!entry) return;
        isTransitioning = true;
        desiredTarget.copy(entry.rig.root.position).add(new THREE.Vector3(0, 0.7, 0));
        desiredCamPos.copy(desiredTarget).add(new THREE.Vector3(11.5, 11, 11.5));
        desiredZoom = 2.15;
      };

      const setCameraMode = (persp: boolean) => {
        const nextCam = persp ? perspCam : orthoCam;
        if (nextCam === activeCam) return;
        nextCam.position.copy(activeCam.position);
        activeCam = nextCam;
        controls.object = activeCam;
        controls.update();
      };

      worldApiRef.current = {
        syncItems,
        rebuildRoutes,
        focusPreset,
        focusRoaming,
        zoomBy,
        capturePng,
        updateGhost,
        setCameraMode,
      };

      // Initial populate
      syncItems();
      if (!isSoftwareGl) {
        renderer.compile(scene, activeCam);
      }

      // Pointer raycasting for Isometric Builder & Inspection
      let downX = 0;
      let downY = 0;

      const updatePointer = (ev: PointerEvent) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      };

      const onPointerMove = (ev: PointerEvent) => {
        updatePointer(ev);
        raycaster.setFromCamera(pointerNdc, activeCam);
        if (raycaster.ray.intersectPlane(groundPlane, _v2)) {
          hoveredTile = worldToGrid(_v2.x, _v2.z);
        } else {
          hoveredTile = null;
        }
        updateGhost();
      };

      const onPointerDown = (ev: PointerEvent) => {
        downX = ev.clientX;
        downY = ev.clientY;
      };

      const onPointerUp = (ev: PointerEvent) => {
        const dist = Math.hypot(ev.clientX - downX, ev.clientY - downY);
        if (dist > 6) return;

        updatePointer(ev);
        raycaster.setFromCamera(pointerNdc, activeCam);

        const {
          tool,
          items,
          onSelectItem,
          onSelectRoamingPerson,
          onPlaceAt,
          onMoveItemTo,
          onRotateItem,
          onDeleteItem,
        } = propsRef.current;

        const hits = raycaster.intersectObjects(
          [...roamingRoot.children, ...assetsRoot.children],
          true
        );
        const hitRoamingId =
          hits.length > 0 ? (hits[0].object.userData.roamingPersonId as string | undefined) : undefined;
        const hitItemId =
          hits.length > 0 ? (hits[0].object.userData.itemId as string | undefined) : undefined;
        const hitItem = hitItemId ? items.find((i) => i.id === hitItemId) || null : null;

        if (tool === 'inspect') {
          if (hitRoamingId) {
            const rDef = ROAMING_PERSONNEL_DEFS.find((r) => r.id === hitRoamingId) || null;
            onSelectItem(null);
            onSelectRoamingPerson(rDef);
            if (rDef) focusRoaming(rDef.id);
            return;
          }
          onSelectRoamingPerson(null);
          onSelectItem(hitItem);
          if (hitItem) {
            const zk = BUILTIN_KIND_TO_ZONE[hitItem.kind];
            const sk = BUILTIN_KIND_TO_STATION[hitItem.kind];
            if (zk) focusPreset(zk);
            else if (sk) focusPreset(sk);
          }
          return;
        }

        if (tool === 'rotate') {
          if (hitItem) onRotateItem(hitItem.id);
          return;
        }

        if (tool === 'erase') {
          if (hitItem) onDeleteItem(hitItem.id);
          return;
        }

        if (tool === 'move') {
          if (!movingIdRef.current) {
            if (hitItem) {
              movingIdRef.current = hitItem.id;
              onSelectItem(hitItem);
              updateGhost();
            }
          } else {
            if (raycaster.ray.intersectPlane(groundPlane, _v2)) {
              const tile = worldToGrid(_v2.x, _v2.z);
              if (tile) {
                const occupied = items.some(
                  (i) => i.gx === tile.gx && i.gz === tile.gz && i.id !== movingIdRef.current
                );
                if (!occupied) {
                  onMoveItemTo(movingIdRef.current, tile.gx, tile.gz);
                  movingIdRef.current = null;
                  updateGhost();
                }
              }
            }
          }
          return;
        }

        if (tool === 'place') {
          if (raycaster.ray.intersectPlane(groundPlane, _v2)) {
            const tile = worldToGrid(_v2.x, _v2.z);
            if (tile) {
              const occupied = items.some((i) => i.gx === tile.gx && i.gz === tile.gz);
              if (!occupied) {
                onPlaceAt(tile.gx, tile.gz);
              } else if (hitItem) {
                onSelectItem(hitItem);
              }
            }
          }
        }
      };

      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      let viewportW = width;
      let viewportH = height;
      const onResize = () => {
        viewportW = Math.max(1, container.clientWidth);
        viewportH = Math.max(1, container.clientHeight);
        const asp = viewportW / viewportH;
        orthoCam.left = (-frustumSize * asp) / 2;
        orthoCam.right = (frustumSize * asp) / 2;
        orthoCam.top = frustumSize / 2;
        orthoCam.bottom = -frustumSize / 2;
        orthoCam.updateProjectionMatrix();
        perspCam.aspect = asp;
        perspCam.updateProjectionMatrix();
        renderer.setSize(viewportW, viewportH);
      };
      const resizeObs = new ResizeObserver(onResize);
      resizeObs.observe(container);

      // Animation loop
      let rafId = 0;
      let timerId = 0;
      let lastTime = performance.now();
      let elapsed = 0;
      let walkClock = 0;
      let destroyed = false;

      const glRaw = renderer.getContext();
      const afterDraw = (fn: () => void) => {
        if (!isSoftwareGl) {
          rafId = requestAnimationFrame(fn);
          return;
        }
        const sync =
          glRaw instanceof WebGL2RenderingContext
            ? glRaw.fenceSync(glRaw.SYNC_GPU_COMMANDS_COMPLETE, 0)
            : null;
        if (!sync) {
          timerId = window.setTimeout(fn, 16);
          return;
        }
        const poll = () => {
          if (destroyed) {
            (glRaw as WebGL2RenderingContext).deleteSync(sync);
            return;
          }
          const st = (glRaw as WebGL2RenderingContext).clientWaitSync(sync, 0, 0);
          if (st === (glRaw as WebGL2RenderingContext).TIMEOUT_EXPIRED) {
            timerId = window.setTimeout(poll, 4);
          } else {
            (glRaw as WebGL2RenderingContext).deleteSync(sync);
            rafId = requestAnimationFrame(fn);
          }
        };
        timerId = window.setTimeout(poll, 0);
      };

      const animate = () => {
        if (destroyed) return;
        const now = performance.now();
        const rawDt = (now - lastTime) / 1000;
        lastTime = now;
        const dt = Math.min(rawDt, 0.05);
        elapsed += dt;

        const {
          flowPlaying,
          cutawayAmount,
          nightMode,
          selectedItemId,
          selectedRoamingId,
          unresolvedZones,
          isPopulationAccepted,
          labelsVisible,
          aar,
          ir,
          cr,
          stratumShares,
        } = propsRef.current;

        if (flowPlaying) walkClock += dt;

        // Smooth daylight vs night audit control room lighting
        const targetBg = nightMode ? nightBg : dayBg;
        (scene.background as THREE.Color).lerp(targetBg, 1 - Math.exp(-5 * dt));
        if (scene.fog) scene.fog.color.copy(scene.background as THREE.Color);
        keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, nightMode ? 1.1 : 2.1, 6, dt);
        hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, nightMode ? 0.45 : 0.78, 6, dt);

        // Smooth camera presets
        if (isTransitioning) {
          activeCam.position.x = THREE.MathUtils.damp(activeCam.position.x, desiredCamPos.x, 6, dt);
          activeCam.position.y = THREE.MathUtils.damp(activeCam.position.y, desiredCamPos.y, 6, dt);
          activeCam.position.z = THREE.MathUtils.damp(activeCam.position.z, desiredCamPos.z, 6, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTarget.x, 6, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTarget.y, 6, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTarget.z, 6, dt);
          if (activeCam === orthoCam) {
            orthoCam.zoom = THREE.MathUtils.damp(orthoCam.zoom, desiredZoom, 6, dt);
            orthoCam.updateProjectionMatrix();
          }
          if (
            activeCam.position.distanceTo(desiredCamPos) < 0.08 &&
            controls.target.distanceTo(desiredTarget) < 0.05
          ) {
            isTransitioning = false;
          }
        }
        controls.update();

        // Update selection ring (tracks either roaming personnel or placed assets)
        if (selectedRoamingId && roamingMap.has(selectedRoamingId)) {
          const rSel = roamingMap.get(selectedRoamingId)!;
          selectionRing.visible = true;
          selectionRing.scale.setScalar(0.55);
          selectionRing.position.set(rSel.rig.root.position.x, 0.032, rSel.rig.root.position.z);
          selectionRing.rotation.z = Math.PI / 4 + elapsed * 0.65;
        } else if (selectedItemId && assetEntries.has(selectedItemId)) {
          const sel = assetEntries.get(selectedItemId)!;
          selectionRing.visible = true;
          selectionRing.scale.setScalar(1.0);
          selectionRing.position.set(sel.group.position.x, 0.028, sel.group.position.z);
          selectionRing.rotation.z = Math.PI / 4 + elapsed * 0.4;
        } else {
          selectionRing.visible = false;
        }

        // Update dynamic bars, spinners, cutaway roofs, forklift shuttles, street lamps & beacons
        for (const entry of assetEntries.values()) {
          for (const part of entry.cutawayParts) {
            const baseY = entry.baseYMap.get(part) ?? 0;
            const targetY = baseY + cutawayAmount * 2.15;
            part.position.y = THREE.MathUtils.damp(part.position.y, targetY, 8, dt);
          }

          if (entry.spinners) {
            for (const sp of entry.spinners) {
              sp.rotation.y += dt * (flowPlaying ? 1.4 : 0.35);
            }
          }

          if (entry.dynamicBars && entry.stationKey === 'arm_hub') {
            const aarH = THREE.MathUtils.clamp((aar / 10) * 1.45, 0.22, 1.55);
            const irH = THREE.MathUtils.clamp((ir / 100) * 1.45, 0.28, 1.55);
            const crH = THREE.MathUtils.clamp((cr / 100) * 1.45, 0.28, 1.55);
            if (entry.dynamicBars.aar) {
              entry.dynamicBars.aar.scale.y = THREE.MathUtils.damp(entry.dynamicBars.aar.scale.y, aarH, 7, dt);
            }
            if (entry.dynamicBars.ir) {
              entry.dynamicBars.ir.scale.y = THREE.MathUtils.damp(entry.dynamicBars.ir.scale.y, irH, 7, dt);
            }
            if (entry.dynamicBars.cr) {
              entry.dynamicBars.cr.scale.y = THREE.MathUtils.damp(entry.dynamicBars.cr.scale.y, crH, 7, dt);
            }
          }

          if (entry.dynamicBars && entry.stationKey === 'stratum_vault') {
            const [sh1, sh2, sh3] = stratumShares;
            if (entry.dynamicBars.s1) {
              entry.dynamicBars.s1.scale.y = THREE.MathUtils.damp(
                entry.dynamicBars.s1.scale.y,
                0.28 + sh1 * 2.0,
                7,
                dt
              );
            }
            if (entry.dynamicBars.s2) {
              entry.dynamicBars.s2.scale.y = THREE.MathUtils.damp(
                entry.dynamicBars.s2.scale.y,
                0.28 + sh2 * 2.0,
                7,
                dt
              );
            }
            if (entry.dynamicBars.s3) {
              entry.dynamicBars.s3.scale.y = THREE.MathUtils.damp(
                entry.dynamicBars.s3.scale.y,
                0.28 + sh3 * 2.0,
                7,
                dt
              );
            }
          }

          if (entry.item.kind === 'forklift') {
            const swing = flowPlaying ? Math.sin(elapsed * 1.6 + entry.item.gx) * 0.42 : 0;
            const yaw = (entry.item.rotation * Math.PI) / 2;
            entry.group.position.set(
              entry.basePos.x + Math.cos(yaw) * swing,
              entry.basePos.y,
              entry.basePos.z - Math.sin(yaw) * swing
            );
          }

          if (entry.item.kind === 'street_lamp' && entry.beaconMesh) {
            const mat = entry.beaconMesh.material as THREE.MeshStandardMaterial;
            mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, nightMode ? 2.4 : 0.7, 6, dt);
          }

          if (entry.beaconMesh && entry.zoneKey) {
            const hasAnomaly = unresolvedZones.includes(entry.zoneKey);
            entry.beaconMesh.rotation.y += dt * (hasAnomaly ? 2.4 : 0.9);
            const mat = entry.beaconMesh.material as THREE.MeshStandardMaterial;
            if (hasAnomaly) {
              const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5.2);
              _color.set('#f06565').lerp(new THREE.Color('#e6b44c'), pulse);
              mat.color.copy(_color);
              mat.emissive.copy(_color);
              mat.emissiveIntensity = 1.4 + pulse * 1.1;
              entry.beaconMesh.scale.setScalar(1 + pulse * 0.25);
            } else if (!isPopulationAccepted && entry.zoneKey === 'z5') {
              _color.set('#f06565');
              mat.color.copy(_color);
              mat.emissive.copy(_color);
              mat.emissiveIntensity = 1.7;
              entry.beaconMesh.scale.setScalar(1.15);
            } else {
              _color.set(ZONE_BEACON_COLORS[entry.zoneKey]);
              mat.color.copy(_color);
              mat.emissive.copy(_color);
              mat.emissiveIntensity = 1.15;
              entry.beaconMesh.scale.setScalar(1);
            }
          }

          if (entry.beaconMesh && entry.stationKey) {
            const mat = entry.beaconMesh.material as THREE.MeshStandardMaterial;
            if (entry.stationKey === 'eval_gate') {
              const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.2);
              if (isPopulationAccepted) {
                _color.set('#6bd490');
                mat.color.copy(_color);
                mat.emissive.copy(_color);
                mat.emissiveIntensity = 1.35;
                entry.beaconMesh.scale.setScalar(1);
              } else {
                _color.set('#f06565').lerp(new THREE.Color('#e6b44c'), pulse * 0.5);
                mat.color.copy(_color);
                mat.emissive.copy(_color);
                mat.emissiveIntensity = 1.7 + pulse * 0.9;
                entry.beaconMesh.scale.setScalar(1.15 + pulse * 0.18);
              }
            } else {
              entry.beaconMesh.rotation.y += dt * 1.05;
            }
          }

          // Animate embedded zone/station workers & placed crew modules
          if (entry.personRigs && entry.personRigs.length > 0) {
            for (let rIdx = 0; rIdx < entry.personRigs.length; rIdx++) {
              const rig = entry.personRigs[rIdx];
              const baseAngles = entry.rigBaseAngles?.[rIdx];
              const baseL = baseAngles ? baseAngles.leftArmX : 0;
              const baseR = baseAngles ? baseAngles.rightArmX : 0;
              if (flowPlaying) {
                const t = elapsed * 2.4 + rig.phase;
                rig.head.rotation.y = Math.sin(t * 0.65) * 0.32;
                rig.head.rotation.x = Math.sin(t * 1.1) * 0.09;
                rig.rightArm.rotation.x = baseR + Math.sin(t * 1.4) * 0.18;
                rig.leftArm.rotation.x = baseL + Math.cos(t * 1.15) * 0.12;
              } else {
                rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, 0, 8, dt);
                rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, 0, 8, dt);
                rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, baseR, 8, dt);
                rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, baseL, 8, dt);
              }
            }
          }
        }

        // Animate 4 autonomous roaming personnel patrolling walkways & plaza paths
        for (let i = 0; i < roamingEntries.length; i++) {
          const rEntry = roamingEntries[i];
          const u = (rEntry.def.phaseOffset + walkClock * rEntry.def.speed) % 1;
          rEntry.curve.getPointAt(u, _v1);
          rEntry.curve.getTangentAt(u, _tangent);
          rEntry.rig.root.position.copy(_v1);
          rEntry.rig.root.rotation.y = Math.atan2(_tangent.x, _tangent.z);

          if (flowPlaying) {
            const stride = walkClock * 8.8 + rEntry.rig.phase;
            rEntry.rig.leftLeg.rotation.x = Math.sin(stride) * 0.48;
            rEntry.rig.rightLeg.rotation.x = -Math.sin(stride) * 0.48;
            rEntry.rig.leftArm.rotation.x = rEntry.baseLeftArmX - Math.sin(stride) * 0.35;
            rEntry.rig.rightArm.rotation.x = rEntry.baseRightArmX + Math.sin(stride) * 0.14;
            rEntry.rig.head.rotation.y = Math.sin(elapsed * 1.6 + rEntry.rig.phase) * 0.2;
            rEntry.rig.root.position.y = _v1.y + Math.abs(Math.sin(stride)) * 0.032;
          } else {
            rEntry.rig.leftLeg.rotation.x = THREE.MathUtils.damp(rEntry.rig.leftLeg.rotation.x, 0, 10, dt);
            rEntry.rig.rightLeg.rotation.x = THREE.MathUtils.damp(rEntry.rig.rightLeg.rotation.x, 0, 10, dt);
            rEntry.rig.leftArm.rotation.x = THREE.MathUtils.damp(
              rEntry.rig.leftArm.rotation.x,
              rEntry.baseLeftArmX,
              10,
              dt
            );
            rEntry.rig.rightArm.rotation.x = THREE.MathUtils.damp(
              rEntry.rig.rightArm.rotation.x,
              rEntry.baseRightArmX,
              10,
              dt
            );
            rEntry.rig.head.rotation.y = THREE.MathUtils.damp(rEntry.rig.head.rotation.y, 0, 10, dt);
          }
        }

        // Animate dual patrol logistics trucks smoothly around the 14x14 loop
        const truckU1 = (walkClock * 0.038 + 0.004) % 1;
        patrolCurve.getPointAt(truckU1, _v1);
        patrolCurve.getTangentAt(truckU1, _tangent);
        patrolTruck1.position.copy(_v1);
        patrolTruck1.rotation.y = Math.atan2(-_tangent.z, _tangent.x);

        const truckU2 = (truckU1 + 0.5) % 1;
        patrolCurve.getPointAt(truckU2, _v1);
        patrolCurve.getTangentAt(truckU2, _tangent);
        patrolTruck2.position.copy(_v1);
        patrolTruck2.rotation.y = Math.atan2(-_tangent.z, _tangent.x);

        // Rotate ambient central plaza telemetry motes slowly
        dataMotes.rotation.y += dt * (flowPlaying ? 0.14 : 0.03);

        // Animate 3D flow packets along Zone & Audit curves + Feedback Loop arcs
        const flowSpeed = flowPlaying ? 0.24 : 0;
        for (let rIdx = 0; rIdx < flowRoutes.length; rIdx++) {
          const route = flowRoutes[rIdx];
          for (let pIdx = 0; pIdx < route.packets.length; pIdx++) {
            const pkt = route.packets[pIdx];
            const tBase =
              (elapsed * (route.isFeedback ? 0.38 : flowSpeed || 0.04) +
                pIdx / route.packets.length +
                rIdx * 0.17) %
              1;
            route.curve.getPointAt(tBase, _v3);
            pkt.position.copy(_v3);
            pkt.rotation.y += dt * 1.8;
            pkt.visible = flowPlaying || route.isFeedback;
          }
        }

        // Project 3D diorama anchors to screen DOM transforms (zero React re-renders!)
        if (labelsVisible) {
          for (const [id, el] of labelDomMapRef.current.entries()) {
            const rEntry = roamingMap.get(id);
            if (rEntry) {
              _projVec.set(
                rEntry.rig.root.position.x,
                rEntry.rig.root.position.y + 1.42,
                rEntry.rig.root.position.z
              );
            } else {
              const entry = assetEntries.get(id);
              if (!entry) {
                el.style.display = 'none';
                continue;
              }
              const yOff = entry.zoneKey ? 3.25 : entry.stationKey ? 2.75 : 2.15;
              _projVec.set(entry.basePos.x, yOff, entry.basePos.z);
            }
            _projVec.project(activeCam);
            if (_projVec.z < -1 || _projVec.z > 1) {
              el.style.display = 'none';
              continue;
            }
            const sx = (_projVec.x * 0.5 + 0.5) * viewportW;
            const sy = (-_projVec.y * 0.5 + 0.5) * viewportH;
            el.style.display = 'inline-flex';
            el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          }
        }

        renderer.render(scene, activeCam);
        afterDraw(animate);
      };

      afterDraw(animate);

      return () => {
        destroyed = true;
        cancelAnimationFrame(rafId);
        clearTimeout(timerId);
        resizeObs.disconnect();
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        controls.dispose();
        disposeObjectSubtree(patrolTruck1);
        disposeObjectSubtree(patrolTruck2);
        for (const rEntry of roamingEntries) {
          disposeObjectSubtree(rEntry.rig.root);
        }
        moteGeo.dispose();
        moteMat.dispose();
        cityGeo.dispose();
        cityMat.dispose();
        for (const entry of assetEntries.values()) {
          disposeObjectSubtree(entry.group);
        }
        if (ghostGroup) disposeObjectSubtree(ghostGroup);
        textures.dispose();
        envTex.dispose();
        pmrem.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    // Sync React item list & feedback mode updates into live Three.js world without remounting WebGL
    useEffect(() => {
      worldApiRef.current?.syncItems();
      worldApiRef.current?.updateGhost();
    }, [props.items, props.feedbackMode]);

    useEffect(() => {
      if (props.tool !== 'move') {
        movingIdRef.current = null;
      }
      worldApiRef.current?.updateGhost();
    }, [props.tool, props.activeBrush, props.ghostRotation]);

    useEffect(() => {
      worldApiRef.current?.setCameraMode(props.isPerspective);
    }, [props.isPerspective]);

    return (
      <div className="relative h-full w-full overflow-hidden bg-[#0b1116]">
        <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

        {/* Projected 3D Diorama Labels (positioned via direct DOM transform at 60fps) */}
        {props.labelsVisible && (
          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            {labelAnchors.map((lbl) => {
              const isSelected = lbl.isRoaming
                ? props.selectedRoamingId === lbl.id
                : props.selectedItemId === lbl.id;
              return (
                <button
                  key={lbl.id}
                  ref={(node) => {
                    if (node) labelDomMapRef.current.set(lbl.id, node);
                    else labelDomMapRef.current.delete(lbl.id);
                  }}
                  type="button"
                  onClick={() => {
                    if (lbl.isRoaming && lbl.roamingDef) {
                      props.onSelectItem(null);
                      props.onSelectRoamingPerson(lbl.roamingDef);
                      worldApiRef.current?.focusRoaming(lbl.roamingDef.id);
                      return;
                    }
                    props.onSelectRoamingPerson(null);
                    const matched = props.items.find((i) => i.id === lbl.id) || null;
                    props.onSelectItem(matched);
                    if (matched) {
                      const zk = BUILTIN_KIND_TO_ZONE[matched.kind];
                      const sk = BUILTIN_KIND_TO_STATION[matched.kind];
                      if (zk) worldApiRef.current?.focusPreset(zk);
                      else if (sk) worldApiRef.current?.focusPreset(sk);
                    }
                  }}
                  style={{ display: 'none' }}
                  className={`pointer-events-auto absolute left-0 top-0 items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-semibold tracking-wide whitespace-nowrap shadow-lg transition-colors ${
                    isSelected
                      ? 'border-[#59c8d8] bg-[#163840] text-[#eef4f7]'
                      : lbl.hasAlert
                        ? 'border-[#f06565] bg-[#2a1417]/95 text-[#f9b4b4]'
                        : lbl.isRoaming
                          ? 'border-[#375162] bg-[#0b131a]/90 text-[#c7f0f7] hover:border-[#59c8d8]'
                          : 'border-[#243642] bg-[#0e151b]/92 text-[#eef4f7] hover:border-[#59c8d8]'
                  }`}
                >
                  <span
                    className={`h-2 w-2 shrink-0 ${lbl.isRoaming ? 'rounded-full' : 'rounded-xs'}`}
                    style={{ backgroundColor: lbl.colorHex }}
                  />
                  <span>{lbl.shortLabel}</span>
                </button>
              );
            })}
          </div>
        )}

        {contextLost && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0b1116]/95 p-6 text-center">
            <h2 className="font-display text-xl font-semibold text-[#eef4f7]">
              Konteks WebGL Terhenti Sementara
            </h2>
            <p className="mt-2 max-w-md text-sm text-[#98aebc]">
              GPU sedang memulihkan tampilan 3D Isometric Diorama PT NDU. Muat ulang halaman bila
              adegan tidak pulih otomatis dalam beberapa detik.
            </p>
          </div>
        )}
      </div>
    );
  }
);

const BUILTIN_KIND_TO_ZONE: Partial<Record<BuildingKind, ZoneKey>> = {
  zone_office: 'z1',
  zone_warehouse: 'z2',
  zone_dock: 'z3',
  zone_retail: 'z4',
  zone_finance: 'z5',
};

const BUILTIN_KIND_TO_STATION: Partial<Record<BuildingKind, AuditStationKey>> = {
  arm_hub: 'arm_hub',
  stratum_vault: 'stratum_vault',
  sampling_lab: 'sampling_lab',
  eval_gate: 'eval_gate',
};

const ZONE_BEACON_COLORS: Record<ZoneKey, string> = {
  z1: '#59c8d8',
  z2: '#6bd490',
  z3: '#e6b44c',
  z4: '#ee8466',
  z5: '#9d8df1',
};
