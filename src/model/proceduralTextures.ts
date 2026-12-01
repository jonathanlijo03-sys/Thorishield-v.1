import * as THREE from 'three';

export interface ProceduralTexturePack {
  readonly weldNormal: THREE.CanvasTexture;
  readonly snowNormal: THREE.CanvasTexture;
  readonly gravelColor: THREE.CanvasTexture;
  readonly gravelNormal: THREE.CanvasTexture;
  readonly concreteColor: THREE.CanvasTexture;
  readonly concreteNormal: THREE.CanvasTexture;
  readonly tyreNormal: THREE.CanvasTexture;
  readonly containerRoughness: THREE.CanvasTexture;
  readonly nameplateColor: THREE.CanvasTexture;
  readonly hazardDecalColor: THREE.CanvasTexture;
  readonly floorGridColor: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  return [c, ctx];
}

function heightFieldToNormalTexture(
  w: number,
  h: number,
  heightAt: (x: number, y: number) => number,
  strength: number,
  repeat: [number, number],
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(w, h);
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w;
      const xp = (x + 1) % w;
      const ym = (y - 1 + h) % h;
      const yp = (y + 1) % h;
      const dx = (heightAt(xp, y) - heightAt(xm, y)) * strength;
      const dy = (heightAt(x, yp) - heightAt(x, ym)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const nx = -dx / len;
      const ny = -dy / len;
      const nz = 1 / len;
      const idx = (y * w + x) * 4;
      d[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.needsUpdate = true;
  return tex;
}

function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

let cachedPack: ProceduralTexturePack | null = null;

export function getProceduralTextures(): ProceduralTexturePack {
  if (cachedPack) return cachedPack;

  // 1. Crescent-ripple weld seam normal map (256x128)
  const weldNormal = heightFieldToNormalTexture(
    256,
    128,
    (x, y) => {
      const u = x / 256;
      const v = (y / 128) * 2 - 1;
      const crown = Math.max(0, 1 - v * v);
      const crescent = Math.sin(u * Math.PI * 24 - Math.abs(v) * 4.5) * 0.35;
      return crown * (0.7 + crescent);
    },
    3.5,
    [8, 1],
  );

  // 2. Snow micro-relief normal map (512x512)
  const snowNormal = heightFieldToNormalTexture(
    512,
    512,
    (x, y) => {
      const u = x / 512;
      const v = y / 512;
      const drift =
        Math.sin(u * Math.PI * 4 + Math.cos(v * Math.PI * 2) * 0.8) * 0.5 +
        Math.sin(v * Math.PI * 10 + u * 2.1) * 0.2;
      const grain = (hash2(x, y) - 0.5) * 0.08;
      return drift + grain;
    },
    2.2,
    [6, 6],
  );

  // 3. Gravel pad diffuse + normal (512x512)
  const [gCanvas, gCtx] = makeCanvas(512, 512);
  gCtx.fillStyle = '#5A5650';
  gCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4500; i++) {
    const px = hash2(i, 1) * 512;
    const py = hash2(i, 2) * 512;
    const r = 1.2 + hash2(i, 3) * 3.2;
    const shade = Math.round(62 + hash2(i, 4) * 54);
    gCtx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 9})`;
    gCtx.beginPath();
    gCtx.arc(px, py, r, 0, Math.PI * 2);
    gCtx.fill();
  }
  const gravelColor = new THREE.CanvasTexture(gCanvas);
  gravelColor.colorSpace = THREE.SRGBColorSpace;
  gravelColor.wrapS = THREE.RepeatWrapping;
  gravelColor.wrapT = THREE.RepeatWrapping;
  gravelColor.repeat.set(8, 5);

  const gravelNormal = heightFieldToNormalTexture(
    256,
    256,
    (x, y) => hash2(Math.floor(x / 2), Math.floor(y / 2)) * 0.8 + hash2(x, y) * 0.2,
    2.8,
    [8, 5],
  );

  // 4. Concrete formwork + aggregate (512x512)
  const [cCanvas, cCtx] = makeCanvas(512, 512);
  cCtx.fillStyle = '#8E8A82';
  cCtx.fillRect(0, 0, 512, 512);
  cCtx.strokeStyle = 'rgba(55, 52, 48, 0.22)';
  cCtx.lineWidth = 2;
  for (let y = 0; y < 512; y += 64) {
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    cCtx.lineTo(512, y);
    cCtx.stroke();
  }
  for (let i = 0; i < 2400; i++) {
    const px = hash2(i, 11) * 512;
    const py = hash2(i, 12) * 512;
    const shade = Math.round(115 + hash2(i, 13) * 45);
    cCtx.fillStyle = `rgba(${shade}, ${shade - 3}, ${shade - 7}, 0.35)`;
    cCtx.fillRect(px, py, 2, 2);
  }
  const concreteColor = new THREE.CanvasTexture(cCanvas);
  concreteColor.colorSpace = THREE.SRGBColorSpace;
  concreteColor.wrapS = THREE.RepeatWrapping;
  concreteColor.wrapT = THREE.RepeatWrapping;
  concreteColor.repeat.set(3, 1);

  const concreteNormal = heightFieldToNormalTexture(
    256,
    256,
    (x, y) => {
      const seam = y % 32 < 2 ? -0.5 : 0;
      return seam + hash2(x, y) * 0.35;
    },
    1.8,
    [3, 1],
  );

  // 5. Tyre tread normal map (256x256)
  const tyreNormal = heightFieldToNormalTexture(
    256,
    256,
    (x, y) => {
      const u = x / 256;
      const v = y / 256;
      const groove = Math.abs((u * 5) % 1 - 0.5) < 0.12 ? -0.8 : 0.4;
      const lug = Math.sin(v * Math.PI * 36 + Math.sign(u - 0.5) * 1.4) * 0.4;
      return groove + lug;
    },
    3.0,
    [1, 1],
  );

  // 6. Container wear roughness map (1024x512)
  const [rCanvas, rCtx] = makeCanvas(1024, 512);
  rCtx.fillStyle = '#8c8c8c'; // ~0.55 base roughness
  rCtx.fillRect(0, 0, 1024, 512);
  for (let x = 0; x < 1024; x += 18) {
    rCtx.fillStyle = 'rgba(210, 210, 210, 0.14)';
    rCtx.fillRect(x, 0, 3, 512);
    if (hash2(x, 7) > 0.55) {
      rCtx.fillStyle = 'rgba(70, 70, 70, 0.25)';
      rCtx.fillRect(x + 2, 0, 2, 120 + hash2(x, 9) * 180);
    }
  }
  rCtx.fillStyle = 'rgba(225, 225, 225, 0.28)';
  rCtx.fillRect(0, 445, 1024, 67); // dirtier bottom rail
  const containerRoughness = new THREE.CanvasTexture(rCanvas);
  containerRoughness.wrapS = THREE.RepeatWrapping;
  containerRoughness.wrapT = THREE.ClampToEdgeWrapping;

  // 7. Hero Nameplate texture (2048x512)
  const [nCanvas, nCtx] = makeCanvas(2048, 512);
  nCtx.fillStyle = '#14181E';
  nCtx.fillRect(0, 0, 2048, 512);
  nCtx.strokeStyle = '#ECE9E2';
  nCtx.lineWidth = 6;
  nCtx.strokeRect(18, 18, 2012, 476);
  nCtx.fillStyle = '#ECE9E2';
  nCtx.font = '800 132px sans-serif';
  nCtx.fillText('THORISHIELD', 72, 185);
  nCtx.fillStyle = '#8E98A4';
  nCtx.font = '600 48px monospace';
  nCtx.fillText('ISO 668 40FT  |  10 MW(E) CONCEPT  |  1 ATM  |  TS-100', 72, 285);
  nCtx.fillStyle = '#FF8A1F';
  nCtx.fillRect(72, 340, 560, 16);
  nCtx.fillStyle = '#ECE9E2';
  nCtx.font = '600 40px monospace';
  nCtx.fillText('CONCEPT DESIGN VALUES — NOT FOR CONSTRUCTION', 72, 430);
  const nameplateColor = new THREE.CanvasTexture(nCanvas);
  nameplateColor.colorSpace = THREE.SRGBColorSpace;

  // 8. Hazard / ISO door markings (512x512)
  const [hCanvas, hCtx] = makeCanvas(512, 512);
  hCtx.fillStyle = '#181C22';
  hCtx.fillRect(0, 0, 512, 512);
  hCtx.strokeStyle = '#ECE9E2';
  hCtx.lineWidth = 5;
  hCtx.strokeRect(16, 16, 480, 480);
  hCtx.fillStyle = '#FF8A1F';
  hCtx.fillRect(36, 36, 440, 88);
  hCtx.fillStyle = '#0B0C0E';
  hCtx.font = '800 46px monospace';
  hCtx.fillText('THERMAL CORE', 64, 96);
  hCtx.fillStyle = '#ECE9E2';
  hCtx.font = '600 32px monospace';
  hCtx.fillText('TS-100  40FT ISO', 48, 210);
  hCtx.fillText('MAX GROSS 30,480 KG', 48, 270);
  hCtx.fillText('TARE      4,200 KG', 48, 325);
  hCtx.fillText('NO EXTERNAL POWER', 48, 395);
  hCtx.fillText('PASSIVE DRAIN PIT', 48, 445);
  const hazardDecalColor = new THREE.CanvasTexture(hCanvas);
  hazardDecalColor.colorSpace = THREE.SRGBColorSpace;

  // 9. Faint 1 m studio floor grid (512x512)
  const [fCanvas, fCtx] = makeCanvas(512, 512);
  fCtx.fillStyle = '#0B0D10';
  fCtx.fillRect(0, 0, 512, 512);
  fCtx.strokeStyle = 'rgba(236, 233, 226, 0.08)';
  fCtx.lineWidth = 2;
  fCtx.strokeRect(0, 0, 512, 512);
  const floorGridColor = new THREE.CanvasTexture(fCanvas);
  floorGridColor.colorSpace = THREE.SRGBColorSpace;
  floorGridColor.wrapS = THREE.RepeatWrapping;
  floorGridColor.wrapT = THREE.RepeatWrapping;
  floorGridColor.repeat.set(48, 48);

  cachedPack = {
    weldNormal,
    snowNormal,
    gravelColor,
    gravelNormal,
    concreteColor,
    concreteNormal,
    tyreNormal,
    containerRoughness,
    nameplateColor,
    hazardDecalColor,
    floorGridColor,
    dispose: () => {
      weldNormal.dispose();
      snowNormal.dispose();
      gravelColor.dispose();
      gravelNormal.dispose();
      concreteColor.dispose();
      concreteNormal.dispose();
      tyreNormal.dispose();
      containerRoughness.dispose();
      nameplateColor.dispose();
      hazardDecalColor.dispose();
      floorGridColor.dispose();
      cachedPack = null;
    },
  };
  return cachedPack;
}

export function disposeProceduralTextures(): void {
  if (cachedPack) {
    cachedPack.dispose();
    cachedPack = null;
  }
}
