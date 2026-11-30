import * as THREE from 'three';

export interface DioramaMaterials {
  plinthTrim: THREE.MeshStandardMaterial;
  plinthCore: THREE.MeshStandardMaterial;
  wallPlaster: THREE.MeshStandardMaterial;
  wallAccentNavy: THREE.MeshStandardMaterial;
  steelRack: THREE.MeshStandardMaterial;
  brushedAluminum: THREE.MeshStandardMaterial;
  brassGold: THREE.MeshStandardMaterial;
  oakWood: THREE.MeshStandardMaterial;
  darkCharcoal: THREE.MeshStandardMaterial;
  rubberTire: THREE.MeshStandardMaterial;
  cardboard: THREE.MeshStandardMaterial;
  palletWood: THREE.MeshStandardMaterial;
  glassPartition: THREE.MeshPhysicalMaterial;
  forkliftYellow: THREE.MeshStandardMaterial;
  truckCabWhite: THREE.MeshStandardMaterial;
  vaultSteel: THREE.MeshStandardMaterial;
  paperWhite: THREE.MeshStandardMaterial;
  foliageGreen: THREE.MeshStandardMaterial;
  trunkBark: THREE.MeshStandardMaterial;
  conduitVouching: THREE.MeshStandardMaterial;
  conduitTracing: THREE.MeshStandardMaterial;
  conduitPhase3: THREE.MeshStandardMaterial;
  headlightGlow: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createDioramaMaterials(isSoftwareGl: boolean): DioramaMaterials {
  const list: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    list.push(m);
    return m;
  };

  const plinthTrim = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.35,
      metalness: 0.65,
    }),
  );

  const plinthCore = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.85,
      metalness: 0.15,
    }),
  );

  const wallPlaster = track(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );

  const wallAccentNavy = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      roughness: 0.52,
      metalness: 0.22,
    }),
  );

  const steelRack = track(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.38,
      metalness: 0.78,
    }),
  );

  const brushedAluminum = track(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.24,
      metalness: 0.88,
    }),
  );

  const brassGold = track(
    new THREE.MeshStandardMaterial({
      color: 0xd99b26,
      roughness: 0.22,
      metalness: 0.92,
    }),
  );

  const oakWood = track(
    new THREE.MeshStandardMaterial({
      color: 0x9a6b43,
      roughness: 0.74,
      metalness: 0.04,
    }),
  );

  const darkCharcoal = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e2430,
      roughness: 0.55,
      metalness: 0.4,
    }),
  );

  const rubberTire = track(
    new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );

  const cardboard = track(
    new THREE.MeshStandardMaterial({
      color: 0xc49a6c,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );

  const palletWood = track(
    new THREE.MeshStandardMaterial({
      color: 0xb08454,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );

  const glassPartition = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      roughness: 0.08,
      metalness: 0.0,
      transmission: isSoftwareGl ? 0 : 0.78,
      transparent: true,
      opacity: isSoftwareGl ? 0.32 : 0.92,
      ior: 1.52,
      thickness: 0.25,
      depthWrite: false,
    }),
  );

  const forkliftYellow = track(
    new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.38,
      metalness: 0.32,
    }),
  );

  const truckCabWhite = track(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.28,
      metalness: 0.25,
    }),
  );

  const vaultSteel = track(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.3,
      metalness: 0.85,
    }),
  );

  const paperWhite = track(
    new THREE.MeshStandardMaterial({
      color: 0xfefce8,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );

  const foliageGreen = track(
    new THREE.MeshStandardMaterial({
      color: 0x2f7d52,
      roughness: 0.84,
      metalness: 0.02,
    }),
  );

  const trunkBark = track(
    new THREE.MeshStandardMaterial({
      color: 0x5c4033,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );

  const conduitVouching = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.6,
    }),
  );

  const conduitTracing = track(
    new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0e7490,
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.6,
    }),
  );

  const conduitPhase3 = track(
    new THREE.MeshStandardMaterial({
      color: 0x6366f1,
      emissive: 0x4338ca,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.55,
    }),
  );

  const headlightGlow = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfde047,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );

  return {
    plinthTrim,
    plinthCore,
    wallPlaster,
    wallAccentNavy,
    steelRack,
    brushedAluminum,
    brassGold,
    oakWood,
    darkCharcoal,
    rubberTire,
    cardboard,
    palletWood,
    glassPartition,
    forkliftYellow,
    truckCabWhite,
    vaultSteel,
    paperWhite,
    foliageGreen,
    trunkBark,
    conduitVouching,
    conduitTracing,
    conduitPhase3,
    headlightGlow,
    dispose: () => {
      list.forEach((m) => m.dispose());
    },
  };
}
