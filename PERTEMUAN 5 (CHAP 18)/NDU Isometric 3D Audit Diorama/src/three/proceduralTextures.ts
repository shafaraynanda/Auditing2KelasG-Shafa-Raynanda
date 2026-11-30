import * as THREE from 'three';

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor = true,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createPlinthDeckTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e8edf2';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle architectural grid
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.08)';
  ctx.lineWidth = 1;
  const step = 32;
  for (let i = 0; i <= 1024; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  // Major cross corridors
  ctx.fillStyle = 'rgba(203, 213, 225, 0.45)';
  ctx.fillRect(464, 0, 96, 1024);
  ctx.fillRect(0, 464, 1024, 96);

  // Subtle dashed corridor lines
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.25)';
  ctx.setLineDash([12, 10]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(512, 24);
  ctx.lineTo(512, 1000);
  ctx.moveTo(24, 512);
  ctx.lineTo(1000, 512);
  ctx.stroke();
  ctx.setLineDash([]);

  // Corner architectural frame
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 988, 988);

  return finalizeTexture(canvas, anisotropy, true);
}

export function createWarehouseFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 512, 512);

  // Concrete aggregate speckle
  for (let i = 0; i < 2400; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(51,65,85,0.06)' : 'rgba(255,255,255,0.09)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Concrete slab joints
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 128; i < 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Safety yellow perimeter bay border
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, 476, 476);

  return finalizeTexture(canvas, anisotropy, true);
}

export function createOfficeFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d6c7b2';
  ctx.fillRect(0, 0, 512, 512);

  // Parquet planks
  const plankH = 32;
  const plankW = 128;
  for (let row = 0; row < 512 / plankH; row++) {
    const offset = (row % 2) * 64;
    for (let col = -1; col < 512 / plankW + 1; col++) {
      const shade = ((row * 7 + col * 13) % 5) - 2;
      ctx.fillStyle = `rgb(${212 + shade * 4}, ${196 + shade * 3}, ${173 + shade * 3})`;
      ctx.fillRect(col * plankW + offset, row * plankH, plankW - 2, plankH - 2);
    }
  }

  return finalizeTexture(canvas, anisotropy, true);
}

export function createScreenTexture(
  anisotropy: number,
  header: string,
  rows: string[],
  accentHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 320);

  // Top bar
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 512, 46);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(header, 18, 30);

  // Data rows
  ctx.font = '16px monospace';
  rows.forEach((row, idx) => {
    const y = 84 + idx * 42;
    ctx.fillStyle = idx % 2 === 0 ? '#1e293b' : '#162032';
    ctx.fillRect(16, y - 24, 480, 32);
    ctx.fillStyle = idx === rows.length - 1 ? '#fca5a5' : '#e2e8f0';
    ctx.fillText(row, 26, y - 2);
  });

  // Mini bar graph at bottom
  for (let i = 0; i < 8; i++) {
    const bh = 18 + ((i * 29) % 36);
    ctx.fillStyle = i === 6 ? accentHex : '#38bdf8';
    ctx.fillRect(24 + i * 58, 298 - bh, 38, bh);
  }

  return finalizeTexture(canvas, anisotropy, true);
}

export function createTruckLiveryTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);

  // Navy & Amber logistics stripe
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(0, 178, 512, 78);

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 166, 512, 12);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('PT NDU LOGISTIK', 34, 82);

  ctx.fillStyle = '#475569';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('REF: BL-7995 · CV MITRA BARU', 34, 124);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('PENGIRIMAN 31 DES 2023 · Rp115 JT', 34, 224);

  return finalizeTexture(canvas, anisotropy, true);
}

export function createPlaqueTexture(
  anisotropy: number,
  code: string,
  title: string,
  bgHex = '#0f172a',
  accentHex = '#38bdf8',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 14, 160);

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 156);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 24px monospace';
  ctx.fillText(code, 34, 56);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(title, 34, 112);

  return finalizeTexture(canvas, anisotropy, true);
}

export function createRoadTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt grain
  for (let i = 0; i < 3000; i++) {
    const x = (i * 97) % 512;
    const y = (i * 53) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Dashed lane divider
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 6;
  ctx.setLineDash([28, 22]);
  ctx.beginPath();
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.stroke();
  ctx.setLineDash([]);

  return finalizeTexture(canvas, anisotropy, true, 4, 1);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 126);
  grad.addColorStop(0, 'rgba(10, 15, 24, 0.55)');
  grad.addColorStop(0.55, 'rgba(10, 15, 24, 0.24)');
  grad.addColorStop(1, 'rgba(10, 15, 24, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
