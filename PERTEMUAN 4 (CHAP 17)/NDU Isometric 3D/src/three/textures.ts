import * as THREE from 'three';

export interface ProceduralTextureSet {
  groundTile: THREE.CanvasTexture;
  asphaltRoad: THREE.CanvasTexture;
  concreteApron: THREE.CanvasTexture;
  officeFacade: THREE.CanvasTexture;
  corrugatedWall: THREE.CanvasTexture;
  awningStripe: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  solarPanel: THREE.CanvasTexture;
  plazaStone: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 4
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy = 4): ProceduralTextureSet {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Isometric Architectural Grid Tile Texture (14x14 pavers with corner calibration ticks)
  const [gCanvas, gCtx] = makeCanvas(256, 256);
  gCtx.fillStyle = '#19242e';
  gCtx.fillRect(0, 0, 256, 256);
  gCtx.strokeStyle = '#283b4a';
  gCtx.lineWidth = 4;
  gCtx.strokeRect(2, 2, 252, 252);
  gCtx.strokeStyle = '#1f2e3b';
  gCtx.lineWidth = 1.5;
  gCtx.beginPath();
  gCtx.moveTo(128, 0);
  gCtx.lineTo(128, 256);
  gCtx.moveTo(0, 128);
  gCtx.lineTo(256, 128);
  gCtx.stroke();
  // Corner architectural survey markers
  gCtx.fillStyle = '#365063';
  gCtx.fillRect(8, 8, 10, 4);
  gCtx.fillRect(8, 8, 4, 10);
  gCtx.fillRect(238, 8, 10, 4);
  gCtx.fillRect(244, 8, 4, 10);
  gCtx.fillRect(8, 244, 10, 4);
  gCtx.fillRect(8, 238, 4, 10);
  for (let i = 0; i < 480; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    gCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.065)';
    gCtx.fillRect(x, y, 2, 2);
  }
  const groundTile = finalizeColorTexture(gCanvas, 14, 14, aniso);

  // 2. Weathered Asphalt Road Texture with lane shoulders, dashed divider & drain ticks
  const [rCanvas, rCtx] = makeCanvas(256, 256);
  rCtx.fillStyle = '#252f37';
  rCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 720; i++) {
    rCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.085)';
    rCtx.fillRect((i * 59) % 256, (i * 97) % 256, 2, 2);
  }
  rCtx.fillStyle = '#9db0bd';
  rCtx.fillRect(0, 14, 256, 7);
  rCtx.fillRect(0, 235, 256, 7);
  rCtx.fillStyle = '#e6b44c';
  for (let x = 12; x < 256; x += 48) {
    rCtx.fillRect(x, 123, 26, 9);
  }
  // Subtle storm drain grates on road shoulders
  rCtx.fillStyle = '#141a1f';
  rCtx.fillRect(108, 26, 36, 12);
  rCtx.fillRect(108, 218, 36, 12);
  const asphaltRoad = finalizeColorTexture(rCanvas, 1, 1, aniso);

  // 3. Concrete Industrial Apron with expansion joints & safety markings
  const [cCanvas, cCtx] = makeCanvas(256, 256);
  cCtx.fillStyle = '#606f7a';
  cCtx.fillRect(0, 0, 256, 256);
  cCtx.strokeStyle = '#47535d';
  cCtx.lineWidth = 3;
  for (let gx = 0; gx < 256; gx += 64) {
    for (let gy = 0; gy < 256; gy += 64) {
      cCtx.strokeRect(gx, gy, 64, 64);
    }
  }
  for (let i = 0; i < 360; i++) {
    cCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
    cCtx.fillRect((i * 43) % 256, (i * 89) % 256, 2, 2);
  }
  const concreteApron = finalizeColorTexture(cCanvas, 2, 2, aniso);

  // 4. Multi-pane Office Curtain Wall Glass Facade with metallic mullions & lit office bays
  const [oCanvas, oCtx] = makeCanvas(256, 256);
  oCtx.fillStyle = '#152d3c';
  oCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 4; row++) {
    // Spandrel floor slab band
    oCtx.fillStyle = '#264152';
    oCtx.fillRect(0, row * 64 + 54, 256, 10);
    for (let col = 0; col < 4; col++) {
      const lit = (row * 3 + col * 5) % 4 !== 0;
      const warm = (row + col * 2) % 5 === 0;
      const grad = oCtx.createLinearGradient(col * 64, row * 64, col * 64 + 56, row * 64 + 50);
      if (warm) {
        grad.addColorStop(0, '#ffd485');
        grad.addColorStop(1, '#4b6c7a');
      } else if (lit) {
        grad.addColorStop(0, '#59cce0');
        grad.addColorStop(1, '#1d5d75');
      } else {
        grad.addColorStop(0, '#274d61');
        grad.addColorStop(1, '#132836');
      }
      oCtx.fillStyle = grad;
      oCtx.fillRect(col * 64 + 5, row * 64 + 6, 54, 46);
      // Inner vertical mullion
      oCtx.fillStyle = 'rgba(18, 36, 48, 0.55)';
      oCtx.fillRect(col * 64 + 31, row * 64 + 6, 3, 46);
    }
  }
  const officeFacade = finalizeColorTexture(oCanvas, 1, 1, aniso);

  // 5. Corrugated Industrial Warehouse Cladding with ribs & accent stripe
  const [wCanvas, wCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#cfd8df';
  wCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 12) {
    wCtx.fillStyle = (x / 12) % 2 === 0 ? '#b7c3cd' : '#dde5eb';
    wCtx.fillRect(x, 0, 6, 256);
  }
  wCtx.fillStyle = '#2d6878';
  wCtx.fillRect(0, 192, 256, 28);
  wCtx.fillStyle = '#e6b44c';
  wCtx.fillRect(0, 220, 256, 6);
  const corrugatedWall = finalizeColorTexture(wCanvas, 2, 1, aniso);

  // 6. Retail Awning Stripes
  const [aCanvas, aCtx] = makeCanvas(256, 128);
  for (let x = 0; x < 256; x += 32) {
    aCtx.fillStyle = (x / 32) % 2 === 0 ? '#e87958' : '#f7f3eb';
    aCtx.fillRect(x, 0, 32, 128);
  }
  const awningStripe = finalizeColorTexture(aCanvas, 2, 1, aniso);

  // 7. Yellow/Black Dock Hazard Stripes
  const [hCanvas, hCtx] = makeCanvas(128, 128);
  hCtx.fillStyle = '#e6b44c';
  hCtx.fillRect(0, 0, 128, 128);
  hCtx.fillStyle = '#1b2228';
  for (let i = -128; i < 256; i += 32) {
    hCtx.beginPath();
    hCtx.moveTo(i, 0);
    hCtx.lineTo(i + 16, 0);
    hCtx.lineTo(i - 112, 128);
    hCtx.lineTo(i - 128, 128);
    hCtx.closePath();
    hCtx.fill();
  }
  const hazardStripe = finalizeColorTexture(hCanvas, 2, 1, aniso);

  // 8. Photovoltaic Solar Panel Grid
  const [pCanvas, pCtx] = makeCanvas(256, 256);
  pCtx.fillStyle = '#102742';
  pCtx.fillRect(0, 0, 256, 256);
  pCtx.strokeStyle = '#4888b0';
  pCtx.lineWidth = 3;
  for (let x = 0; x < 256; x += 32) {
    pCtx.beginPath();
    pCtx.moveTo(x, 0);
    pCtx.lineTo(x, 256);
    pCtx.stroke();
  }
  for (let y = 0; y < 256; y += 64) {
    pCtx.beginPath();
    pCtx.moveTo(0, y);
    pCtx.lineTo(256, y);
    pCtx.stroke();
  }
  pCtx.strokeStyle = 'rgba(170, 220, 245, 0.28)';
  pCtx.lineWidth = 1;
  for (let y = 16; y < 256; y += 16) {
    pCtx.beginPath();
    pCtx.moveTo(0, y);
    pCtx.lineTo(256, y);
    pCtx.stroke();
  }
  const solarPanel = finalizeColorTexture(pCanvas, 1, 1, aniso);

  // 9. Institutional Plaza Slate Pavers
  const [plCanvas, plCtx] = makeCanvas(256, 256);
  plCtx.fillStyle = '#2d3d4a';
  plCtx.fillRect(0, 0, 256, 256);
  plCtx.strokeStyle = '#3f5464';
  plCtx.lineWidth = 3;
  for (let row = 0; row < 4; row++) {
    const offset = row % 2 === 0 ? 0 : 32;
    for (let col = -1; col < 5; col++) {
      plCtx.strokeRect(col * 64 + offset, row * 64, 64, 64);
    }
  }
  const plazaStone = finalizeColorTexture(plCanvas, 1, 1, aniso);

  // 10. Soft Radial Contact Shadow Texture
  const [sCanvas, sCtx] = makeCanvas(128, 128);
  const rad = sCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
  rad.addColorStop(0, 'rgba(4, 9, 14, 0.58)');
  rad.addColorStop(0.55, 'rgba(4, 9, 14, 0.24)');
  rad.addColorStop(1, 'rgba(4, 9, 14, 0)');
  sCtx.fillStyle = rad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(sCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  return {
    groundTile,
    asphaltRoad,
    concreteApron,
    officeFacade,
    corrugatedWall,
    awningStripe,
    hazardStripe,
    solarPanel,
    plazaStone,
    contactShadow,
    dispose: () => {
      groundTile.dispose();
      asphaltRoad.dispose();
      concreteApron.dispose();
      officeFacade.dispose();
      corrugatedWall.dispose();
      awningStripe.dispose();
      hazardStripe.dispose();
      solarPanel.dispose();
      plazaStone.dispose();
      contactShadow.dispose();
    },
  };
}
