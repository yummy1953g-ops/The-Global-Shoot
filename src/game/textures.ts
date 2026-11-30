import * as THREE from 'three';

export interface ProceduralTextureSet {
  snowColorMap: THREE.CanvasTexture;
  snowBumpMap: THREE.CanvasTexture;
  iceCrackMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  barkBumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Snow surface albedo (subtle cozy snowdrift swirls & sparkles)
  const snowCanvas = document.createElement('canvas');
  snowCanvas.width = 512;
  snowCanvas.height = 512;
  const sCtx = snowCanvas.getContext('2d')!;
  sCtx.fillStyle = '#f2f7fd';
  sCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 420; i++) {
    const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * 512;
    const y = (Math.cos(i * 78.233) * 0.5 + 0.5) * 512;
    const r = 12 + (i % 24);
    const grad = sCtx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.38)' : 'rgba(205,224,245,0.28)');
    grad.addColorStop(1, 'rgba(242,247,253,0)');
    sCtx.fillStyle = grad;
    sCtx.beginPath();
    sCtx.arc(x, y, r, 0, Math.PI * 2);
    sCtx.fill();
  }

  for (let i = 0; i < 240; i++) {
    const x = ((i * 73) % 512);
    const y = ((i * 139) % 512);
    sCtx.fillStyle = 'rgba(255,255,255,0.85)';
    sCtx.fillRect(x, y, 2, 2);
  }

  const snowColorMap = new THREE.CanvasTexture(snowCanvas);
  snowColorMap.colorSpace = THREE.SRGBColorSpace;
  snowColorMap.wrapS = THREE.RepeatWrapping;
  snowColorMap.wrapT = THREE.RepeatWrapping;
  snowColorMap.repeat.set(16, 16);
  snowColorMap.anisotropy = maxAnisotropy;

  // 2. Snow micro-relief bump map (linear data map -> NoColorSpace)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = ((i * 47) % 256);
    const y = ((i * 97) % 256);
    const shade = 105 + (i % 50);
    bCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    bCtx.beginPath();
    bCtx.arc(x, y, 2 + (i % 5), 0, Math.PI * 2);
    bCtx.fill();
  }
  const snowBumpMap = new THREE.CanvasTexture(bumpCanvas);
  snowBumpMap.wrapS = THREE.RepeatWrapping;
  snowBumpMap.wrapT = THREE.RepeatWrapping;
  snowBumpMap.repeat.set(16, 16);
  snowBumpMap.anisotropy = maxAnisotropy;

  // 3. Ice crack overlay for Thin Ice Patches
  const iceCanvas = document.createElement('canvas');
  iceCanvas.width = 256;
  iceCanvas.height = 256;
  const iCtx = iceCanvas.getContext('2d')!;
  iCtx.fillStyle = '#7dd3fc';
  iCtx.fillRect(0, 0, 256, 256);
  iCtx.strokeStyle = 'rgba(240, 253, 255, 0.85)';
  iCtx.lineWidth = 2.5;
  for (let a = 0; a < 10; a++) {
    const ang = (a / 10) * Math.PI * 2;
    iCtx.beginPath();
    iCtx.moveTo(128, 128);
    const mx = 128 + Math.cos(ang + 0.15) * 62;
    const my = 128 + Math.sin(ang + 0.15) * 62;
    const ex = 128 + Math.cos(ang) * 124;
    const ey = 128 + Math.sin(ang) * 124;
    iCtx.lineTo(mx, my);
    iCtx.lineTo(ex, ey);
    iCtx.stroke();
  }
  const iceCrackMap = new THREE.CanvasTexture(iceCanvas);
  iceCrackMap.colorSpace = THREE.SRGBColorSpace;
  iceCrackMap.anisotropy = maxAnisotropy;

  // 4. Soft radial contact shadow disc
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const shCtx = shCanvas.getContext('2d')!;
  const rad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  rad.addColorStop(0, 'rgba(15, 28, 52, 0.72)');
  rad.addColorStop(0.55, 'rgba(15, 28, 52, 0.32)');
  rad.addColorStop(1, 'rgba(15, 28, 52, 0)');
  shCtx.fillStyle = rad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shCanvas);

  // 5. Pine bark / wood bump map
  const barkCanvas = document.createElement('canvas');
  barkCanvas.width = 128;
  barkCanvas.height = 128;
  const bkCtx = barkCanvas.getContext('2d')!;
  bkCtx.fillStyle = '#808080';
  bkCtx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 6) {
    bkCtx.fillStyle = x % 12 === 0 ? '#5c5c5c' : '#a8a8a8';
    bkCtx.fillRect(x, 0, 3, 128);
  }
  const barkBumpMap = new THREE.CanvasTexture(barkCanvas);
  barkBumpMap.wrapS = THREE.RepeatWrapping;
  barkBumpMap.wrapT = THREE.RepeatWrapping;

  return {
    snowColorMap,
    snowBumpMap,
    iceCrackMap,
    contactShadowMap,
    barkBumpMap,
    dispose: () => {
      snowColorMap.dispose();
      snowBumpMap.dispose();
      iceCrackMap.dispose();
      contactShadowMap.dispose();
      barkBumpMap.dispose();
    },
  };
}
