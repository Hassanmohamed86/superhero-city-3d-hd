import * as THREE from 'three';
import { SHOPS, ShopDefinition, TimeOfDay } from '../data/gameData';
import { AssetManager } from './assetManager';
import {
  createHdWaterNormalTexture,
  getHdBumpTexture,
  getHdSurfaceTexture,
} from './hdTextures';

export const ROAD_COORDS = [-120, -64, -18, 18, 64, 120] as const;
export const ROAD_WIDTH = 14;
export const JUNCTION_HALF = ROAD_WIDTH * 0.5; // 7m
export const LANE_OFFSET = 3.5; // Right-hand lane centerline offset

export type SignalColor = 'green' | 'yellow' | 'red';

export interface TrafficSignalLights {
  nsRed: THREE.MeshStandardMaterial;
  nsYellow: THREE.MeshStandardMaterial;
  nsGreen: THREE.MeshStandardMaterial;
  ewRed: THREE.MeshStandardMaterial;
  ewYellow: THREE.MeshStandardMaterial;
  ewGreen: THREE.MeshStandardMaterial;
}

export interface BuildingCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
}

export interface DestructibleBuilding {
  id: number;
  nameAr: string;
  sizeLabelAr: string;
  rootGroup: THREE.Group;
  podium: THREE.Mesh;
  tower: THREE.Mesh;
  parapet: THREE.Mesh;
  spire?: THREE.Mesh;
  beacon?: THREE.Mesh;
  towerMat: THREE.MeshStandardMaterial;
  rubbleMesh: THREE.Mesh;
  collider: BuildingCollider;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  maxHp: number;
  hp: number;
  damageStage: 0 | 1 | 2 | 3;
  collapsed: boolean;
  collapseProgress: number;
  originalColliderHeight: number;
}

export interface RampCollider {
  x: number;
  z: number;
  width: number;
  length: number;
  height: number;
  dirZ: number;
}

export interface CityWorldData {
  group: THREE.Group;
  colliders: BuildingCollider[];
  destructibleBuildings: DestructibleBuilding[];
  ramps: RampCollider[];
  shopPads: { shop: ShopDefinition; ring: THREE.Mesh; entryX: number; entryZ: number }[];
  windowMaterials: THREE.MeshStandardMaterial[];
  lampGlowMaterial: THREE.MeshStandardMaterial;
  waterMesh: THREE.Mesh;
  waterNormalMap: THREE.CanvasTexture;
  cloudsGroup: THREE.Group;
  skyMaterial: THREE.ShaderMaterial;
  sunDisc: THREE.Mesh;
  starField: THREE.Points;
  fountainJet: THREE.Mesh;
  starMonument: THREE.Mesh;
  roadCoords: number[];
  signalLights: TrafficSignalLights;
  setSignalPhase: (ns: SignalColor, ew: SignalColor) => void;
  updateAtmosphere: (tod: TimeOfDay) => void;
  repairAllBuildings: () => void;
}

function createRoadMarkingsTexture(anisotropy: number, segLength: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  // Subtle shoulder wear & clean asphalt edge contrast
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.fillRect(0, 0, 22, 512);
  ctx.fillRect(490, 0, 22, 512);

  // Crisp bright solid white road-edge lane lines
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(22, 0, 9, 512);
  ctx.fillRect(481, 0, 9, 512);

  // Realistic double yellow center divider
  ctx.fillStyle = '#facc15';
  ctx.fillRect(244, 0, 8, 512);
  ctx.fillRect(260, 0, 8, 512);

  // Dashed lane divider lines inside each carriageway
  ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
  const dashCount = Math.max(2, Math.round(segLength / 10));
  const step = 512 / dashCount;
  for (let i = 0; i < dashCount; i++) {
    const y = i * step + step * 0.18;
    const h = step * 0.48;
    ctx.fillRect(134, y, 6, h);
    ctx.fillRect(372, y, 6, h);
  }

  // White directional arrows painted in right-hand lanes
  const drawArrow = (cx: number, cy: number, up: boolean) => {
    ctx.save();
    ctx.translate(cx, cy);
    if (!up) ctx.rotate(Math.PI);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(15, -6);
    ctx.lineTo(6, -6);
    ctx.lineTo(6, 26);
    ctx.lineTo(-6, 26);
    ctx.lineTo(-6, -6);
    ctx.lineTo(-15, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawArrow(375, 256, true);
  drawArrow(137, 256, false);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  return tex;
}

function createCrosswalkIntersectionTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  // Solid white stop bars + crisp zebra crosswalk stripes on all 4 sides
  ctx.fillStyle = '#f8fafc';
  // Stop bars
  ctx.fillRect(26, 6, 224, 10);
  ctx.fillRect(262, 496, 224, 10);
  ctx.fillRect(6, 262, 10, 224);
  ctx.fillRect(496, 26, 10, 224);

  // Zebra stripes
  for (let i = 48; i <= 440; i += 44) {
    ctx.fillRect(i, 22, 24, 50);
    ctx.fillRect(i, 440, 24, 50);
    ctx.fillRect(22, i, 50, 24);
    ctx.fillRect(440, i, 50, 24);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  return tex;
}

function createRealisticFacadeTexture(
  wallHex: string,
  trimHex: string,
  anisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = trimHex;
  for (let r = 0; r < 4; r++) {
    ctx.fillRect(0, r * 128, 512, 16);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.14)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const x = 18 + c * 128;
      const y = 26 + r * 128;
      const w = 92;
      const h = 84;

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x - 7, y + h + 2, w + 14, 7);

      const lit = (r * 7 + c * 3) % 5 === 0;
      const grad = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
      if (lit) {
        grad.addColorStop(0, '#fef3c7');
        grad.addColorStop(1, '#d97706');
      } else {
        grad.addColorStop(0, '#93c5fd');
        grad.addColorStop(0.55, '#3b82f6');
        grad.addColorStop(1, '#1e293b');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);

      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.beginPath();
      ctx.moveTo(x + 6, y + 4);
      ctx.lineTo(x + 42, y + 4);
      ctx.lineTo(x + 12, y + h - 4);
      ctx.lineTo(x + 4, y + h - 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(15,23,42,0.55)';
      ctx.fillRect(x + w / 2 - 2, y, 4, h);
      ctx.fillRect(x, y + h * 0.58, w, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, anisotropy);
  return tex;
}

function createShopSignTexture(titleAr: string, subtitleAr: string, bg: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 144);
  grad.addColorStop(0, bg);
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 144);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 132);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 40px Cairo, Tajawal, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(titleAr, 256, 56);

  ctx.fillStyle = accent;
  ctx.font = '700 21px Cairo, Tajawal, sans-serif';
  ctx.fillText(subtitleAr, 256, 108);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyDomeShader(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x1e40af) },
      midColor: { value: new THREE.Color(0x60a5fa) },
      bottomColor: { value: new THREE.Color(0xdbeafe) },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        float t1 = smoothstep(-0.08, 0.2, h);
        float t2 = smoothstep(0.15, 0.78, h);
        vec3 col = mix(bottomColor, midColor, t1);
        col = mix(col, topColor, t2);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function buildGiantCity(maxAnisotropy: number): CityWorldData {
  const group = new THREE.Group();
  const colliders: BuildingCollider[] = [];
  const destructibleBuildings: DestructibleBuilding[] = [];
  const ramps: RampCollider[] = [];
  const shopPads: { shop: ShopDefinition; ring: THREE.Mesh; entryX: number; entryZ: number }[] = [];
  const windowMaterials: THREE.MeshStandardMaterial[] = [];

  // 1. Atmospheric Sky Dome, Sun/Moon & Starfield
  const skyMaterial = createSkyDomeShader();
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(620, 32, 20), skyMaterial);
  group.add(skyDome);

  const sunDiscMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(14, 18, 16), sunDiscMat);
  sunDisc.position.set(175, 195, 150);
  group.add(sunDisc);

  const starPositions = new Float32Array(450 * 3);
  for (let i = 0; i < 450; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.44;
    const r = 480;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi) + 25;
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xf8fafc, size: 2.2, transparent: true, opacity: 0 });
  const starField = new THREE.Points(starGeo, starMat);
  group.add(starField);

  // 2. Smooth Volumetric-Style Layered Clouds
  const cloudsGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 0.9,
  });
  for (let i = 0; i < 18; i++) {
    const cg = new THREE.Group();
    const ang = (i / 18) * Math.PI * 2;
    const rad = 115 + (i % 4) * 55;
    const cx = Math.cos(ang) * rad;
    const cz = Math.sin(ang) * rad;
    const cy = 128 + (i % 3) * 18;
    const puffCount = 3 + (i % 3);
    for (let p = 0; p < puffCount; p++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(6.5 + (p % 2) * 2.5, 12, 10), cloudMat);
      puff.scale.set(1.4, 0.58, 1.0);
      puff.position.set((p - puffCount * 0.5) * 7.5, (p % 2) * 2.2, ((p * 5) % 3 - 1) * 3.5);
      cg.add(puff);
    }
    cg.position.set(cx, cy, cz);
    cloudsGroup.add(cg);
  }
  group.add(cloudsGroup);

  // 3. Animated PBR Ocean & Sandy Beach Coastline
  const waterNormalMap = createHdWaterNormalTexture();
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    roughness: 0.14,
    metalness: 0.22,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
    normalMap: waterNormalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
  });
  const waterMesh = new THREE.Mesh(new THREE.CircleGeometry(680, 64), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = -1.6;
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  const sandTex = getHdSurfaceTexture('#e6cf9e', 'sand', '#d4b47c', 18, 18);
  const beachMat = new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.92 });
  const beach = new THREE.Mesh(new THREE.CylinderGeometry(232, 245, 1.5, 48), beachMat);
  beach.position.y = -0.82;
  beach.receiveShadow = true;
  group.add(beach);

  const grassTex = getHdSurfaceTexture('#3f8f48', 'grass', '#2d6a36', 24, 24);
  const grassMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    bumpMap: getHdBumpTexture('grass'),
    bumpScale: 0.04,
    roughness: 0.9,
  });
  const island = new THREE.Mesh(new THREE.CylinderGeometry(208, 214, 0.8, 48), grassMat);
  island.position.y = -0.42;
  island.receiveShadow = true;
  group.add(island);

  // Urban dark-slate base pad below streets
  const asphaltBaseMat = new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.94 });
  const cityPad = new THREE.Mesh(new THREE.BoxGeometry(304, 0.36, 304), asphaltBaseMat);
  cityPad.position.y = -0.18;
  cityPad.receiveShadow = true;
  group.add(cityPad);

  // 4. ZERO-OVERLAP PBR ASPHALT STREET GRID (Poly Haven 1K PBR + Crisp Markings Decals)
  const asphaltPbr = AssetManager.asphaltSet;
  const makeAsphaltMat = (repeatX: number, repeatY: number) => {
    if (!asphaltPbr) {
      return new THREE.MeshStandardMaterial({ color: 0x2a313a, roughness: 0.88, metalness: 0.05 });
    }
    const map = asphaltPbr.map.clone();
    map.repeat.set(repeatX, repeatY);
    map.needsUpdate = true;
    const normalMap = asphaltPbr.normalMap.clone();
    normalMap.repeat.set(repeatX, repeatY);
    normalMap.needsUpdate = true;
    const roughnessMap = asphaltPbr.roughnessMap.clone();
    roughnessMap.repeat.set(repeatX, repeatY);
    roughnessMap.needsUpdate = true;
    return new THREE.MeshStandardMaterial({
      color: 0x9ca3af, // rich realistic dark-charcoal asphalt tone
      map,
      normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap,
      roughness: 0.9,
      metalness: 0.05,
    });
  };

  const roadCoords = [...ROAD_COORDS];
  const intersectionAsphaltMat = makeAsphaltMat(2, 2);
  const crosswalkDecalMat = new THREE.MeshStandardMaterial({
    map: createCrosswalkIntersectionTexture(maxAnisotropy),
    transparent: true,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // Build Intersections (exact 14x14 tiles, no overlap!)
  for (const x of roadCoords) {
    for (const z of roadCoords) {
      const base = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, ROAD_WIDTH), intersectionAsphaltMat);
      base.rotation.x = -Math.PI / 2;
      base.position.set(x, 0.015, z);
      base.receiveShadow = true;
      group.add(base);

      const zebra = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, ROAD_WIDTH), crosswalkDecalMat);
      zebra.rotation.x = -Math.PI / 2;
      zebra.position.set(x, 0.025, z);
      zebra.receiveShadow = true;
      group.add(zebra);
    }
  }

  // Build straight avenue segments strictly between intersections + outer aprons [-146,-127] and [127,146]
  const segmentSpans: [number, number][] = [[-146, -127]];
  for (let i = 0; i < roadCoords.length - 1; i++) {
    segmentSpans.push([roadCoords[i] + JUNCTION_HALF, roadCoords[i + 1] - JUNCTION_HALF]);
  }
  segmentSpans.push([127, 146]);

  for (const [s0, s1] of segmentSpans) {
    const segLen = s1 - s0;
    const mid = (s0 + s1) * 0.5;
    const segAsphaltMat = makeAsphaltMat(1.8, Math.max(1, segLen / 9));
    const segMarkMat = new THREE.MeshStandardMaterial({
      map: createRoadMarkingsTexture(maxAnisotropy, segLen),
      transparent: true,
      roughness: 0.68,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    // North-South segments (along Z)
    for (const x of roadCoords) {
      const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, segLen), segAsphaltMat);
      roadMesh.rotation.x = -Math.PI / 2;
      roadMesh.position.set(x, 0.015, mid);
      roadMesh.receiveShadow = true;
      group.add(roadMesh);

      const markMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, segLen), segMarkMat);
      markMesh.rotation.x = -Math.PI / 2;
      markMesh.position.set(x, 0.024, mid);
      markMesh.receiveShadow = true;
      group.add(markMesh);
    }

    // East-West segments (along X)
    for (const z of roadCoords) {
      const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, segLen), segAsphaltMat);
      roadMesh.rotation.x = -Math.PI / 2;
      roadMesh.rotation.z = Math.PI / 2;
      roadMesh.position.set(mid, 0.015, z);
      roadMesh.receiveShadow = true;
      group.add(roadMesh);

      const markMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, segLen), segMarkMat);
      markMesh.rotation.x = -Math.PI / 2;
      markMesh.rotation.z = Math.PI / 2;
      markMesh.position.set(mid, 0.024, z);
      markMesh.receiveShadow = true;
      group.add(markMesh);
    }
  }

  // 5. SYNCHRONIZED REAL DYNAMIC TRAFFIC LIGHTS (NS vs EW Red/Yellow/Green!)
  const signalLights: TrafficSignalLights = {
    nsRed: new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.08, roughness: 0.2 }),
    nsYellow: new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 0.08, roughness: 0.2 }),
    nsGreen: new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 3.2, roughness: 0.2 }),
    ewRed: new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 3.2, roughness: 0.2 }),
    ewYellow: new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 0.08, roughness: 0.2 }),
    ewGreen: new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.08, roughness: 0.2 }),
  };

  const setSignalPhase = (ns: SignalColor, ew: SignalColor) => {
    signalLights.nsRed.emissiveIntensity = ns === 'red' ? 3.2 : 0.06;
    signalLights.nsYellow.emissiveIntensity = ns === 'yellow' ? 3.2 : 0.06;
    signalLights.nsGreen.emissiveIntensity = ns === 'green' ? 3.2 : 0.06;
    signalLights.ewRed.emissiveIntensity = ew === 'red' ? 3.2 : 0.06;
    signalLights.ewYellow.emissiveIntensity = ew === 'yellow' ? 3.2 : 0.06;
    signalLights.ewGreen.emissiveIntensity = ew === 'green' ? 3.2 : 0.06;
  };
  setSignalPhase('green', 'red');

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.78 });
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.45 });

  const buildSignalPole = (x: number, z: number, axis: 'ns' | 'ew', facingSign: number) => {
    const tl = new THREE.Group();
    tl.position.set(x, 0.26, z);
    tl.rotation.y = axis === 'ns' ? (facingSign > 0 ? 0 : Math.PI) : (facingSign > 0 ? Math.PI / 2 : -Math.PI / 2);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 5.4, 8), poleMat);
    post.position.y = 2.7;
    post.castShadow = true;
    tl.add(post);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.14), poleMat);
    arm.position.set(-1.15, 5.15, 0);
    arm.castShadow = true;
    tl.add(arm);

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.28, 0.42), housingMat);
    box.position.set(-2.1, 4.75, 0);
    tl.add(box);

    const rMat = axis === 'ns' ? signalLights.nsRed : signalLights.ewRed;
    const yMat = axis === 'ns' ? signalLights.nsYellow : signalLights.ewYellow;
    const gMat = axis === 'ns' ? signalLights.nsGreen : signalLights.ewGreen;

    const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), rMat);
    rBulb.position.set(-2.1, 5.14, 0.22);
    const yBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), yMat);
    yBulb.position.set(-2.1, 4.75, 0.22);
    const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), gMat);
    gBulb.position.set(-2.1, 4.36, 0.22);
    tl.add(rBulb, yBulb, gBulb);

    // Back-side bulbs so approaching drivers from both ways see the light clearly
    const rBulb2 = rBulb.clone();
    rBulb2.position.z = -0.22;
    const yBulb2 = yBulb.clone();
    yBulb2.position.z = -0.22;
    const gBulb2 = gBulb.clone();
    gBulb2.position.z = -0.22;
    tl.add(rBulb2, yBulb2, gBulb2);

    group.add(tl);
  };

  for (const x of [-64, -18, 18, 64]) {
    for (const z of [-64, -18, 18, 64]) {
      buildSignalPole(x + 8.3, z + 8.3, 'ns', 1);
      buildSignalPole(x - 8.3, z - 8.3, 'ew', -1);
    }
  }

  // Place real Stop Signs (Sign_Stop.glb) at outer residential intersections
  for (const [sx, sz, rot] of [
    [-128.4, -72.4, 0],
    [128.4, 72.4, Math.PI],
    [-72.4, 128.4, Math.PI / 2],
    [72.4, -128.4, -Math.PI / 2],
  ] as [number, number, number][]) {
    const stopSign = AssetManager.cloneProp('/models/props/Sign_Stop.glb', 2.8);
    if (stopSign) {
      stopSign.scene.position.set(sx, 0.26, sz);
      stopSign.scene.rotation.y = rot;
      group.add(stopSign.scene);
    }
  }

  // 6. RAISED PBR CONCRETE SIDEWALKS, GRANITE CURBS & SAFETY BOLLARDS ON EVERY BLOCK
  const concretePbr = AssetManager.concreteSet;
  const makeSidewalkMat = (bw: number, bd: number) => {
    if (!concretePbr) {
      return new THREE.MeshStandardMaterial({
        map: getHdSurfaceTexture('#cbd5e1', 'concrete', '#94a3b8', 4, 4),
        roughness: 0.84,
      });
    }
    const rx = Math.max(1, bw / 6);
    const ry = Math.max(1, bd / 6);
    const map = concretePbr.map.clone();
    map.repeat.set(rx, ry);
    map.needsUpdate = true;
    const normalMap = concretePbr.normalMap.clone();
    normalMap.repeat.set(rx, ry);
    normalMap.needsUpdate = true;
    const roughnessMap = concretePbr.roughnessMap.clone();
    roughnessMap.repeat.set(rx, ry);
    roughnessMap.needsUpdate = true;
    return new THREE.MeshStandardMaterial({
      color: 0xdbe2ea,
      map,
      normalMap,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughnessMap,
      roughness: 0.85,
      metalness: 0.04,
    });
  };

  const curbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72, metalness: 0.1 });
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.45 });
  const hydrantMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.4 });

  // Exact block spans sitting flush between ROAD_COORDS = [-120, -64, -18, 18, 64, 120] (±7m)
  const blockRanges: [number, number][] = [
    [-113, -71],
    [-57, -25],
    [-11, 11],
    [25, 57],
    [71, 113],
  ];

  for (const [x1, x2] of blockRanges) {
    for (const [z1, z2] of blockRanges) {
      const bw = x2 - x1;
      const bd = z2 - z1;
      const cx = (x1 + x2) * 0.5;
      const cz = (z1 + z2) * 0.5;

      // Exact flush granite curb base (0.28m tall) + slightly inset concrete pavement slab
      const curbRim = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.28, bd), curbMat);
      curbRim.position.set(cx, 0.14, cz);
      curbRim.receiveShadow = true;
      group.add(curbRim);

      const slab = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.6, 0.29, bd - 0.6), makeSidewalkMat(bw, bd));
      slab.position.set(cx, 0.145, cz);
      slab.receiveShadow = true;
      group.add(slab);

      // Corner yellow safety bollards + fire hydrant on outer corners
      for (const [bx, bz] of [
        [x1 + 0.9, z1 + 0.9],
        [x2 - 0.9, z1 + 0.9],
        [x1 + 0.9, z2 - 0.9],
        [x2 - 0.9, z2 - 0.9],
      ]) {
        const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.72, 8), bollardMat);
        bol.position.set(bx, 0.64, bz);
        bol.castShadow = true;
        group.add(bol);
      }

      const hyd = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.72, 10), hydrantMat);
      hyd.position.set(x1 + 2.2, 0.64, z1 + 1.4);
      hyd.castShadow = true;
      group.add(hyd);
    }
  }

  // 7. Central City Park Plaza inside [-11, 11] x [-11, 11] (zero intrusion into ±18 streets!)
  const parkLawn = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.34, 17.5), grassMat);
  parkLawn.position.set(0, 0.17, 0);
  parkLawn.receiveShadow = true;
  group.add(parkLawn);

  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 5.0, 0.85, 24),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 })
  );
  basin.position.set(0, 0.6, 0);
  basin.receiveShadow = true;
  group.add(basin);

  const fWater = new THREE.Mesh(
    new THREE.CylinderGeometry(4.0, 4.0, 0.28, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.08, clearcoat: 1 })
  );
  fWater.position.set(0, 0.92, 0);
  group.add(fWater);

  const fountainJet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.68, 4.2, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.82, roughness: 0.1 })
  );
  fountainJet.position.set(0, 2.7, 0);
  group.add(fountainJet);

  const starMonument = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.35, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.55,
      metalness: 0.9,
      roughness: 0.15,
    })
  );
  starMonument.position.set(0, 5.4, 0);
  starMonument.castShadow = true;
  group.add(starMonument);

  // 8. SIX REALISTIC WALK-IN SHOPS (Cleanly inside sidewalk blocks!)
  const shopInteriorFloorMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });
  const counterMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.25 });
  const shopGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.06,
    metalness: 0.15,
    transparent: true,
    opacity: 0.36,
    clearcoat: 1.0,
  });

  for (const shop of SHOPS) {
    const shopGroup = new THREE.Group();
    const facesPositiveZ = shop.doorZ > shop.z;
    const faceSign = facesPositiveZ ? 1 : -1;
    shopGroup.position.set(shop.x, 0.28, shop.z);

    const wallMat = new THREE.MeshStandardMaterial({ color: shop.color, roughness: 0.48, metalness: 0.1 });
    const trimMat = new THREE.MeshStandardMaterial({ color: shop.accentColor, roughness: 0.35, metalness: 0.3 });

    const sw = 18;
    const sd = 14;
    const sh = 7.4;

    const floor = new THREE.Mesh(new THREE.BoxGeometry(sw - 0.6, 0.12, sd - 0.6), shopInteriorFloorMat);
    floor.position.set(0, 0.06, 0);
    floor.receiveShadow = true;
    shopGroup.add(floor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, 0.8), wallMat);
    backWall.position.set(0, sh * 0.5, -faceSign * (sd * 0.5 - 0.4));
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    shopGroup.add(backWall);

    for (const sx of [-sw * 0.5 + 0.4, sw * 0.5 - 0.4]) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.8, sh, sd), wallMat);
      sideWall.position.set(sx, sh * 0.5, 0);
      sideWall.castShadow = true;
      sideWall.receiveShadow = true;
      shopGroup.add(sideWall);
    }

    const roof = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.8, 0.9, sd + 0.8), trimMat);
    roof.position.set(0, sh + 0.4, 0);
    roof.castShadow = true;
    shopGroup.add(roof);

    for (const sx of [-6.0, 6.0]) {
      const winGlass = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.6, 0.16), shopGlassMat);
      winGlass.position.set(sx, 2.7, faceSign * (sd * 0.5 - 0.2));
      shopGroup.add(winGlass);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.8, 0.5), wallMat);
      sill.position.set(sx, 0.4, faceSign * (sd * 0.5 - 0.2));
      shopGroup.add(sill);
    }

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(sw, 2.2, 0.6), wallMat);
    lintel.position.set(0, 6.2, faceSign * (sd * 0.5 - 0.25));
    shopGroup.add(lintel);

    const awning = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.6, 0.32, 3.2), trimMat);
    awning.position.set(0, 4.95, faceSign * (sd * 0.5 + 1.4));
    awning.rotation.x = faceSign * 0.18;
    awning.castShadow = true;
    shopGroup.add(awning);

    const ceilLight = new THREE.Mesh(
      new THREE.PlaneGeometry(sw - 3, sd - 3),
      new THREE.MeshBasicMaterial({ color: 0xfffbeb, side: THREE.DoubleSide })
    );
    ceilLight.rotation.x = Math.PI / 2;
    ceilLight.position.set(0, sh - 0.15, 0);
    shopGroup.add(ceilLight);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.15, 1.4), counterMat);
    counter.position.set(0, 0.6, -faceSign * 3.2);
    shopGroup.add(counter);

    const register = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.5), trimMat);
    register.position.set(1.6, 1.38, -faceSign * 3.2);
    shopGroup.add(register);

    for (const dx of [-5.2, 5.2]) {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.75, 14), trimMat);
      stand.position.set(dx, 0.42, faceSign * 1.4);
      shopGroup.add(stand);

      const displayProp = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.68, 1),
        new THREE.MeshStandardMaterial({
          color: shop.color,
          emissive: shop.color,
          emissiveIntensity: 0.45,
          metalness: 0.6,
          roughness: 0.2,
        })
      );
      displayProp.position.set(dx, 1.45, faceSign * 1.4);
      shopGroup.add(displayProp);
    }

    const signTex = createShopSignTexture(shop.nameAr, shop.activityAr, shop.color, shop.accentColor);
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: 0xffffff,
      emissiveMap: signTex,
      emissiveIntensity: 0.4,
      roughness: 0.3,
    });
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(15.5, 3.6, 0.65), signMat);
    signBoard.position.set(0, sh + 2.6, faceSign * (sd * 0.5 - 0.5));
    signBoard.castShadow = true;
    shopGroup.add(signBoard);

    group.add(shopGroup);

    colliders.push({
      minX: shop.x - sw * 0.5,
      maxX: shop.x + sw * 0.5,
      minZ: facesPositiveZ ? shop.z - sd * 0.5 : shop.z + sd * 0.5 - 1.2,
      maxZ: facesPositiveZ ? shop.z - sd * 0.5 + 1.2 : shop.z + sd * 0.5,
      height: sh + 4,
    });
    colliders.push({
      minX: shop.x - sw * 0.5,
      maxX: shop.x - sw * 0.5 + 1.2,
      minZ: shop.z - sd * 0.5,
      maxZ: shop.z + sd * 0.5,
      height: sh + 4,
    });
    colliders.push({
      minX: shop.x + sw * 0.5 - 1.2,
      maxX: shop.x + sw * 0.5,
      minZ: shop.z - sd * 0.5,
      maxZ: shop.z + sd * 0.5,
      height: sh + 4,
    });

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 2.25, 28),
      new THREE.MeshBasicMaterial({ color: shop.accentColor, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    const entryZ = shop.z + faceSign * 3.5;
    ring.position.set(shop.x, 0.42, entryZ);
    group.add(ring);
    shopPads.push({ shop, ring, entryX: shop.x, entryZ });
  }

  // 9. Realistic Architectural Skyscrapers & Residential Towers strictly inside blocks
  const palettes: [string, string][] = [
    ['#e2e8f0', '#64748b'],
    ['#f1f5f9', '#3b82f6'],
    ['#e7e5e4', '#78716c'],
    ['#dbeafe', '#1e40af'],
    ['#fef3c7', '#b45309'],
    ['#cbd5e1', '#334155'],
    ['#e0e7ff', '#3730a3'],
  ];

  const facadeMats = palettes.map(([wall, trim]) => {
    const mat = new THREE.MeshStandardMaterial({
      map: createRealisticFacadeTexture(wall, trim, maxAnisotropy),
      roughness: 0.36,
      metalness: 0.32,
    });
    windowMaterials.push(mat);
    return mat;
  });

  const podiumMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.58, metalness: 0.2 });
  const roofCapMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72 });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 2.4,
  });

  const rubbleMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.94,
    metalness: 0.05,
  });

  const blockCenters = [-92, -41, 41, 92];
  let seed = 1;
  let bldgId = 1;
  for (const bx of blockCenters) {
    for (const bz of blockCenters) {
      const overlapsShop = SHOPS.some((s) => Math.hypot(s.x - bx, s.z - bz) < 22);
      if (overlapsShop) continue;

      const subOffsets = [
        [-7.2, -7.2],
        [7.2, -7.2],
        [-7.2, 7.2],
        [7.2, 7.2],
      ];
      for (const [ox, oz] of subOffsets) {
        seed = (seed * 16807) % 2147483647;
        const x = bx + ox;
        const z = bz + oz;
        const distCenter = Math.hypot(x, z);
        const w = 10.5 + (seed % 3);
        const d = 10.5 + ((seed >> 3) % 3);
        const h = distCenter < 78 ? 30 + (seed % 46) : 16 + (seed % 26);

        const baseMat = facadeMats[seed % facadeMats.length];
        const towerMat = baseMat.clone();
        windowMaterials.push(towerMat);

        const bldgGroup = new THREE.Group();
        bldgGroup.position.set(x, 0.28, z);

        const pod = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 3.6, d + 0.8), podiumMat);
        pod.position.set(0, 1.8, 0);
        pod.receiveShadow = true;
        bldgGroup.add(pod);

        const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), towerMat);
        tower.position.set(0, h * 0.5, 0);
        tower.castShadow = true;
        tower.receiveShadow = true;
        bldgGroup.add(tower);

        const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.8, d + 0.5), roofCapMat);
        parapet.position.set(0, h + 0.35, 0);
        bldgGroup.add(parapet);

        let spire: THREE.Mesh | undefined;
        let beacon: THREE.Mesh | undefined;
        if (h > 46) {
          spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.45, 9, 8), poleMat);
          spire.position.set(0, h + 4.8, 0);
          bldgGroup.add(spire);
          beacon = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 8), beaconMat);
          beacon.position.set(0, h + 9.4, 0);
          bldgGroup.add(beacon);
        }

        group.add(bldgGroup);

        // Pre-built rubble cone at ground base (scales up when building collapses)
        const rubbleMesh = new THREE.Mesh(
          new THREE.DodecahedronGeometry(Math.max(w, d) * 0.56, 1),
          rubbleMat
        );
        rubbleMesh.position.set(x, 0.28, z);
        rubbleMesh.scale.set(1.1, 0.01, 1.1);
        rubbleMesh.visible = false;
        rubbleMesh.receiveShadow = true;
        group.add(rubbleMesh);

        const collider: BuildingCollider = {
          minX: x - w * 0.52,
          maxX: x + w * 0.52,
          minZ: z - d * 0.52,
          maxZ: z + d * 0.52,
          height: h + 1,
        };
        colliders.push(collider);

        const maxHp = Math.round(240 + w * d * h * 0.08);
        const isSkyscraper = h >= 50;
        const isMedium = h >= 30;
        destructibleBuildings.push({
          id: bldgId++,
          nameAr: isSkyscraper ? 'ناطح سحاب عملاق' : isMedium ? 'برج تجاري' : 'مبنى سكني',
          sizeLabelAr: isSkyscraper ? 'ضخم جداً' : isMedium ? 'متوسط' : 'صغير',
          rootGroup: bldgGroup,
          podium: pod,
          tower,
          parapet,
          spire,
          beacon,
          towerMat,
          rubbleMesh,
          collider,
          x,
          z,
          w,
          d,
          h,
          maxHp,
          hp: maxHp,
          damageStage: 0,
          collapsed: false,
          collapseProgress: 0,
          originalColliderHeight: h + 1,
        });
      }
    }
  }

  // 10. Sculpted Organic Sidewalk & Coastal Park Trees (strictly clear of lanes!)
  const treeSpots: [number, number][] = [];
  for (let i = 0; i < 64; i++) {
    const angle = (i / 64) * Math.PI * 2;
    const r = 166 + (i % 4) * 9;
    treeSpots.push([Math.cos(angle) * r, Math.sin(angle) * r]);
  }
  for (const s of [-9.5, 9.5]) {
    for (const p of [-92, -41, 41, 92]) {
      treeSpots.push([s, p]);
      treeSpots.push([p, s]);
    }
  }

  const trunkMat = new THREE.MeshStandardMaterial({
    map: getHdSurfaceTexture('#5c3d28', 'bark'),
    roughness: 0.92,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    map: getHdSurfaceTexture('#2f7d3a', 'leaves', '#1e5226'),
    roughness: 0.8,
  });

  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.38, 3.8, 10), trunkMat, treeSpots.length);
  const canopyInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(2.25, 1), leafMat, treeSpots.length);
  const canopyTopInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.6, 1), leafMat, treeSpots.length);
  trunkInst.castShadow = true;
  canopyInst.castShadow = true;
  canopyTopInst.castShadow = true;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  treeSpots.forEach(([tx, tz], i) => {
    const sc = 0.82 + (i % 5) * 0.1;
    dummy.position.set(tx, 0.28 + 1.9 * sc, tz);
    dummy.scale.set(sc, sc, sc);
    dummy.rotation.y = i * 1.1;
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 0.28 + 4.7 * sc, tz);
    dummy.scale.set(sc * 1.05, sc * 0.85, sc * 1.05);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx + 0.35, 0.28 + 6.2 * sc, tz - 0.25);
    dummy.scale.set(sc * 0.85, sc * 0.8, sc * 0.85);
    dummy.updateMatrix();
    canopyTopInst.setMatrixAt(i, dummy.matrix);

    tint.setHSL(0.32 + ((i % 4) - 2) * 0.015, 0.48, 0.36 + (i % 3) * 0.05);
    canopyInst.setColorAt(i, tint);
    canopyTopInst.setColorAt(i, tint);
  });
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  canopyTopInst.computeBoundingSphere();
  group.add(trunkInst, canopyInst, canopyTopInst);

  // 11. Coastal Mountains around the Horizon
  const rockMat = new THREE.MeshStandardMaterial({
    map: getHdSurfaceTexture('#576574', 'concrete'),
    roughness: 0.9,
  });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 });
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + 0.15;
    const dist = 250 + (i % 3) * 28;
    const h = 38 + (i % 5) * 14;
    const r = 24 + (i % 4) * 7;
    const mtn = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rockMat);
    mtn.position.set(Math.cos(ang) * dist, h * 0.45 - 2, Math.sin(ang) * dist);
    mtn.rotation.y = i;
    group.add(mtn);
    if (h > 50) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.36, h * 0.34, 7), snowMat);
      cap.position.set(Math.cos(ang) * dist, h * 0.78 - 2, Math.sin(ang) * dist);
      cap.rotation.y = i;
      group.add(cap);
    }
  }

  // 12. Real Streetlights lining Main Avenues (placed cleanly on sidewalk rims!)
  const lampGlowMaterial = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfde047,
    emissiveIntensity: 0.45,
  });
  const lampPositions: [number, number][] = [];
  for (const x of [-25.8, 25.8, -71.8, 71.8]) {
    for (const z of [-92, -41, 41, 92]) {
      lampPositions.push([x, z]);
    }
  }
  const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.14, 6.4, 8), poleMat, lampPositions.length);
  const bulbInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 0.2, 0.4), lampGlowMaterial, lampPositions.length);
  lampPositions.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 3.45, lz);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, 6.65, lz);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(i, dummy.matrix);
  });
  poleInst.computeBoundingSphere();
  bulbInst.computeBoundingSphere();
  group.add(poleInst, bulbInst);

  // 13. Two Urban Stunt Ramps placed neatly on the ±18 avenues
  const rampMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.38, metalness: 0.35 });
  const rampConfigs: RampCollider[] = [
    { x: -18, z: -41, width: 6.2, length: 12, height: 3.4, dirZ: 1 },
    { x: 18, z: 41, width: 6.2, length: 12, height: 3.4, dirZ: -1 },
  ];
  for (const rc of rampConfigs) {
    const rShape = new THREE.Shape();
    rShape.moveTo(0, 0);
    rShape.lineTo(rc.length, 0);
    rShape.lineTo(rc.dirZ > 0 ? rc.length : 0, rc.height);
    rShape.closePath();
    const rGeo = new THREE.ExtrudeGeometry(rShape, { depth: rc.width, bevelEnabled: false });
    rGeo.translate(-rc.length * 0.5, 0, -rc.width * 0.5);
    rGeo.rotateY(Math.PI / 2);
    const mesh = new THREE.Mesh(rGeo, rampMat);
    mesh.position.set(rc.x, 0.03, rc.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    ramps.push(rc);
  }

  const updateAtmosphere = (tod: TimeOfDay) => {
    if (tod === 'day') {
      skyMaterial.uniforms.topColor.value.setHex(0x1e40af);
      skyMaterial.uniforms.midColor.value.setHex(0x60a5fa);
      skyMaterial.uniforms.bottomColor.value.setHex(0xdbeafe);
      sunDisc.position.set(175, 195, 150);
      sunDiscMat.color.setHex(0xfffbeb);
      starMat.opacity = 0;
      cloudMat.color.setHex(0xffffff);
      waterMat.color.setHex(0x0284c7);
    } else if (tod === 'sunset') {
      skyMaterial.uniforms.topColor.value.setHex(0x312e81);
      skyMaterial.uniforms.midColor.value.setHex(0xea580c);
      skyMaterial.uniforms.bottomColor.value.setHex(0xfde047);
      sunDisc.position.set(-220, 68, 125);
      sunDiscMat.color.setHex(0xfb923c);
      starMat.opacity = 0.28;
      cloudMat.color.setHex(0xfed7aa);
      waterMat.color.setHex(0x1d4ed8);
    } else {
      skyMaterial.uniforms.topColor.value.setHex(0x020617);
      skyMaterial.uniforms.midColor.value.setHex(0x0f172a);
      skyMaterial.uniforms.bottomColor.value.setHex(0x1e3a8a);
      sunDisc.position.set(145, 175, -160);
      sunDiscMat.color.setHex(0xe2e8f0);
      starMat.opacity = 0.92;
      cloudMat.color.setHex(0x334155);
      waterMat.color.setHex(0x0c4a6e);
    }
  };

  const repairAllBuildings = () => {
    for (const b of destructibleBuildings) {
      b.hp = b.maxHp;
      b.damageStage = 0;
      b.collapsed = false;
      b.collapseProgress = 0;
      b.rootGroup.position.set(b.x, 0.28, b.z);
      b.rootGroup.rotation.set(0, 0, 0);
      b.rootGroup.visible = true;
      b.towerMat.color.setHex(0xffffff);
      b.collider.height = b.originalColliderHeight;
      b.rubbleMesh.visible = false;
      b.rubbleMesh.scale.set(1.1, 0.01, 1.1);
    }
  };

  return {
    group,
    colliders,
    destructibleBuildings,
    ramps,
    shopPads,
    windowMaterials,
    lampGlowMaterial,
    waterMesh,
    waterNormalMap,
    cloudsGroup,
    skyMaterial,
    sunDisc,
    starField,
    fountainJet,
    starMonument,
    roadCoords,
    signalLights,
    setSignalPhase,
    updateAtmosphere,
    repairAllBuildings,
  };
}
