import * as THREE from 'three';

// Procedural Mini Block Craft pixel-art PBR texture & bump generator (zero external files)

const textureCache = new Map<string, THREE.CanvasTexture>();
const bumpCache = new Map<string, THREE.CanvasTexture>();

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export type BlockPattern =
  | 'noise'
  | 'scales'
  | 'stripes'
  | 'spots'
  | 'wool'
  | 'feathers'
  | 'bark'
  | 'leaves'
  | 'grass_top'
  | 'sand'
  | 'brick'
  | 'stone_tile';

export function getVoxelBlockTexture(
  baseHex: string,
  pattern: BlockPattern = 'noise',
  accentHex?: string,
  grid = 16
): THREE.CanvasTexture {
  const key = `${baseHex}_${pattern}_${accentHex ?? ''}_${grid}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = grid;
  canvas.height = grid;
  const ctx = canvas.getContext('2d')!;
  const [br, bg, bb] = hexToRgb(baseHex);
  const [ar, ag, ab] = accentHex ? hexToRgb(accentHex) : [br * 0.72, bg * 0.72, bb * 0.72];

  let seed = 1337;
  for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) % 999983;
  const rand = seededRand(seed);

  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      let r = br;
      let g = bg;
      let b = bb;
      const n = (rand() - 0.5) * 24;

      if (pattern === 'scales') {
        const checker = (x + y) % 2 === 0;
        const rim = x % 4 === 0 || y % 4 === 0;
        const delta = rim ? -22 : checker ? 10 : -6;
        r += delta + n * 0.5;
        g += delta + n * 0.5;
        b += delta + n * 0.5;
      } else if (pattern === 'stripes') {
        const isStripe = (y % 4 === 1 || (y % 4 === 2 && (x + y) % 3 === 0));
        if (isStripe) {
          r = ar + n * 0.4;
          g = ag + n * 0.4;
          b = ab + n * 0.4;
        } else {
          r += n * 0.6;
          g += n * 0.6;
          b += n * 0.6;
        }
      } else if (pattern === 'spots') {
        const sx = x % 6;
        const sy = y % 6;
        const isSpot = sx >= 1 && sx <= 3 && sy >= 1 && sy <= 3 && (x + y) % 5 !== 0;
        if (isSpot && ((Math.floor(x / 6) + Math.floor(y / 6)) % 2 === 0)) {
          r = ar + n * 0.4;
          g = ag + n * 0.4;
          b = ab + n * 0.4;
        } else {
          r += n * 0.6;
          g += n * 0.6;
          b += n * 0.6;
        }
      } else if (pattern === 'wool') {
        const puff = ((x ^ y) % 3 === 0 ? 12 : -8) + n * 0.5;
        r += puff;
        g += puff;
        b += puff;
      } else if (pattern === 'feathers') {
        const v = (x + (y % 2)) % 3 === 0 ? 14 : -10;
        r += v + n * 0.4;
        g += v + n * 0.4;
        b += v + n * 0.4;
      } else if (pattern === 'bark') {
        const groove = x % 3 === 0 ? -24 : x % 3 === 1 ? 8 : -5;
        r += groove + n * 0.6;
        g += groove + n * 0.6;
        b += groove + n * 0.6;
      } else if (pattern === 'leaves') {
        const shade = rand() > 0.68 ? 22 : rand() < 0.25 ? -28 : 0;
        r += shade + n * 0.5;
        g += shade + n * 0.5;
        b += shade + n * 0.5;
      } else if (pattern === 'grass_top') {
        const blade = rand() > 0.72 ? 18 : rand() < 0.22 ? -22 : 0;
        r += blade * 0.6 + n * 0.4;
        g += blade + n * 0.6;
        b += blade * 0.5 + n * 0.4;
      } else if (pattern === 'sand') {
        const grain = (rand() - 0.5) * 20;
        r += grain;
        g += grain * 0.9;
        b += grain * 0.65;
      } else if (pattern === 'brick') {
        const mortar = y % 4 === 0 || (x + (Math.floor(y / 4) % 2) * 4) % 8 === 0;
        if (mortar) {
          r = ar;
          g = ag;
          b = ab;
        } else {
          r += n * 0.6;
          g += n * 0.6;
          b += n * 0.6;
        }
      } else if (pattern === 'stone_tile') {
        const edge = x === 0 || y === 0 || x === grid - 1 || y === grid - 1 || x === grid / 2 || y === grid / 2;
        const delta = edge ? -26 : n * 0.55;
        r += delta;
        g += delta;
        b += delta;
      } else {
        r += n;
        g += n;
        b += n;
      }

      // Subtle Mini Block Craft pixel edge highlight for crisp cube definition!
      if (x === 0 || y === 0) {
        r += 9;
        g += 9;
        b += 9;
      } else if (x === grid - 1 || y === grid - 1) {
        r -= 12;
        g -= 12;
        b -= 12;
      }

      ctx.fillStyle = `rgb(${clampByte(r)},${clampByte(g)},${clampByte(b)})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  textureCache.set(key, tex);
  return tex;
}

export function getVoxelBumpTexture(grid = 16): THREE.CanvasTexture {
  const key = `bump_${grid}`;
  const cached = bumpCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = grid;
  canvas.height = grid;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(4242);

  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      const border = x === 0 || y === 0 || x === grid - 1 || y === grid - 1;
      const v = border ? 80 : 145 + Math.floor(rand() * 75);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  bumpCache.set(key, tex);
  return tex;
}

export function getVoxelFaceTexture(options: {
  skinHex: string;
  eyeColor?: string;
  hairHex?: string;
  maskHex?: string;
  cheekHex?: string;
  mouthStyle?: 'smile' | 'smirk' | 'fangs' | 'beak' | 'snout' | 'cute';
  snoutHex?: string;
}): THREE.CanvasTexture {
  const key = JSON.stringify(options);
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;

  // Base skin/fur pixels with subtle voxel variation
  const [sr, sg, sb] = hexToRgb(options.skinHex);
  const rand = seededRand(key.length * 97);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const n = (rand() - 0.5) * 14;
      ctx.fillStyle = `rgb(${clampByte(sr + n)},${clampByte(sg + n)},${clampByte(sb + n)})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // Top bangs / hair pixels
  if (options.hairHex) {
    ctx.fillStyle = options.hairHex;
    ctx.fillRect(0, 0, 16, 4);
    ctx.fillRect(0, 4, 2, 2);
    ctx.fillRect(14, 4, 2, 2);
    ctx.fillRect(5, 4, 3, 1);
  }

  // Hero / Bandit eye mask
  if (options.maskHex) {
    ctx.fillStyle = options.maskHex;
    ctx.fillRect(1, 5, 14, 4);
  }

  // Crisp Mini Block Craft expressive eyes (3x3 glossy voxel eyes!)
  const eyeCol = options.eyeColor ?? '#111827';
  for (const ex of [3, 10]) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ex, 6, 3, 3);
    ctx.fillStyle = eyeCol;
    ctx.fillRect(ex + 1, 6, 2, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ex + 1, 6, 1, 1); // crisp catchlight sparkle
  }

  // Cute cheeks
  if (options.cheekHex) {
    ctx.fillStyle = options.cheekHex;
    ctx.fillRect(2, 9, 2, 1);
    ctx.fillRect(12, 9, 2, 1);
  }

  // Mouth / snout / beak / dino fangs
  const style = options.mouthStyle ?? 'smile';
  if (style === 'smile') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(5, 11, 6, 1);
    ctx.fillRect(6, 12, 4, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(6, 11, 4, 1);
  } else if (style === 'smirk') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(5, 11, 6, 1);
    ctx.fillRect(10, 10, 1, 1);
  } else if (style === 'fangs') {
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(2, 11, 12, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, 11, 2, 2);
    ctx.fillRect(7, 11, 2, 1);
    ctx.fillRect(11, 11, 2, 2);
  } else if (style === 'snout') {
    ctx.fillStyle = options.snoutHex ?? '#fda4af';
    ctx.fillRect(5, 9, 6, 4);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(6, 10, 1, 2);
    ctx.fillRect(9, 10, 1, 2);
  } else if (style === 'beak') {
    ctx.fillStyle = options.snoutHex ?? '#f59e0b';
    ctx.fillRect(6, 9, 4, 3);
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(7, 10, 2, 1);
    ctx.fillRect(6, 11, 4, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  textureCache.set(key, tex);
  return tex;
}

let cachedContactShadow: THREE.CanvasTexture | null = null;
export function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedContactShadow) return cachedContactShadow;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.25)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  cachedContactShadow = new THREE.CanvasTexture(canvas);
  return cachedContactShadow;
}

export function createVoxelWaterNormalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  for (let y = 0; y < 64; y += 4) {
    for (let x = 0; x < 64; x += 4) {
      const wave = Math.sin((x + y) * 0.2) * 0.5 + 0.5;
      const r = Math.floor(110 + wave * 35);
      const g = Math.floor(110 + (1 - wave) * 35);
      ctx.fillStyle = `rgb(${r},${g},255)`;
      ctx.fillRect(x, y, 4, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 28);
  return tex;
}
