import * as THREE from 'three';

export interface PersonBuildOptions {
  shirtColor: number;
  pantsColor: number;
  hairColor: number;
  skinColor: number;
  accessory?: 'glasses' | 'helmet' | 'headset' | 'clipboard' | 'portfolio' | 'auditor_tablet';
  isLeadAuditor?: boolean;
  scale?: number;
}

export interface PersonRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  statusHalo: THREE.Mesh | null;
}

export function createPersonRig(
  opts: PersonBuildOptions,
  contactMat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
): PersonRig {
  const root = new THREE.Group();
  const s = opts.scale ?? 1.0;

  // Soft radial contact shadow flush at bottom-center (y=0.015)
  const shadowPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.9 * s, 0.9 * s)),
    contactMat,
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.015;
  root.add(shadowPlane);

  const bodyPivot = new THREE.Group();
  bodyPivot.scale.setScalar(s);
  root.add(bodyPivot);

  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: opts.skinColor,
      roughness: 0.68,
      metalness: 0.02,
    }),
  );
  const shirtMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: opts.shirtColor,
      roughness: 0.72,
      metalness: 0.08,
    }),
  );
  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: opts.pantsColor,
      roughness: 0.85,
      metalness: 0.04,
    }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: opts.hairColor,
      roughness: 0.88,
      metalness: 0.05,
    }),
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.48,
      metalness: 0.25,
    }),
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: opts.isLeadAuditor ? 0xf59e0b : 0x94a3b8,
      roughness: 0.3,
      metalness: 0.65,
    }),
  );

  // Legs (hip pivot at y = 0.52)
  const makeLeg = (xOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.52, 0);

    const thigh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.085, 0.072, 0.44, 10)),
      pantsMat,
    );
    thigh.position.y = -0.22;
    thigh.castShadow = true;

    const shoe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.09, 0.22)),
      shoeMat,
    );
    shoe.position.set(0, -0.475, 0.035);
    shoe.castShadow = true;

    legPivot.add(thigh, shoe);
    return legPivot;
  };

  const leftLegPivot = makeLeg(-0.11);
  const rightLegPivot = makeLeg(0.11);
  bodyPivot.add(leftLegPivot, rightLegPivot);

  // Torso (waist to shoulders: y = 0.52..1.04)
  const pelvis = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.14, 0.22)),
    pantsMat,
  );
  pelvis.position.y = 0.56;
  pelvis.castShadow = true;

  const torso = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.4, 0.44, 0.24)),
    shirtMat,
  );
  torso.position.y = 0.82;
  torso.castShadow = true;
  bodyPivot.add(pelvis, torso);

  // Tie / Collar / Vest detail
  if (opts.isLeadAuditor) {
    const lanyard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.34, 0.26)),
      accentMat,
    );
    lanyard.position.set(0, 0.84, 0.01);
    bodyPivot.add(lanyard);
  } else {
    const collar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.07, 10)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xf8fafc,
          roughness: 0.8,
        }),
      ),
    );
    collar.position.set(0, 1.04, 0.01);
    bodyPivot.add(collar);
  }

  // Arms (shoulder pivot at y = 0.99)
  const makeArm = (xOffset: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 0.99, 0);

    const sleeve = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.068, 0.056, 0.36, 10)),
      shirtMat,
    );
    sleeve.position.y = -0.18;
    sleeve.castShadow = true;

    const hand = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.055, 10, 10)),
      skinMat,
    );
    hand.position.y = -0.39;
    hand.castShadow = true;

    armPivot.add(sleeve, hand);
    return armPivot;
  };

  const leftArmPivot = makeArm(-0.26);
  const rightArmPivot = makeArm(0.26);
  bodyPivot.add(leftArmPivot, rightArmPivot);

  // Head & Neck
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.08, 0);
  bodyPivot.add(headGroup);

  const neck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 0.09, 10)),
    skinMat,
  );
  neck.position.y = 0.03;

  const head = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.165, 14, 14)),
    skinMat,
  );
  head.position.y = 0.2;
  head.castShadow = true;

  // Eyes (2 subtle dark spheres facing +Z)
  const eyeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 }),
  );
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.02, 8, 8));
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.055, 0.21, 0.145);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.055, 0.21, 0.145);

  // Hair cap
  const hair = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.172, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    hairMat,
  );
  hair.position.y = 0.215;
  hair.rotation.x = -0.18;

  headGroup.add(neck, head, eyeL, eyeR, hair);

  // Role Accessories
  if (opts.accessory === 'helmet') {
    const helmetMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        roughness: 0.28,
        metalness: 0.22,
      }),
    );
    const dome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.185, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      helmetMat,
    );
    dome.position.y = 0.24;
    const brim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 14)),
      helmetMat,
    );
    brim.position.set(0, 0.24, 0.03);
    headGroup.add(dome, brim);
  } else if (opts.accessory === 'glasses') {
    const frameMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.7 }),
    );
    const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.035, 0.03)), frameMat);
    bridge.position.set(0, 0.21, 0.16);
    headGroup.add(bridge);
  } else if (opts.accessory === 'headset') {
    const band = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.175, 0.016, 8, 16, Math.PI)),
      accentMat,
    );
    band.position.y = 0.22;
    const mic = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.02, 0.02, 0.12)),
      accentMat,
    );
    mic.position.set(0.16, 0.16, 0.08);
    headGroup.add(band, mic);
  }

  if (opts.accessory === 'clipboard' || opts.accessory === 'portfolio') {
    const board = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22, 0.28, 0.03)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: opts.accessory === 'portfolio' ? 0x78350f : 0x475569,
          roughness: 0.65,
        }),
      ),
    );
    board.position.set(0, -0.35, 0.11);
    board.rotation.x = -0.5;
    rightArmPivot.add(board);
    rightArmPivot.rotation.x = -0.65;
  } else if (opts.accessory === 'auditor_tablet') {
    const tablet = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.24, 0.18, 0.025)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.45,
          roughness: 0.2,
          metalness: 0.7,
        }),
      ),
    );
    tablet.position.set(0, -0.36, 0.12);
    tablet.rotation.x = -0.65;
    rightArmPivot.add(tablet);
    rightArmPivot.rotation.x = -0.7;
  }

  // Subtle floor ring under Lead Auditor or Role NPC
  let statusHalo: THREE.Mesh | null = null;
  if (opts.isLeadAuditor) {
    const haloMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.75,
        roughness: 0.25,
      }),
    );
    statusHalo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.42, 0.032, 8, 28)), haloMat);
    statusHalo.rotation.x = Math.PI / 2;
    statusHalo.position.y = 0.035;
    root.add(statusHalo);
  } else {
    const haloMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
        roughness: 0.3,
      }),
    );
    statusHalo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.36, 0.024, 8, 24)), haloMat);
    statusHalo.rotation.x = Math.PI / 2;
    statusHalo.position.y = 0.028;
    root.add(statusHalo);
  }

  return {
    root,
    bodyPivot,
    headGroup,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    statusHalo,
  };
}
