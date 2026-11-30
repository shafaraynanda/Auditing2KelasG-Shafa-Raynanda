import * as THREE from 'three';
import { AuditStationKey, BuildingKind, TILE_SIZE, ZoneKey } from '../data/auditData';
import { ProceduralTextureSet } from './textures';

export interface PersonRig {
  root: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  head: THREE.Object3D;
  phase: number;
  mode: 'walk' | 'work';
}

export interface BuiltAssetResult {
  group: THREE.Group;
  cutawayParts: THREE.Object3D[];
  beaconMesh?: THREE.Mesh;
  zoneKey?: ZoneKey;
  stationKey?: AuditStationKey;
  dynamicBars?: Record<string, THREE.Mesh>;
  spinners?: THREE.Object3D[];
  personRigs?: PersonRig[];
}

export interface BuildPersonOptions {
  outfitHex: string;
  pantsHex?: string;
  vestHex?: string;
  skinHex?: string;
  hatHex?: string;
  propType?: 'tablet' | 'scanner' | 'clipboard' | 'folder' | 'none';
  scale?: number;
  phase?: number;
  mode?: 'walk' | 'work';
}

export function buildPersonRig(opts: BuildPersonOptions): PersonRig {
  const root = new THREE.Group();
  const s = opts.scale ?? 1.0;

  const skinMat = new THREE.MeshStandardMaterial({
    color: opts.skinHex ?? '#ecc29f',
    roughness: 0.72,
    metalness: 0.02,
  });
  const outfitMat = new THREE.MeshStandardMaterial({
    color: opts.outfitHex,
    roughness: 0.58,
    metalness: 0.12,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: opts.pantsHex ?? '#1b2631',
    roughness: 0.75,
    metalness: 0.05,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: '#14191f',
    roughness: 0.85,
  });

  // Hip-pivoted legs (height ~0.38)
  const legGeo = new THREE.BoxGeometry(0.11, 0.34, 0.12);
  legGeo.translate(0, -0.17, 0);
  const footGeo = new THREE.BoxGeometry(0.12, 0.06, 0.18);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.075, 0.38, 0);
  const lLegMesh = new THREE.Mesh(legGeo, pantsMat);
  const lFoot = new THREE.Mesh(footGeo, bootMat);
  lFoot.position.set(0, -0.35, 0.025);
  leftLeg.add(lLegMesh, lFoot);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.075, 0.38, 0);
  const rLegMesh = new THREE.Mesh(legGeo, pantsMat);
  const rFoot = new THREE.Mesh(footGeo, bootMat);
  rFoot.position.set(0, -0.35, 0.025);
  rightLeg.add(rLegMesh, rFoot);

  // Torso + optional high-vis safety vest + ID badge
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.16), outfitMat);
  torso.position.y = 0.56;
  root.add(leftLeg, rightLeg, torso);

  if (opts.vestHex) {
    const vestMat = new THREE.MeshStandardMaterial({
      color: opts.vestHex,
      emissive: opts.vestHex,
      emissiveIntensity: 0.18,
      roughness: 0.45,
    });
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.18), vestMat);
    vest.position.y = 0.56;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.31, 0.05, 0.19),
      new THREE.MeshStandardMaterial({ color: '#eef4f7', emissive: '#9cc8d4', emissiveIntensity: 0.25 })
    );
    stripe.position.y = 0.49;
    root.add(vest, stripe);
  } else {
    const lanyard = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.09, 0.02),
      new THREE.MeshStandardMaterial({ color: '#59c8d8', emissive: '#59c8d8', emissiveIntensity: 0.55 })
    );
    lanyard.position.set(0.06, 0.58, 0.09);
    root.add(lanyard);
  }

  // Shoulder-pivoted arms
  const armGeo = new THREE.BoxGeometry(0.09, 0.3, 0.09);
  armGeo.translate(0, -0.13, 0);
  const handGeo = new THREE.SphereGeometry(0.048, 8, 8);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.19, 0.71, 0);
  const lArmMesh = new THREE.Mesh(armGeo, outfitMat);
  const lHand = new THREE.Mesh(handGeo, skinMat);
  lHand.position.y = -0.29;
  leftArm.add(lArmMesh, lHand);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.19, 0.71, 0);
  const rArmMesh = new THREE.Mesh(armGeo, outfitMat);
  const rHand = new THREE.Mesh(handGeo, skinMat);
  rHand.position.y = -0.29;
  rightArm.add(rArmMesh, rHand);

  // Hand-held Interactive Prop
  const propType = opts.propType ?? 'none';
  if (propType === 'tablet') {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.025, 0.2),
      new THREE.MeshStandardMaterial({ color: '#1b2832', roughness: 0.4 })
    );
    const scr = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.03, 0.17),
      new THREE.MeshStandardMaterial({ color: '#59c8d8', emissive: '#59c8d8', emissiveIntensity: 0.9 })
    );
    pad.position.set(0, -0.3, 0.09);
    scr.position.set(0, -0.295, 0.09);
    rightArm.add(pad, scr);
    rightArm.rotation.x = -0.65;
  } else if (propType === 'scanner') {
    const gun = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.08, 0.18),
      new THREE.MeshStandardMaterial({ color: '#e6b44c', roughness: 0.4 })
    );
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.03, 0.06),
      new THREE.MeshStandardMaterial({ color: '#6bd490', emissive: '#6bd490', emissiveIntensity: 1.4 })
    );
    gun.position.set(0, -0.29, 0.08);
    beam.position.set(0, -0.29, 0.18);
    rightArm.add(gun, beam);
    rightArm.rotation.x = -0.75;
  } else if (propType === 'clipboard') {
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.02, 0.2),
      new THREE.MeshStandardMaterial({ color: '#c48f56', roughness: 0.7 })
    );
    const paper = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.025, 0.17),
      new THREE.MeshStandardMaterial({ color: '#eef4f7', roughness: 0.8 })
    );
    board.position.set(0, -0.3, 0.09);
    paper.position.set(0, -0.295, 0.09);
    leftArm.add(board, paper);
    leftArm.rotation.x = -0.55;
  } else if (propType === 'folder') {
    const folder = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.2, 0.16),
      new THREE.MeshStandardMaterial({ color: '#59c8d8', roughness: 0.5 })
    );
    folder.position.set(0.03, -0.26, 0.06);
    rightArm.add(folder);
  }

  // Head + Hair or Safety Hard-Hat
  const head = new THREE.Group();
  head.position.set(0, 0.85, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), skinMat);
  head.add(skull);

  if (opts.hatHex) {
    const hatMat = new THREE.MeshStandardMaterial({ color: opts.hatHex, roughness: 0.32, metalness: 0.15 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.128, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hatMat);
    dome.position.y = 0.025;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.02, 12), hatMat);
    brim.position.set(0, 0.035, 0.02);
    head.add(dome, brim);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.122, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
      new THREE.MeshStandardMaterial({ color: '#1d2126', roughness: 0.85 })
    );
    hair.position.set(0, 0.015, -0.015);
    hair.rotation.x = -0.22;
    head.add(hair);
  }

  root.add(leftArm, rightArm, head);
  root.scale.setScalar(s);

  return {
    root,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    head,
    phase: opts.phase ?? 0,
    mode: opts.mode ?? 'work',
  };
}

function addShadowQuad(group: THREE.Group, tex: THREE.CanvasTexture, width: number, depth: number): void {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  mesh.renderOrder = 1;
  group.add(mesh);
}

function enableShadows(root: THREE.Object3D, cast = true, receive = true): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (!m.material || (m.material as THREE.MeshBasicMaterial).transparent) return;
      m.castShadow = cast;
      m.receiveShadow = receive;
    }
  });
}

// ---------------------------------------------------------------------------
// ZONA 1: HEAD OFFICE & ERP (Curtain wall tower, setback executive floor,
// interior ERP war-room, dual HVAC chillers with spinning fans, comms masts)
// ---------------------------------------------------------------------------
function buildZone1Office(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  const cutawayParts: THREE.Object3D[] = [];
  const spinners: THREE.Object3D[] = [];
  addShadowQuad(group, textures.contactShadow, TILE_SIZE * 1.18, TILE_SIZE * 1.18);

  const plinthMat = new THREE.MeshStandardMaterial({
    map: textures.plazaStone,
    color: '#c4d0da',
    roughness: 0.82,
    metalness: 0.08,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    map: textures.officeFacade,
    roughness: 0.14,
    metalness: 0.68,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#1e2f3b',
    roughness: 0.36,
    metalness: 0.76,
  });
  const aluMat = new THREE.MeshStandardMaterial({
    color: '#91a5b5',
    roughness: 0.32,
    metalness: 0.8,
  });
  const erpCoreMat = new THREE.MeshStandardMaterial({
    color: '#59c8d8',
    emissive: '#228799',
    emissiveIntensity: 0.95,
    roughness: 0.22,
    metalness: 0.35,
  });

  // Stepped granite podium + entry steps + security bollards
  const podium1 = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.14, 2.36), trimMat);
  podium1.position.y = 0.07;
  const podium2 = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.12, 2.18), plinthMat);
  podium2.position.y = 0.2;
  const entryRamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.32), aluMat);
  entryRamp.position.set(0, 0.1, 1.18);
  group.add(podium1, podium2, entryRamp);

  for (const bx of [-0.54, -0.34, 0.34, 0.54]) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.28, 8), aluMat);
    bollard.position.set(bx, 0.28, 1.12);
    group.add(bollard);
  }

  // Interior ERP Credit War-Room (revealed when cutaway lifts upper tower!)
  const deskGroup = new THREE.Group();
  const erpTable = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.34, 0.64), trimMat);
  erpTable.position.set(0, 0.43, 0.05);
  const erpServer = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.62, 0.28), trimMat);
  erpServer.position.set(-0.58, 0.57, -0.45);
  const erpScreenMain = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.34, 0.06), erpCoreMat);
  erpScreenMain.position.set(0, 0.78, -0.32);
  const erpTerminal = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.24), erpCoreMat);
  erpTerminal.position.set(0.18, 0.7, 0.06);
  deskGroup.add(erpTable, erpServer, erpScreenMain, erpTerminal);
  for (const cx of [-0.32, 0.32]) {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.18), aluMat);
    chair.position.set(cx, 0.38, 0.44);
    deskGroup.add(chair);
  }
  const erpOfficer = buildPersonRig({
    outfitHex: '#2c5a6e',
    propType: 'tablet',
    scale: 0.72,
    phase: 0.5,
  });
  erpOfficer.root.position.set(-0.36, 0.26, 0.25);
  erpOfficer.root.rotation.y = Math.PI;
  deskGroup.add(erpOfficer.root);
  group.add(deskGroup);

  // Lower double-height lobby core + corner architectural fins
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.82, 1.06, 1.82), glassMat);
  lowerBody.position.y = 0.79;
  group.add(lowerBody);
  for (const fx of [-0.92, 0.92]) {
    for (const fz of [-0.92, 0.92]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.12, 0.1), aluMat);
      fin.position.set(fx, 0.8, fz);
      group.add(fin);
    }
  }

  // Entrance marquee canopy + illuminated strip + twin columns
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.1, 0.62), trimMat);
  canopy.position.set(0, 0.76, 1.04);
  const canopyStrip = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.04, 0.05), erpCoreMat);
  canopyStrip.position.set(0, 0.76, 1.35);
  group.add(canopy, canopyStrip);
  for (const px of [-0.46, 0.46]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.52, 10), aluMat);
    col.position.set(px, 0.5, 1.24);
    group.add(col);
  }

  // Side planter greenery
  const hedgeMat = new THREE.MeshStandardMaterial({ color: '#3b7c54', roughness: 0.8 });
  for (const hx of [-0.98, 0.98]) {
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 1.35), hedgeMat);
    hedge.position.set(hx, 0.35, -0.15);
    group.add(hedge);
  }

  // Cutaway Upper Executive Tower + Setback Penthouse + Mechanical Roof
  const upperGroup = new THREE.Group();
  const midSlab = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.1, 1.94), aluMat);
  midSlab.position.y = 1.36;
  const upperTower = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.05, 1.56), glassMat);
  upperTower.position.y = 1.94;
  // Vertical facade louver ribs
  for (const lx of [-0.5, 0, 0.5]) {
    const ribF = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.05, 1.62), trimMat);
    ribF.position.set(lx, 1.94, 0);
    upperGroup.add(ribF);
  }
  const setbackFloor = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.48, 1.26), glassMat);
  setbackFloor.position.y = 2.72;
  const roofParapet = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 1.68), trimMat);
  roofParapet.position.y = 2.52;
  const pentRoof = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.1, 1.34), aluMat);
  pentRoof.position.y = 3.0;

  // Dual HVAC chillers with spinning cooling fan rotors
  for (const cx of [-0.34, 0.05]) {
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.36), trimMat);
    hvac.position.set(cx, 3.17, -0.22);
    const fan = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.06), erpCoreMat);
    fan.position.set(cx, 3.31, -0.22);
    spinners.push(fan);
    upperGroup.add(hvac, fan);
  }

  // Communications mast + dish + status beacon
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 0.72, 10), aluMat);
  mast.position.set(0.38, 3.4, 0.26);
  const dish = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.14, 12), aluMat);
  dish.rotation.z = Math.PI / 3;
  dish.position.set(-0.34, 3.24, 0.3);

  const beaconMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshStandardMaterial({
      color: '#59c8d8',
      emissive: '#59c8d8',
      emissiveIntensity: 1.4,
      roughness: 0.18,
    })
  );
  beaconMesh.position.set(0.38, 3.88, 0.26);

  upperGroup.add(
    midSlab,
    upperTower,
    roofParapet,
    setbackFloor,
    pentRoof,
    mast,
    dish,
    beaconMesh
  );
  group.add(upperGroup);
  cutawayParts.push(upperGroup);

  enableShadows(group);
  return {
    group,
    cutawayParts,
    beaconMesh,
    zoneKey: 'z1',
    spinners,
    personRigs: [erpOfficer],
  };
}

// ---------------------------------------------------------------------------
// ZONA 2: CENTRAL FMCG WAREHOUSE (3 roll-up bays, external fire tank, stairs,
// 3-tier interior racks + barcode arch, sawtooth skylights, solar panels & turbine vents)
// ---------------------------------------------------------------------------
function buildZone2Warehouse(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  const cutawayParts: THREE.Object3D[] = [];
  const spinners: THREE.Object3D[] = [];
  addShadowQuad(group, textures.contactShadow, TILE_SIZE * 1.2, TILE_SIZE * 1.2);

  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.concreteApron,
    color: '#aeb9c2',
    roughness: 0.88,
    metalness: 0.06,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.corrugatedWall,
    roughness: 0.6,
    metalness: 0.34,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: '#2c4c5c',
    roughness: 0.45,
    metalness: 0.48,
  });
  const rackMat = new THREE.MeshStandardMaterial({
    color: '#283d4a',
    roughness: 0.4,
    metalness: 0.76,
  });
  const solarMat = new THREE.MeshStandardMaterial({
    map: textures.solarPanel,
    roughness: 0.22,
    metalness: 0.55,
  });
  const hazardMat = new THREE.MeshStandardMaterial({ map: textures.hazardStripe, roughness: 0.65 });
  const boxColors = ['#e6b44c', '#59c8d8', '#ee8466', '#6bd490'];

  // Reinforced concrete slab + front safety bumper strip
  const slab = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.16, 2.42), floorMat);
  slab.position.y = 0.08;
  const frontStrip = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.05, 0.12), hazardMat);
  frontStrip.position.set(0, 0.18, 1.12);
  group.add(slab, frontStrip);

  // Interior High-Bay Racking (2 full rows x 3 tiers of FMCG cartons)
  for (const rowX of [-0.58, 0.58]) {
    for (const pz of [-0.62, 0, 0.62]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.32, 0.07), rackMat);
      post.position.set(rowX, 0.82, pz);
      group.add(post);
    }
    for (let lvl = 0; lvl < 3; lvl++) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 1.44), rackMat);
      shelf.position.set(rowX, 0.3 + lvl * 0.42, 0);
      group.add(shelf);
      for (let slot = -1; slot <= 1; slot++) {
        const cargoMat = new THREE.MeshStandardMaterial({
          color: boxColors[(lvl + slot + 4) % boxColors.length],
          roughness: 0.68,
          metalness: 0.08,
        });
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.36), cargoMat);
        crate.position.set(rowX, 0.47 + lvl * 0.42, slot * 0.44);
        group.add(crate);
      }
    }
  }
  // Center barcode verification scanner arch inside warehouse
  const scanArch = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.08, 0.12),
    new THREE.MeshStandardMaterial({ color: '#6bd490', emissive: '#6bd490', emissiveIntensity: 1.0 })
  );
  scanArch.position.set(0, 1.1, 0.2);
  group.add(scanArch);

  // Exterior walls + 3 roll-up loading shutters + dock indicator LEDs
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.22, 1.42, 0.14), wallMat);
  backWall.position.set(0, 0.87, -1.04);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.42, 2.14), wallMat);
  leftWall.position.set(-1.04, 0.87, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.42, 2.14), wallMat);
  rightWall.position.set(1.04, 0.87, 0);
  group.add(backWall, leftWall, rightWall);

  const doorMat = new THREE.MeshStandardMaterial({ color: '#394b57', roughness: 0.42, metalness: 0.68 });
  for (let d = -1; d <= 1; d++) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.92, 0.1), doorMat);
    door.position.set(d * 0.66, 0.62, 1.04);
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.06, 0.06),
      new THREE.MeshStandardMaterial({
        color: d === 0 ? '#6bd490' : '#e6b44c',
        emissive: d === 0 ? '#6bd490' : '#e6b44c',
        emissiveIntensity: 1.1,
      })
    );
    led.position.set(d * 0.66, 1.18, 1.06);
    group.add(door, led);
  }

  // External fire-suppression water tank & steel inspection ladder on left flank
  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.72, 12),
    new THREE.MeshStandardMaterial({ color: '#c94c4c', roughness: 0.45, metalness: 0.45 })
  );
  tank.position.set(-1.14, 0.52, -0.62);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8), rackMat);
  pipe.position.set(-1.14, 0.95, -0.35);
  group.add(tank, pipe);

  // Gabled truss roof + skylights + rooftop solar arrays + spinning turbine vents (cutaway)
  const roofGroup = new THREE.Group();
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-1.2, 0);
  roofShape.lineTo(0, 0.56);
  roofShape.lineTo(1.2, 0);
  roofShape.lineTo(1.2, 0.12);
  roofShape.lineTo(0, 0.68);
  roofShape.lineTo(-1.2, 0.12);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 2.3,
    bevelEnabled: true,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    bevelSegments: 2,
  });
  roofGeo.translate(0, 0, -1.15);
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.position.y = 1.56;

  const skylight = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.1, 1.75),
    new THREE.MeshStandardMaterial({
      color: '#8de2ee',
      emissive: '#3899a8',
      emissiveIntensity: 0.48,
      roughness: 0.15,
    })
  );
  skylight.position.set(0, 2.18, 0);

  // Tilted photovoltaic panels on roof slopes
  for (const side of [-1, 1]) {
    const pv = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 1.55), solarMat);
    pv.position.set(side * 0.56, 1.98, 0);
    pv.rotation.z = -side * 0.42;
    roofGroup.add(pv);
  }

  // Spinning rooftop turbine vents
  for (const vz of [-0.65, 0.65]) {
    const vent = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 0.18, 8),
      new THREE.MeshStandardMaterial({ color: '#9ab0bd', roughness: 0.35, metalness: 0.78 })
    );
    vent.position.set(0, 2.32, vz);
    spinners.push(vent);
    roofGroup.add(vent);
  }

  const beaconMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.17, 0),
    new THREE.MeshStandardMaterial({
      color: '#6bd490',
      emissive: '#6bd490',
      emissiveIntensity: 1.25,
      roughness: 0.2,
    })
  );
  beaconMesh.position.set(0, 2.66, 0);

  roofGroup.add(roofMesh, skylight, beaconMesh);
  group.add(roofGroup);
  cutawayParts.push(roofGroup);

  enableShadows(group);
  return { group, cutawayParts, beaconMesh, zoneKey: 'z2', spinners };
}

// ---------------------------------------------------------------------------
// ZONA 3: SHIPPING DOCK (Hydraulic dock levelers, overhead gantry crane + hoist,
// FOB Cutoff inspection booth, docked articulated semi-trailer, cargo pallets)
// ---------------------------------------------------------------------------
function buildZone3Dock(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  const cutawayParts: THREE.Object3D[] = [];
  const spinners: THREE.Object3D[] = [];
  addShadowQuad(group, textures.contactShadow, TILE_SIZE * 1.18, TILE_SIZE * 1.18);

  const dockMat = new THREE.MeshStandardMaterial({
    map: textures.concreteApron,
    color: '#9aa7b2',
    roughness: 0.85,
    metalness: 0.06,
  });
  const hazardMat = new THREE.MeshStandardMaterial({ map: textures.hazardStripe, roughness: 0.65 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#2b3d49', roughness: 0.36, metalness: 0.8 });
  const boothMat = new THREE.MeshStandardMaterial({ color: '#dfe6eb', roughness: 0.48, metalness: 0.12 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#69c9d9',
    emissive: '#1e5866',
    emissiveIntensity: 0.55,
    roughness: 0.15,
  });

  // Elevated concrete dock apron + dock bumper + hydraulic leveler plates
  const apron = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.34, 1.42), dockMat);
  apron.position.set(0, 0.17, -0.36);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.14, 0.14), hazardMat);
  bumper.position.set(0, 0.28, 0.36);
  for (const lx of [-0.4, 0.45]) {
    const leveler = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.34), steelMat);
    leveler.position.set(lx, 0.36, 0.26);
    leveler.rotation.x = 0.08;
    group.add(leveler);
  }
  group.add(apron, bumper);

  // FOB Cutoff Inspection Booth + window + timestamp terminal + barrier arm
  const kiosk = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.88, 0.66), boothMat);
  kiosk.position.set(-0.72, 0.78, -0.52);
  const kioskGlass = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.7), glassMat);
  kioskGlass.position.set(-0.72, 0.9, -0.52);
  const kioskRoof = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.76), steelMat);
  kioskRoof.position.set(-0.72, 1.25, -0.52);

  const barrierPost = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.72, 10), steelMat);
  barrierPost.position.set(0.92, 0.7, 0.1);
  const barrierArm = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.07, 0.07), hazardMat);
  barrierArm.position.set(0.34, 0.92, 0.1);
  group.add(kiosk, kioskGlass, kioskRoof, barrierPost, barrierArm);

  // Docked Semi-Trailer + waiting wrapped pallets
  const cargoMat = new THREE.MeshStandardMaterial({
    map: textures.corrugatedWall,
    color: '#e6b44c',
    roughness: 0.5,
    metalness: 0.22,
  });
  const trailer = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.82, 0.74), cargoMat);
  trailer.position.set(0.32, 0.62, 0.78);
  const landingLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.52), steelMat);
  landingLeg.position.set(0.76, 0.16, 0.78);
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1a2026', roughness: 0.9 });
  for (const wx of [-0.14, 0.18]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.8, 14), tireMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.18, 0.78);
    group.add(w);
  }
  // Stacked waiting cargo pallets on left apron
  for (let i = 0; i < 2; i++) {
    const pal = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.34, 0.38),
      new THREE.MeshStandardMaterial({ color: i === 0 ? '#59c8d8' : '#ee8466', roughness: 0.65 })
    );
    pal.position.set(-0.74, 0.51 + i * 0.34, 0.66);
    group.add(pal);
  }
  group.add(trailer, landingLeg);

  // Overhead Gantry Crane Truss + Hoist Trolley + Floodlight + Beacon (cutaway)
  const canopyGroup = new THREE.Group();
  for (const px of [-1.04, 1.04]) {
    for (const pz of [-0.9, 0.24]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.56, 0.11), steelMat);
      col.position.set(px, 1.12, pz);
      canopyGroup.add(col);
    }
  }
  const gantryBridge = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.16, 1.48), steelMat);
  gantryBridge.position.set(0, 1.94, -0.32);
  const craneRail = new THREE.Mesh(
    new THREE.BoxGeometry(2.22, 0.14, 0.24),
    new THREE.MeshStandardMaterial({ color: '#e6b44c', roughness: 0.42, metalness: 0.45 })
  );
  craneRail.position.set(0, 2.08, 0.05);
  const hoistTrolley = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.34), steelMat);
  hoistTrolley.position.set(0.2, 1.76, 0.05);
  spinners.push(hoistTrolley);

  const beaconMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshStandardMaterial({
      color: '#e6b44c',
      emissive: '#e6b44c',
      emissiveIntensity: 1.3,
      roughness: 0.2,
    })
  );
  beaconMesh.position.set(0, 2.42, -0.32);

  canopyGroup.add(gantryBridge, craneRail, hoistTrolley, beaconMesh);
  group.add(canopyGroup);
  cutawayParts.push(canopyGroup);

  const dockOfficer = buildPersonRig({
    outfitHex: '#2f4554',
    vestHex: '#e6b44c',
    hatHex: '#f0b93c',
    propType: 'clipboard',
    scale: 0.84,
    phase: 1.2,
  });
  dockOfficer.root.position.set(0.05, 0.34, -0.35);
  dockOfficer.root.rotation.y = -0.5;
  group.add(dockOfficer.root);

  enableShadows(group);
  return {
    group,
    cutawayParts,
    beaconMesh,
    zoneKey: 'z3',
    spinners,
    personRigs: [dockOfficer],
  };
}

// ---------------------------------------------------------------------------
// ZONA 4: RETAIL & WHOLESALE OUTLETS (Corner glass storefront, interior checkout
// POS + stocked aisles, striped awning, Sales Return crate bay, AC condenser)
// ---------------------------------------------------------------------------
function buildZone4Retail(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  const cutawayParts: THREE.Object3D[] = [];
  addShadowQuad(group, textures.contactShadow, TILE_SIZE * 1.15, TILE_SIZE * 1.15);

  const baseMat = new THREE.MeshStandardMaterial({ color: '#e4ddd2', roughness: 0.78, metalness: 0.05 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#273844', roughness: 0.42, metalness: 0.65 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#9c6644', roughness: 0.72, metalness: 0.05 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#6cc8d8',
    emissive: '#1e5866',
    emissiveIntensity: 0.5,
    roughness: 0.14,
    metalness: 0.55,
  });
  const awningMat = new THREE.MeshStandardMaterial({ map: textures.awningStripe, roughness: 0.7 });

  // Sidewalk plinth + accessibility ramp
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.16, 2.34), baseMat);
  plinth.position.y = 0.08;
  const curb = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.08, 2.38), trimMat);
  curb.position.y = 0.04;
  group.add(curb, plinth);

  // Interior Retail Gondola Aisles & POS Checkout Counter (revealed on cutaway!)
  for (const gx of [-0.46, 0.14]) {
    const gondola = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 0.92), woodMat);
    gondola.position.set(gx, 0.47, -0.2);
    const goods = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.24, 0.84),
      new THREE.MeshStandardMaterial({ color: '#6bd490', roughness: 0.65 })
    );
    goods.position.set(gx, 0.62, -0.2);
    group.add(gondola, goods);
  }
  const posCounter = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.34), trimMat);
  posCounter.position.set(0.56, 0.37, 0.28);
  const posMonitor = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.18, 0.06),
    new THREE.MeshStandardMaterial({ color: '#59c8d8', emissive: '#59c8d8', emissiveIntensity: 0.9 })
  );
  posMonitor.position.set(0.56, 0.66, 0.28);
  group.add(posCounter, posMonitor);

  // Storefront shell + wrap-around vitrine + striped fabric awning
  const shopWall = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.06, 1.54), baseMat);
  shopWall.position.set(0, 0.69, -0.12);
  const vitrine = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.68, 0.08), glassMat);
  vitrine.position.set(0, 0.56, 0.66);
  const sideVitrine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.96), glassMat);
  sideVitrine.position.set(0.96, 0.56, -0.08);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.14, 0.58), awningMat);
  awning.position.set(0, 1.02, 0.92);
  awning.rotation.x = 0.25;
  group.add(shopWall, vitrine, sideVitrine, awning);

  // Return & Credit Memo bay crates + promo banner totem outside
  const returnCrate1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.42), woodMat);
  returnCrate1.position.set(-0.78, 0.33, 0.86);
  const returnCrate2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.34), woodMat);
  returnCrate2.position.set(-0.78, 0.64, 0.86);
  const promoTotem = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.64, 0.12),
    new THREE.MeshStandardMaterial({ color: '#ee8466', emissive: '#8f3721', emissiveIntensity: 0.45 })
  );
  promoTotem.position.set(0.76, 0.48, 0.92);
  group.add(returnCrate1, returnCrate2, promoTotem);

  // Cutaway cornice + billboard fascia + rooftop condenser + beacon
  const roofGroup = new THREE.Group();
  const signTrim = new THREE.MeshStandardMaterial({ color: '#c4593b', roughness: 0.4, metalness: 0.22 });
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.22, 1.68), signTrim);
  cornice.position.set(0, 1.33, -0.12);
  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.1, 1.54), trimMat);
  roofSlab.position.set(0, 1.48, -0.12);
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.36, 0.14), signTrim);
  signBoard.position.set(0, 1.62, 0.66);
  const acUnit = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.34), trimMat);
  acUnit.position.set(-0.52, 1.64, -0.35);

  const beaconMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshStandardMaterial({
      color: '#ee8466',
      emissive: '#ee8466',
      emissiveIntensity: 1.25,
      roughness: 0.2,
    })
  );
  beaconMesh.position.set(0.35, 2.04, -0.12);

  roofGroup.add(cornice, roofSlab, signBoard, acUnit, beaconMesh);
  group.add(roofGroup);
  cutawayParts.push(roofGroup);

  const retailClerk = buildPersonRig({
    outfitHex: '#c4593b',
    propType: 'tablet',
    scale: 0.72,
    phase: 2.1,
  });
  retailClerk.root.position.set(0.56, 0.16, 0.02);
  group.add(retailClerk.root);

  enableShadows(group);
  return {
    group,
    cutawayParts,
    beaconMesh,
    zoneKey: 'z4',
    personRigs: [retailClerk],
  };
}

// ---------------------------------------------------------------------------
// ZONA 5: FINANCE, INVOICING & AR DEPT (3-step stylobate, 6 fluted columns,
// interior armored vault + holographic AR ledger core, coffered drum dome, dish)
// ---------------------------------------------------------------------------
function buildZone5Finance(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  const cutawayParts: THREE.Object3D[] = [];
  const spinners: THREE.Object3D[] = [];
  addShadowQuad(group, textures.contactShadow, TILE_SIZE * 1.18, TILE_SIZE * 1.18);

  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.plazaStone,
    color: '#d4dce3',
    roughness: 0.68,
    metalness: 0.1,
  });
  const darkSlateMat = new THREE.MeshStandardMaterial({ color: '#243342', roughness: 0.36, metalness: 0.68 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a656', roughness: 0.3, metalness: 0.85 });
  const ledgerMat = new THREE.MeshStandardMaterial({
    color: '#9d8df1',
    emissive: '#5948b8',
    emissiveIntensity: 0.95,
    roughness: 0.2,
    metalness: 0.45,
  });

  // 3-tier monumental stepped podium
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.14, 2.38), darkSlateMat);
  step1.position.y = 0.07;
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.12, 2.16), stoneMat);
  step2.position.y = 0.2;
  const step3 = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.1, 1.94), darkSlateMat);
  step3.position.y = 0.31;
  group.add(step1, step2, step3);

  // Interior Armored AR Subledger Vault + glowing Core + Auditor Terminals (cutaway reveal!)
  const vaultCore = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.72, 16), ledgerMat);
  vaultCore.position.set(0, 0.72, -0.1);
  const vaultDoorRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 10, 20), brassMat);
  vaultDoorRing.position.set(0, 0.72, 0.38);
  group.add(vaultCore, vaultDoorRing);

  // Main colonnaded banking hall + 6 classical portico columns
  const hall = new THREE.Mesh(new THREE.BoxGeometry(1.76, 1.04, 1.48), stoneMat);
  hall.position.set(0, 0.88, -0.14);
  group.add(hall);

  const colGeo = new THREE.CylinderGeometry(0.068, 0.082, 1.04, 12);
  for (const cx of [-0.74, -0.44, -0.15, 0.15, 0.44, 0.74]) {
    const col = new THREE.Mesh(colGeo, stoneMat);
    col.position.set(cx, 0.88, 0.8);
    group.add(col);
  }

  // Cutaway Entablature + Coffered Octagonal Drum Dome + Telemetry Dish + Beacon
  const roofGroup = new THREE.Group();
  const entablature = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.2, 1.98), darkSlateMat);
  entablature.position.set(0, 1.5, 0.02);
  const brassTrim = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.05, 2.02), brassMat);
  brassTrim.position.set(0, 1.62, 0.02);
  const domeDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.74, 0.34, 8), darkSlateMat);
  domeDrum.position.set(0, 1.82, -0.06);
  const domeCap = new THREE.Mesh(new THREE.SphereGeometry(0.54, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), stoneMat);
  domeCap.position.set(0, 1.96, -0.06);

  const confirmDish = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.14, 10), brassMat);
  confirmDish.rotation.x = Math.PI / 3;
  confirmDish.position.set(0.62, 1.8, 0.62);
  spinners.push(confirmDish);

  const beaconMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshStandardMaterial({
      color: '#9d8df1',
      emissive: '#9d8df1',
      emissiveIntensity: 1.3,
      roughness: 0.18,
    })
  );
  beaconMesh.position.set(0, 2.66, -0.06);

  roofGroup.add(entablature, brassTrim, domeDrum, domeCap, confirmDish, beaconMesh);
  group.add(roofGroup);
  cutawayParts.push(roofGroup);

  const arAccountant = buildPersonRig({
    outfitHex: '#3c366b',
    propType: 'folder',
    scale: 0.74,
    phase: 2.8,
  });
  arAccountant.root.position.set(-0.56, 0.36, 0.36);
  arAccountant.root.rotation.y = 0.6;
  group.add(arAccountant.root);

  enableShadows(group);
  return {
    group,
    cutawayParts,
    beaconMesh,
    zoneKey: 'z5',
    spinners,
    personRigs: [arAccountant],
  };
}

// ---------------------------------------------------------------------------
// CHAPTER 17 AUDIT STATIONS (4 Intricate Interactive Telemetry Pavilions)
// ---------------------------------------------------------------------------
function buildArmHub(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  const cutawayParts: THREE.Object3D[] = [];
  const spinners: THREE.Object3D[] = [];
  addShadowQuad(group, textures.contactShadow, TILE_SIZE * 1.15, TILE_SIZE * 1.15);

  const plinthMat = new THREE.MeshStandardMaterial({
    map: textures.plazaStone,
    color: '#22313f',
    roughness: 0.58,
    metalness: 0.38,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#334857', roughness: 0.36, metalness: 0.78 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: '#b49ef7',
    emissive: '#6448c7',
    emissiveIntensity: 0.85,
    roughness: 0.26,
    metalness: 0.45,
  });

  // Stepped octagonal amphitheater base + luminous circuit collar
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.32, 0.16, 8), plinthMat);
  base1.position.y = 0.08;
  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.12, 0.12, 8), metalMat);
  base2.position.y = 0.22;
  const accentRing = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.96, 0.06, 8), rimMat);
  accentRing.position.y = 0.3;
  group.add(base1, base2, accentRing);

  // Three dynamic calibrated vertical risk pillars (AAR, IR, CR) + collar frames
  const makeBarGeo = () => {
    const g = new THREE.BoxGeometry(0.3, 1, 0.3);
    g.translate(0, 0.5, 0);
    return g;
  };
  const aarBar = new THREE.Mesh(
    makeBarGeo(),
    new THREE.MeshStandardMaterial({ color: '#59c8d8', emissive: '#1e6e7a', emissiveIntensity: 0.6, roughness: 0.28 })
  );
  aarBar.position.set(-0.48, 0.33, 0.16);
  aarBar.scale.y = 0.55;

  const irBar = new THREE.Mesh(
    makeBarGeo(),
    new THREE.MeshStandardMaterial({ color: '#e6b44c', emissive: '#8f651a', emissiveIntensity: 0.6, roughness: 0.28 })
  );
  irBar.position.set(0, 0.33, -0.34);
  irBar.scale.y = 0.85;

  const crBar = new THREE.Mesh(
    makeBarGeo(),
    new THREE.MeshStandardMaterial({ color: '#ee8466', emissive: '#943c24', emissiveIntensity: 0.6, roughness: 0.28 })
  );
  crBar.position.set(0.48, 0.33, 0.16);
  crBar.scale.y = 0.85;

  // Base sockets for pillars
  for (const [bx, bz] of [
    [-0.48, 0.16],
    [0, -0.34],
    [0.48, 0.16],
  ]) {
    const socket = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.38), metalMat);
    socket.position.set(bx, 0.33, bz);
    group.add(socket);
  }
  group.add(aarBar, irBar, crBar);

  // Cutaway Space-frame Arch Columns + Dual Counter-Rotating Gyros + Beacon
  const canopyGroup = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 1.62, 8), metalMat);
    col.position.set(Math.cos(angle) * 0.96, 1.06, Math.sin(angle) * 0.96);
    canopyGroup.add(col);
  }
  const crownRing = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.06, 0.14, 8), metalMat);
  crownRing.position.y = 1.92;

  const gyroOuter = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.04, 10, 24),
    new THREE.MeshStandardMaterial({ color: '#b49ef7', emissive: '#b49ef7', emissiveIntensity: 0.95, roughness: 0.2 })
  );
  gyroOuter.rotation.x = Math.PI / 3;
  gyroOuter.position.y = 2.34;
  spinners.push(gyroOuter);

  const gyroInner = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.032, 10, 20),
    new THREE.MeshStandardMaterial({ color: '#59c8d8', emissive: '#59c8d8', emissiveIntensity: 0.95, roughness: 0.2 })
  );
  gyroInner.rotation.y = Math.PI / 4;
  gyroInner.position.y = 2.34;
  spinners.push(gyroInner);

  const beaconMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.2, 0),
    new THREE.MeshStandardMaterial({ color: '#b49ef7', emissive: '#b49ef7', emissiveIntensity: 1.4, roughness: 0.18 })
  );
  beaconMesh.position.y = 2.34;

  canopyGroup.add(crownRing, gyroOuter, gyroInner, beaconMesh);
  group.add(canopyGroup);
  cutawayParts.push(canopyGroup);

  enableShadows(group);
  return {
    group,
    cutawayParts,
    beaconMesh,
    stationKey: 'arm_hub',
    dynamicBars: { aar: aarBar, ir: irBar, cr: crBar },
    spinners,
  };
}

function buildStratumVault(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  const cutawayParts: THREE.Object3D[] = [];
  addShadowQuad(group, textures.contactShadow, TILE_SIZE * 1.15, TILE_SIZE * 1.15);

  const slabMat = new THREE.MeshStandardMaterial({
    map: textures.plazaStone,
    color: '#253644',
    roughness: 0.68,
    metalness: 0.24,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#395264', roughness: 0.38, metalness: 0.72 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.2, 2.3), slabMat);
  base.position.y = 0.1;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.14, 1.48), trimMat);
  plinth.position.set(0, 0.27, 0);
  group.add(base, plinth);

  // Side archival file drawers (micro-detail)
  for (const dz of [-0.9, 0.9]) {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.22, 0.26), trimMat);
    cab.position.set(0, 0.31, dz);
    group.add(cab);
  }

  // Three stepped stratum pillars (S1, S2, S3)
  const makePillarGeo = () => {
    const g = new THREE.BoxGeometry(0.46, 1, 0.62);
    g.translate(0, 0.5, 0);
    return g;
  };
  const s1Bar = new THREE.Mesh(
    makePillarGeo(),
    new THREE.MeshStandardMaterial({ color: '#e6b44c', emissive: '#8f6614', emissiveIntensity: 0.5, roughness: 0.3 })
  );
  s1Bar.position.set(-0.62, 0.34, 0);
  s1Bar.scale.y = 1.45;

  const s2Bar = new THREE.Mesh(
    makePillarGeo(),
    new THREE.MeshStandardMaterial({ color: '#59c8d8', emissive: '#1e6e7a', emissiveIntensity: 0.5, roughness: 0.3 })
  );
  s2Bar.position.set(0, 0.34, 0);
  s2Bar.scale.y = 1.15;

  const s3Bar = new THREE.Mesh(
    makePillarGeo(),
    new THREE.MeshStandardMaterial({ color: '#6bd490', emissive: '#226b3d', emissiveIntensity: 0.5, roughness: 0.3 })
  );
  s3Bar.position.set(0.62, 0.34, 0);
  s3Bar.scale.y = 0.85;

  group.add(s1Bar, s2Bar, s3Bar);

  // Cutaway Space-frame skylight canopy + cross trusses + beacon
  const roofGroup = new THREE.Group();
  for (const cx of [-0.94, 0.94]) {
    for (const cz of [-0.88, 0.88]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.76, 0.11), trimMat);
      post.position.set(cx, 1.08, cz);
      roofGroup.add(post);
    }
  }
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.12, 2.02), trimMat);
  canopy.position.y = 2.02;
  const topSkylight = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.1, 1.18),
    new THREE.MeshStandardMaterial({ color: '#59c8d8', emissive: '#1c6370', emissiveIntensity: 0.5 })
  );
  topSkylight.position.y = 2.1;

  const beaconMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshStandardMaterial({ color: '#59c8d8', emissive: '#59c8d8', emissiveIntensity: 1.3, roughness: 0.2 })
  );
  beaconMesh.position.y = 2.46;

  roofGroup.add(canopy, topSkylight, beaconMesh);
  group.add(roofGroup);
  cutawayParts.push(roofGroup);

  enableShadows(group);
  return {
    group,
    cutawayParts,
    beaconMesh,
    stationKey: 'stratum_vault',
    dynamicBars: { s1: s1Bar, s2: s2Bar, s3: s3Bar },
  };
}

function buildSamplingLab(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  const cutawayParts: THREE.Object3D[] = [];
  const spinners: THREE.Object3D[] = [];
  addShadowQuad(group, textures.contactShadow, TILE_SIZE * 1.15, TILE_SIZE * 1.15);

  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.concreteApron,
    color: '#283c45',
    roughness: 0.7,
    metalness: 0.22,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#273845', roughness: 0.38, metalness: 0.74 });
  const screenMat = new THREE.MeshStandardMaterial({
    color: '#6bd490',
    emissive: '#277a47',
    emissiveIntensity: 0.9,
    roughness: 0.22,
  });

  const pad = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.2, 2.26), floorMat);
  pad.position.y = 0.1;

  // Dual operator confirmation console + 3 display screens
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.42, 0.72), frameMat);
  desk.position.set(0, 0.41, 0.52);
  for (const sx of [-0.46, 0, 0.46]) {
    const scr = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.08), screenMat);
    scr.position.set(sx, 0.76, 0.44);
    group.add(scr);
  }
  group.add(pad, desk);

  // PPS Mechanical Randomization Drum + Feed Hopper (animated spinner)
  const drumStand = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.34, 0.62), frameMat);
  drumStand.position.set(0, 0.37, -0.45);
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 0.74, 12),
    new THREE.MeshStandardMaterial({
      color: '#59c8d8',
      emissive: '#21717d',
      emissiveIntensity: 0.5,
      roughness: 0.3,
      metalness: 0.58,
    })
  );
  drum.rotation.z = Math.PI / 2;
  drum.position.set(0, 0.92, -0.45);
  const drumCollar = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.035, 8, 16), frameMat);
  drumCollar.rotation.y = Math.PI / 2;
  drumCollar.position.set(0, 0.92, -0.45);
  spinners.push(drum);
  group.add(drumStand, drum, drumCollar);

  // Cutaway studio pavilion canopy + acoustic fins
  const roofGroup = new THREE.Group();
  for (const cx of [-0.96, 0.96]) {
    const wallPillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.52, 1.84), frameMat);
    wallPillar.position.set(cx, 0.96, 0);
    roofGroup.add(wallPillar);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.16, 2.08), frameMat);
  roof.position.y = 1.78;
  for (const bz of [-0.55, 0, 0.55]) {
    const baffle = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 0.08), screenMat);
    baffle.position.set(0, 1.89, bz);
    roofGroup.add(baffle);
  }
  const beaconMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshStandardMaterial({ color: '#6bd490', emissive: '#6bd490', emissiveIntensity: 1.3, roughness: 0.2 })
  );
  beaconMesh.position.y = 2.22;

  roofGroup.add(roof, beaconMesh);
  group.add(roofGroup);
  cutawayParts.push(roofGroup);

  const labAuditor = buildPersonRig({
    outfitHex: '#1f364d',
    propType: 'tablet',
    scale: 0.76,
    phase: 0.9,
  });
  labAuditor.root.position.set(-0.42, 0.2, 0.14);
  labAuditor.root.rotation.y = 0.3;
  group.add(labAuditor.root);

  enableShadows(group);
  return {
    group,
    cutawayParts,
    beaconMesh,
    stationKey: 'sampling_lab',
    spinners,
    personRigs: [labAuditor],
  };
}

function buildEvalGate(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  const cutawayParts: THREE.Object3D[] = [];
  const spinners: THREE.Object3D[] = [];
  addShadowQuad(group, textures.contactShadow, TILE_SIZE * 1.15, TILE_SIZE * 1.15);

  const baseMat = new THREE.MeshStandardMaterial({ color: '#212d38', roughness: 0.6, metalness: 0.34 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#334857', roughness: 0.36, metalness: 0.78 });
  const hazardMat = new THREE.MeshStandardMaterial({ map: textures.hazardStripe, roughness: 0.6 });

  const step = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.22, 2.32), baseMat);
  step.position.y = 0.11;
  const threshold = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.1, 1.94), hazardMat);
  threshold.position.y = 0.25;
  group.add(step, threshold);

  // Twin armored pylons + diagnostic vertical light strips
  for (const px of [-0.84, 0.84]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.84, 0.58), steelMat);
    col.position.set(px, 1.12, 0);
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.45, 0.62),
      new THREE.MeshStandardMaterial({ color: '#59c8d8', emissive: '#59c8d8', emissiveIntensity: 0.85 })
    );
    strip.position.set(px, 1.12, 0);
    group.add(col, strip);
  }

  // Overhead truss bridge + Feedback Loop transmitter dishes + glowing status prism
  const archGroup = new THREE.Group();
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 0.68), steelMat);
  lintel.position.y = 2.16;

  for (const dx of [-0.68, 0.68]) {
    const dish = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 10), steelMat);
    dish.rotation.x = -Math.PI / 3;
    dish.position.set(dx, 2.42, 0);
    archGroup.add(dish);
  }

  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#6bd490',
    emissive: '#6bd490',
    emissiveIntensity: 1.45,
    roughness: 0.16,
    metalness: 0.25,
  });
  const beaconMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), beaconMat);
  beaconMesh.position.y = 2.78;
  spinners.push(beaconMesh);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.035, 8, 20),
    new THREE.MeshStandardMaterial({ color: '#59c8d8', emissive: '#59c8d8', emissiveIntensity: 0.85 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 2.78;

  const innerPrism = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.12, 0.16),
    new THREE.MeshStandardMaterial({ color: '#59c8d8', emissive: '#59c8d8', emissiveIntensity: 1.0 })
  );
  innerPrism.position.y = 1.92;

  archGroup.add(lintel, innerPrism, ring, beaconMesh);
  group.add(archGroup);
  cutawayParts.push(archGroup);

  enableShadows(group);
  return { group, cutawayParts, beaconMesh, stationKey: 'eval_gate', spinners };
}

// ---------------------------------------------------------------------------
// NEW ARCHITECTURAL ASSETS: DATA TOWER, WEIGHBRIDGE, SOLAR CANOPY, FOUNTAIN PLAZA
// ---------------------------------------------------------------------------
function buildDataTower(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  const cutawayParts: THREE.Object3D[] = [];
  const spinners: THREE.Object3D[] = [];
  addShadowQuad(group, textures.contactShadow, 2.1, 2.1);

  const baseMat = new THREE.MeshStandardMaterial({ map: textures.concreteApron, color: '#243542', roughness: 0.7 });
  const rackMat = new THREE.MeshStandardMaterial({ color: '#1b2832', roughness: 0.38, metalness: 0.78 });
  const ledMat = new THREE.MeshStandardMaterial({
    color: '#38b6d1',
    emissive: '#38b6d1',
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });

  const pad = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 1.9), baseMat);
  pad.position.y = 0.09;
  group.add(pad);

  // 4 glowing blade server stacks
  for (const sx of [-0.36, 0.36]) {
    for (const sz of [-0.36, 0.36]) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.42, 0.46), rackMat);
      blade.position.set(sx, 0.89, sz);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.48), ledMat);
      strip.position.set(sx, 1.15, sz);
      group.add(blade, strip);
    }
  }

  // Upper cutaway cooling crown + spinning telemetry radar
  const crown = new THREE.Group();
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.16, 1.56), rackMat);
  cap.position.y = 1.68;
  const radarMast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.55, 8), rackMat);
  radarMast.position.y = 2.02;
  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.08), ledMat);
  radarBar.position.y = 2.28;
  spinners.push(radarBar);

  crown.add(cap, radarMast, radarBar);
  group.add(crown);
  cutawayParts.push(crown);

  enableShadows(group);
  return { group, cutawayParts, spinners, beaconMesh: radarBar };
}

function buildWeighbridge(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  addShadowQuad(group, textures.contactShadow, TILE_SIZE * 0.96, TILE_SIZE * 0.96);

  const deckMat = new THREE.MeshStandardMaterial({ map: textures.asphaltRoad, roughness: 0.82 });
  const plateMat = new THREE.MeshStandardMaterial({ color: '#465a69', roughness: 0.42, metalness: 0.72 });
  const hazardMat = new THREE.MeshStandardMaterial({ map: textures.hazardStripe, roughness: 0.62 });

  const roadBase = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 0.1, TILE_SIZE * 0.82), deckMat);
  roadBase.position.y = 0.05;
  const scaleDeck = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE * 0.86, 0.06, TILE_SIZE * 0.56), plateMat);
  scaleDeck.position.y = 0.12;
  const stripN = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE * 0.88, 0.07, 0.1), hazardMat);
  stripN.position.set(0, 0.12, -TILE_SIZE * 0.3);
  const stripS = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE * 0.88, 0.07, 0.1), hazardMat);
  stripS.position.set(0, 0.12, TILE_SIZE * 0.3);

  // Tonnage readout display pylon
  const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.12, 0.24), plateMat);
  pylon.position.set(-0.65, 0.6, -TILE_SIZE * 0.38);
  const display = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.24, 0.12),
    new THREE.MeshStandardMaterial({ color: '#e6b44c', emissive: '#e6b44c', emissiveIntensity: 1.0 })
  );
  display.position.set(-0.65, 1.06, -TILE_SIZE * 0.32);

  group.add(roadBase, scaleDeck, stripN, stripS, pylon, display);
  enableShadows(group);
  return { group, cutawayParts: [], beaconMesh: display };
}

function buildSolarCanopy(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  addShadowQuad(group, textures.contactShadow, TILE_SIZE * 0.96, TILE_SIZE * 0.96);

  const concreteMat = new THREE.MeshStandardMaterial({ map: textures.concreteApron, roughness: 0.85 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#2b3c48', roughness: 0.38, metalness: 0.78 });
  const solarMat = new THREE.MeshStandardMaterial({ map: textures.solarPanel, roughness: 0.2, metalness: 0.58 });

  const pad = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE * 0.92, 0.08, TILE_SIZE * 0.92), concreteMat);
  pad.position.y = 0.04;
  group.add(pad);

  for (const px of [-0.75, 0.75]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.48, 8), steelMat);
    col.position.set(px, 0.78, 0);
    group.add(col);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.1, 0.14), steelMat);
  beam.position.set(0, 1.52, 0);
  const panelDeck = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.07, 1.98), solarMat);
  panelDeck.position.set(0, 1.62, 0);
  panelDeck.rotation.x = 0.18;

  group.add(beam, panelDeck);
  enableShadows(group);
  return { group, cutawayParts: [] };
}

function buildFountainPlaza(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  const spinners: THREE.Object3D[] = [];
  addShadowQuad(group, textures.contactShadow, TILE_SIZE * 1.05, TILE_SIZE * 1.05);

  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.plazaStone, color: '#8da0ad', roughness: 0.75 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#243542', roughness: 0.45, metalness: 0.55 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#46bdd1',
    emissive: '#176273',
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.4,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.24, 0.14, 8), stoneMat);
  base.position.y = 0.07;
  const basinRim = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.92, 0.22, 16), darkMat);
  basinRim.position.y = 0.24;
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.18, 16), waterMat);
  water.position.y = 0.27;

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.65, 8), darkMat);
  pedestal.position.y = 0.62;
  const obelisk = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.26, 0),
    new THREE.MeshStandardMaterial({ color: '#59c8d8', emissive: '#59c8d8', emissiveIntensity: 1.25 })
  );
  obelisk.position.y = 1.24;
  spinners.push(obelisk);

  group.add(base, basinRim, water, pedestal, obelisk);
  enableShadows(group);
  return { group, cutawayParts: [], spinners, beaconMesh: obelisk };
}

// ---------------------------------------------------------------------------
// INFRASTRUCTURE & FLEET ASSETS
// ---------------------------------------------------------------------------
function buildRoadTile(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.asphaltRoad,
    roughness: 0.88,
    metalness: 0.04,
  });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#8394a1', roughness: 0.78, metalness: 0.08 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 0.1, TILE_SIZE * 0.78), roadMat);
  deck.position.y = 0.05;
  const curbN = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 0.14, 0.12), curbMat);
  curbN.position.set(0, 0.07, -TILE_SIZE * 0.42);
  const curbS = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 0.14, 0.12), curbMat);
  curbS.position.set(0, 0.07, TILE_SIZE * 0.42);
  group.add(deck, curbN, curbS);
  enableShadows(group, false, true);
  return { group, cutawayParts: [] };
}

function buildConveyorTile(): BuiltAssetResult {
  const group = new THREE.Group();
  const railMat = new THREE.MeshStandardMaterial({ color: '#273946', roughness: 0.34, metalness: 0.78 });
  const fiberMat = new THREE.MeshStandardMaterial({
    color: '#59c8d8',
    emissive: '#228fa1',
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.35,
  });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 0.14, 0.94), railMat);
  deck.position.y = 0.14;
  const railL = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 0.18, 0.08), railMat);
  railL.position.set(0, 0.26, -0.44);
  const railR = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 0.18, 0.08), railMat);
  railR.position.set(0, 0.26, 0.44);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE * 0.98, 0.05, 0.3), fiberMat);
  strip.position.y = 0.23;

  // Support stanchion arches
  for (const sx of [-0.75, 0.75]) {
    const hoop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.92), railMat);
    hoop.position.set(sx, 0.32, 0);
    group.add(hoop);
  }
  group.add(deck, railL, railR, strip);
  enableShadows(group);
  return { group, cutawayParts: [] };
}

function buildCheckpointGate(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  addShadowQuad(group, textures.contactShadow, TILE_SIZE * 0.94, TILE_SIZE * 0.94);
  const frameMat = new THREE.MeshStandardMaterial({ color: '#2b3c48', roughness: 0.36, metalness: 0.76 });
  const hazardMat = new THREE.MeshStandardMaterial({ map: textures.hazardStripe, roughness: 0.6 });
  const scanMat = new THREE.MeshStandardMaterial({
    color: '#59c8d8',
    emissive: '#59c8d8',
    emissiveIntensity: 1.05,
    roughness: 0.2,
  });

  const pad = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE * 0.92, 0.1, TILE_SIZE * 0.84), frameMat);
  pad.position.y = 0.05;
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.42, 0.24), frameMat);
  postL.position.set(0, 0.76, -0.92);
  const postR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.42, 0.24), frameMat);
  postR.position.set(0, 0.76, 0.92);
  const header = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 2.16), hazardMat);
  header.position.set(0, 1.5, 0);
  const scannerBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 1.66), scanMat);
  scannerBar.position.set(0, 1.32, 0);

  // Guard booth + signal light
  const booth = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.92, 0.42), frameMat);
  booth.position.set(-0.32, 0.52, -0.92);
  const signal = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.22, 0.14),
    new THREE.MeshStandardMaterial({ color: '#6bd490', emissive: '#6bd490', emissiveIntensity: 1.2 })
  );
  signal.position.set(0.24, 1.48, 0.92);

  group.add(pad, postL, postR, header, scannerBar, booth, signal);
  enableShadows(group);
  return { group, cutawayParts: [], beaconMesh: scannerBar };
}

function buildTruck(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  addShadowQuad(group, textures.contactShadow, 2.2, 1.2);
  const boxMat = new THREE.MeshStandardMaterial({ color: '#e6ecf0', roughness: 0.48, metalness: 0.2 });
  const cabMat = new THREE.MeshStandardMaterial({ color: '#e6b44c', roughness: 0.34, metalness: 0.38 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#214559', roughness: 0.14, metalness: 0.6 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1b2024', roughness: 0.9, metalness: 0.05 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.14, 0.64), tireMat);
  chassis.position.set(0, 0.2, 0);
  const cargo = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.78, 0.76), boxMat);
  cargo.position.set(-0.28, 0.6, 0);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.14, 0.78), cabMat);
  stripe.position.set(-0.28, 0.58, 0);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.64, 0.72), cabMat);
  cab.position.set(0.68, 0.52, 0);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.62), glassMat);
  windshield.position.set(0.95, 0.64, 0);
  const headlights = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.1, 0.58),
    new THREE.MeshStandardMaterial({ color: '#fff2cc', emissive: '#ffdf88', emissiveIntensity: 1.0 })
  );
  headlights.position.set(0.96, 0.34, 0);
  group.add(chassis, cargo, stripe, cab, windshield, headlights);

  for (const wx of [-0.68, -0.22, 0.68]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.82, 14), tireMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.17, 0);
    group.add(wheel);
  }
  enableShadows(group);
  return { group, cutawayParts: [] };
}

function buildForklift(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  addShadowQuad(group, textures.contactShadow, 1.4, 1.0);
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#f0b93c', roughness: 0.38, metalness: 0.36 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#26313a', roughness: 0.44, metalness: 0.76 });
  const crateMat = new THREE.MeshStandardMaterial({ color: '#c48f56', roughness: 0.8, metalness: 0.05 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.34, 0.56), bodyMat);
  chassis.position.set(-0.1, 0.28, 0);
  const counterweight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 0.54), ironMat);
  counterweight.position.set(-0.46, 0.34, 0);
  const cage = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.5), ironMat);
  cage.position.set(-0.14, 0.68, 0);
  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.02, 0.44), ironMat);
  mast.position.set(0.36, 0.58, 0);
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.38), ironMat);
  fork.position.set(0.62, 0.18, 0);
  const palletBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.38), crateMat);
  palletBox.position.set(0.62, 0.37, 0);
  const strobe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 0.1, 8),
    new THREE.MeshStandardMaterial({ color: '#e6b44c', emissive: '#ffaa00', emissiveIntensity: 1.2 })
  );
  strobe.position.set(-0.14, 0.96, 0);

  const wGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.62, 12);
  for (const wx of [-0.34, 0.2]) {
    const wheel = new THREE.Mesh(wGeo, ironMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.13, 0);
    group.add(wheel);
  }
  group.add(chassis, counterweight, cage, mast, fork, palletBox, strobe);
  enableShadows(group);
  return { group, cutawayParts: [] };
}

function buildRackBay(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  addShadowQuad(group, textures.contactShadow, 1.8, 1.2);
  const frameMat = new THREE.MeshStandardMaterial({ color: '#335266', roughness: 0.42, metalness: 0.72 });
  const beamMat = new THREE.MeshStandardMaterial({ color: '#e68c3a', roughness: 0.48, metalness: 0.35 });
  const palette = ['#59c8d8', '#6bd490', '#e6b44c', '#ee8466'];

  for (const px of [-0.72, 0, 0.72]) {
    for (const pz of [-0.36, 0.36]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.52, 0.08), frameMat);
      post.position.set(px, 0.76, pz);
      group.add(post);
    }
  }
  for (let lvl = 0; lvl < 3; lvl++) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.06, 0.78), beamMat);
    shelf.position.set(0, 0.28 + lvl * 0.48, 0);
    group.add(shelf);
    for (const bx of [-0.42, 0.42]) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.34, 0.54),
        new THREE.MeshStandardMaterial({
          color: palette[(lvl + (bx > 0 ? 1 : 0)) % palette.length],
          roughness: 0.68,
          metalness: 0.08,
        })
      );
      box.position.set(bx, 0.48 + lvl * 0.48, 0);
      group.add(box);
    }
  }
  enableShadows(group);
  return { group, cutawayParts: [] };
}

function buildShippingContainer(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  addShadowQuad(group, textures.contactShadow, 2.3, 1.25);

  const bodyMat = new THREE.MeshStandardMaterial({
    map: textures.corrugatedWall,
    color: '#3b8294',
    roughness: 0.52,
    metalness: 0.38,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#1f2d38', roughness: 0.42, metalness: 0.76 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#e6b44c', roughness: 0.48, metalness: 0.24 });

  const skid = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.08, 0.98), frameMat);
  skid.position.y = 0.04;
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.92, 0.94), bodyMat);
  hull.position.y = 0.5;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.96), stripeMat);
  stripe.position.y = 0.54;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.06, 0.98), frameMat);
  roof.position.y = 0.98;
  // Door locking bars on front face
  for (const lz of [-0.22, 0.22]) {
    const lockBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.84, 6), frameMat);
    lockBar.position.set(1.06, 0.5, lz);
    group.add(lockBar);
  }

  group.add(skid, hull, stripe, roof);
  enableShadows(group);
  return { group, cutawayParts: [] };
}

function buildStreetLamp(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  addShadowQuad(group, textures.contactShadow, 0.8, 0.8);

  const metalMat = new THREE.MeshStandardMaterial({ color: '#273742', roughness: 0.38, metalness: 0.78 });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.22, 8), metalMat);
  plinth.position.y = 0.11;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.068, 1.9, 10), metalMat);
  pole.position.y = 1.06;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.08), metalMat);
  arm.position.set(0.24, 2.0, 0);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#ffe099',
    emissive: '#ffb84d',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.16), bulbMat);
  lampHead.position.set(0.46, 1.94, 0);

  group.add(plinth, pole, arm, lampHead);
  enableShadows(group);
  return { group, cutawayParts: [], beaconMesh: lampHead };
}

function buildPlazaTree(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  addShadowQuad(group, textures.contactShadow, 1.5, 1.5);
  const planterMat = new THREE.MeshStandardMaterial({ color: '#5f707d', roughness: 0.85, metalness: 0.06 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4d37', roughness: 0.9, metalness: 0.02 });
  const leafDark = new THREE.MeshStandardMaterial({ color: '#3b7c54', roughness: 0.76, metalness: 0.02 });
  const leafLight = new THREE.MeshStandardMaterial({ color: '#5ca973', roughness: 0.72, metalness: 0.02 });

  const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.68, 0.22, 8), planterMat);
  planter.position.y = 0.11;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.68, 8), trunkMat);
  trunk.position.y = 0.54;
  const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), leafDark);
  crown1.position.set(-0.1, 1.05, 0.06);
  const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 1), leafLight);
  crown2.position.set(0.18, 1.24, -0.08);
  const crown3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 1), leafLight);
  crown3.position.set(-0.05, 1.42, 0.02);
  group.add(planter, trunk, crown1, crown2, crown3);
  enableShadows(group);
  return { group, cutawayParts: [] };
}

// ---------------------------------------------------------------------------
// BUILDABLE PERSONNEL TEAMS (Interactive Crews)
// ---------------------------------------------------------------------------
function buildAuditorTeam(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  const personRigs: PersonRig[] = [];
  addShadowQuad(group, textures.contactShadow, 1.85, 1.45);

  const markerPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.98, 0.06, 16),
    new THREE.MeshStandardMaterial({ color: '#1d3242', roughness: 0.65, metalness: 0.35 })
  );
  markerPad.position.y = 0.03;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.88, 0.025, 8, 24),
    new THREE.MeshStandardMaterial({ color: '#59c8d8', emissive: '#59c8d8', emissiveIntensity: 0.95 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.065;
  group.add(markerPad, ring);

  const senior = buildPersonRig({
    outfitHex: '#1d344d',
    propType: 'tablet',
    scale: 1.0,
    phase: 0.2,
    mode: 'work',
  });
  senior.root.position.set(-0.34, 0.06, 0.08);
  senior.root.rotation.y = 0.35;

  const junior = buildPersonRig({
    outfitHex: '#2d4966',
    propType: 'clipboard',
    scale: 0.94,
    phase: 1.7,
    mode: 'work',
  });
  junior.root.position.set(0.36, 0.06, -0.06);
  junior.root.rotation.y = -0.45;

  personRigs.push(senior, junior);
  group.add(senior.root, junior.root);
  enableShadows(group);
  return { group, cutawayParts: [], personRigs };
}

function buildWarehouseCrew(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  const personRigs: PersonRig[] = [];
  addShadowQuad(group, textures.contactShadow, 1.85, 1.45);

  const markerPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.98, 0.06, 16),
    new THREE.MeshStandardMaterial({ color: '#2b3640', roughness: 0.72 })
  );
  markerPad.position.y = 0.03;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.88, 0.025, 8, 24),
    new THREE.MeshStandardMaterial({ color: '#e6b44c', emissive: '#e6b44c', emissiveIntensity: 0.85 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.065;
  group.add(markerPad, ring);

  const lead = buildPersonRig({
    outfitHex: '#304452',
    vestHex: '#e6b44c',
    hatHex: '#f0b93c',
    propType: 'scanner',
    scale: 1.0,
    phase: 0.6,
    mode: 'work',
  });
  lead.root.position.set(-0.34, 0.06, 0.05);
  lead.root.rotation.y = 0.25;

  const checker = buildPersonRig({
    outfitHex: '#304452',
    vestHex: '#ee8466',
    hatHex: '#eef4f7',
    propType: 'clipboard',
    scale: 0.96,
    phase: 2.3,
    mode: 'work',
  });
  checker.root.position.set(0.34, 0.06, -0.05);
  checker.root.rotation.y = -0.5;

  // Small inspected FMCG sample box at their feet
  const sampleCrate = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.22, 0.28),
    new THREE.MeshStandardMaterial({ color: '#c48f56', roughness: 0.75 })
  );
  sampleCrate.position.set(0.02, 0.17, 0.34);

  personRigs.push(lead, checker);
  group.add(lead.root, checker.root, sampleCrate);
  enableShadows(group);
  return { group, cutawayParts: [], personRigs };
}

function buildOfficeStaff(textures: ProceduralTextureSet): BuiltAssetResult {
  const group = new THREE.Group();
  const personRigs: PersonRig[] = [];
  addShadowQuad(group, textures.contactShadow, 1.8, 1.4);

  const markerPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 0.94, 0.06, 16),
    new THREE.MeshStandardMaterial({ color: '#242b42', roughness: 0.65, metalness: 0.3 })
  );
  markerPad.position.y = 0.03;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.025, 8, 24),
    new THREE.MeshStandardMaterial({ color: '#9d8df1', emissive: '#9d8df1', emissiveIntensity: 0.9 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.065;
  group.add(markerPad, ring);

  const analyst = buildPersonRig({
    outfitHex: '#275966',
    propType: 'folder',
    scale: 0.98,
    phase: 0.4,
    mode: 'work',
  });
  analyst.root.position.set(-0.3, 0.06, 0.06);
  analyst.root.rotation.y = 0.4;

  const financeStaff = buildPersonRig({
    outfitHex: '#463a78',
    propType: 'tablet',
    scale: 0.94,
    phase: 1.9,
    mode: 'work',
  });
  financeStaff.root.position.set(0.32, 0.06, -0.04);
  financeStaff.root.rotation.y = -0.35;

  personRigs.push(analyst, financeStaff);
  group.add(analyst.root, financeStaff.root);
  enableShadows(group);
  return { group, cutawayParts: [], personRigs };
}

export function buildPlacedAsset(kind: BuildingKind, textures: ProceduralTextureSet): BuiltAssetResult {
  switch (kind) {
    case 'zone_office':
      return buildZone1Office(textures);
    case 'zone_warehouse':
      return buildZone2Warehouse(textures);
    case 'zone_dock':
      return buildZone3Dock(textures);
    case 'zone_retail':
      return buildZone4Retail(textures);
    case 'zone_finance':
      return buildZone5Finance(textures);
    case 'arm_hub':
      return buildArmHub(textures);
    case 'stratum_vault':
      return buildStratumVault(textures);
    case 'sampling_lab':
      return buildSamplingLab(textures);
    case 'eval_gate':
      return buildEvalGate(textures);
    case 'data_tower':
      return buildDataTower(textures);
    case 'road_tile':
      return buildRoadTile(textures);
    case 'conveyor_tile':
      return buildConveyorTile();
    case 'checkpoint':
      return buildCheckpointGate(textures);
    case 'weighbridge':
      return buildWeighbridge(textures);
    case 'solar_canopy':
      return buildSolarCanopy(textures);
    case 'fountain_plaza':
      return buildFountainPlaza(textures);
    case 'truck':
      return buildTruck(textures);
    case 'forklift':
      return buildForklift(textures);
    case 'rack_bay':
      return buildRackBay(textures);
    case 'shipping_container':
      return buildShippingContainer(textures);
    case 'street_lamp':
      return buildStreetLamp(textures);
    case 'plaza_tree':
      return buildPlazaTree(textures);
    case 'auditor_team':
      return buildAuditorTeam(textures);
    case 'warehouse_crew':
      return buildWarehouseCrew(textures);
    case 'office_staff':
      return buildOfficeStaff(textures);
  }
}

export function disposeObjectSubtree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry.dispose();
      if (Array.isArray(m.material)) {
        m.material.forEach((mat) => mat.dispose());
      } else if (m.material) {
        m.material.dispose();
      }
    }
  });
}
