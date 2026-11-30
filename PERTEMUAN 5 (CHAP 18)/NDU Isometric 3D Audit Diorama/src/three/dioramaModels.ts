import * as THREE from 'three';
import {
  ANOMALIES,
  CLIENT_NODES,
  STAFF_NPCS,
  ZoneId,
  ZONES,
} from '../data/auditData';
import { DioramaMaterials } from './materials';
import { createPersonRig, PersonRig } from './characterBuilder';
import {
  createContactShadowTexture,
  createOfficeFloorTexture,
  createPlaqueTexture,
  createPlinthDeckTexture,
  createRoadTexture,
  createScreenTexture,
  createTruckLiveryTexture,
  createWarehouseFloorTexture,
} from './proceduralTextures';

export interface InteractiveTarget {
  kind: 'anomaly' | 'zone' | 'client' | 'npc';
  id: string;
  label: string;
  hitMesh: THREE.Mesh;
  visualGroup: THREE.Object3D;
}

export interface FlowPulse {
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  speed: number;
  offset: number;
  category: 'vouching' | 'tracing' | 'phase3';
}

export interface AnomalyBeaconRef {
  anomalyId: string;
  group: THREE.Group;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
  stem: THREE.Mesh;
  originalColor: THREE.Color;
}

export interface NpcActorRef {
  id: string;
  rig: PersonRig;
  basePos: THREE.Vector3;
  baseFacingY: number;
  relatedAnomalyIds: string[];
  phase: number;
}

export interface PatrolActorRef {
  rig: PersonRig;
  waypoints: THREE.Vector3[];
  speed: number;
  progress: number;
}

export interface DioramaSceneRefs {
  root: THREE.Group;
  baseLayer: THREE.Group;
  opsLayer: THREE.Group;
  flowLayer: THREE.Group;
  anomalyLayer: THREE.Group;
  vouchingGroup: THREE.Group;
  tracingGroup: THREE.Group;
  phase3Group: THREE.Group;
  mainDeckMesh: THREE.Mesh;
  conveyorCrates: { mesh: THREE.Group; t: number }[];
  deliveryTruck: THREE.Group;
  courierVan: THREE.Group;
  heldChecksGroup: THREE.Group;
  remittanceSlipsGroup: THREE.Group;
  discountLockMesh: THREE.Mesh;
  erpGateBar: THREE.Mesh;
  cutoffRing: THREE.Mesh;
  atriumSpire: THREE.Group;
  forkliftLiftGroup: THREE.Group;
  vaultWheelGroup: THREE.Group;
  auditorRig: PersonRig;
  npcRefs: NpcActorRef[];
  patrolRefs: PatrolActorRef[];
  pulses: FlowPulse[];
  beacons: Map<string, AnomalyBeaconRef>;
  interactiveTargets: InteractiveTarget[];
  disposables: { geometries: THREE.BufferGeometry[]; textures: THREE.Texture[]; materials: THREE.Material[] };
}

export function buildDioramaScene(
  mats: DioramaMaterials,
  maxAnisotropy: number,
): DioramaSceneRefs {
  const geometries: THREE.BufferGeometry[] = [];
  const textures: THREE.Texture[] = [];
  const extraMaterials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    extraMaterials.push(m);
    return m;
  };

  const contactTex = trackTex(createContactShadowTexture());
  const contactMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );

  const addContactShadow = (parent: THREE.Object3D, w: number, d: number, x = 0, y = 0.015, z = 0) => {
    const plane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, d)), contactMat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, y, z);
    parent.add(plane);
    return plane;
  };

  const root = new THREE.Group();
  const baseLayer = new THREE.Group();
  const opsLayer = new THREE.Group();
  const flowLayer = new THREE.Group();
  const anomalyLayer = new THREE.Group();
  root.add(baseLayer, opsLayer, flowLayer, anomalyLayer);

  const interactiveTargets: InteractiveTarget[] = [];
  const registerClickable = (
    kind: InteractiveTarget['kind'],
    id: string,
    label: string,
    pos: [number, number, number],
    size: [number, number, number],
    visualGroup: THREE.Object3D,
    parent: THREE.Object3D,
  ) => {
    const hitMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(size[0], size[1], size[2])),
      trackMat(new THREE.MeshBasicMaterial({ visible: false })),
    );
    hitMesh.position.set(pos[0], pos[1], pos[2]);
    hitMesh.layers.set(1);
    hitMesh.userData = { kind, id, label };
    parent.add(hitMesh);
    interactiveTargets.push({ kind, id, label, hitMesh, visualGroup });
  };

  // ============================================================================
  // 1. ARCHITECTURAL PLINTH & PERIMETER ROADWAY (baseLayer)
  // ============================================================================
  const plinthGroup = new THREE.Group();
  baseLayer.add(plinthGroup);

  // Lower dark stepped base
  const lowerBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(27.6, 0.9, 21.6)),
    mats.plinthCore,
  );
  lowerBase.position.y = -0.65;
  lowerBase.receiveShadow = true;
  plinthGroup.add(lowerBase);

  // Mid metallic bevel trim
  const midTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(26.8, 0.28, 20.8)),
    mats.plinthTrim,
  );
  midTrim.position.y = -0.14;
  midTrim.receiveShadow = true;
  plinthGroup.add(midTrim);

  // Brass architectural inlay ring around main deck
  const brassBorder = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(20.4, 0.08, 16.4)),
    mats.brassGold,
  );
  brassBorder.position.y = -0.02;
  plinthGroup.add(brassBorder);

  // Main walkable deck
  const deckTex = trackTex(createPlinthDeckTexture(maxAnisotropy));
  const deckMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: deckTex,
      roughness: 0.78,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const mainDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(20, 0.14, 16)),
    deckMat,
  );
  mainDeck.position.y = -0.05;
  mainDeck.receiveShadow = true;
  plinthGroup.add(mainDeck);

  // Perimeter Logistics Road (South & East/West apron)
  const roadTex = trackTex(createRoadTexture(maxAnisotropy));
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: roadTex,
      roughness: 0.88,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const southRoad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(26.2, 0.06, 2.2)),
    roadMat,
  );
  southRoad.position.set(0, -0.01, 9.2);
  southRoad.receiveShadow = true;
  plinthGroup.add(southRoad);

  const northApron = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(26.2, 0.05, 1.8)),
    mats.plinthTrim,
  );
  northApron.position.set(0, -0.02, -9.2);
  northApron.receiveShadow = true;
  plinthGroup.add(northApron);

  // Stylized Perimeter Trees using InstancedMesh (trunk + 2 canopy tiers)
  const treeCoords: [number, number][] = [
    [-12.2, -3.5],
    [-12.2, 0.5],
    [-12.2, 4.2],
    [12.2, -3.5],
    [12.2, 0.5],
    [12.2, 4.2],
    [-3.2, -9.3],
    [3.2, -9.3],
    [-8.5, -9.3],
    [8.5, -9.3],
    [-2.5, 9.8],
    [2.5, 9.8],
    [-11.8, 9.8],
    [11.8, 9.8],
  ];
  // Plus extra small shrubs to exceed 20 instances cleanly
  for (let i = -9; i <= 9; i += 3) {
    if (Math.abs(i) > 1) treeCoords.push([i, -9.6]);
  }
  const treeCount = treeCoords.length;
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 0.55, 8));
  trunkGeo.translate(0, 0.275, 0);
  const canopyGeo = trackGeo(new THREE.DodecahedronGeometry(0.45, 1));
  canopyGeo.translate(0, 0.85, 0);

  const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.trunkBark, treeCount);
  const canopyInst = new THREE.InstancedMesh(canopyGeo, mats.foliageGreen, treeCount);
  trunkInst.castShadow = true;
  canopyInst.castShadow = true;
  canopyInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();
  treeCoords.forEach(([tx, tz], idx) => {
    const s = 0.85 + ((idx * 17) % 30) / 100; // ±15% variation
    dummy.position.set(tx, 0.02, tz);
    dummy.rotation.set(0, (idx * 1.1) % Math.PI, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);
    canopyInst.setMatrixAt(idx, dummy.matrix);
    tintColor.setHSL(0.38 + ((idx % 5) - 2) * 0.015, 0.45, 0.34 + (idx % 3) * 0.04);
    canopyInst.setColorAt(idx, tintColor);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  baseLayer.add(trunkInst, canopyInst);

  // Helper to build a zone plaque sign mounted flush on the floor
  const createPlaque = (
    code: string,
    title: string,
    accentHex: string,
    x: number,
    z: number,
    rotY = 0,
  ) => {
    const g = new THREE.Group();
    const tex = trackTex(createPlaqueTexture(maxAnisotropy, code, title, '#0f172a', accentHex));
    const boardMat = trackMat(
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.2 }),
    );
    const post = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 0.45, 8)),
      mats.steelRack,
    );
    post.position.y = 0.225;
    const face = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.65, 0.08)), boardMat);
    face.position.y = 0.68;
    face.castShadow = true;
    g.add(post, face);
    g.position.set(x, 0.02, z);
    g.rotation.y = rotY;
    return g;
  };

  // ============================================================================
  // 2. ZONA 1: DIVISI SALES ORDER & MASTER PRICE LIST ERP (North-West)
  // ============================================================================
  const salesZone = new THREE.Group();
  salesZone.position.set(-5.6, 0.02, -4.6);
  opsLayer.add(salesZone);
  addContactShadow(salesZone, 7.2, 6.2, 0, 0.01, 0);

  const officeTex = trackTex(createOfficeFloorTexture(maxAnisotropy));
  const officeFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: officeTex,
      roughness: 0.72,
      metalness: 0.05,
    }),
  );
  const salesPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.6, 0.14, 5.6)),
    officeFloorMat,
  );
  salesPad.position.y = 0.07;
  salesPad.receiveShadow = true;
  salesZone.add(salesPad);

  // Cutaway L-walls (back & left)
  const salesBackWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.6, 2.2, 0.18)),
    mats.wallPlaster,
  );
  salesBackWall.position.set(0, 1.24, -2.71);
  salesBackWall.castShadow = true;
  salesBackWall.receiveShadow = true;

  const salesSideWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 2.2, 5.42)),
    mats.wallAccentNavy,
  );
  salesSideWall.position.set(-3.21, 1.24, 0.09);
  salesSideWall.castShadow = true;

  // Front glass partition
  const salesGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.2, 1.75, 0.08)),
    mats.glassPartition,
  );
  salesGlass.position.set(-1.1, 1.02, 2.74);
  salesZone.add(salesBackWall, salesSideWall, salesGlass);

  // Sales Manager Executive Desk (Composite 6-part group)
  const execDesk = new THREE.Group();
  execDesk.position.set(-0.6, 0.14, -0.4);
  const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.1, 1.1)), mats.oakWood);
  deskTop.position.y = 0.76;
  deskTop.castShadow = true;
  const deskLegL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.72, 0.95)), mats.steelRack);
  deskLegL.position.set(-1.05, 0.36, 0);
  const deskLegR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.72, 0.95)), mats.darkCharcoal);
  deskLegR.position.set(0.82, 0.36, 0);

  // ERP Monitor showing Master Price List & Anomali 2
  const mplTex = trackTex(
    createScreenTexture(
      maxAnisotropy,
      'ERP · MASTER PRICE LIST',
      ['UD SENTOSA ABADI', 'INV-2023-1202 : Rp67.000.000', 'DISKON MANUAL : 15% (BYPASS)', 'SELISIH : Rp10.050.000'],
      '#d97706',
    ),
  );
  const mplScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: mplTex,
      emissive: 0xd97706,
      emissiveMap: mplTex,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    }),
  );
  const monStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.32, 0.12)), mats.brushedAluminum);
  monStand.position.set(-0.2, 0.96, -0.22);
  const monFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.68, 0.07)), mats.darkCharcoal);
  monFrame.position.set(-0.2, 1.24, -0.22);
  const monScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.06, 0.6)), mplScreenMat);
  monScreen.position.set(-0.2, 1.24, -0.18);

  // Manager Chair
  const chairBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.36, 0.08, 6)), mats.brushedAluminum);
  chairBase.position.set(-0.2, 0.04, -0.95);
  const chairStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 8)), mats.darkCharcoal);
  chairStem.position.set(-0.2, 0.26, -0.95);
  const chairSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.1, 0.58)), mats.wallAccentNavy);
  chairSeat.position.set(-0.2, 0.48, -0.95);
  const chairBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.72, 0.1)), mats.wallAccentNavy);
  chairBack.position.set(-0.2, 0.85, -1.2);
  execDesk.add(deskTop, deskLegL, deskLegR, monStand, monFrame, monScreen, chairBase, chairStem, chairSeat, chairBack);
  salesZone.add(execDesk);

  // Discount Authorization Gate Pedestal (Changes color on Anomali 2 resolution!)
  const authPedestal = new THREE.Group();
  authPedestal.position.set(1.85, 0.14, 0.6);
  const authBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.5, 0.95, 8)), mats.steelRack);
  authBase.position.y = 0.475;
  authBase.castShadow = true;
  const authCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.1, 8)), mats.brushedAluminum);
  authCap.position.y = 0.98;
  const discountLockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.7,
      roughness: 0.25,
      metalness: 0.5,
    }),
  );
  const discountLockMesh = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.28, 0)), discountLockMat);
  discountLockMesh.position.y = 1.42;
  authPedestal.add(authBase, authCap, discountLockMesh);
  salesZone.add(authPedestal);

  // Filing Cabinets
  for (let i = 0; i < 2; i++) {
    const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 1.45, 0.68)), mats.brushedAluminum);
    cab.position.set(-2.55, 0.86, -1.9 + i * 0.85);
    cab.castShadow = true;
    salesZone.add(cab);
  }

  salesZone.add(createPlaque('ZONA 01', 'SALES & PRICE LIST', '#f59e0b', 1.6, 3.05, 0));
  registerClickable('zone', 'sales_erp', ZONES.sales_erp.name, [-5.6, 1.2, -4.6], [6.6, 2.4, 5.6], salesZone, opsLayer);

  // ============================================================================
  // 3. ZONA 2: PUSAT SERVER ERP & JURNAL PENJUALAN (North-East)
  // ============================================================================
  const billingZone = new THREE.Group();
  billingZone.position.set(5.4, 0.02, -4.4);
  opsLayer.add(billingZone);
  addContactShadow(billingZone, 7.2, 6.2, 0, 0.01, 0);

  const billingPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.6, 0.14, 5.6)),
    mats.plinthTrim,
  );
  billingPad.position.y = 0.07;
  billingPad.receiveShadow = true;
  billingZone.add(billingPad);

  const billingBackWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.6, 2.3, 0.18)),
    mats.wallAccentNavy,
  );
  billingBackWall.position.set(0, 1.29, -2.71);
  billingBackWall.castShadow = true;

  const billingSideWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 2.3, 5.42)),
    mats.wallPlaster,
  );
  billingSideWall.position.set(3.21, 1.29, 0.09);
  billingSideWall.castShadow = true;
  billingZone.add(billingBackWall, billingSideWall);

  // 3-Cabinet ERP Server Cluster
  for (let i = 0; i < 3; i++) {
    const srv = new THREE.Group();
    srv.position.set(-1.9 + i * 1.15, 0.14, -1.75);
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 2.05, 0.86)), mats.darkCharcoal);
    body.position.y = 1.025;
    body.castShadow = true;
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.12, 0.9)), mats.brushedAluminum);
    frame.position.y = 2.08;
    const stripMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: i === 1 ? 0xef4444 : 0x38bdf8,
        emissive: i === 1 ? 0xef4444 : 0x0284c7,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      }),
    );
    const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, 0.08, 0.04)), stripMat);
    strip.position.set(0, 1.65, 0.44);
    srv.add(body, frame, strip);
    billingZone.add(srv);
  }

  // ERP Authorization Gate Bar (Anomali 1 Sham Sales Gate)
  const gatePostL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 1.4, 0.18)), mats.steelRack);
  gatePostL.position.set(-2.6, 0.84, 0.8);
  const gatePostR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 1.4, 0.18)), mats.steelRack);
  gatePostR.position.set(-0.6, 0.84, 0.8);
  const erpGateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.75,
      roughness: 0.3,
      metalness: 0.4,
    }),
  );
  const erpGateBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.14, 0.14)), erpGateMat);
  erpGateBar.position.set(-1.6, 1.25, 0.8);
  erpGateBar.rotation.z = 0.42; // Raised/bypassed initially! Lowers to 0 when Anomali 1 is resolved!
  billingZone.add(gatePostL, gatePostR, erpGateBar);

  // Accountant Billing Desk & Jurnal Penjualan Screen
  const billDesk = new THREE.Group();
  billDesk.position.set(1.25, 0.14, 0.4);
  const bDeskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.1, 1.1)), mats.oakWood);
  bDeskTop.position.y = 0.74;
  bDeskTop.castShadow = true;
  const bDeskBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.7, 0.85)), mats.steelRack);
  bDeskBase.position.y = 0.35;

  const invTex = trackTex(
    createScreenTexture(
      maxAnisotropy,
      'JURNAL PENJUALAN · ERP',
      ['PT TOKO BERSAMA', 'INV-2023-1150 : Rp210.000.000', 'BILL OF LADING : KOSONG!', 'RISK : SHAM SALES / CR HIGH'],
      '#ef4444',
    ),
  );
  const invScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: invTex,
      emissive: 0xef4444,
      emissiveMap: invTex,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    }),
  );
  const invMon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.68, 0.07)), mats.darkCharcoal);
  invMon.position.set(0, 1.22, -0.2);
  const invPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.06, 0.6)), invScreenMat);
  invPlane.position.set(0, 1.22, -0.16);

  // Invoice Printer spitting out INV-2023-1150
  const printerBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.38, 0.52)), mats.brushedAluminum);
  printerBody.position.set(0.75, 0.98, 0.12);
  const invoiceSheet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.02, 0.42)), mats.paperWhite);
  invoiceSheet.position.set(0.75, 0.84, 0.42);
  billDesk.add(bDeskTop, bDeskBase, invMon, invPlane, printerBody, invoiceSheet);
  billingZone.add(billDesk);

  billingZone.add(createPlaque('ZONA 02', 'ERP & BILLING CORE', '#ef4444', -1.5, 3.05, 0));
  registerClickable('zone', 'billing_core', ZONES.billing_core.name, [5.4, 1.2, -4.4], [6.6, 2.4, 5.6], billingZone, opsLayer);

  // ============================================================================
  // 4. ZONA 3: GUDANG LOGISTIK & DERMAGA PENGIRIMAN (South-West)
  // ============================================================================
  const warehouseZone = new THREE.Group();
  warehouseZone.position.set(-5.4, 0.02, 4.6);
  opsLayer.add(warehouseZone);
  addContactShadow(warehouseZone, 7.6, 6.4, 0, 0.01, 0);

  const whFloorTex = trackTex(createWarehouseFloorTexture(maxAnisotropy));
  const whFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: whFloorTex,
      roughness: 0.85,
      metalness: 0.05,
    }),
  );
  const whPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.2, 0.14, 5.8)),
    whFloorMat,
  );
  whPad.position.y = 0.07;
  whPad.receiveShadow = true;
  warehouseZone.add(whPad);

  // Cutaway Warehouse Wall (Left side)
  const whWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.2, 2.4, 5.8)),
    mats.wallPlaster,
  );
  whWall.position.set(-3.5, 1.34, 0);
  whWall.castShadow = true;
  warehouseZone.add(whWall);

  // 2 Multi-tier Steel Pallet Racks
  for (let r = 0; r < 2; r++) {
    const rack = new THREE.Group();
    rack.position.set(-2.45 + r * 1.45, 0.14, -1.3);
    for (const px of [-0.45, 0.45]) {
      for (const pz of [-1.1, 1.1]) {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.1, 0.08)), mats.steelRack);
        post.position.set(px, 1.05, pz);
        post.castShadow = true;
        rack.add(post);
      }
    }
    for (const sy of [0.15, 0.95, 1.75]) {
      const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.98, 0.07, 2.3)), mats.palletWood);
      shelf.position.y = sy;
      rack.add(shelf);
    }
    warehouseZone.add(rack);
  }

  // InstancedMesh Cargo Boxes on Racks (24 boxes > 20 threshold!)
  const boxGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.42, 0.48));
  const boxCount = 24;
  const cargoInst = new THREE.InstancedMesh(boxGeo, mats.cardboard, boxCount);
  cargoInst.castShadow = true;
  cargoInst.receiveShadow = true;
  let bi = 0;
  for (let r = 0; r < 2; r++) {
    for (let tier = 0; tier < 3; tier++) {
      for (let slot = 0; slot < 4; slot++) {
        dummy.position.set(
          -2.45 + r * 1.45 + ((slot % 2) - 0.5) * 0.44,
          0.14 + 0.18 + tier * 0.8 + 0.21,
          -1.3 + (Math.floor(slot / 2) - 0.5) * 1.05,
        );
        dummy.rotation.set(0, ((bi * 0.13) % 0.2) - 0.1, 0);
        const sc = 0.88 + ((bi * 11) % 24) / 100;
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        cargoInst.setMatrixAt(bi, dummy.matrix);
        tintColor.setHSL(0.08, 0.42, 0.55 + (bi % 4) * 0.05);
        cargoInst.setColorAt(bi, tintColor);
        bi++;
      }
    }
  }
  cargoInst.instanceMatrix.needsUpdate = true;
  if (cargoInst.instanceColor) cargoInst.instanceColor.needsUpdate = true;
  cargoInst.computeBoundingSphere();
  warehouseZone.add(cargoInst);

  // Roller Conveyor Belt + Animated Crates
  const conveyor = new THREE.Group();
  conveyor.position.set(0.35, 0.14, -1.2);
  const convBed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.36, 3.4)), mats.steelRack);
  convBed.position.y = 0.18;
  convBed.castShadow = true;
  const convBelt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.06, 3.3)), mats.darkCharcoal);
  convBelt.position.y = 0.38;
  conveyor.add(convBed, convBelt);
  warehouseZone.add(conveyor);

  const conveyorCrates: { mesh: THREE.Group; t: number }[] = [];
  for (let c = 0; c < 3; c++) {
    const cg = new THREE.Group();
    const crateBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.36, 0.48)), mats.cardboard);
    crateBox.position.y = 0.18;
    crateBox.castShadow = true;
    const crateTape = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.05, 0.12)), mats.forkliftYellow);
    crateTape.position.y = 0.36;
    cg.add(crateBox, crateTape);
    cg.position.set(0.35, 0.55, -2.5);
    warehouseZone.add(cg);
    conveyorCrates.push({ mesh: cg, t: c / 3 });
  }

  // Composite Multi-Part Forklift (7 parts + 4 wheels)
  const forklift = new THREE.Group();
  forklift.position.set(-1.3, 0.14, 1.35);
  forklift.rotation.y = Math.PI * 0.18;
  addContactShadow(forklift, 1.6, 2.0, 0, 0.01, 0);
  const fkChassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.48, 1.3)), mats.forkliftYellow);
  fkChassis.position.y = 0.36;
  fkChassis.castShadow = true;
  const fkCounter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, 0.54, 0.42)), mats.darkCharcoal);
  fkCounter.position.set(0, 0.42, -0.52);
  const fkCageTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.06, 0.82)), mats.darkCharcoal);
  fkCageTop.position.set(0, 1.25, -0.05);
  for (const px of [-0.34, 0.34]) {
    for (const pz of [-0.4, 0.32]) {
      const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 6)), mats.darkCharcoal);
      pillar.position.set(px, 0.9, pz);
      forklift.add(pillar);
    }
  }
  const fkMast = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 1.4, 0.1)), mats.steelRack);
  fkMast.position.set(0, 0.85, 0.7);
  const forkliftLiftGroup = new THREE.Group();
  forkliftLiftGroup.position.set(0, 0, 0);
  for (const fx of [-0.18, 0.18]) {
    const fork = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.05, 0.78)), mats.brushedAluminum);
    fork.position.set(fx, 0.18, 1.08);
    forkliftLiftGroup.add(fork);
  }
  const fkPallet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.08, 0.62)), mats.palletWood);
  fkPallet.position.set(0, 0.25, 1.12);
  const fkCargo = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.42, 0.5)), mats.cardboard);
  fkCargo.position.set(0, 0.5, 1.12);
  fkCargo.castShadow = true;
  forkliftLiftGroup.add(fkPallet, fkCargo);
  forklift.add(forkliftLiftGroup);

  // Seated Forklift Operator
  const fkDriver = createPersonRig(
    {
      shirtColor: 0xea580c,
      pantsColor: 0x1e293b,
      hairColor: 0x18181b,
      skinColor: 0xd69e7e,
      accessory: 'helmet',
      scale: 0.78,
    },
    contactMat,
    trackGeo,
    trackMat,
  );
  fkDriver.root.position.set(0, 0.34, -0.08);
  fkDriver.leftLegPivot.rotation.x = -Math.PI / 2.4;
  fkDriver.rightLegPivot.rotation.x = -Math.PI / 2.4;
  fkDriver.leftArmPivot.rotation.x = -0.85;
  fkDriver.rightArmPivot.rotation.x = -0.85;
  forklift.add(fkDriver.root);

  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12));
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-0.48, 0.42], [0.48, 0.42], [-0.46, -0.45], [0.46, -0.45]]) {
    const wh = new THREE.Mesh(wheelGeo, mats.rubberTire);
    wh.position.set(wx, 0.18, wz);
    forklift.add(wh);
  }
  forklift.add(fkChassis, fkCounter, fkCageTop, fkMast);
  warehouseZone.add(forklift);

  // Composite Multi-Part Delivery Truck BL-7995 (Parked at Shipping Bay)
  const deliveryTruck = new THREE.Group();
  deliveryTruck.position.set(-4.2, 0.03, 9.1);
  deliveryTruck.rotation.y = Math.PI / 2;
  addContactShadow(deliveryTruck, 2.2, 4.8, 0, 0.01, 0);

  const liveryTex = trackTex(createTruckLiveryTexture(maxAnisotropy));
  const liveryMat = trackMat(
    new THREE.MeshStandardMaterial({ map: liveryTex, roughness: 0.42, metalness: 0.15 }),
  );
  const cargoBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.55, 1.48, 3.1)),
    [liveryMat, liveryMat, mats.truckCabWhite, mats.darkCharcoal, mats.truckCabWhite, mats.truckCabWhite],
  );
  cargoBox.position.set(0, 1.12, -0.45);
  cargoBox.castShadow = true;

  const truckCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 1.18, 1.05)), mats.truckCabWhite);
  truckCab.position.set(0, 0.96, 1.68);
  truckCab.castShadow = true;
  const cabWindshield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.32, 0.48, 0.08)), mats.glassPartition);
  cabWindshield.position.set(0, 1.18, 2.19);
  const cabChassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.32, 0.22, 4.1)), mats.darkCharcoal);
  cabChassis.position.set(0, 0.36, 0.15);

  // Headlights
  for (const hx of [-0.52, 0.52]) {
    const hl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.14, 0.06)), mats.headlightGlow);
    hl.position.set(hx, 0.62, 2.21);
    deliveryTruck.add(hl);
  }
  // 6 Truck Wheels
  const tWheelGeo = trackGeo(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14));
  tWheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-0.78, 1.65], [0.78, 1.65],
    [-0.78, -0.25], [0.78, -0.25],
    [-0.78, -1.35], [0.78, -1.35],
  ]) {
    const tw = new THREE.Mesh(tWheelGeo, mats.rubberTire);
    tw.position.set(wx, 0.3, wz);
    tw.castShadow = true;
    deliveryTruck.add(tw);
  }
  deliveryTruck.add(cargoBox, truckCab, cabWindshield, cabChassis);
  opsLayer.add(deliveryTruck);

  // Shipping Clerk Podium (BL-7995 Cutoff Screen)
  const shipTex = trackTex(
    createScreenTexture(
      maxAnisotropy,
      'SHIPPING DOCK · BL-7995',
      ['CV MITRA BARU : Rp115.000.000', 'TGL KIRIM : 31 DES 2023', 'FAKTUR : 5 JAN 2024 (CUTOFF!)', 'INV-2023-1150 : BL KOSONG!'],
      '#0891b2',
    ),
  );
  const shipScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: shipTex,
      emissive: 0x06b6d4,
      emissiveMap: shipTex,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    }),
  );
  const podiumStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 1.05, 0.65)), mats.steelRack);
  podiumStand.position.set(2.1, 0.66, 1.75);
  const podiumScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.84, 0.52)), shipScreenMat);
  podiumScreen.position.set(2.1, 1.24, 1.75);
  podiumScreen.rotation.x = -0.35;
  warehouseZone.add(podiumStand, podiumScreen);

  warehouseZone.add(createPlaque('ZONA 03', 'GUDANG & BL-7995', '#06b6d4', -2.0, 3.25, 0));
  registerClickable('zone', 'warehouse_dock', ZONES.warehouse_dock.name, [-5.4, 1.2, 4.6], [7.2, 2.5, 5.8], warehouseZone, opsLayer);

  // ============================================================================
  // 5. ZONA 4: LOKET KASIR & BRANKAS PENERIMAAN KAS (South-East)
  // ============================================================================
  const treasuryZone = new THREE.Group();
  treasuryZone.position.set(5.8, 0.02, 4.5);
  opsLayer.add(treasuryZone);
  addContactShadow(treasuryZone, 7.2, 6.2, 0, 0.01, 0);

  const treasuryPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.6, 0.14, 5.6)),
    officeFloorMat,
  );
  treasuryPad.position.y = 0.07;
  treasuryPad.receiveShadow = true;
  treasuryZone.add(treasuryPad);

  const trSideWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 2.25, 5.6)),
    mats.wallPlaster,
  );
  trSideWall.position.set(3.21, 1.26, 0);
  trSideWall.castShadow = true;
  treasuryZone.add(trSideWall);

  // Heavy Steel Safe Vault (Composite 5-part group)
  const vault = new THREE.Group();
  vault.position.set(2.05, 0.14, -1.55);
  addContactShadow(vault, 1.9, 1.7, 0, 0.01, 0);
  const vaultBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 1.85, 1.3)), mats.vaultSteel);
  vaultBody.position.y = 0.925;
  vaultBody.castShadow = true;
  const vaultDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 1.56, 0.14)), mats.brushedAluminum);
  vaultDoor.position.set(0, 0.92, 0.68);
  const vaultWheelGroup = new THREE.Group();
  vaultWheelGroup.position.set(0, 0.95, 0.78);
  const vaultWheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.045, 8, 20)), mats.brassGold);
  const vaultHub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 12)), mats.brassGold);
  vaultHub.rotation.x = Math.PI / 2;
  const spokeH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.04, 0.04)), mats.brassGold);
  const spokeV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.44, 0.04)), mats.brassGold);
  vaultWheelGroup.add(vaultWheel, vaultHub, spokeH, spokeV);
  vault.add(vaultBody, vaultDoor, vaultWheelGroup);
  treasuryZone.add(vault);

  // Cashier Teller Desk + Glass Shield + Held Checks Stack (Anomali 4 & 5)
  const cashierDesk = new THREE.Group();
  cashierDesk.position.set(-0.9, 0.14, -0.3);
  const cDeskBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.92, 1.1)), mats.wallAccentNavy);
  cDeskBody.position.y = 0.46;
  cDeskBody.castShadow = true;
  const cDeskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.7, 0.1, 1.2)), mats.brushedAluminum);
  cDeskTop.position.y = 0.96;
  const tellerGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 0.85, 0.08)), mats.glassPartition);
  tellerGlass.position.set(0, 1.44, 0.48);

  const cashTex = trackTex(
    createScreenTexture(
      maxAnisotropy,
      'KASIR · PROOF OF CASH',
      ['CR-2023-1012 : PT INDAH PERMAI', 'CEK Rp95 JT : HOLD 7 HARI!', 'CR-2023-1105 : Rp50 JT', 'REMITTANCE ADVICE : NIHIL!'],
      '#9333ea',
    ),
  );
  const cashScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: cashTex,
      emissive: 0xa855f7,
      emissiveMap: cashTex,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    }),
  );
  const cashMon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.65, 0.06)), mats.darkCharcoal);
  cashMon.position.set(-0.55, 1.38, -0.2);
  const cashPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.02, 0.56)), cashScreenMat);
  cashPlane.position.set(-0.55, 1.38, -0.16);
  cashierDesk.add(cDeskBody, cDeskTop, tellerGlass, cashMon, cashPlane);
  treasuryZone.add(cashierDesk);

  // Held Check Stack (Anomali 4 - visually clears when resolved!)
  const heldChecksGroup = new THREE.Group();
  heldChecksGroup.position.set(-0.15, 1.15, -0.1);
  for (let i = 0; i < 6; i++) {
    const chk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.035, 0.24)), mats.paperWhite);
    chk.position.set((i % 2) * 0.03, i * 0.042, 0);
    chk.rotation.y = (i - 2.5) * 0.08;
    heldChecksGroup.add(chk);
  }
  treasuryZone.add(heldChecksGroup);

  // Remittance Advice Slips Group (Anomali 5 - appears verified in green/gold tray when resolved!)
  const remittanceSlipsGroup = new THREE.Group();
  remittanceSlipsGroup.position.set(1.25, 1.05, 1.25);
  const trayBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.08, 0.55)), mats.steelRack);
  const trayDesk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.9, 0.8)), mats.oakWood);
  trayDesk.position.y = -0.45;
  remittanceSlipsGroup.add(trayDesk, trayBase);
  for (let i = 0; i < 4; i++) {
    const slip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.025, 0.32)), mats.brassGold);
    slip.position.y = 0.06 + i * 0.035;
    slip.visible = false; // Becomes visible when Anomali 5 is audited & verified!
    slip.name = 'remittance-slip';
    remittanceSlipsGroup.add(slip);
  }
  treasuryZone.add(remittanceSlipsGroup);

  // Bank Deposit Courier Van (South-East Road)
  const courierVan = new THREE.Group();
  courierVan.position.set(5.4, 0.03, 9.1);
  courierVan.rotation.y = -Math.PI / 2;
  addContactShadow(courierVan, 1.8, 3.4, 0, 0.01, 0);
  const vanBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 1.15, 2.5)), mats.wallAccentNavy);
  vanBody.position.y = 0.82;
  vanBody.castShadow = true;
  const vanStripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.34, 0.16, 2.4)), mats.brassGold);
  vanStripe.position.y = 0.72;
  const vanWindshield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.42, 0.08)), mats.glassPartition);
  vanWindshield.position.set(0, 1.02, 1.24);
  for (const [vx, vz] of [[-0.64, 0.8], [0.64, 0.8], [-0.64, -0.8], [0.64, -0.8]]) {
    const vw = new THREE.Mesh(tWheelGeo, mats.rubberTire);
    vw.scale.set(0.8, 0.8, 0.8);
    vw.position.set(vx, 0.24, vz);
    courierVan.add(vw);
  }
  courierVan.add(vanBody, vanStripe, vanWindshield);
  opsLayer.add(courierVan);

  treasuryZone.add(createPlaque('ZONA 04', 'KASIR & BRANKAS', '#a855f7', 1.4, 3.05, 0));
  registerClickable('zone', 'treasury_cashier', ZONES.treasury_cashier.name, [5.8, 1.2, 4.5], [6.6, 2.4, 5.6], treasuryZone, opsLayer);

  // ============================================================================
  // 6. ZONA 5: ATRIUM FINANSIAL & HUB KONFIRMASI PHASE III (Center)
  // ============================================================================
  const atriumZone = new THREE.Group();
  atriumZone.position.set(0, 0.02, 0);
  opsLayer.add(atriumZone);
  addContactShadow(atriumZone, 4.8, 4.8, 0, 0.015, 0);

  const daisBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.1, 2.35, 0.22, 8)),
    mats.plinthTrim,
  );
  daisBase.position.y = 0.11;
  daisBase.receiveShadow = true;
  const daisRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.88, 1.95, 0.08, 8)),
    mats.brassGold,
  );
  daisRing.position.y = 0.24;
  atriumZone.add(daisBase, daisRing);

  // 5 Volumetric Audited Financial Bars (Representing Neraca & Laba Rugi 2023)
  const barSpecs = [
    { x: -0.9, z: -0.45, h: 1.85, color: 0x10b981, label: 'Pendapatan Bersih 16,45M' },
    { x: -0.45, z: 0.45, h: 1.28, color: 0xf59e0b, label: 'HPP 11,20M' },
    { x: 0.0, z: -0.65, h: 0.72, color: 0x38bdf8, label: 'Laba Bersih 2,08M' },
    { x: 0.55, z: 0.45, h: 1.15, color: 0x6366f1, label: 'Piutang Bersih 3,18M' },
    { x: 0.95, z: -0.35, h: 2.05, color: 0xd99b26, label: 'Total Aset 17,86M' },
  ];
  barSpecs.forEach((b) => {
    const bMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: b.color,
        roughness: 0.32,
        metalness: 0.45,
      }),
    );
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, b.h, 0.36)), bMat);
    bar.position.set(b.x, 0.28 + b.h / 2, b.z);
    bar.castShadow = true;
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.06, 0.4)), mats.brushedAluminum);
    cap.position.set(b.x, 0.28 + b.h + 0.03, b.z);
    atriumZone.add(bar, cap);
  });

  // Rotating Phase III Spire & Cutoff Ring
  const atriumSpire = new THREE.Group();
  atriumSpire.position.set(0, 2.75, 0);
  const spireCrystal = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.35, 0)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x818cf8,
        emissive: 0x4f46e5,
        emissiveIntensity: 0.65,
        roughness: 0.2,
        metalness: 0.6,
      }),
    ),
  );
  atriumSpire.add(spireCrystal);
  atriumZone.add(atriumSpire);

  const cutoffRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6366f1,
      emissive: 0x4338ca,
      emissiveIntensity: 0.5,
      roughness: 0.3,
      metalness: 0.6,
    }),
  );
  const cutoffRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.75, 0.045, 8, 48)), cutoffRingMat);
  cutoffRing.rotation.x = Math.PI / 2;
  cutoffRing.position.y = 0.34;
  atriumZone.add(cutoffRing);

  registerClickable(
    'zone',
    'financial_atrium',
    ZONES.financial_atrium.name,
    [0, 1.5, 0],
    [3.8, 3.0, 3.8],
    atriumZone,
    opsLayer,
  );

  // ============================================================================
  // 7. PERIMETER CLIENT OUTPOSTS (4 Entitas Pelanggan PT NDU)
  // ============================================================================
  CLIENT_NODES.forEach((client) => {
    const cg = new THREE.Group();
    cg.position.set(client.position[0], 0.02, client.position[2]);
    opsLayer.add(cg);
    addContactShadow(cg, 2.6, 2.2, 0, 0.01, 0);

    const cBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.14, 1.7)), mats.plinthTrim);
    cBase.position.y = 0.07;
    const cBuilding = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 1.05, 1.1)), mats.wallPlaster);
    cBuilding.position.y = 0.66;
    cBuilding.castShadow = true;
    const cRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.66, 0.14, 1.26)), mats.wallAccentNavy);
    cRoof.position.y = 1.24;
    const cDish = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.06, 0.25, 10)), mats.brassGold);
    cDish.position.set(0.45, 1.44, 0);
    cg.add(cBase, cBuilding, cRoof, cDish);

    const plaque = createPlaque('KLIEN', client.name.toUpperCase(), '#818cf8', 0, 1.25, 0);
    plaque.scale.set(0.78, 0.78, 0.78);
    cg.add(plaque);

    registerClickable('client', client.id, client.name, client.position, [2.2, 1.8, 2.2], cg, opsLayer);
  });

  // ============================================================================
  // 8. FLOW CONDUITS (Vouching vs Tracing vs Phase III) + ANIMATED PULSES
  // ============================================================================
  const vouchingGroup = new THREE.Group();
  const tracingGroup = new THREE.Group();
  const phase3Group = new THREE.Group();
  flowLayer.add(vouchingGroup, tracingGroup, phase3Group);

  const pulses: FlowPulse[] = [];

  const createConduit = (
    points: [number, number, number][],
    mat: THREE.Material,
    parent: THREE.Group,
    category: FlowPulse['category'],
    pulseColorHex: number,
    pulseCount = 2,
    speed = 0.26,
  ) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 36, 0.055, 8, false));
    const tubeMesh = new THREE.Mesh(tubeGeo, mat);
    parent.add(tubeMesh);

    const pMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: pulseColorHex,
        emissive: pulseColorHex,
        emissiveIntensity: 1.1,
        roughness: 0.2,
      }),
    );
    const pGeo = trackGeo(new THREE.SphereGeometry(0.14, 10, 10));
    for (let i = 0; i < pulseCount; i++) {
      const pm = new THREE.Mesh(pGeo, pMat);
      parent.add(pm);
      pulses.push({
        mesh: pm,
        curve,
        speed,
        offset: i / pulseCount,
        category,
      });
    }
  };

  // VOUCHING (Mundur): Jurnal Penjualan -> Faktur -> BL/Warehouse -> Sales Order; & Jurnal Kas -> Remittance
  createConduit(
    [
      [5.4, 1.35, -4.4],
      [0, 1.9, -4.8],
      [-5.6, 1.35, -4.6],
    ],
    mats.conduitVouching,
    vouchingGroup,
    'vouching',
    0xfbbf24,
    2,
    0.24,
  );
  createConduit(
    [
      [5.4, 1.35, -4.4],
      [0, 2.1, 0],
      [-5.4, 1.35, 4.6],
    ],
    mats.conduitVouching,
    vouchingGroup,
    'vouching',
    0xef4444,
    2,
    0.22,
  );
  createConduit(
    [
      [5.8, 1.35, 4.5],
      [7.1, 1.6, 5.6],
      [-11.2, 1.2, -7.2],
    ],
    mats.conduitVouching,
    vouchingGroup,
    'vouching',
    0xf472b6,
    2,
    0.2,
  );

  // TRACING (Maju): BL-7995 -> Faktur -> Jurnal Penjualan; & Prelisting Kas -> Bank Deposit
  createConduit(
    [
      [-5.4, 1.15, 4.6],
      [-2.2, 1.75, 0.2],
      [5.4, 1.15, -4.4],
    ],
    mats.conduitTracing,
    tracingGroup,
    'tracing',
    0x22d3ee,
    2,
    0.26,
  );
  createConduit(
    [
      [5.8, 1.15, 4.5],
      [5.6, 1.45, 7.0],
      [5.4, 1.0, 9.1],
    ],
    mats.conduitTracing,
    tracingGroup,
    'tracing',
    0x38bdf8,
    2,
    0.3,
  );

  // PHASE III (Konfirmasi Positif Piutang ke 4 Entitas Pelanggan)
  CLIENT_NODES.forEach((client) => {
    createConduit(
      [
        [0, 2.75, 0],
        [client.position[0] * 0.52, 2.1, client.position[2] * 0.52],
        [client.position[0], 1.4, client.position[2]],
      ],
      mats.conduitPhase3,
      phase3Group,
      'phase3',
      0x818cf8,
      2,
      0.28,
    );
  });

  // ============================================================================
  // 9. 5 INTERACTIVE ANOMALY BEACONS (anomalyLayer)
  // ============================================================================
  const beacons = new Map<string, AnomalyBeaconRef>();

  ANOMALIES.forEach((anom) => {
    const bg = new THREE.Group();
    bg.position.set(anom.position[0], 0.2, anom.position[2]);
    anomalyLayer.add(bg);

    const origColor = new THREE.Color(anom.accentColor);

    const stemMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: origColor,
        emissive: origColor,
        emissiveIntensity: 0.4,
        roughness: 0.35,
      }),
    );
    const stem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.035, 0.035, anom.position[1] - 0.35, 8)),
      stemMat,
    );
    stem.position.y = (anom.position[1] - 0.35) / 2;

    const ringMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: origColor,
        emissive: origColor,
        emissiveIntensity: 0.65,
        roughness: 0.3,
      }),
    );
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.55, 0.045, 8, 28)), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.06;

    const crystalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: origColor,
        emissive: origColor,
        emissiveIntensity: 0.85,
        roughness: 0.18,
        metalness: 0.65,
      }),
    );
    const crystal = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.36, 0)), crystalMat);
    crystal.position.y = anom.position[1];
    crystal.castShadow = true;

    bg.add(stem, ring, crystal);

    beacons.set(anom.id, {
      anomalyId: anom.id,
      group: bg,
      crystal,
      ring,
      stem,
      originalColor: origColor,
    });

    registerClickable(
      'anomaly',
      anom.id,
      `${anom.code}: ${anom.title}`,
      [anom.position[0], anom.position[1] + 0.1, anom.position[2]],
      [1.35, 1.8, 1.35],
      bg,
      anomalyLayer,
    );
  });

  // ============================================================================
  // 10. ARTICULATED 3D PEOPLE: LEAD AUDITOR, 5 ROLE NPCs & 2 WALKING STAFF
  // ============================================================================
  const auditorRig = createPersonRig(
    {
      shirtColor: 0x0f172a,
      pantsColor: 0x1e293b,
      hairColor: 0x18181b,
      skinColor: 0xe8b89a,
      accessory: 'auditor_tablet',
      isLeadAuditor: true,
      scale: 1.02,
    },
    contactMat,
    trackGeo,
    trackMat,
  );
  auditorRig.root.position.set(0, 0.02, 3.05);
  auditorRig.root.rotation.y = Math.PI;
  opsLayer.add(auditorRig.root);

  const npcRefs: NpcActorRef[] = [];
  STAFF_NPCS.forEach((npc, idx) => {
    const rig = createPersonRig(
      {
        shirtColor: npc.shirtColor,
        pantsColor: npc.pantsColor,
        hairColor: npc.hairColor,
        skinColor: npc.skinColor,
        accessory: npc.accessory,
        scale: 0.98,
      },
      contactMat,
      trackGeo,
      trackMat,
    );
    rig.root.position.set(...npc.position);
    rig.root.rotation.y = npc.facingY;
    opsLayer.add(rig.root);

    npcRefs.push({
      id: npc.id,
      rig,
      basePos: new THREE.Vector3(...npc.position),
      baseFacingY: npc.facingY,
      relatedAnomalyIds: npc.relatedAnomalyIds,
      phase: idx * 1.4,
    });

    registerClickable(
      'npc',
      npc.id,
      `${npc.name} (${npc.role})`,
      [npc.position[0], npc.position[1] + 0.85, npc.position[2]],
      [0.95, 1.75, 0.95],
      rig.root,
      opsLayer,
    );
  });

  // Walking Patrol 1: Warehouse Logistics Picker carrying a package
  const warehouseWalker = createPersonRig(
    {
      shirtColor: 0xeab308,
      pantsColor: 0x334155,
      hairColor: 0x27272a,
      skinColor: 0xd69e7e,
      accessory: 'helmet',
      scale: 0.92,
    },
    contactMat,
    trackGeo,
    trackMat,
  );
  const carriedCrate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.24, 0.32)),
    mats.cardboard,
  );
  carriedCrate.position.set(0, 0.88, 0.3);
  carriedCrate.castShadow = true;
  warehouseWalker.bodyPivot.add(carriedCrate);
  warehouseWalker.leftArmPivot.rotation.x = -0.9;
  warehouseWalker.rightArmPivot.rotation.x = -0.9;
  opsLayer.add(warehouseWalker.root);

  // Walking Patrol 2: Bank & Document Courier walking between Kasir & Perimeter Clients
  const docCourier = createPersonRig(
    {
      shirtColor: 0x0284c7,
      pantsColor: 0x1e293b,
      hairColor: 0x1c1917,
      skinColor: 0xe0ac8b,
      accessory: 'portfolio',
      scale: 0.94,
    },
    contactMat,
    trackGeo,
    trackMat,
  );
  opsLayer.add(docCourier.root);

  const patrolRefs: PatrolActorRef[] = [
    {
      rig: warehouseWalker,
      waypoints: [
        new THREE.Vector3(-4.8, 0.16, 2.5),
        new THREE.Vector3(-4.8, 0.16, 6.8),
        new THREE.Vector3(-2.6, 0.16, 6.8),
        new THREE.Vector3(-2.6, 0.16, 2.5),
      ],
      speed: 0.12,
      progress: 0.15,
    },
    {
      rig: docCourier,
      waypoints: [
        new THREE.Vector3(3.6, 0.02, 7.6),
        new THREE.Vector3(8.5, 0.02, 7.6),
        new THREE.Vector3(8.5, 0.02, -1.2),
        new THREE.Vector3(3.6, 0.02, -1.2),
      ],
      speed: 0.1,
      progress: 0.45,
    },
  ];

  return {
    root,
    baseLayer,
    opsLayer,
    flowLayer,
    anomalyLayer,
    vouchingGroup,
    tracingGroup,
    phase3Group,
    mainDeckMesh: mainDeck,
    conveyorCrates,
    deliveryTruck,
    courierVan,
    heldChecksGroup,
    remittanceSlipsGroup,
    discountLockMesh,
    erpGateBar,
    cutoffRing,
    atriumSpire,
    forkliftLiftGroup,
    vaultWheelGroup,
    auditorRig,
    npcRefs,
    patrolRefs,
    pulses,
    beacons,
    interactiveTargets,
    disposables: {
      geometries,
      textures,
      materials: extraMaterials,
    },
  };
}
