import * as THREE from 'three';

export type HdSurfacePattern =
  | 'skin'
  | 'scales'
  | 'stripes'
  | 'spots'
  | 'fur'
  | 'wool'
  | 'feathers'
  | 'bark'
  | 'leaves'
  | 'grass'
  | 'sand'
  | 'concrete'
  | 'asphalt'
  | 'brick';

const albedoCache = new Map<string, THREE.CanvasTexture>();
const bumpCache = new Map<string, THREE.CanvasTexture>();
let cachedContactShadow: THREE.CanvasTexture | null = null;
let cachedWaterNormal: THREE.CanvasTexture | null = null;
let cachedFireSprite: THREE.CanvasTexture | null = null;
let cachedSmokeSprite: THREE.CanvasTexture | null = null;

function hash2d(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function parseHex(hex: string): [number, number, number] {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * High-Definition procedural PBR Albedo texture generator (smooth, organic & realistic).
 */
export function getHdSurfaceTexture(
  primaryHex: string,
  pattern: HdSurfacePattern = 'skin',
  accentHex?: string,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const key = `${primaryHex}|${pattern}|${accentHex ?? ''}|${repeatX}|${repeatY}`;
  const cached = albedoCache.get(key);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const [r0, g0, b0] = parseHex(primaryHex);
  const [ra, ga, ba] = accentHex
    ? parseHex(accentHex)
    : [clamp255(r0 * 0.72), clamp255(g0 * 0.72), clamp255(b0 * 0.72)];

  ctx.fillStyle = `rgb(${r0},${g0},${b0})`;
  ctx.fillRect(0, 0, size, size);

  if (pattern === 'scales') {
    // Organic overlapping dinosaur/reptile scales with subtle specular shading
    const rowH = 18;
    const colW = 20;
    for (let row = -1; row < size / rowH + 2; row++) {
      for (let col = -1; col < size / colW + 2; col++) {
        const cx = col * colW + (row % 2 === 0 ? 0 : colW * 0.5);
        const cy = row * rowH;
        const n = (hash2d(col + 20, row + 20, 7) - 0.5) * 28;
        const grad = ctx.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, colW * 0.68);
        grad.addColorStop(0, `rgb(${clamp255(r0 + n + 18)},${clamp255(g0 + n + 18)},${clamp255(b0 + n + 16)})`);
        grad.addColorStop(0.72, `rgb(${clamp255(r0 + n - 6)},${clamp255(g0 + n - 6)},${clamp255(b0 + n - 6)})`);
        grad.addColorStop(1, `rgb(${clamp255(ra * 0.75)},${clamp255(ga * 0.75)},${clamp255(ba * 0.75)})`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, colW * 0.54, rowH * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === 'fur' || pattern === 'wool') {
    // Fine directional mammalian fur / plush wool fibers
    const strands = pattern === 'wool' ? 900 : 1400;
    for (let i = 0; i < strands; i++) {
      const x = hash2d(i, 1, 13) * size;
      const y = hash2d(i, 2, 13) * size;
      const n = (hash2d(i, 3, 13) - 0.5) * 38;
      ctx.strokeStyle = `rgba(${clamp255(r0 + n)},${clamp255(g0 + n)},${clamp255(b0 + n)},0.58)`;
      ctx.lineWidth = pattern === 'wool' ? 3.2 : 1.5;
      ctx.beginPath();
      if (pattern === 'wool') {
        ctx.arc(x, y, 5 + hash2d(i, 4, 13) * 5, 0, Math.PI * 1.4);
      } else {
        ctx.moveTo(x, y);
        ctx.lineTo(x + (hash2d(i, 4, 13) - 0.5) * 5, y + 10 + hash2d(i, 5, 13) * 8);
      }
      ctx.stroke();
    }
  } else if (pattern === 'stripes') {
    // Organic tapered tiger/zebra/raptor stripes over subtle fur grain
    for (let i = 0; i < 650; i++) {
      const x = hash2d(i, 1, 21) * size;
      const y = hash2d(i, 2, 21) * size;
      const n = (hash2d(i, 3, 21) - 0.5) * 24;
      ctx.fillStyle = `rgba(${clamp255(r0 + n)},${clamp255(g0 + n)},${clamp255(b0 + n)},0.4)`;
      ctx.fillRect(x, y, 2, 9);
    }
    ctx.fillStyle = `rgba(${ra},${ga},${ba},0.88)`;
    for (let s = 0; s < 8; s++) {
      const yBase = s * 32 + 6;
      ctx.beginPath();
      ctx.moveTo(0, yBase);
      for (let x = 0; x <= size; x += 24) {
        const wave = Math.sin(x * 0.045 + s * 1.3) * 8;
        ctx.lineTo(x, yBase + wave);
      }
      for (let x = size; x >= 0; x -= 24) {
        const wave = Math.sin(x * 0.045 + s * 1.3) * 8 + 10 + Math.cos(x * 0.03) * 4;
        ctx.lineTo(x, yBase + wave);
      }
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === 'spots') {
    // Realistic leopard/giraffe/cow/dino organic patches
    for (let i = 0; i < 550; i++) {
      const x = hash2d(i, 1, 31) * size;
      const y = hash2d(i, 2, 31) * size;
      const n = (hash2d(i, 3, 31) - 0.5) * 22;
      ctx.fillStyle = `rgba(${clamp255(r0 + n)},${clamp255(g0 + n)},${clamp255(b0 + n)},0.35)`;
      ctx.fillRect(x, y, 3, 3);
    }
    for (let i = 0; i < 42; i++) {
      const cx = hash2d(i, 7, 31) * size;
      const cy = hash2d(i, 9, 31) * size;
      const rx = 8 + hash2d(i, 11, 31) * 14;
      const ry = 7 + hash2d(i, 13, 31) * 12;
      ctx.fillStyle = `rgba(${ra},${ga},${ba},0.86)`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, hash2d(i, 15, 31) * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'feathers') {
    // Layered realistic avian plumage
    for (let row = 0; row < 16; row++) {
      for (let col = 0; col < 12; col++) {
        const x = col * 22 + (row % 2) * 11;
        const y = row * 16;
        const n = (hash2d(col, row, 41) - 0.5) * 26;
        ctx.fillStyle = `rgb(${clamp255(r0 + n)},${clamp255(g0 + n)},${clamp255(b0 + n)})`;
        ctx.beginPath();
        ctx.ellipse(x, y, 12, 16, 0, 0, Math.PI);
        ctx.fill();
        ctx.strokeStyle = `rgba(${ra},${ga},${ba},0.35)`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
  } else if (pattern === 'bark') {
    for (let i = 0; i < 480; i++) {
      const x = hash2d(i, 1, 51) * size;
      const y = hash2d(i, 2, 51) * size;
      const w = 2 + hash2d(i, 3, 51) * 6;
      const h = 18 + hash2d(i, 4, 51) * 40;
      const dark = hash2d(i, 5, 51) > 0.5;
      ctx.fillStyle = dark
        ? `rgba(${clamp255(r0 * 0.65)},${clamp255(g0 * 0.65)},${clamp255(b0 * 0.65)},0.65)`
        : `rgba(${clamp255(r0 * 1.15)},${clamp255(g0 * 1.15)},${clamp255(b0 * 1.15)},0.45)`;
      ctx.fillRect(x, y, w, h);
    }
  } else if (pattern === 'leaves' || pattern === 'grass') {
    const count = pattern === 'leaves' ? 950 : 1400;
    for (let i = 0; i < count; i++) {
      const x = hash2d(i, 1, 61) * size;
      const y = hash2d(i, 2, 61) * size;
      const n = (hash2d(i, 3, 61) - 0.5) * 44;
      ctx.fillStyle = `rgba(${clamp255(r0 + n * 0.8)},${clamp255(g0 + n)},${clamp255(b0 + n * 0.6)},0.75)`;
      if (pattern === 'leaves') {
        ctx.beginPath();
        ctx.ellipse(x, y, 5, 3, hash2d(i, 4, 61) * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(x, y, 2, 8);
      }
    }
  } else if (pattern === 'concrete') {
    // Realistic urban sidewalk concrete paving slabs with clean expansion joints & fine speckle
    for (let i = 0; i < 1800; i++) {
      const x = hash2d(i, 1, 71) * size;
      const y = hash2d(i, 2, 71) * size;
      const n = (hash2d(i, 3, 71) - 0.5) * 26;
      ctx.fillStyle = `rgba(${clamp255(r0 + n)},${clamp255(g0 + n)},${clamp255(b0 + n)},0.45)`;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.strokeStyle = 'rgba(15,23,42,0.28)';
    ctx.lineWidth = 3;
    for (let p = 0; p < size; p += 64) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.5;
    for (let p = 3; p < size; p += 64) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();
    }
  } else if (pattern === 'brick') {
    const bh = 16;
    const bw = 36;
    ctx.fillStyle = 'rgba(20,25,35,0.26)';
    ctx.fillRect(0, 0, size, size);
    for (let row = 0; row < size / bh; row++) {
      const off = (row % 2) * (bw / 2);
      for (let col = -1; col < size / bw + 1; col++) {
        const n = (hash2d(col + 5, row + 5, 81) - 0.5) * 22;
        ctx.fillStyle = `rgb(${clamp255(r0 + n)},${clamp255(g0 + n)},${clamp255(b0 + n)})`;
        ctx.fillRect(col * bw + off + 1.5, row * bh + 1.5, bw - 3, bh - 3);
      }
    }
  } else {
    // Realistic organic skin / leather / sand micro-grain
    for (let i = 0; i < 1600; i++) {
      const x = hash2d(i, 1, 91) * size;
      const y = hash2d(i, 2, 91) * size;
      const n = (hash2d(i, 3, 91) - 0.5) * 24;
      ctx.fillStyle = `rgba(${clamp255(r0 + n)},${clamp255(g0 + n)},${clamp255(b0 + n)},0.38)`;
      ctx.fillRect(x, y, 3, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.repeat.set(repeatX, repeatY);
  albedoCache.set(key, tex);
  return tex;
}

export function getHdBumpTexture(pattern: HdSurfacePattern): THREE.CanvasTexture {
  const cached = bumpCache.get(pattern);
  if (cached) return cached;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  if (pattern === 'scales') {
    for (let row = 0; row < 12; row++) {
      for (let col = 0; col < 10; col++) {
        const cx = col * 14 + (row % 2) * 7;
        const cy = row * 12;
        const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 7);
        g.addColorStop(0, '#e5e5e5');
        g.addColorStop(1, '#303030');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    for (let i = 0; i < 900; i++) {
      const x = hash2d(i, 1, 105) * size;
      const y = hash2d(i, 2, 105) * size;
      const v = Math.round(90 + hash2d(i, 3, 105) * 80);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, pattern === 'fur' ? 1.5 : 3, pattern === 'fur' ? 7 : 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  bumpCache.set(pattern, tex);
  return tex;
}

export function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedContactShadow) return cachedContactShadow;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.32)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  cachedContactShadow = new THREE.CanvasTexture(canvas);
  return cachedContactShadow;
}

export function createHdWaterNormalTexture(): THREE.CanvasTexture {
  if (cachedWaterNormal) return cachedWaterNormal;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const nx = Math.cos(u * 4 + v * 2) * 0.3 + Math.sin(u * 9 - v * 5) * 0.2;
      const ny = Math.sin(v * 5 + u * 2) * 0.3 + Math.cos(v * 8 + u * 6) * 0.2;
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      img.data[idx + 2] = 255;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(32, 32);
  cachedWaterNormal = tex;
  return tex;
}

export function getSoftFlameTexture(): THREE.CanvasTexture {
  if (cachedFireSprite) return cachedFireSprite;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 72, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(255,255,220,1)');
  grad.addColorStop(0.28, 'rgba(255,210,50,0.95)');
  grad.addColorStop(0.62, 'rgba(249,85,15,0.72)');
  grad.addColorStop(1, 'rgba(180,20,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedFireSprite = tex;
  return tex;
}

export function getSoftSmokeTexture(): THREE.CanvasTexture {
  if (cachedSmokeSprite) return cachedSmokeSprite;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
  grad.addColorStop(0, 'rgba(35,38,45,0.72)');
  grad.addColorStop(0.55, 'rgba(55,60,70,0.36)');
  grad.addColorStop(1, 'rgba(55,60,70,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  cachedSmokeSprite = new THREE.CanvasTexture(canvas);
  return cachedSmokeSprite;
}
