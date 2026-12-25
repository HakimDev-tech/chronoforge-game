import * as THREE from 'three';

/** Tapis de découpe vert d'atelier avec grille millimétrée */
export function createCuttingMatTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b3b2f';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.03)';
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = 'rgba(182, 224, 200, 0.14)';
  ctx.lineWidth = 1;
  const minor = size / 32;
  for (let i = 0; i <= 32; i++) {
    const p = i * minor;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(218, 239, 226, 0.28)';
  ctx.lineWidth = 2;
  const major = size / 8;
  for (let i = 0; i <= 8; i++) {
    const p = i * major;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(240, 207, 123, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.24, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Texture laiton brossé procédurale */
export function createBrushedBrassTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c8a24a';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const alpha = 0.03 + Math.random() * 0.07;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255, 240, 190, ${alpha})` : `rgba(80, 56, 15, ${alpha})`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Texture bois de noyer pour la bordure d'établi */
export function createWalnutTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2c1e16';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const wave = Math.sin(y * 0.05) * 14;
    ctx.strokeStyle = Math.random() > 0.45 ? 'rgba(68, 46, 32, 0.35)' : 'rgba(18, 11, 7, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.33, y + wave, size * 0.66, y - wave, size, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Cadran 1 : Boussole géométrique */
export function createCompassDialTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(c, c, 20, c, c, c);
  grad.addColorStop(0, '#f5ecd9');
  grad.addColorStop(0.85, '#e3d2ae');
  grad.addColorStop(1, '#c3ac7f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#2d2318';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c, c, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, 205, 0, Math.PI * 2);
  ctx.stroke();

  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 30 === 0;
    const isMid = deg % 15 === 0;
    const rOuter = 228;
    const rInner = isMajor ? 196 : isMid ? 208 : 217;
    ctx.strokeStyle = isMajor ? '#22180e' : '#564331';
    ctx.lineWidth = isMajor ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(rad) * rInner, c + Math.sin(rad) * rInner);
    ctx.lineTo(c + Math.cos(rad) * rOuter, c + Math.sin(rad) * rOuter);
    ctx.stroke();
  }

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? 155 : 105;
    ctx.fillStyle = i === 6 ? '#9e2a2b' : i % 2 === 0 ? '#2b2218' : '#7a5d29';
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * len, c + Math.sin(a) * len);
    ctx.lineTo(c + Math.cos(a + 0.16) * 26, c + Math.sin(a + 0.16) * 26);
    ctx.lineTo(c, c);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#c9a24b';
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * len, c + Math.sin(a) * len);
    ctx.lineTo(c + Math.cos(a - 0.16) * 26, c + Math.sin(a - 0.16) * 26);
    ctx.lineTo(c, c);
    ctx.closePath();
    ctx.fill();
  }

  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#9e2a2b';
  ctx.fillText('N', c, c - 170);
  ctx.fillStyle = '#1f1710';
  ctx.fillText('S', c, c + 172);
  ctx.fillText('E', c + 172, c + 2);
  ctx.fillText('W', c - 172, c + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Cadran 2 : Montre de poche mécanique squelette */
export function createPocketWatchDialTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(c, c, 30, c, c, c);
  grad.addColorStop(0, '#2a2219');
  grad.addColorStop(0.65, '#3a2d20');
  grad.addColorStop(1, '#1a140e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#efe2c7';
  ctx.lineWidth = 54;
  ctx.beginPath();
  ctx.arc(c, c, 200, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#c9a24b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c, c, 228, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c, c, 172, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#241a10';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let h = 1; h <= 12; h++) {
    const a = ((h * 30 - 90) * Math.PI) / 180;
    ctx.fillText(String(h), c + Math.cos(a) * 200, c + Math.sin(a) * 200);
  }

  for (let m = 0; m < 60; m++) {
    const a = (m * 6 * Math.PI) / 180;
    const isH = m % 5 === 0;
    ctx.strokeStyle = '#2a1f15';
    ctx.lineWidth = isH ? 3 : 1.2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * (isH ? 216 : 220), c + Math.sin(a) * (isH ? 216 : 220));
    ctx.lineTo(c + Math.cos(a) * 226, c + Math.sin(a) * 226);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(212, 175, 85, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, 128, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c, c, 82, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Cadran 3 : Chronographe industriel haute précision */
export function createChronographDialTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#18242b';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#92b0c2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(c, c, 230, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 60; i++) {
    const a = (i * 6 * Math.PI) / 180;
    const isMaj = i % 5 === 0;
    ctx.strokeStyle = isMaj ? '#f0cf7b' : '#7391a3';
    ctx.lineWidth = isMaj ? 3.5 : 1.5;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * (isMaj ? 196 : 210), c + Math.sin(a) * (isMaj ? 196 : 210));
    ctx.lineTo(c + Math.cos(a) * 226, c + Math.sin(a) * 226);
    ctx.stroke();
  }

  const subs = [
    { x: c - 78, y: c - 72 },
    { x: c + 78, y: c - 72 },
  ];
  subs.forEach((s) => {
    ctx.fillStyle = '#0e161b';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a24b';
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let k = 0; k < 12; k++) {
      const a = (k * 30 * Math.PI) / 180;
      ctx.strokeStyle = '#b9cbd6';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(s.x + Math.cos(a) * 34, s.y + Math.sin(a) * 34);
      ctx.lineTo(s.x + Math.cos(a) * 42, s.y + Math.sin(a) * 42);
      ctx.stroke();
    }
  });

  ctx.strokeStyle = '#38b87c';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(c, c + 108, 68, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Masque d'oxydation/rouille dynamique effaçable au brossage */
export interface RustLayer {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  seedRandomRust: (seed: number) => void;
  scrubAtUV: (u: number, v: number, radiusPx?: number) => boolean;
  getCleanRatio: () => number;
  setCleanRatio: (ratio: number) => void;
}

export function createRustLayer(): RustLayer {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  let initialOpaquePixels = 1;
  let baseImageData: ImageData | null = null;
  let baseImageData: ImageData | null = null;

  const countOpaque = (): number => {
    const data = ctx.getImageData(0, 0, size, size).data;
    let count = 0;
    for (let i = 3; i < data.length; i += 16) {
      if (data[i] > 40) count++;
    }
    return count;
  };

  const seedRandomRust = (seed: number): void => {
    ctx.clearRect(0, 0, size, size);
    const rng = (n: number) => {
      const x = Math.sin(seed * 91.7 + n * 12.9898) * 43758.5453;
      return x - Math.floor(x);
    };

    const patches = 18;
    for (let i = 0; i < patches; i++) {
      const angle = rng(i * 3) * Math.PI * 2;
      const dist = 16 + rng(i * 3 + 1) * 76;
      const x = size / 2 + Math.cos(angle) * dist;
      const y = size / 2 + Math.sin(angle) * dist;
      const r = 18 + rng(i * 3 + 2) * 26;

      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, i % 3 === 0 ? 'rgba(92, 124, 107, 0.96)' : 'rgba(116, 66, 36, 0.94)');
      grad.addColorStop(1, 'rgba(92, 124, 107, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    baseImageData = ctx.getImageData(0, 0, size, size);
    baseImageData = ctx.getImageData(0, 0, size, size);
    initialOpaquePixels = Math.max(1, countOpaque());
    texture.needsUpdate = true;
  };

  const scrubAtUV = (u: number, v: number, radiusPx = 30): boolean => {
    const x = u * size;
    const y = (1 - v) * size;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const grad = ctx.createRadialGradient(x, y, radiusPx * 0.2, x, y, radiusPx);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radiusPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    texture.needsUpdate = true;
    return true;
  };

  const setCleanRatio = (ratio: number): void => {
    if (!baseImageData) seedRandomRust(1);
    const base = baseImageData!;
    const candidates: { x: number; y: number; score: number }[] = [];
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 4) {
        if (base.data[(y * size + x) * 4 + 3] <= 40) continue;
        const raw = Math.sin((x + 1) * 12.9898 + (y + 1) * 78.233) * 43758.5453;
        candidates.push({ x, y, score: raw - Math.floor(raw) });
      }
    }
    candidates.sort((a, b) => a.score - b.score);
    const removeCount = Math.round(candidates.length * Math.min(1, Math.max(0, ratio)));
    const restored = new ImageData(new Uint8ClampedArray(base.data), size, size);
    for (let index = 0; index < removeCount; index += 1) {
      const { x, y } = candidates[index];
      for (let dy = 0; dy < 4 && y + dy < size; dy += 1) {
        for (let dx = 0; dx < 4 && x + dx < size; dx += 1) {
          restored.data[((y + dy) * size + x + dx) * 4 + 3] = 0;
        }
      }
    }
    ctx.putImageData(restored, 0, 0);
    texture.needsUpdate = true;
  };

  const setCleanRatio = (ratio: number): void => {
    if (!baseImageData) return;
    const base = baseImageData;
    const candidates: { x: number; y: number; score: number }[] = [];
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 4) {
        if (base.data[(y * size + x) * 4 + 3] <= 40) continue;
        const raw = Math.sin((x + 1) * 12.9898 + (y + 1) * 78.233) * 43758.5453;
        candidates.push({ x, y, score: raw - Math.floor(raw) });
      }
    }
    candidates.sort((a, b) => a.score - b.score);
    const removeCount = Math.round(candidates.length * Math.min(1, Math.max(0, ratio)));
    const restored = new ImageData(new Uint8ClampedArray(base.data), size, size);
    for (let index = 0; index < removeCount; index += 1) {
      const { x, y } = candidates[index];
      for (let dy = 0; dy < 4 && y + dy < size; dy += 1) {
        for (let dx = 0; dx < 4 && x + dx < size; dx += 1) {
          restored.data[((y + dy) * size + x + dx) * 4 + 3] = 0;
        }
      }
    }
    ctx.putImageData(restored, 0, 0);
    texture.needsUpdate = true;
  };

  const getCleanRatio = (): number => {
    const remaining = countOpaque();
    const cleaned = 1 - remaining / initialOpaquePixels;
    return Math.min(1, Math.max(0, cleaned));
  };

  return { canvas, ctx, texture, seedRandomRust, scrubAtUV, getCleanRatio, setCleanRatio };
}
