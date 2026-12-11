import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  CARS_CATALOG,
  CarSpec,
  EMERGENCY_VEHICLES,
  TRAFFIC_EXTRA_VEHICLES,
  VehicleRole,
} from '../data/carsCatalog';
import { CREATURES_CATALOG } from '../data/creaturesCatalog';
import {
  BOMBS,
  BombId,
  CreatureId,
  HEROES,
  HeroId,
  SHOPS,
  ShopDefinition,
  TimeOfDay,
  WEAPONS,
  WeaponId,
} from '../data/gameData';
import { MISSIONS, MissionProgressSnapshot } from '../data/missionsData';
import { AssetManager } from './assetManager';
import { GameAudioEngine } from './audioEngine';
import {
  buildGiantCity,
  CityWorldData,
  DestructibleBuilding,
  JUNCTION_HALF,
  LANE_OFFSET,
  ROAD_COORDS,
  SignalColor,
} from './cityBuilder';
import { getSoftFlameTexture, getSoftSmokeTexture } from './hdTextures';
import { CityMissionManager, RACE_CHECKPOINTS } from './missionSystem';
import { buildRealBrandCar, CarRig } from './models/carBuilder';
import {
  buildCartoonCitizen,
  buildCartoonHero,
  buildCartoonPolice,
  buildCartoonThief,
  buildFirefighter,
  buildParamedic,
  CartoonCharacterRig,
} from './models/cartoonCharacters';
import { buildCartoonCreature, CartoonCreatureRig } from './models/cartoonCreatures';

export type PlayerMode = 'walking' | 'flying' | 'driving';
export type GraphicsQuality = 'hd' | 'fast';

export interface MiniMapBlip {
  x: number;
  z: number;
  type: 'thief' | 'police' | 'dino' | 'shop' | 'car' | 'fire' | 'mission';
}

export interface LockedTargetInfo {
  kind: 'thief' | 'creature' | 'car' | 'building';
  nameAr: string;
  sizeLabelAr: string;
  hp: number;
  maxHp: number;
  distanceMeters: number;
}

export interface HudSnapshot {
  mode: PlayerMode;
  speedKmh: number;
  altitude: number;
  score: number;
  arrests: number;
  firesExtinguished: number;
  citizensRescued: number;
  energy: number;
  activeCar: CarSpec | null;
  activeVehicleRole: VehicleRole | null;
  sirenActive: boolean;
  nearbyCarName: string | null;
  nearbyShop: ShopDefinition | null;
  activeMissionText: string | null;
  activeThievesCount: number;
  activeFiresCount: number;
  activeDinosCount: number;
  damagedBuildingsCount: number;
  lockedTarget: LockedTargetInfo | null;
  mission: MissionProgressSnapshot;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  blips: MiniMapBlip[];
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onToast: (message: string, tone?: 'info' | 'gold' | 'alert') => void;
  onOpenShowroom: () => void;
  onOpenShop: (shop: ShopDefinition) => void;
  onContextLost: (lost: boolean) => void;
  onLoadProgress?: (percent: number, labelAr: string) => void;
}

interface TrafficCarEntity {
  id: number;
  rig: CarRig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  steerAngle: number;
  axis: 'x' | 'z';
  dir: number;
  laneCoord: number;
  speed: number;
  currentSpeed: number;
  role: VehicleRole;
  sirenOn: boolean;
  frozenTimer: number;
  empTimer: number;
  knockTimer: number;
  waterTimer: number;
  smokeTimer: number;
  isBraking: boolean;
  mass: number;
  hp: number;
  maxHp: number;
  wrecked: boolean;
  wreckTimer: number;
  userSpawned?: boolean;
}

interface CitizenEntity {
  rig: CartoonCharacterRig;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  walkPhase: number;
  panicTimer: number;
  cheerTimer: number;
  injuredTimer: number;
  targetX: number;
  targetZ: number;
  missionBeacon?: THREE.Mesh;
  missionNeeded?: boolean;
}

interface ThiefEntity {
  id: number;
  rig: CartoonCharacterRig;
  car?: CarRig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  hp: number;
  maxHp: number;
  frozenTimer: number;
  empTimer: number;
  knockTimer: number;
  walkPhase: number;
  robberyPlace: string;
  isMissionTarget?: boolean;
}

interface FireEntity {
  id: number;
  group: THREE.Group;
  flames: THREE.Sprite[];
  smokes: { sprite: THREE.Sprite; offset: number }[];
  x: number;
  y: number;
  z: number;
  intensity: number;
  age: number;
  isMissionTarget?: boolean;
}

interface WaterDropEntity {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  fromPlayer: boolean;
}

type TargetRef =
  | { kind: 'thief'; thief: ThiefEntity }
  | { kind: 'creature'; creature: SpawnedCreatureEntity }
  | { kind: 'car'; car: TrafficCarEntity }
  | { kind: 'building'; building: DestructibleBuilding };

interface ProjectileEntity {
  mesh: THREE.Object3D;
  weaponId: WeaponId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  life: number;
  guided?: boolean;
  target?: TargetRef | null;
  smokeCd?: number;
}

interface BombEntity {
  mesh: THREE.Group;
  bombId: BombId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  force: number;
  damage: number;
  color: string;
  isMiniCluster?: boolean;
}

interface VortexEntity {
  group: THREE.Group;
  core: THREE.Mesh;
  ring: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  radius: number;
  force: number;
  damage: number;
  color: string;
  life: number;
  maxLife: number;
  isBlackhole: boolean;
}

interface LightningArcVfx {
  line: THREE.Line;
  life: number;
}

interface DebrisParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  rz: number;
  life: number;
}

interface ExplosionVfx {
  ring: THREE.Mesh;
  core: THREE.Mesh;
  sparks: { mesh: THREE.Mesh; vx: number; vy: number; vz: number }[];
  age: number;
  maxAge: number;
  maxRadius: number;
}

interface SpawnedCreatureEntity {
  id: number;
  rig: CartoonCreatureRig;
  creatureId: string;
  nameAr: string;
  sizeLabelAr: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  speed: number;
  mass: number;
  hp: number;
  maxHp: number;
  frozenTimer: number;
  empTimer: number;
  knockTimer: number;
  landed: boolean;
  walkPhase: number;
  life: number;
  soundTimer: number;
  agitatedTimer: number;
  isMissionTarget?: boolean;
}

// Reusable module-scope math objects
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class CityGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private audio = new GameAudioEngine();
  private missionMgr = new CityMissionManager();

  private isSoftwareGl = detectSoftwareWebGL();
  private graphicsQuality: GraphicsQuality = this.isSoftwareGl ? 'fast' : 'hd';
  private renderer!: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private city: CityWorldData | null = null;
  private worldReady = false;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private skyColor = new THREE.Color(0x60a5fa);

  private heroRig!: CartoonCharacterRig;
  private aimTargetRing!: THREE.Mesh;
  private lockReticle!: THREE.Group;
  private gpsArrowGroup!: THREE.Group;
  private missionBeaconGroup!: THREE.Group;
  private raceRingMesh!: THREE.Mesh;

  private aimPoint = new THREE.Vector3(0, 0.25, 0);
  private lockedTarget: TargetRef | null = null;
  private lastLockedKey = '';

  private currentHeroId: HeroId = 'falcon';
  private currentWeaponId: WeaponId = 'laser';
  private currentBombId: BombId = 'fire';
  private currentCreatureId: CreatureId = 'trex';
  private timeOfDay: TimeOfDay = 'day';

  // Player state (Human height = 1.80m)
  private mode: PlayerMode = 'walking';
  private px = 0;
  private py = 0.28;
  private pz = 24;
  private pvx = 0;
  private pvy = 0;
  private pvz = 0;
  private playerYaw = Math.PI;
  private walkPhase = 0;
  private camYaw = Math.PI;
  private camPitch = 0.22;
  private camPos = new THREE.Vector3(0, 8, 36);
  private camLook = new THREE.Vector3(0, 2, 22);
  private shakeIntensity = 0;

  private activeCarEntity: TrafficCarEntity | null = null;
  private carSpeed = 0;
  private carSteerAngle = 0;
  private isFiringWater = false;

  // Player upgrades & stats
  private score = 150;
  private arrests = 0;
  private firesExtinguished = 0;
  private citizensRescued = 0;
  private energy = 100;
  private speedBoostTimer = 0;
  private weaponLevel = 1;
  private bombLevel = 1;

  private weaponCd = 0;
  private bombCd = 0;
  private superCd = 0;
  private creatureCd = 0;
  private waterCd = 0;
  private roleActionCd = 0;
  private lastSpacePress = 0;

  // Traffic Light state machine
  private signalTimer = 0;
  private nsSignal: SignalColor = 'green';
  private ewSignal: SignalColor = 'red';

  // World entities
  private trafficCars: TrafficCarEntity[] = [];
  private citizens: CitizenEntity[] = [];
  private emergencyStaff: CitizenEntity[] = [];
  private thieves: ThiefEntity[] = [];
  private fires: FireEntity[] = [];
  private waterDrops: WaterDropEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private bombs: BombEntity[] = [];
  private vortices: VortexEntity[] = [];
  private lightningArcs: LightningArcVfx[] = [];
  private debris: DebrisParticle[] = [];
  private explosions: ExplosionVfx[] = [];
  private creatures: SpawnedCreatureEntity[] = [];

  private nextCarId = 1;
  private nextThiefId = 1;
  private nextFireId = 1;
  private nextCreatureId = 1;
  private thiefSpawnTimer = 10;
  private raceCheckpointIndex = 0;

  // Input state (Keyboard + Tablet Touch)
  private keys = new Set<string>();
  private touchMove = { x: 0, y: 0 };
  private touchDrive = { steer: 0, throttle: 0, brake: 0, boost: false };
  private touchAscend = false;
  private touchDescend = false;
  private isDraggingCamera = false;
  private activeTouchId: number | null = null;
  private dragButton = 0;
  private dragMoved = false;
  private lastPointer = { x: 0, y: 0 };
  private started = false;
  private disposed = false;

  private clock = new THREE.Clock();
  private frameId = 0;
  private hudTimer = 0;
  private sirenFlashTimer = 0;

  // Shared geometries & materials
  private laserGeo = new THREE.CapsuleGeometry(0.14, 1.35, 4, 8);
  private bulletGeo = new THREE.CapsuleGeometry(0.08, 0.7, 4, 6);
  private bombSphereGeo = new THREE.SphereGeometry(0.45, 14, 12);
  private ringGeo = new THREE.RingGeometry(0.6, 1.0, 28);
  private sparkGeo = new THREE.SphereGeometry(0.24, 6, 6);
  private debrisGeo = new THREE.BoxGeometry(0.55, 0.45, 0.55);
  private waterDropGeo = new THREE.SphereGeometry(0.24, 8, 8);
  private waterDropMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    transparent: true,
    opacity: 0.85,
  });

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.loadProgress();
    this.initScene();
    this.bindEvents();
    this.clock.start();
    this.tick();
    void this.loadAssetsAndBuildWorld();
  }

  private loadProgress() {
    try {
      const saved = localStorage.getItem('super_hero_city_hd_v3');
      if (saved) {
        const parsed = JSON.parse(saved);
        this.score = Math.max(150, Number(parsed.score) || 150);
        this.arrests = Number(parsed.arrests) || 0;
        this.firesExtinguished = Number(parsed.firesExtinguished) || 0;
        this.citizensRescued = Number(parsed.citizensRescued) || 0;
      }
    } catch {
      // Ignore storage errors
    }
  }

  private saveProgress() {
    try {
      localStorage.setItem(
        'super_hero_city_hd_v3',
        JSON.stringify({
          score: this.score,
          arrests: this.arrests,
          firesExtinguished: this.firesExtinguished,
          citizensRescued: this.citizensRescued,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }

  private initScene() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.graphicsQuality === 'fast' ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = this.skyColor;
    this.scene.fog = new THREE.Fog(this.skyColor.getHex(), 185, 560);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.3, 900);
    this.camera.position.copy(this.camPos);

    this.hemiLight = new THREE.HemisphereLight(0xcbe8ff, 0x3f6212, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff6e0, 1.8);
    this.sunLight.position.set(85, 130, 68);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(2048, 2048);
      this.sunLight.shadow.camera.near = 15;
      this.sunLight.shadow.camera.far = 360;
      const d = 76;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0004;
      this.sunLight.shadow.normalBias = 0.028;
    }
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Post-Processing: Bloom + Tone-Mapping OutputPass
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.32, 0.42, 1.05);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    // 3D Ground Aim Ring
    this.aimTargetRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.55, 32),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    this.aimTargetRing.rotation.x = -Math.PI / 2;
    this.aimTargetRing.position.set(0, 0.3, 0);
    this.aimTargetRing.visible = false;
    this.scene.add(this.aimTargetRing);

    // 3D Lock-On Bracket Ring around locked target
    this.lockReticle = new THREE.Group();
    const lockOuter = new THREE.Mesh(
      new THREE.RingGeometry(1.2, 1.48, 4),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    const lockInner = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.92, 24),
      new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    this.lockReticle.add(lockOuter, lockInner);
    this.lockReticle.visible = false;
    this.scene.add(this.lockReticle);

    // 3D GPS Directional Arrow above Hero / Car
    this.gpsArrowGroup = new THREE.Group();
    const arrowShape = new THREE.ConeGeometry(0.42, 1.15, 4);
    arrowShape.rotateX(Math.PI / 2);
    const arrowMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    const arrowMesh = new THREE.Mesh(arrowShape, arrowMat);
    this.gpsArrowGroup.add(arrowMesh);
    this.gpsArrowGroup.visible = false;
    this.scene.add(this.gpsArrowGroup);

    // 3D Mission Sky Beacon
    this.missionBeaconGroup = new THREE.Group();
    const colGeo = new THREE.CylinderGeometry(1.4, 2.2, 110, 16, 1, true);
    const colMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const col = new THREE.Mesh(colGeo, colMat);
    col.position.y = 55;
    const baseRing = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.6, 32),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = 0.25;
    this.missionBeaconGroup.add(col, baseRing);
    this.missionBeaconGroup.visible = false;
    this.scene.add(this.missionBeaconGroup);

    // 3D Street Racing Checkpoint Gate
    this.raceRingMesh = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.32, 12, 36),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xf59e0b,
        emissiveIntensity: 2.0,
        roughness: 0.2,
      })
    );
    this.raceRingMesh.visible = false;
    this.scene.add(this.raceRingMesh);

    this.setHero(this.currentHeroId, true);
  }

  private async loadAssetsAndBuildWorld() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    await AssetManager.preloadAll(this.renderer, maxAniso, (pct, labelAr) => {
      this.callbacks.onLoadProgress?.(Math.min(95, pct), labelAr);
    });

    if (this.disposed) return;

    if (AssetManager.envMap) {
      this.scene.environment = AssetManager.envMap;
    }

    this.city = buildGiantCity(maxAniso);
    this.scene.add(this.city.group);
    this.setTimeOfDay('day');
    this.spawnInitialWorld();
    this.worldReady = true;

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.callbacks.onLoadProgress?.(100, 'المدينة جاهزة للانطلاق!');
    this.emitHud();
  }

  private spawnInitialWorld() {
    if (!this.city) return;

    // 1. Build diverse city traffic pool (Supercars, SUVs, Sedans, Taxis, City Buses, Police, Ambulance, Fire Truck)
    const civilianSpecs: CarSpec[] = [
      ...CARS_CATALOG.filter((c) => !c.vehicleRole || c.vehicleRole === 'civilian'),
      ...TRAFFIC_EXTRA_VEHICLES,
      ...TRAFFIC_EXTRA_VEHICLES,
    ];

    const lanes: { axis: 'x' | 'z'; dir: number; roadCoord: number; laneCoord: number }[] = [];
    for (const rc of ROAD_COORDS) {
      lanes.push({ axis: 'z', dir: 1, roadCoord: rc, laneCoord: rc - LANE_OFFSET });
      lanes.push({ axis: 'z', dir: -1, roadCoord: rc, laneCoord: rc + LANE_OFFSET });
      lanes.push({ axis: 'x', dir: 1, roadCoord: rc, laneCoord: rc + LANE_OFFSET });
      lanes.push({ axis: 'x', dir: -1, roadCoord: rc, laneCoord: rc - LANE_OFFSET });
    }

    // Spawn 18 well-spaced AI traffic vehicles + 3 active emergency patrol units (no overlap!)
    const fleet: CarSpec[] = [];
    for (let i = 0; i < 16; i++) {
      fleet.push(civilianSpecs[i % civilianSpecs.length]);
    }
    fleet.push(EMERGENCY_VEHICLES.police, EMERGENCY_VEHICLES.ambulance, EMERGENCY_VEHICLES.fire_truck);

    fleet.forEach((spec, idx) => {
      const lane = lanes[(idx * 3) % lanes.length];
      // Deterministic spacing >= 28m apart in each lane
      const along = -104 + ((idx * 37) % 208);
      const x = lane.axis === 'z' ? lane.laneCoord : along;
      const z = lane.axis === 'z' ? along : lane.laneCoord;
      const yaw =
        lane.axis === 'z' ? (lane.dir > 0 ? 0 : Math.PI) : lane.dir > 0 ? Math.PI / 2 : -Math.PI / 2;

      const rig = buildRealBrandCar(spec);
      rig.root.position.set(x, 0, z);
      rig.root.rotation.y = yaw;
      this.scene.add(rig.root);

      const maxHp = Math.round(95 + spec.mass * 68);
      this.trafficCars.push({
        id: this.nextCarId++,
        rig,
        x,
        y: 0,
        z,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw,
        steerAngle: 0,
        axis: lane.axis,
        dir: lane.dir,
        laneCoord: lane.laneCoord,
        speed: spec.vehicleRole && spec.vehicleRole !== 'civilian' ? 18 : 13 + (idx % 4) * 1.8,
        currentSpeed: 12,
        role: rig.role,
        sirenOn: false,
        frozenTimer: 0,
        empTimer: 0,
        knockTimer: 0,
        waterTimer: 0,
        smokeTimer: 0,
        isBraking: false,
        mass: spec.mass,
        hp: maxHp,
        maxHp,
        wrecked: false,
        wreckTimer: 0,
      });
    });

    // Park 4 starter vehicles cleanly along the ±18 avenues near Central Plaza (zero overlap!)
    const starterParked: [CarSpec, number, number, number][] = [
      [CARS_CATALOG[0], -18 - LANE_OFFSET, 16, 0], // Ferrari 458
      [EMERGENCY_VEHICLES.police, 18 + LANE_OFFSET, 14, Math.PI],
      [EMERGENCY_VEHICLES.ambulance, -18 - LANE_OFFSET, 30, 0],
      [EMERGENCY_VEHICLES.fire_truck, 18 + LANE_OFFSET, 30, Math.PI],
    ];
    for (const [spec, sx, sz, syaw] of starterParked) {
      const rig = buildRealBrandCar(spec);
      rig.root.position.set(sx, 0, sz);
      rig.root.rotation.y = syaw;
      this.scene.add(rig.root);
      const maxHp = Math.round(105 + spec.mass * 72);
      this.trafficCars.push({
        id: this.nextCarId++,
        rig,
        x: sx,
        y: 0,
        z: sz,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: syaw,
        steerAngle: 0,
        axis: 'z',
        dir: syaw === 0 ? 1 : -1,
        laneCoord: sx,
        speed: 0,
        currentSpeed: 0,
        role: rig.role,
        sirenOn: false,
        frozenTimer: 0,
        empTimer: 0,
        knockTimer: 0,
        waterTimer: 0,
        smokeTimer: 0,
        isBraking: false,
        mass: spec.mass,
        hp: maxHp,
        maxHp,
        wrecked: false,
        wreckTimer: 0,
        userSpawned: true,
      });
    }

    // 2. Citizens walking along sidewalks
    for (let i = 0; i < 24; i++) {
      const rig = buildCartoonCitizen(i + 1);
      const angle = (i / 24) * Math.PI * 2;
      const r = 28 + (i % 4) * 16;
      const cx = Math.cos(angle) * r;
      const cz = Math.sin(angle) * r;
      rig.root.position.set(cx, 0.28, cz);
      this.scene.add(rig.root);
      this.citizens.push({
        rig,
        x: cx,
        z: cz,
        yaw: angle,
        speed: 2.8 + (i % 4) * 0.55,
        walkPhase: Math.random() * 6,
        panicTimer: 0,
        cheerTimer: 0,
        injuredTimer: 0,
        targetX: (Math.random() - 0.5) * 140,
        targetZ: (Math.random() - 0.5) * 140,
      });
    }

    // 3. Emergency staff patrolling
    for (let i = 0; i < 6; i++) {
      const rig = i < 2 ? buildCartoonPolice(i) : i < 4 ? buildFirefighter(i) : buildParamedic(i);
      const px = -30 + i * 12;
      const pz = i % 2 === 0 ? -30 : 30;
      rig.root.position.set(px, 0.28, pz);
      this.scene.add(rig.root);
      this.emergencyStaff.push({
        rig,
        x: px,
        z: pz,
        yaw: 0,
        speed: 4.4,
        walkPhase: i,
        panicTimer: 0,
        cheerTimer: 0,
        injuredTimer: 0,
        targetX: px,
        targetZ: pz,
      });
    }

    // 4. Populate city with real animated GLB creatures!
    const ambientCreatures: [string, number, number][] = [
      ['wolf', -7, 8],
      ['lion', 8, -7],
      ['trex', 34, -30],
      ['triceratops', -34, 30],
      ['parrot', -12, 14],
    ];
    for (const [cid, ax, az] of ambientCreatures) {
      this.spawnCreatureAt(cid, ax, az, false);
    }

    this.spawnThiefMission(true);
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    canvas.addEventListener('webglcontextlost', this.onContextLost);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private onContextMenu = (e: MouseEvent) => e.preventDefault();

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private onContextRestored = () => {
    this.callbacks.onContextLost(false);
  };

  private onResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.setSize(width, height);
    }
  };

  private onPointerDown = (e: PointerEvent) => {
    if (!this.started || e.target !== this.renderer.domElement) return;
    this.isDraggingCamera = true;
    this.activeTouchId = e.pointerId;
    this.dragButton = e.button;
    this.dragMoved = false;
    this.lastPointer.x = e.clientX;
    this.lastPointer.y = e.clientY;
    if (this.mode === 'driving' && this.activeCarEntity?.role === 'fire_truck' && e.button === 0) {
      this.isFiringWater = true;
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.isDraggingCamera || !this.started) return;
    if (this.activeTouchId !== null && e.pointerId !== this.activeTouchId) return;
    const dx = e.clientX - this.lastPointer.x;
    const dy = e.clientY - this.lastPointer.y;
    if (Math.hypot(dx, dy) > 4) {
      this.dragMoved = true;
    }
    this.camYaw -= dx * 0.0055;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0045, -0.58, 1.28);
    this.lastPointer.x = e.clientX;
    this.lastPointer.y = e.clientY;
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.activeTouchId !== null && e.pointerId !== this.activeTouchId) return;
    this.isFiringWater = false;
    if (!this.isDraggingCamera) return;
    this.isDraggingCamera = false;
    this.activeTouchId = null;
    if (!this.dragMoved && this.started) {
      if (this.dragButton === 0 && e.button === 0) {
        if (this.mode === 'driving') this.triggerVehicleAction();
        else this.fireWeapon();
      } else if (this.dragButton === 2 || e.button === 2) {
        this.dropBomb();
      }
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (!this.started) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

    const code = e.code;
    if (!this.keys.has(code)) {
      if (code === 'Space') {
        if (this.mode === 'driving') {
          this.triggerVehicleAction();
          if (this.activeCarEntity?.role === 'fire_truck') this.isFiringWater = true;
        } else {
          const now = performance.now();
          if (now - this.lastSpacePress < 340) {
            this.toggleFlight();
          } else if (this.mode === 'walking' && this.py <= 0.5) {
            this.pvy = 13.0;
            this.audio.playJump();
          }
          this.lastSpacePress = now;
        }
      } else if (code === 'KeyV') {
        this.toggleFlight();
      } else if (code === 'KeyE') {
        this.interactOrToggleCar();
      } else if (code === 'KeyB' || code === 'KeyQ') {
        this.dropBomb();
      } else if (code === 'KeyT') {
        this.throwCreature();
      } else if (code === 'KeyF') {
        this.triggerSuperpower();
      } else if (code === 'KeyJ') {
        if (this.mode === 'driving') this.triggerVehicleAction();
        else this.fireWeapon();
      } else if (code === 'KeyG') {
        this.toggleVehicleSiren();
      } else if (code === 'KeyH') {
        if (this.activeCarEntity?.role === 'fire_truck') this.audio.playFireAirHorn();
        else this.audio.playCarHorn();
      } else if (code === 'Digit1') this.setHero('falcon');
      else if (code === 'Digit2') this.setHero('blaze');
      else if (code === 'Digit3') this.setHero('frost');
      else if (code === 'Digit4') this.setHero('titan');
      else if (code === 'Digit5') this.setHero('volt');
    }
    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    if (e.code === 'Space') this.isFiringWater = false;
  };

  // ==================== PUBLIC API FOR REACT HUD & TABLET ====================

  public startGame(heroId: HeroId, startMissionId?: string) {
    this.started = true;
    this.setHero(heroId, true);
    if (startMissionId) {
      this.startMission(startMissionId);
    } else {
      this.audio.playRewardFanfare();
    }
  }

  public setMuted(muted: boolean) {
    this.audio.setMuted(muted);
  }

  public setGraphicsQuality(q: GraphicsQuality) {
    if (this.isSoftwareGl) {
      this.graphicsQuality = 'fast';
      return;
    }
    this.graphicsQuality = q;
    this.renderer.setPixelRatio(q === 'fast' ? 1 : Math.min(window.devicePixelRatio, 2));
    this.sunLight.castShadow = q === 'hd';
    this.onResize();
  }

  public getGraphicsQuality(): GraphicsQuality {
    return this.graphicsQuality;
  }

  public setTouchMove(x: number, y: number) {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  public setTouchDrive(steer: number, throttle: number, brake: number, boost: boolean) {
    this.touchDrive.steer = steer;
    this.touchDrive.throttle = throttle;
    this.touchDrive.brake = brake;
    this.touchDrive.boost = boost;
  }

  public setTouchVertical(ascend: boolean, descend: boolean) {
    this.touchAscend = ascend;
    this.touchDescend = descend;
  }

  public setHero(heroId: HeroId, silent = false) {
    const def = HEROES.find((h) => h.id === heroId) ?? HEROES[0];
    this.currentHeroId = def.id;
    this.currentWeaponId = def.defaultWeapon;
    this.currentBombId = def.defaultBomb;

    if (this.heroRig) this.scene.remove(this.heroRig.root);
    this.heroRig = buildCartoonHero(def);
    this.heroRig.root.position.set(this.px, this.py, this.pz);
    this.heroRig.root.rotation.y = this.playerYaw;
    this.heroRig.root.visible = this.mode !== 'driving';
    this.scene.add(this.heroRig.root);

    if (!silent) {
      this.audio.playFlightTakeoff();
      this.callbacks.onToast(`تم اختيار البطل: ${def.nameAr}`, 'gold');
    }
  }

  public setWeapon(weaponId: WeaponId) {
    this.currentWeaponId = weaponId;
    const w = WEAPONS.find((item) => item.id === weaponId);
    if (w) this.callbacks.onToast(`السلاح النشط: ${w.nameAr}`, 'info');
  }

  public setBomb(bombId: BombId) {
    this.currentBombId = bombId;
    const b = BOMBS.find((item) => item.id === bombId);
    if (b) this.callbacks.onToast(`القنبلة المختارة: ${b.nameAr}`, 'info');
  }

  public setCreature(creatureId: CreatureId) {
    this.currentCreatureId = creatureId;
    const c = CREATURES_CATALOG.find((item) => item.id === creatureId);
    if (c) this.callbacks.onToast(`جاهز للإطلاق: ${c.nameAr}`, 'info');
  }

  public setTimeOfDay(tod: TimeOfDay) {
    this.timeOfDay = tod;
    this.city?.updateAtmosphere(tod);
    if (tod === 'day') {
      this.skyColor.setHex(0x7dd3fc);
      this.sunLight.color.setHex(0xfff6e0);
      this.sunLight.intensity = 1.8;
      this.hemiLight.color.setHex(0xcbe8ff);
      this.hemiLight.groundColor.setHex(0x3f6212);
      this.hemiLight.intensity = 0.85;
      this.scene.environmentIntensity = 1.0;
      if (this.city) {
        this.city.lampGlowMaterial.emissiveIntensity = 0.4;
        this.city.windowMaterials.forEach((m) => m.emissive.setHex(0x000000));
      }
    } else if (tod === 'sunset') {
      this.skyColor.setHex(0xfb923c);
      this.sunLight.color.setHex(0xffb074);
      this.sunLight.intensity = 1.48;
      this.hemiLight.color.setHex(0xfed7aa);
      this.hemiLight.groundColor.setHex(0x4c1d95);
      this.hemiLight.intensity = 0.72;
      this.scene.environmentIntensity = 0.65;
      if (this.city) {
        this.city.lampGlowMaterial.emissiveIntensity = 2.2;
        this.city.windowMaterials.forEach((m) => m.emissive.setHex(0x552205));
      }
    } else {
      this.skyColor.setHex(0x0f172a);
      this.sunLight.color.setHex(0x93c5fd);
      this.sunLight.intensity = 0.72;
      this.hemiLight.color.setHex(0x1e3a8a);
      this.hemiLight.groundColor.setHex(0x0f172a);
      this.hemiLight.intensity = 0.6;
      this.scene.environmentIntensity = 0.3;
      if (this.city) {
        this.city.lampGlowMaterial.emissiveIntensity = 3.2;
        this.city.windowMaterials.forEach((m) => m.emissive.setHex(0x522a08));
      }
    }
    this.scene.background = this.skyColor;
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(this.skyColor);
    }
  }

  public repairCity() {
    if (!this.city) return;
    this.city.repairAllBuildings();
    this.audio.playHeal();
    this.callbacks.onToast('تم إصلاح وإعادة بناء جميع مباني المدينة!', 'gold');
  }

  public toggleFlight() {
    if (this.mode === 'driving') this.exitCar();
    if (this.mode === 'flying') {
      this.mode = 'walking';
      this.callbacks.onToast('وضع المشي على الأرض', 'info');
    } else {
      this.mode = 'flying';
      this.py = Math.max(this.py + 3.0, 5.5);
      this.pvy = 6;
      this.audio.playFlightTakeoff();
      this.callbacks.onToast('تحليق عالي مفعل! Space للصعود و C للهبوط', 'gold');
    }
  }

  public spawnRealCar(carId: string, enterImmediately: boolean) {
    const spec =
      CARS_CATALOG.find((c) => c.id === carId) ??
      Object.values(EMERGENCY_VEHICLES).find((e) => e.id === carId) ??
      CARS_CATALOG[0];
    this.spawnCarBySpec(spec, enterImmediately);
  }

  public spawnEmergencyVehicle(role: 'police' | 'ambulance' | 'fire_truck', enterImmediately = true) {
    this.spawnCarBySpec(EMERGENCY_VEHICLES[role], enterImmediately);
  }

  private spawnCarBySpec(spec: CarSpec, enterImmediately: boolean) {
    if (this.mode === 'driving') this.exitCar();

    const forwardX = Math.sin(this.camYaw);
    const forwardZ = Math.cos(this.camYaw);
    const sx = THREE.MathUtils.clamp(this.px + forwardX * 7.2, -138, 138);
    const sz = THREE.MathUtils.clamp(this.pz + forwardZ * 7.2, -138, 138);

    const rig = buildRealBrandCar(spec);
    rig.root.position.set(sx, 0, sz);
    rig.root.rotation.y = this.camYaw;
    this.scene.add(rig.root);

    const maxHp = Math.round(115 + spec.mass * 75);
    const entity: TrafficCarEntity = {
      id: this.nextCarId++,
      rig,
      x: sx,
      y: 0,
      z: sz,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: this.camYaw,
      steerAngle: 0,
      axis: 'z',
      dir: 1,
      laneCoord: sx,
      speed: 0,
      currentSpeed: 0,
      role: rig.role,
      sirenOn: rig.role !== 'civilian',
      frozenTimer: 0,
      empTimer: 0,
      knockTimer: 0,
      waterTimer: 0,
      smokeTimer: 0,
      isBraking: false,
      mass: spec.mass,
      hp: maxHp,
      maxHp,
      wrecked: false,
      wreckTimer: 0,
      userSpawned: true,
    };

    const userCars = this.trafficCars.filter((c) => c.userSpawned && c !== this.activeCarEntity);
    if (userCars.length >= 12) {
      const oldest = userCars[0];
      this.scene.remove(oldest.rig.root);
      this.trafficCars = this.trafficCars.filter((c) => c !== oldest);
    }

    this.trafficCars.push(entity);
    this.audio.playCarRev(rig.role === 'fire_truck');

    if (enterImmediately) this.enterCar(entity);
    else this.callbacks.onToast(`تم تجهيز: ${spec.brandAr} ${spec.modelAr}`, 'info');
  }

  public toggleVehicleSiren() {
    if (!this.activeCarEntity) return;
    if (this.activeCarEntity.role === 'civilian') {
      this.audio.playCarHorn();
      return;
    }
    this.activeCarEntity.sirenOn = !this.activeCarEntity.sirenOn;
    if (this.activeCarEntity.sirenOn) {
      if (this.activeCarEntity.role === 'police') this.audio.playPoliceSirenPulse(1.1);
      else if (this.activeCarEntity.role === 'ambulance') this.audio.playAmbulanceSirenPulse(1.1);
      else this.audio.playFireSirenPulse(1.1);
      this.callbacks.onToast('تم تشغيل السارينة والأضواء!', 'alert');
    } else {
      this.callbacks.onToast('تم إيقاف السارينة', 'info');
    }
  }

  public triggerVehicleAction() {
    if (!this.activeCarEntity || this.mode !== 'driving') return;
    const car = this.activeCarEntity;

    if (car.role === 'fire_truck') {
      this.fireWaterStreamFromTruck(car, this.aimPoint.x, this.aimPoint.y + 1.0, this.aimPoint.z, true);
      return;
    }

    if (this.roleActionCd > 0) return;

    if (car.role === 'police') {
      this.roleActionCd = 0.7;
      car.sirenOn = true;
      this.audio.playPoliceSirenPulse(1.2);
      this.spawnExplosionVfx(car.x, 1.4, car.z, 15, '#3b82f6');
      let caught = 0;
      for (const t of [...this.thieves]) {
        if (Math.hypot(t.x - car.x, t.z - car.z) < 22) {
          this.arrestThief(t, 150);
          caught++;
        }
      }
      if (caught === 0) {
        this.callbacks.onToast('موجة شرطة! اقترب من اللص للقبض عليه فوراً', 'info');
      }
    } else if (car.role === 'ambulance') {
      this.roleActionCd = 0.8;
      car.sirenOn = true;
      this.audio.playAmbulanceSirenPulse(1.2);
      this.audio.playHeal();
      this.spawnExplosionVfx(car.x, 1.4, car.z, 16, '#22c55e');
      let saved = 0;
      for (const c of this.citizens) {
        if (Math.hypot(c.x - car.x, c.z - car.z) < 26 && (c.panicTimer > 0 || c.injuredTimer > 0 || c.missionNeeded)) {
          this.rescueCitizen(c);
          saved++;
        }
      }
      this.energy = 100;
      if (saved > 0) {
        this.callbacks.onToast(`إسعاف بطولي! تم إنقاذ ${saved} مصاب!`, 'gold');
      } else {
        this.callbacks.onToast('اتجه للمصابين المشار إليهم للإسعاف', 'info');
      }
    } else {
      this.roleActionCd = 0.35;
      this.audio.playCarHorn();
      this.carSpeed = Math.min(82, this.carSpeed + 12);
    }
  }

  public interactOrToggleCar() {
    if (this.mode === 'driving') {
      this.exitCar();
      return;
    }

    const shop = this.findNearbyShop();
    if (shop) {
      this.callbacks.onOpenShop(shop);
      return;
    }

    let closest: TrafficCarEntity | null = null;
    let bestDist = 10.5;
    for (const car of this.trafficCars) {
      if (car.wrecked) continue;
      const dist = Math.hypot(car.x - this.px, car.z - this.pz);
      if (dist < bestDist && this.py < 8) {
        bestDist = dist;
        closest = car;
      }
    }
    if (closest) this.enterCar(closest);
    else this.callbacks.onToast('اقترب من أي سيارة أو ادخل أي محل واضغط E', 'info');
  }

  public purchaseShopItem(shopId: string, itemId: string): boolean {
    const shop = SHOPS.find((s) => s.id === shopId);
    const item = shop?.items.find((i) => i.id === itemId);
    if (!shop || !item) return false;

    if (this.score < item.price) {
      this.callbacks.onToast(`تحتاج ${item.price} نقطة لشراء ${item.nameAr}`, 'alert');
      return false;
    }

    this.score -= item.price;
    this.saveProgress();
    this.audio.playShopBuy();

    switch (item.action) {
      case 'open_showroom':
        this.callbacks.onOpenShowroom();
        break;
      case 'speed_boost':
        this.energy = 100;
        this.speedBoostTimer = 25;
        this.callbacks.onToast('طاقة كاملة 100% + سرعة خارقة لمدة 25 ثانية!', 'gold');
        break;
      case 'super_charge':
        this.energy = 100;
        this.superCd = 0;
        this.callbacks.onToast('تم شحن القوة الخارقة 100% فوراً!', 'gold');
        break;
      case 'weapon_upgrade':
        this.weaponLevel = Math.min(3, this.weaponLevel + 1);
        this.callbacks.onToast(`تمت ترقية الأسلحة للمستوى ${this.weaponLevel}!`, 'gold');
        break;
      case 'bomb_upgrade':
        this.bombLevel = Math.min(3, this.bombLevel + 1);
        this.callbacks.onToast(`تمت ترقية القنابل للمستوى ${this.bombLevel}!`, 'gold');
        break;
      case 'spawn_police':
        this.spawnEmergencyVehicle('police', true);
        break;
      case 'spawn_ambulance':
        this.spawnEmergencyVehicle('ambulance', true);
        break;
      case 'spawn_firetruck':
        this.spawnEmergencyVehicle('fire_truck', true);
        break;
      case 'spawn_pet_dog':
        this.throwCreature('wolf');
        break;
      case 'spawn_pet_lion':
        this.throwCreature('lion');
        break;
      case 'spawn_pet_trex':
        this.throwCreature('trex');
        break;
      case 'spawn_pet_ptero':
        this.throwCreature('parrot');
        break;
      case 'start_mission':
        this.openMissionBriefing('mission_heist');
        break;
      case 'call_backup':
        this.dispatchEmergencyUnitsTo(this.px, this.pz);
        break;
    }
    return true;
  }

  public dispatchEmergencyUnitsTo(tx: number, tz: number) {
    let activated = 0;
    for (const car of this.trafficCars) {
      if (car !== this.activeCarEntity && car.role !== 'civilian' && !car.wrecked) {
        car.sirenOn = true;
        activated++;
      }
    }
    if (activated === 0) {
      this.spawnCarBySpec(EMERGENCY_VEHICLES.fire_truck, false);
      this.spawnCarBySpec(EMERGENCY_VEHICLES.ambulance, false);
    }
    this.audio.playFireSirenPulse(0.95);
    this.audio.playAmbulanceSirenPulse(0.9);
    this.audio.playPoliceSirenPulse(0.85);
    this.callbacks.onToast(
      `انطلقت فرق الطوارئ نحو (${Math.round(tx)}, ${Math.round(tz)})!`,
      'alert'
    );
  }

  private findNearbyShop(): ShopDefinition | null {
    if (!this.city || this.py > 5.5) return null;
    for (const pad of this.city.shopPads) {
      const distDoor = Math.hypot(pad.entryX - this.px, pad.entryZ - this.pz);
      const distInterior = Math.hypot(pad.shop.x - this.px, pad.shop.z - this.pz);
      if (distDoor < 6.5 || distInterior < 8.0) return pad.shop;
    }
    return null;
  }

  private enterCar(car: TrafficCarEntity) {
    this.activeCarEntity = car;
    this.mode = 'driving';
    this.carSpeed = 0;
    this.carSteerAngle = 0;
    this.px = car.x;
    this.py = 0;
    this.pz = car.z;
    this.playerYaw = car.yaw;
    this.camYaw = car.yaw;
    this.camPitch = 0.22;
    this.heroRig.root.visible = false;
    this.audio.playCarRev(car.role === 'fire_truck');

    const roleHint =
      car.role === 'fire_truck'
        ? 'اضغط كليك يسار أو Space لإطلاق مدفع المياه وإطفاء الحرائق!'
        : car.role === 'ambulance'
          ? 'اقترب من المصاب واضغط Space لإسعافه!'
          : car.role === 'police'
            ? 'اضغط Space للقبض السريع على اللصوص!'
            : `تقود الآن: ${car.rig.spec.brandAr} ${car.rig.spec.model}`;
    this.callbacks.onToast(roleHint, 'gold');
  }

  private exitCar() {
    if (!this.activeCarEntity) return;
    const car = this.activeCarEntity;
    this.audio.stopEngine();
    this.px = car.x + Math.cos(car.yaw) * 3.2;
    this.pz = car.z - Math.sin(car.yaw) * 3.2;
    this.py = 0.28;
    this.carSpeed = 0;
    this.isFiringWater = false;
    this.activeCarEntity = null;
    this.mode = 'walking';
    this.heroRig.root.visible = true;
    this.heroRig.root.position.set(this.px, this.py, this.pz);
  }

  // ==================== FULL 6-MISSION SYSTEM ====================

  public openMissionBriefing(missionId?: string) {
    this.missionMgr.openBriefing(missionId);
    this.emitHud();
  }

  public abortMission() {
    this.clearMissionEntities();
    this.missionMgr.abortToFreeRoam();
    this.missionBeaconGroup.visible = false;
    this.gpsArrowGroup.visible = false;
    this.raceRingMesh.visible = false;
    this.emitHud();
  }

  public startNextMission() {
    const next = this.missionMgr.getNextMission();
    if (next) this.startMission(next.id);
  }

  public startMission(missionId?: string) {
    if (!this.worldReady) return;
    this.clearMissionEntities();

    const def = this.missionMgr.startMission(missionId);
    this.raceCheckpointIndex = 0;

    if (def.type === 'chase_thieves') {
      for (let i = 0; i < def.targetCount; i++) {
        this.spawnThiefMission(true, true);
      }
      this.spawnCarBySpec(EMERGENCY_VEHICLES.police, true);
    } else if (def.type === 'extinguish_fires') {
      const spots: [number, number][] = [
        [-44, -26],
        [44, -26],
        [0, 64],
      ];
      spots.slice(0, def.targetCount).forEach(([fx, fz]) => this.spawnFireAt(fx, fz, true));
      this.spawnCarBySpec(EMERGENCY_VEHICLES.fire_truck, true);
    } else if (def.type === 'dino_rampage') {
      this.spawnCreatureAt('trex', 24, -18, true);
      this.spawnCreatureAt('raptor', -24, -18, true);
      this.spawnCreatureAt('raptor', 18, 28, true);
      if (this.mode === 'driving') this.exitCar();
      this.toggleFlight();
    } else if (def.type === 'ambulance_rescue') {
      const patientSpots: [number, number][] = [
        [-64, -18],
        [64, -18],
        [64, 64],
        [-64, 64],
      ];
      patientSpots.slice(0, def.targetCount).forEach(([cx, cz], idx) => {
        const cit = this.citizens[idx % this.citizens.length];
        if (cit) {
          cit.x = cx;
          cit.z = cz;
          cit.injuredTimer = 999;
          cit.panicTimer = 999;
          cit.missionNeeded = true;
          if (!cit.missionBeacon) {
            const beacon = new THREE.Mesh(
              new THREE.TorusGeometry(1.4, 0.14, 8, 24),
              new THREE.MeshBasicMaterial({ color: 0xef4444 })
            );
            beacon.rotation.x = Math.PI / 2;
            beacon.position.y = 2.6;
            cit.rig.root.add(beacon);
            cit.missionBeacon = beacon;
          }
          cit.missionBeacon.visible = true;
        }
      });
      this.spawnCarBySpec(EMERGENCY_VEHICLES.ambulance, true);
    } else if (def.type === 'street_race') {
      this.spawnCarBySpec(CARS_CATALOG[0], true);
      const [rx, rz] = RACE_CHECKPOINTS[0];
      this.raceRingMesh.position.set(rx, 4.4, rz);
      this.raceRingMesh.visible = true;
    } else if (def.type === 'city_finale') {
      this.spawnFireAt(-36, -24, true);
      this.spawnFireAt(36, 24, true);
      this.spawnThiefMission(true, true);
      this.spawnThiefMission(true, true);
      this.spawnCreatureAt('trex', 0, -48, true);
    }

    this.audio.playRewardFanfare();
    this.callbacks.onToast(`بدأت المهمة: ${def.titleAr}! اتبع السهم الذهبي`, 'gold');
    this.emitHud();
  }

  private clearMissionEntities() {
    for (const t of [...this.thieves]) {
      if (t.isMissionTarget) {
        this.scene.remove(t.rig.root);
        if (t.car) this.scene.remove(t.car.root);
      }
    }
    this.thieves = this.thieves.filter((t) => !t.isMissionTarget);

    for (const f of [...this.fires]) {
      if (f.isMissionTarget) this.scene.remove(f.group);
    }
    this.fires = this.fires.filter((f) => !f.isMissionTarget);

    for (const c of [...this.creatures]) {
      if (c.isMissionTarget) this.scene.remove(c.rig.root);
    }
    this.creatures = this.creatures.filter((c) => !c.isMissionTarget);

    for (const cit of this.citizens) {
      cit.missionNeeded = false;
      if (cit.missionBeacon) cit.missionBeacon.visible = false;
    }
    this.raceRingMesh.visible = false;
  }

  private getCurrentMissionObjective(): { labelAr: string; x: number | null; z: number | null } {
    const m = this.missionMgr.activeMission;
    if (!m || this.missionMgr.phase !== 'active') {
      return { labelAr: '', x: null, z: null };
    }
    if (m.type === 'street_race') {
      const cp = RACE_CHECKPOINTS[this.raceCheckpointIndex % RACE_CHECKPOINTS.length];
      return {
        labelAr: `نقطة السباق ${this.raceCheckpointIndex + 1} من ${m.targetCount}`,
        x: cp[0],
        z: cp[1],
      };
    }
    if (m.type === 'ambulance_rescue') {
      const target = this.citizens.find((c) => c.missionNeeded);
      return target
        ? { labelAr: 'توجه لإنقاذ المصاب بالإسعاف', x: target.x, z: target.z }
        : { labelAr: 'اكتمل الإنقاذ!', x: null, z: null };
    }
    if (m.type === 'extinguish_fires') {
      const f = this.fires.find((item) => item.isMissionTarget) ?? this.fires[0];
      return f
        ? { labelAr: 'أطفئ الحريق بمدفع المياه أو الجليد', x: f.x, z: f.z }
        : { labelAr: 'أطفئت كل الحرائق', x: null, z: null };
    }
    if (m.type === 'dino_rampage') {
      const c = this.creatures.find((item) => item.isMissionTarget);
      return c
        ? { labelAr: `هدّئ ${c.nameAr} بالأسلحة أو القنابل`, x: c.x, z: c.z }
        : { labelAr: 'تمت السيطرة على الديناصورات', x: null, z: null };
    }
    if (m.type === 'chase_thieves') {
      const t = this.thieves[0];
      return t
        ? { labelAr: 'طارد اللص وأوقفه', x: t.x, z: t.z }
        : { labelAr: 'تم القبض على اللصوص', x: null, z: null };
    }
    // city_finale priority: fire -> thief -> trex
    const f = this.fires.find((item) => item.isMissionTarget);
    if (f) return { labelAr: 'أطفئ حرائق الطوارئ', x: f.x, z: f.z };
    const t = this.thieves.find((item) => item.isMissionTarget) ?? this.thieves[0];
    if (t) return { labelAr: 'أوقف لصوص الطوارئ', x: t.x, z: t.z };
    const d = this.creatures.find((item) => item.isMissionTarget);
    if (d) return { labelAr: `أوقف ${d.nameAr}`, x: d.x, z: d.z };
    return { labelAr: 'المهمة مكتملة!', x: null, z: null };
  }

  private advanceMissionObjective(delta = 1) {
    if (this.missionMgr.phase !== 'active') return;
    const status = this.missionMgr.advanceProgress(delta);
    if (status === 'victory') {
      const bonus = this.missionMgr.earnedBonus;
      this.score += bonus;
      this.saveProgress();
      this.audio.playMissionVictory();
      this.missionBeaconGroup.visible = false;
      this.gpsArrowGroup.visible = false;
      this.raceRingMesh.visible = false;
      this.callbacks.onToast(
        `أحسنت يا بطل! نجحت المهمة (+${bonus} نقطة)!`,
        'gold'
      );
    }
  }

  private rescueCitizen(c: CitizenEntity) {
    const wasMission = Boolean(c.missionNeeded);
    c.panicTimer = 0;
    c.injuredTimer = 0;
    c.cheerTimer = 4.0;
    c.missionNeeded = false;
    if (c.missionBeacon) c.missionBeacon.visible = false;
    this.citizensRescued += 1;
    this.score += 100;
    this.saveProgress();
    this.audio.playHeal();
    this.spawnExplosionVfx(c.x, 1.2, c.z, 7, '#22c55e');
    if (wasMission && this.missionMgr.activeMission?.type === 'ambulance_rescue') {
      this.advanceMissionObjective(1);
    }
  }

  // ==================== MULTI-TARGET LOCK-ON & AIMING ====================

  private getTargetPosition(ref: TargetRef): THREE.Vector3 {
    if (ref.kind === 'thief') return _v1.set(ref.thief.x, ref.thief.y + 1.2, ref.thief.z);
    if (ref.kind === 'creature') return _v1.set(ref.creature.x, ref.creature.y + ref.creature.rig.height * 0.55, ref.creature.z);
    if (ref.kind === 'car') return _v1.set(ref.car.x, ref.car.y + ref.car.rig.height * 0.5, ref.car.z);
    return _v1.set(ref.building.x, Math.min(ref.building.h * 0.5, Math.max(4, this.py)), ref.building.z);
  }

  private updateAimPoint() {
    this.camera.getWorldPosition(_rayOrigin);
    this.camera.getWorldDirection(_rayDir);

    let tHit = 140;
    if (_rayDir.y < -0.02) {
      const tGround = (0.28 - _rayOrigin.y) / _rayDir.y;
      if (tGround > 1 && tGround < tHit) tHit = tGround;
    }

    let bestRef: TargetRef | null = null;
    let bestScore = Infinity;
    let bestPos = new THREE.Vector3();

    const consider = (ref: TargetRef, tx: number, ty: number, tz: number, radius: number, priorityBoost = 0) => {
      _v2.set(tx - _rayOrigin.x, ty - _rayOrigin.y, tz - _rayOrigin.z);
      const proj = _v2.dot(_rayDir);
      if (proj < 2.5 || proj > 165) return;
      const perpSq = Math.max(0, _v2.lengthSq() - proj * proj);
      const maxCone = radius + 3.2 + proj * 0.06;
      if (perpSq < maxCone * maxCone) {
        const score = Math.sqrt(perpSq) - priorityBoost;
        if (score < bestScore) {
          bestScore = score;
          bestRef = ref;
          bestPos.set(tx, ty, tz);
          tHit = proj;
        }
      }
    };

    for (const t of this.thieves) {
      consider({ kind: 'thief', thief: t }, t.x, t.y + 1.2, t.z, t.car ? 2.4 : 1.4, 1.5);
    }
    for (const c of this.creatures) {
      consider({ kind: 'creature', creature: c }, c.x, c.y + c.rig.height * 0.5, c.z, c.rig.boundingRadius + 0.8, 1.0);
    }
    for (const car of this.trafficCars) {
      if (car === this.activeCarEntity || car.wrecked) continue;
      consider({ kind: 'car', car }, car.x, car.y + car.rig.height * 0.5, car.z, car.rig.halfLength * 0.9, 0.5);
    }
    if (this.city) {
      for (const b of this.city.destructibleBuildings) {
        if (b.collapsed) continue;
        const aimY = THREE.MathUtils.clamp(this.py + 2, 4, b.h * 0.85);
        consider({ kind: 'building', building: b }, b.x, aimY, b.z, b.w * 0.55, -1.2);
      }
    }

    this.lockedTarget = bestRef;

    if (bestRef) {
      this.aimPoint.copy(bestPos);
      const targetRef = bestRef as TargetRef;
      const key =
        targetRef.kind === 'thief'
          ? `t${targetRef.thief.id}`
          : targetRef.kind === 'creature'
            ? `c${targetRef.creature.id}`
            : targetRef.kind === 'car'
              ? `v${targetRef.car.id}`
              : `b${targetRef.building.id}`;
      if (key !== this.lastLockedKey && this.started) {
        this.lastLockedKey = key;
        this.audio.playLockOn();
      }
      this.lockReticle.visible = this.started;
      this.lockReticle.position.copy(bestPos);
      this.lockReticle.lookAt(this.camera.position);
      this.lockReticle.rotation.z = this.clock.elapsedTime * 2.5;
    } else {
      this.lastLockedKey = '';
      this.lockReticle.visible = false;
      this.aimPoint.copy(_rayOrigin).addScaledVector(_rayDir, tHit);
      this.aimPoint.y = Math.max(0.28, this.aimPoint.y);
    }

    const showRing =
      this.started &&
      (this.mode === 'walking' ||
        this.mode === 'flying' ||
        (this.mode === 'driving' && this.activeCarEntity?.role === 'fire_truck'));
    this.aimTargetRing.visible = showRing;
    if (showRing) {
      this.aimTargetRing.position.set(this.aimPoint.x, Math.max(0.32, this.aimPoint.y + 0.08), this.aimPoint.z);
      const mat = this.aimTargetRing.material as THREE.MeshBasicMaterial;
      mat.color.setHex(
        bestRef ? 0xfacc15 : this.mode === 'driving' ? 0x38bdf8 : this.mode === 'flying' ? 0xf59e0b : 0x38bdf8
      );
    }
  }

  private buildLockedTargetInfo(): LockedTargetInfo | null {
    if (!this.lockedTarget || !this.started) return null;
    const t = this.lockedTarget;
    if (t.kind === 'thief') {
      return {
        kind: 'thief',
        nameAr: t.thief.car ? 'لص في سيارة هرب' : 'لص هارب',
        sizeLabelAr: t.thief.car ? 'مركبة' : 'بشري',
        hp: Math.max(0, Math.round(t.thief.hp)),
        maxHp: t.thief.maxHp,
        distanceMeters: Math.round(Math.hypot(t.thief.x - this.px, t.thief.z - this.pz)),
      };
    }
    if (t.kind === 'creature') {
      return {
        kind: 'creature',
        nameAr: t.creature.nameAr,
        sizeLabelAr: t.creature.sizeLabelAr,
        hp: Math.max(0, Math.round(t.creature.hp)),
        maxHp: t.creature.maxHp,
        distanceMeters: Math.round(Math.hypot(t.creature.x - this.px, t.creature.z - this.pz)),
      };
    }
    if (t.kind === 'car') {
      return {
        kind: 'car',
        nameAr: `${t.car.rig.spec.brandAr} ${t.car.rig.spec.modelAr}`,
        sizeLabelAr: t.car.mass >= 4 ? 'ضخمة' : t.car.mass >= 2.2 ? 'دفع رباعي' : 'خفيفة',
        hp: Math.max(0, Math.round(t.car.hp)),
        maxHp: t.car.maxHp,
        distanceMeters: Math.round(Math.hypot(t.car.x - this.px, t.car.z - this.pz)),
      };
    }
    return {
      kind: 'building',
      nameAr: t.building.nameAr,
      sizeLabelAr: t.building.sizeLabelAr,
      hp: Math.max(0, Math.round(t.building.hp)),
      maxHp: t.building.maxHp,
      distanceMeters: Math.round(Math.hypot(t.building.x - this.px, t.building.z - this.pz)),
    };
  }

  // ==================== 8 SPECIALIZED/GUIDED WEAPONS & 5 BOMBS ====================

  public fireWeapon() {
    if (this.weaponCd > 0) return;
    const w = WEAPONS.find((item) => item.id === this.currentWeaponId) ?? WEAPONS[0];
    this.weaponCd = w.cooldown / (1 + (this.weaponLevel - 1) * 0.4);
    this.audio.playWeapon(w.id);

    const startX = this.px + Math.sin(this.camYaw) * 0.95;
    const startY = this.py + (this.mode === 'driving' ? 1.8 : 1.42);
    const startZ = this.pz + Math.cos(this.camYaw) * 0.95;

    let dx = this.aimPoint.x - startX;
    let dy = this.aimPoint.y - startY;
    let dz = this.aimPoint.z - startZ;
    const len = Math.hypot(dx, dy, dz) || 1;
    dx /= len;
    dy /= len;
    dz /= len;

    if (this.mode === 'walking') {
      this.playerYaw = Math.atan2(dx, dz);
    }

    // Chain-Lightning Gun hits instantly with jagged 3D lightning arcs!
    if (w.id === 'lightning_gun') {
      this.fireChainLightning(startX, startY, startZ, this.aimPoint.x, this.aimPoint.y, this.aimPoint.z, w);
      return;
    }

    // Build visual projectile tailored to weapon type
    let mesh: THREE.Object3D;
    if (w.id === 'missile') {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.16, 1.3, 8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 })
      );
      const tip = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.45, 8),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      tip.position.y = 0.85;
      const flame = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xf97316 })
      );
      flame.position.y = -0.75;
      grp.add(body, tip, flame);
      mesh = grp;
    } else if (w.id === 'minigun') {
      mesh = new THREE.Mesh(this.bulletGeo, new THREE.MeshBasicMaterial({ color: w.color }));
    } else if (w.id === 'gravity' || w.id === 'plasma') {
      mesh = new THREE.Mesh(
        new THREE.SphereGeometry(w.id === 'gravity' ? 0.45 : 0.34, 12, 10),
        new THREE.MeshBasicMaterial({ color: w.color })
      );
    } else {
      mesh = new THREE.Mesh(this.laserGeo, new THREE.MeshBasicMaterial({ color: w.color }));
    }

    mesh.position.set(startX, startY, startZ);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz));
    this.scene.add(mesh);

    this.projectiles.push({
      mesh,
      weaponId: w.id,
      x: startX,
      y: startY,
      z: startZ,
      vx: dx * w.speed,
      vy: dy * w.speed,
      vz: dz * w.speed,
      speed: w.speed,
      life: w.guided ? 3.4 : 1.9,
      guided: Boolean(w.guided),
      target: w.guided ? this.lockedTarget : null,
      smokeCd: 0,
    });
  }

  private fireChainLightning(
    sx: number,
    sy: number,
    sz: number,
    tx: number,
    ty: number,
    tz: number,
    w: (typeof WEAPONS)[number]
  ) {
    const drawArc = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, colorHex: number) => {
      const pts: THREE.Vector3[] = [];
      const steps = 8;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const jitter = s === 0 || s === steps ? 0 : 0.75;
        pts.push(
          new THREE.Vector3(
            THREE.MathUtils.lerp(x1, x2, t) + (Math.random() - 0.5) * jitter,
            THREE.MathUtils.lerp(y1, y2, t) + (Math.random() - 0.5) * jitter,
            THREE.MathUtils.lerp(z1, z2, t) + (Math.random() - 0.5) * jitter
          )
        );
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color: colorHex });
      const line = new THREE.Line(geo, mat);
      this.scene.add(line);
      this.lightningArcs.push({ line, life: 0.2 });
    };

    drawArc(sx, sy, sz, tx, ty, tz, 0xfef08a);
    this.applyDirectImpact(tx, ty, tz, w.damage, w.knockbackForce, w, tx - sx, tz - sz);

    // Chain to up to 2 additional nearby targets within 18m!
    let jumps = 0;
    for (const t of [...this.thieves]) {
      if (jumps >= 2) break;
      if (Math.hypot(t.x - tx, t.z - tz) < 18 && Math.hypot(t.x - tx, t.z - tz) > 1.5) {
        drawArc(tx, ty, tz, t.x, t.y + 1.2, t.z, 0x38bdf8);
        this.damageThief(t, w.damage * 0.85, false, w.empSec ?? 4);
        jumps++;
      }
    }
    for (const car of this.trafficCars) {
      if (jumps >= 3) break;
      if (car === this.activeCarEntity || car.wrecked) continue;
      const d = Math.hypot(car.x - tx, car.z - tz);
      if (d < 18 && d > 1.5) {
        drawArc(tx, ty, tz, car.x, car.y + 1.0, car.z, 0x38bdf8);
        this.damageVehicle(car, w.damage * w.vehicleDamageMult, w.knockbackForce, car.x - tx, car.z - tz, 0, w.empSec ?? 5);
        jumps++;
      }
    }
  }

  public dropBomb(overrideId?: BombId, offsetAngle = 0) {
    if (!overrideId && this.bombCd > 0) return;
    const b = BOMBS.find((item) => item.id === (overrideId ?? this.currentBombId)) ?? BOMBS[0];
    if (!overrideId) this.bombCd = b.cooldown;

    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.85 });
    const glowMat = new THREE.MeshBasicMaterial({ color: b.color });
    const sphere = new THREE.Mesh(this.bombSphereGeo, bodyMat);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 8, 16), glowMat);
    const fuse = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), glowMat);
    fuse.position.y = 0.5;
    group.add(sphere, band, fuse);

    const startX = this.px + Math.sin(this.camYaw + offsetAngle) * 1.1;
    const startY = this.py + (this.mode === 'flying' ? 0.6 : 1.75);
    const startZ = this.pz + Math.cos(this.camYaw + offsetAngle) * 1.1;
    group.position.set(startX, startY, startZ);
    this.scene.add(group);

    let vx: number;
    let vy: number;
    let vz: number;

    if (offsetAngle !== 0) {
      const yaw = this.camYaw + offsetAngle;
      vx = Math.sin(yaw) * 24;
      vz = Math.cos(yaw) * 24;
      vy = this.mode === 'flying' ? -4 : 11;
    } else {
      const gravity = 28;
      const dx = this.aimPoint.x - startX;
      const dz = this.aimPoint.z - startZ;
      const dy = this.aimPoint.y - startY;
      const horizDist = Math.hypot(dx, dz);
      const flightTime = THREE.MathUtils.clamp(
        this.mode === 'flying' ? Math.max(0.42, Math.sqrt(Math.max(1, startY) / 14) * 0.72) : horizDist / 26,
        0.36,
        1.75
      );
      vx = dx / flightTime;
      vz = dz / flightTime;
      vy = (dy + 0.5 * gravity * flightTime * flightTime) / flightTime;
      vy = THREE.MathUtils.clamp(vy, -24, 24);
    }

    const mult = 1 + (this.bombLevel - 1) * 0.25;
    this.bombs.push({
      mesh: group,
      bombId: b.id,
      x: startX,
      y: startY,
      z: startZ,
      vx,
      vy,
      vz,
      radius: b.radius * mult,
      force: b.force * mult,
      damage: b.damage * mult,
      color: b.color,
    });
  }

  public throwCreature(overrideId?: CreatureId, angleOffset = 0, silentToast = false) {
    if (!overrideId && this.creatureCd > 0) return;
    const def =
      CREATURES_CATALOG.find((c) => c.id === (overrideId ?? this.currentCreatureId)) ??
      CREATURES_CATALOG[0];
    if (!overrideId) this.creatureCd = 0.45;

    if (this.creatures.length >= 18) {
      const oldestIdx = this.creatures.findIndex((c) => !c.isMissionTarget && c.life < 5000);
      const removed = this.creatures.splice(oldestIdx >= 0 ? oldestIdx : 0, 1)[0];
      if (removed) this.scene.remove(removed.rig.root);
    }

    const launchYaw = this.camYaw + angleOffset;
    const fx = Math.sin(launchYaw);
    const fz = Math.cos(launchYaw);
    const startX = this.px + fx * 3.5;
    const startY = this.py + (this.mode === 'flying' ? 0.6 : 1.8);
    const startZ = this.pz + fz * 3.5;

    this.spawnCreatureAt(def.id, startX, startZ, false, {
      startY,
      vx: fx * 18,
      vy: def.canFly ? 6 : this.mode === 'flying' ? -2 : 9,
      vz: fz * 18,
      yaw: launchYaw,
      landed: Boolean(def.canFly),
      life: 75,
    });

    if (!silentToast) {
      this.audio.playAnimalSound(def.id);
      this.callbacks.onToast(`انطلق ${def.nameAr} بمجسمه الحقيقي إلى المدينة!`, 'gold');
    }
  }

  private spawnCreatureAt(
    creatureId: string,
    x: number,
    z: number,
    isMissionTarget: boolean,
    launch?: { startY: number; vx: number; vy: number; vz: number; yaw: number; landed: boolean; life: number }
  ) {
    const def = CREATURES_CATALOG.find((c) => c.id === creatureId) ?? CREATURES_CATALOG[0];
    const rig = buildCartoonCreature(def);
    const y = launch ? launch.startY : def.canFly ? 26 + Math.random() * 10 : 0.28;
    const yaw = launch ? launch.yaw : Math.random() * Math.PI * 2;
    rig.root.position.set(x, y, z);
    rig.root.rotation.y = yaw;
    this.scene.add(rig.root);

    // True size-based HP & Mass calibration!
    const h = def.targetHeight;
    const mass = h >= 4.5 ? 9.0 : h >= 3.0 ? 5.2 : h >= 1.7 ? 2.2 : h >= 1.2 ? 1.45 : 0.75;
    const maxHp = Math.round(35 + h * 75);
    const sizeLabelAr = h >= 4.2 ? 'عملاق جداً' : h >= 2.6 ? 'ضخم' : h >= 1.5 ? 'متوسط' : 'صغير';

    this.creatures.push({
      id: this.nextCreatureId++,
      rig,
      creatureId: def.id,
      nameAr: def.nameAr,
      sizeLabelAr,
      x,
      y,
      z,
      vx: launch ? launch.vx : 0,
      vy: launch ? launch.vy : 0,
      vz: launch ? launch.vz : 0,
      yaw,
      speed: def.speed * (launch ? 1 : 0.7),
      mass,
      hp: maxHp,
      maxHp,
      frozenTimer: 0,
      empTimer: 0,
      knockTimer: 0,
      landed: launch ? launch.landed : true,
      walkPhase: Math.random() * 6,
      life: launch ? launch.life : 9999,
      soundTimer: 6 + Math.random() * 12,
      agitatedTimer: isMissionTarget ? 999 : 0,
      isMissionTarget,
    });
  }

  public throwCreatureHerd(creatureId: CreatureId, count = 3) {
    this.currentCreatureId = creatureId;
    const def = CREATURES_CATALOG.find((c) => c.id === creatureId) ?? CREATURES_CATALOG[0];
    this.audio.playAnimalSound(def.id);
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * 0.44;
      this.throwCreature(creatureId, offset, true);
    }
    this.callbacks.onToast(`انطلق قطيع من ${count} × ${def.nameAr}!`, 'gold');
  }

  public triggerSuperpower() {
    if (this.superCd > 0) {
      this.callbacks.onToast('جاري شحن القوة الخارقة...', 'info');
      return;
    }
    this.superCd = 4.0;
    this.energy = Math.max(0, this.energy - 35);
    this.audio.playSuperpower();

    const hero = HEROES.find((h) => h.id === this.currentHeroId) ?? HEROES[0];

    if (hero.id === 'blaze') {
      for (let i = 0; i < 6; i++) this.dropBomb('fire', (i / 6) * Math.PI * 2);
      this.callbacks.onToast('عاصفة النيازك النارية!', 'gold');
    } else if (hero.id === 'frost') {
      this.spawnExplosionVfx(this.px, this.py + 1, this.pz, 28, '#67e8f9');
      for (const t of [...this.thieves]) {
        if (Math.hypot(t.x - this.px, t.z - this.pz) < 48) {
          this.damageThief(t, 60, true, 0);
        }
      }
      for (const f of [...this.fires]) {
        if (Math.hypot(f.x - this.px, f.z - this.pz) < 45) this.extinguishFire(f, true);
      }
      this.callbacks.onToast('عاصفة التجميد الكبرى!', 'gold');
    } else if (hero.id === 'titan') {
      this.detonateAt(this.px, Math.max(0.5, this.py), this.pz, 32, 65, 180, '#4ade80', {
        empSec: 0,
        igniteFire: false,
        buildingDamageMult: 1.8,
      });
      this.callbacks.onToast('زلزال العملاق الخارق!', 'gold');
    } else if (hero.id === 'volt') {
      if (this.thieves.length === 0) {
        this.detonateAt(this.aimPoint.x, 1, this.aimPoint.z, 22, 42, 120, '#fde047', {
          empSec: 6,
          igniteFire: false,
          buildingDamageMult: 1.0,
        });
      } else {
        for (const t of [...this.thieves]) {
          this.detonateAt(t.x, t.y + 1, t.z, 18, 36, 110, '#fde047', {
            empSec: 6,
            igniteFire: false,
            buildingDamageMult: 0.9,
          });
        }
      }
      this.callbacks.onToast('عاصفة الصواعق الكهربائية!', 'gold');
    } else {
      this.detonateAt(this.px, this.py + 1, this.pz, 24, 52, 130, '#38bdf8', {
        empSec: 0,
        igniteFire: false,
        buildingDamageMult: 1.1,
      });
      this.pvx = Math.sin(this.camYaw) * 75;
      this.pvz = Math.cos(this.camYaw) * 75;
      this.callbacks.onToast('انطلاقة الصقر الصاروخية!', 'gold');
    }
  }

  public spawnThiefMission(silent = false, isMissionTarget = false) {
    if (!isMissionTarget && this.thieves.length >= 3) {
      if (!silent) this.callbacks.onToast('هناك لصوص نشطون بالفعل على الخريطة!', 'alert');
      return;
    }

    const spot = SHOPS[this.nextThiefId % SHOPS.length] ?? SHOPS[0];
    const rig = buildCartoonThief(this.nextThiefId);
    const sx = spot.x + (Math.random() - 0.5) * 14;
    const sz = spot.doorZ + (spot.doorZ > spot.z ? 8 : -8);

    rig.root.position.set(sx, 0.28, sz);
    this.scene.add(rig.root);

    let getawayCar: CarRig | undefined;
    if (isMissionTarget || this.nextThiefId % 2 === 0) {
      const fastCars = CARS_CATALOG.filter((c) => c.category === 'supercar' || c.category === 'sport');
      const spec = fastCars[this.nextThiefId % fastCars.length];
      getawayCar = buildRealBrandCar(spec);
      getawayCar.root.position.set(sx, 0, sz);
      this.scene.add(getawayCar.root);
      rig.root.visible = false;
    }

    const maxHp = getawayCar ? 120 : 65;
    this.thieves.push({
      id: this.nextThiefId++,
      rig,
      car: getawayCar,
      x: sx,
      y: 0,
      z: sz,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.random() * Math.PI * 2,
      hp: maxHp,
      maxHp,
      frozenTimer: 0,
      empTimer: 0,
      knockTimer: 0,
      walkPhase: 0,
      robberyPlace: spot.nameAr,
      isMissionTarget,
    });

    if (!silent) {
      this.audio.playPoliceSirenPulse(1.1);
      this.callbacks.onToast(
        getawayCar
          ? `إنذار شرطة! لص يهرب بسيارة سريعة أمام ${spot.nameAr}!`
          : `إنذار شرطة! لص سرق ${spot.nameAr} ويهرب!`,
        'alert'
      );
    }
  }

  // ==================== FIRES & WATER CANNON ====================

  private spawnFireAt(x: number, z: number, isMissionTarget = false) {
    if (!isMissionTarget) {
      for (const existing of this.fires) {
        if (Math.hypot(existing.x - x, existing.z - z) < 5.5) {
          existing.intensity = Math.min(1.4, existing.intensity + 0.5);
          return;
        }
      }
      if (this.fires.length >= 8) {
        const oldest = this.fires.find((f) => !f.isMissionTarget);
        if (oldest) {
          this.scene.remove(oldest.group);
          this.fires = this.fires.filter((f) => f.id !== oldest.id);
        }
      }
    }

    const group = new THREE.Group();
    group.position.set(x, 0.25, z);
    const flameTex = getSoftFlameTexture();
    const smokeTex = getSoftSmokeTexture();
    const flames: THREE.Sprite[] = [];
    const smokes: { sprite: THREE.Sprite; offset: number }[] = [];

    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: flameTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      const ang = (i / 5) * Math.PI * 2;
      sp.position.set(Math.cos(ang) * 0.9, 1.4 + (i % 2) * 0.6, Math.sin(ang) * 0.9);
      sp.scale.set(3.2, 4.2, 1);
      group.add(sp);
      flames.push(sp);
    }
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0.55, depthWrite: false })
      );
      sp.position.set((Math.random() - 0.5) * 1.5, 3.2 + i * 2.2, (Math.random() - 0.5) * 1.5);
      sp.scale.set(3.8, 3.8, 1);
      group.add(sp);
      smokes.push({ sprite: sp, offset: i * 1.4 });
    }

    this.scene.add(group);
    this.fires.push({
      id: this.nextFireId++,
      group,
      flames,
      smokes,
      x,
      y: 0.25,
      z,
      intensity: 1.0,
      age: 0,
      isMissionTarget,
    });

    for (const cit of this.citizens) {
      if (!cit.missionNeeded && Math.hypot(cit.x - x, cit.z - z) < 28) {
        cit.panicTimer = 9;
        cit.injuredTimer = 14;
      }
    }
    for (const car of this.trafficCars) {
      if (car !== this.activeCarEntity && car.role !== 'civilian' && !car.wrecked) {
        car.sirenOn = true;
      }
    }
  }

  private extinguishFire(fire: FireEntity, byPlayer: boolean) {
    const wasMission = Boolean(fire.isMissionTarget);
    this.scene.remove(fire.group);
    this.fires = this.fires.filter((f) => f.id !== fire.id);
    this.spawnExplosionVfx(fire.x, 1.2, fire.z, 8, '#bae6fd');

    if (byPlayer) {
      this.firesExtinguished += 1;
      this.score += 120;
      this.saveProgress();
      this.audio.playRewardFanfare();
      this.callbacks.onToast('بطل الإطفاء! تم إخماد الحريق بنجاح +120 نقطة', 'gold');
    }
    if (
      wasMission &&
      (this.missionMgr.activeMission?.type === 'extinguish_fires' ||
        this.missionMgr.activeMission?.type === 'city_finale')
    ) {
      this.advanceMissionObjective(1);
    }
  }

  private fireWaterStreamFromTruck(
    car: TrafficCarEntity,
    tx: number,
    ty: number,
    tz: number,
    fromPlayer: boolean
  ) {
    if (fromPlayer && this.waterCd > 0) return;
    if (fromPlayer) this.waterCd = 0.065;
    this.audio.playWaterSpray();

    const nozX = car.x + Math.sin(car.yaw) * 2.4;
    const nozY = car.y + 3.1;
    const nozZ = car.z + Math.cos(car.yaw) * 2.4;

    const dx = tx - nozX;
    const dy = ty - nozY;
    const dz = tz - nozZ;
    const horiz = Math.hypot(dx, dz) || 1;
    const flightT = THREE.MathUtils.clamp(horiz / 32, 0.35, 1.15);

    if (car.rig.waterTurret) {
      car.rig.waterTurret.rotation.y = Math.atan2(dx, dz) - car.yaw;
    }

    for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(this.waterDropGeo, this.waterDropMat);
      m.position.set(nozX, nozY, nozZ);
      this.scene.add(m);
      this.waterDrops.push({
        mesh: m,
        x: nozX,
        y: nozY,
        z: nozZ,
        vx: dx / flightT + (Math.random() - 0.5) * 1.8,
        vy: (dy + 0.5 * 18 * flightT * flightT) / flightT + (Math.random() - 0.5) * 1.2,
        vz: dz / flightT + (Math.random() - 0.5) * 1.8,
        life: 1.5,
        fromPlayer,
      });
    }
  }

  // ==================== SIZE-SCALED DAMAGE, DESTRUCTION & EXPLOSIONS ====================

  private spawnExplosionVfx(x: number, y: number, z: number, radius: number, colorHex: string) {
    const ring = new THREE.Mesh(
      this.ringGeo,
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, Math.max(0.28, y), z);
    this.scene.add(ring);

    const core = new THREE.Mesh(
      this.bombSphereGeo,
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 })
    );
    core.position.set(x, Math.max(0.8, y + 0.5), z);
    this.scene.add(core);

    const sparks: { mesh: THREE.Mesh; vx: number; vy: number; vz: number }[] = [];
    const sparkColors = [colorHex, '#facc15', '#f97316', '#ffffff'];
    for (let i = 0; i < 12; i++) {
      const sm = new THREE.Mesh(
        this.sparkGeo,
        new THREE.MeshBasicMaterial({ color: sparkColors[i % sparkColors.length] })
      );
      sm.position.set(x, Math.max(0.8, y + 0.5), z);
      this.scene.add(sm);
      const ang = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 8 + Math.random() * 14;
      sparks.push({ mesh: sm, vx: Math.cos(ang) * spd, vy: 8 + Math.random() * 14, vz: Math.sin(ang) * spd });
    }
    this.explosions.push({ ring, core, sparks, age: 0, maxAge: 0.72, maxRadius: radius });
  }

  private spawnDebrisChunks(x: number, y: number, z: number, count: number, colorHex = 0x64748b) {
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.88 });
    for (let i = 0; i < count; i++) {
      if (this.debris.length > 70) break;
      const m = new THREE.Mesh(this.debrisGeo, mat);
      m.position.set(x + (Math.random() - 0.5) * 3, Math.max(0.5, y), z + (Math.random() - 0.5) * 3);
      m.scale.setScalar(0.6 + Math.random() * 0.8);
      this.scene.add(m);
      this.debris.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 18,
        vy: 6 + Math.random() * 16,
        vz: (Math.random() - 0.5) * 18,
        rx: (Math.random() - 0.5) * 10,
        rz: (Math.random() - 0.5) * 10,
        life: 1.6,
      });
    }
  }

  private spawnVortexAt(x: number, y: number, z: number, radius: number, force: number, damage: number, color: string, duration: number, isBlackhole: boolean) {
    const group = new THREE.Group();
    group.position.set(x, Math.max(1.8, y), z);
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(isBlackhole ? 1.4 : 0.85, 16, 14),
      new THREE.MeshBasicMaterial({ color: isBlackhole ? 0x020617 : color })
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(isBlackhole ? 2.6 : 1.7, 0.2, 8, 28),
      new THREE.MeshBasicMaterial({ color })
    );
    ring.rotation.x = Math.PI / 2;
    group.add(core, ring);
    this.scene.add(group);
    this.vortices.push({
      group,
      core,
      ring,
      x,
      y: Math.max(1.8, y),
      z,
      radius,
      force,
      damage,
      color,
      life: duration,
      maxLife: duration,
      isBlackhole,
    });
  }

  private applyDirectImpact(
    x: number,
    y: number,
    z: number,
    dmg: number,
    force: number,
    w: (typeof WEAPONS)[number],
    dirX: number,
    dirZ: number
  ) {
    const dLen = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / dLen;
    const nz = dirZ / dLen;

    for (const t of [...this.thieves]) {
      if (Math.hypot(t.x - x, t.z - z) < w.splashRadius + 2.5) {
        this.damageThief(t, dmg, Boolean(w.freezeSec), w.empSec ?? 0, nx * force, nz * force);
      }
    }
    for (const c of [...this.creatures]) {
      if (Math.hypot(c.x - x, c.z - z) < w.splashRadius + c.rig.boundingRadius) {
        this.damageCreature(c, dmg * w.creatureDamageMult, force, nx, nz, w.freezeSec ?? 0);
      }
    }
    for (const car of this.trafficCars) {
      if (car === this.activeCarEntity || car.wrecked) continue;
      if (Math.hypot(car.x - x, car.z - z) < w.splashRadius + car.rig.halfLength) {
        this.damageVehicle(car, dmg * w.vehicleDamageMult, force, nx, nz, w.freezeSec ?? 0, w.empSec ?? 0);
      }
    }
    if (this.city) {
      for (const b of this.city.destructibleBuildings) {
        if (b.collapsed) continue;
        if (x > b.collider.minX - w.splashRadius && x < b.collider.maxX + w.splashRadius &&
            z > b.collider.minZ - w.splashRadius && z < b.collider.maxZ + w.splashRadius) {
          this.damageBuilding(b, dmg * w.buildingDamageMult, x, y, z);
        }
      }
    }
    this.spawnExplosionVfx(x, Math.max(0.3, y), z, Math.max(4, w.splashRadius), w.color);
  }

  private detonateAt(
    x: number,
    y: number,
    z: number,
    radius: number,
    force: number,
    damage: number,
    colorHex: string,
    opts: { freezeSec?: number; empSec?: number; igniteFire?: boolean; buildingDamageMult?: number }
  ) {
    const isHeavy = radius >= 22 || damage >= 140;
    this.spawnExplosionVfx(x, y, z, radius, colorHex);
    this.audio.playExplosion(radius / 18, isHeavy);

    if (opts.igniteFire) {
      this.spawnFireAt(x, z);
    }

    const distToPlayer = Math.hypot(this.px - x, this.pz - z);
    if (distToPlayer < 90) {
      this.shakeIntensity = Math.min(1.0, this.shakeIntensity + (1 - distToPlayer / 90) * (isHeavy ? 0.95 : 0.72));
    }

    // 1. Differentiated Impact on Vehicles (scaled by vehicle mass!)
    for (const car of this.trafficCars) {
      if (car === this.activeCarEntity) continue;
      const dx = car.x - x;
      const dz = car.z - z;
      const dist = Math.hypot(dx, dz);
      if (dist < radius + car.rig.halfWidth) {
        const factor = Math.max(0.15, 1 - dist / (radius + car.rig.halfWidth));
        const nx = dist > 0.1 ? dx / dist : Math.random() - 0.5;
        const nz = dist > 0.1 ? dz / dist : Math.random() - 0.5;
        this.damageVehicle(car, damage * factor, force * factor, nx, nz, opts.freezeSec ?? 0, opts.empSec ?? 0);
      }
    }

    // 2. Differentiated Impact on Creatures (scaled by animal/dino mass & size!)
    for (const c of [...this.creatures]) {
      const dx = c.x - x;
      const dz = c.z - z;
      const dist = Math.hypot(dx, dz);
      if (dist < radius + c.rig.boundingRadius) {
        const factor = Math.max(0.15, 1 - dist / (radius + c.rig.boundingRadius));
        const nx = dist > 0.1 ? dx / dist : Math.random() - 0.5;
        const nz = dist > 0.1 ? dz / dist : Math.random() - 0.5;
        this.damageCreature(c, damage * factor, force * factor, nx, nz, opts.freezeSec ?? 0);
      }
    }

    // 3. Differentiated Impact on Destructible Buildings (scaled by building size & weapon power!)
    if (this.city) {
      const bMult = opts.buildingDamageMult ?? 1.0;
      for (const b of this.city.destructibleBuildings) {
        if (b.collapsed) continue;
        const dist = Math.hypot(b.x - x, b.z - z);
        const reach = radius + b.w * 0.58;
        if (dist < reach) {
          const factor = Math.max(0.25, 1 - dist / reach);
          this.damageBuilding(b, damage * factor * bMult, x, Math.max(2, y), z);
        }
      }
    }

    for (const cit of this.citizens) {
      const dist = Math.hypot(cit.x - x, cit.z - z);
      if (dist < radius * 1.45 && !cit.missionNeeded) {
        cit.panicTimer = 6.0;
        cit.injuredTimer = 12.0;
        cit.yaw = Math.atan2(cit.x - x, cit.z - z);
      }
    }

    for (const thief of [...this.thieves]) {
      const dx = thief.x - x;
      const dz = thief.z - z;
      const dist = Math.hypot(dx, dz);
      if (dist < radius * 1.15) {
        const factor = Math.max(0.25, 1 - dist / (radius * 1.15));
        const nx = dist > 0.1 ? dx / dist : 0;
        const nz = dist > 0.1 ? dz / dist : 1;
        this.damageThief(thief, damage * factor, Boolean(opts.freezeSec), opts.empSec ?? 0, nx * force * factor, nz * force * factor);
      }
    }
  }

  private damageVehicle(
    car: TrafficCarEntity,
    dmg: number,
    force: number,
    nx: number,
    nz: number,
    freezeSec: number,
    empSec: number
  ) {
    // Mass-scaled knockback: sports cars flip dramatically while fire trucks/buses resist!
    const invMass = 1.6 / Math.max(1.2, car.mass);
    const push = force * invMass;
    car.vx += nx * push;
    car.vz += nz * push;
    car.vy = Math.max(car.vy, Math.min(18, (4 + push * 0.32)));
    car.knockTimer = Math.max(car.knockTimer, Math.min(2.0, 0.4 + push * 0.035));

    if (freezeSec > 0) car.frozenTimer = Math.max(car.frozenTimer, freezeSec);
    if (empSec > 0) car.empTimer = Math.max(car.empTimer, empSec);

    if (car.wrecked) return;
    car.hp -= dmg;
    this.audio.playCarCrash(Math.min(1.3, 0.35 + dmg / 80));

    if (car.hp <= 0) {
      car.hp = 0;
      car.wrecked = true;
      car.wreckTimer = 18;
      car.sirenOn = false;
      // Darken scorched chassis paint
      car.rig.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = (obj as THREE.Mesh).material;
          if (m instanceof THREE.MeshPhysicalMaterial && (m.name === 'paint' || m.name === 'Body_Color')) {
            m.color.setHex(0x1f2937);
            m.clearcoat = 0;
            m.roughness = 0.9;
          }
        }
      });
      this.spawnExplosionVfx(car.x, car.y + 1.2, car.z, 12, '#f97316');
      this.spawnDebrisChunks(car.x, car.y + 1.2, car.z, 7, 0x334155);
      this.audio.playExplosion(0.95, false);
      this.spawnFireAt(car.x, car.z);
    }
  }

  private damageCreature(
    c: SpawnedCreatureEntity,
    dmg: number,
    force: number,
    nx: number,
    nz: number,
    freezeSec: number
  ) {
    const invMass = 1.8 / Math.max(0.7, c.mass);
    const push = force * invMass;
    c.vx += nx * push;
    c.vz += nz * push;
    c.vy = Math.max(c.vy, Math.min(14, 2.5 + push * 0.28));
    c.knockTimer = Math.max(c.knockTimer, Math.min(1.5, 0.25 + push * 0.03));
    c.agitatedTimer = 14;
    if (freezeSec > 0) c.frozenTimer = Math.max(c.frozenTimer, freezeSec);

    c.hp -= dmg;
    c.rig.setAnimState('attack');
    this.audio.playAnimalSound(c.creatureId);

    if (c.hp <= 0) {
      const wasMission = Boolean(c.isMissionTarget);
      this.scene.remove(c.rig.root);
      this.creatures = this.creatures.filter((item) => item.id !== c.id);
      this.spawnExplosionVfx(c.x, c.y + c.rig.height * 0.5, c.z, 9, '#facc15');
      this.score += c.mass >= 4 ? 180 : 80;
      this.saveProgress();
      this.callbacks.onToast(`تمت تهدئة ${c.nameAr} بنجاح!`, 'gold');
      if (
        wasMission &&
        (this.missionMgr.activeMission?.type === 'dino_rampage' ||
          this.missionMgr.activeMission?.type === 'city_finale')
      ) {
        this.advanceMissionObjective(1);
      }
    }
  }

  private damageBuilding(b: DestructibleBuilding, dmg: number, hitX: number, hitY: number, hitZ: number) {
    if (b.collapsed || dmg <= 2) return;
    b.hp = Math.max(0, b.hp - dmg);
    this.spawnDebrisChunks(hitX, hitY, hitZ, Math.min(8, Math.ceil(dmg / 22)), 0x94a3b8);

    const ratio = b.hp / b.maxHp;
    if (ratio <= 0 && !b.collapsed) {
      b.collapsed = true;
      b.damageStage = 3;
      b.collider.height = 2.6;
      b.rubbleMesh.visible = true;
      this.audio.playBuildingCollapse();
      this.spawnExplosionVfx(b.x, 4, b.z, Math.max(18, b.w * 1.4), '#f97316');
      this.spawnDebrisChunks(b.x, Math.min(18, b.h * 0.5), b.z, 14, 0x475569);
      this.shakeIntensity = 1.0;
      this.score += Math.round(b.maxHp * 0.2);
      this.saveProgress();
      this.callbacks.onToast(`انهار ${b.nameAr} بالكامل!`, 'alert');
    } else if (ratio < 0.4 && b.damageStage < 2) {
      b.damageStage = 2;
      b.towerMat.color.setHex(0x78716c);
      b.rootGroup.rotation.z = 0.045;
      this.spawnFireAt(b.x + (Math.random() - 0.5) * 4, b.z + (Math.random() - 0.5) * 4);
      this.callbacks.onToast(`${b.nameAr} يتصدع بشدة!`, 'alert');
    } else if (ratio < 0.72 && b.damageStage < 1) {
      b.damageStage = 1;
      b.towerMat.color.setHex(0xb4b8be);
    }
  }

  private damageThief(
    thief: ThiefEntity,
    dmg: number,
    freeze: boolean,
    empSec = 0,
    pushX = 0,
    pushZ = 0
  ) {
    thief.hp -= dmg;
    thief.vx += pushX * 0.65;
    thief.vz += pushZ * 0.65;
    if (Math.hypot(pushX, pushZ) > 8) thief.knockTimer = 0.6;
    if (freeze) {
      thief.frozenTimer = 5;
      thief.rig.iceBlock.visible = true;
    }
    if (empSec > 0) thief.empTimer = Math.max(thief.empTimer, empSec);
    if (thief.hp <= 0) this.arrestThief(thief);
  }

  private arrestThief(thief: ThiefEntity, reward = 100) {
    const wasMission = Boolean(thief.isMissionTarget);
    this.scene.remove(thief.rig.root);
    if (thief.car) this.scene.remove(thief.car.root);
    this.thieves = this.thieves.filter((t) => t.id !== thief.id);

    this.score += reward;
    this.arrests += 1;
    this.energy = Math.min(100, this.energy + 30);
    this.saveProgress();

    this.spawnExplosionVfx(thief.x, 1.4, thief.z, 9, '#facc15');
    this.audio.playRewardFanfare();
    this.callbacks.onToast(`بطل خارق! تم القبض على اللص +${reward} نقطة`, 'gold');

    for (const cit of this.citizens) {
      if (!cit.missionNeeded && Math.hypot(cit.x - thief.x, cit.z - thief.z) < 45) {
        cit.cheerTimer = 3.0;
        cit.panicTimer = 0;
      }
    }
    this.thiefSpawnTimer = 14;

    if (
      wasMission &&
      (this.missionMgr.activeMission?.type === 'chase_thieves' ||
        this.missionMgr.activeMission?.type === 'city_finale')
    ) {
      this.advanceMissionObjective(1);
    }
  }

  // ==================== MAIN SIMULATION LOOP ====================

  private tick = () => {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this.updateTimers(dt);

    if (this.worldReady && this.city) {
      this.updateTrafficSignals(dt);

      if (this.started) {
        this.updatePlayer(dt, elapsed);
        this.updateCamera(dt);
        this.updateAimPoint();
        this.updateMissionRuntime(dt, elapsed);

        if (this.isFiringWater && this.mode === 'driving' && this.activeCarEntity?.role === 'fire_truck') {
          this.fireWaterStreamFromTruck(
            this.activeCarEntity,
            this.aimPoint.x,
            this.aimPoint.y + 0.8,
            this.aimPoint.z,
            true
          );
        }
      } else {
        const ang = elapsed * 0.14;
        this.camera.position.set(Math.sin(ang) * 76, 32, Math.cos(ang) * 76);
        this.camera.lookAt(0, 6, 0);
      }

      this.updateTrafficAndEmergencyAI(dt);
      this.resolveAllVehicleCollisions();
      this.updateCitizens(dt);
      this.updateThieves(dt);
      this.updateProjectiles(dt);
      this.updateBombs(dt);
      this.updateVortices(dt, elapsed);
      this.updateLightningArcs(dt);
      this.updateWaterDrops(dt);
      this.updateFires(dt, elapsed);
      this.updateCreatures(dt);
      this.updateBuildings(dt);
      this.updateDebris(dt);
      this.updateExplosions(dt);

      // Living atmosphere animation
      this.city.waterNormalMap.offset.x += dt * 0.05;
      this.city.waterNormalMap.offset.y += dt * 0.035;
      this.city.starMonument.rotation.y = elapsed * 1.05;
      this.city.fountainJet.scale.y = 0.85 + Math.sin(elapsed * 7) * 0.18;

      for (const cloud of this.city.cloudsGroup.children) {
        cloud.position.x += dt * 2.2;
        if (cloud.position.x > 290) cloud.position.x = -290;
      }

      if (this.sunLight.castShadow) {
        const snapX = Math.round(this.px / 2) * 2;
        const snapZ = Math.round(this.pz / 2) * 2;
        const sunOffX = this.timeOfDay === 'sunset' ? -95 : 75;
        const sunOffY = this.timeOfDay === 'sunset' ? 58 : 125;
        const sunOffZ = this.timeOfDay === 'night' ? -65 : 65;
        this.sunLight.position.set(snapX + sunOffX, sunOffY, snapZ + sunOffZ);
        this.sunLight.target.position.set(snapX, 0, snapZ);
        this.sunLight.target.updateMatrixWorld();
      }

      for (const pad of this.city.shopPads) {
        pad.ring.rotation.z = elapsed * 0.9;
      }
    } else {
      const ang = elapsed * 0.25;
      this.camera.position.set(Math.sin(ang) * 55, 22, Math.cos(ang) * 55);
      this.camera.lookAt(0, 4, 0);
    }

    if (this.composer && this.graphicsQuality === 'hd') {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    this.hudTimer += dt;
    if (this.hudTimer >= 0.12) {
      this.hudTimer = 0;
      this.emitHud();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateTimers(dt: number) {
    this.weaponCd = Math.max(0, this.weaponCd - dt);
    this.bombCd = Math.max(0, this.bombCd - dt);
    this.superCd = Math.max(0, this.superCd - dt);
    this.creatureCd = Math.max(0, this.creatureCd - dt);
    this.waterCd = Math.max(0, this.waterCd - dt);
    this.roleActionCd = Math.max(0, this.roleActionCd - dt);
    this.speedBoostTimer = Math.max(0, this.speedBoostTimer - dt);
    this.energy = Math.min(100, this.energy + dt * 8);
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.4);
    this.sirenFlashTimer += dt;

    if (
      this.worldReady &&
      this.started &&
      this.missionMgr.phase === 'free_roam' &&
      this.thieves.length === 0
    ) {
      this.thiefSpawnTimer -= dt;
      if (this.thiefSpawnTimer <= 0) {
        this.spawnThiefMission(false);
        this.thiefSpawnTimer = 28;
      }
    }
  }

  private updateTrafficSignals(dt: number) {
    if (!this.city) return;
    this.signalTimer = (this.signalTimer + dt) % 26.6;
    const t = this.signalTimer;
    let ns: SignalColor = 'red';
    let ew: SignalColor = 'red';
    if (t < 10.0) {
      ns = 'green';
      ew = 'red';
    } else if (t < 12.5) {
      ns = 'yellow';
      ew = 'red';
    } else if (t < 13.3) {
      ns = 'red';
      ew = 'red';
    } else if (t < 23.3) {
      ns = 'red';
      ew = 'green';
    } else if (t < 25.8) {
      ns = 'red';
      ew = 'yellow';
    } else {
      ns = 'red';
      ew = 'red';
    }
    if (ns !== this.nsSignal || ew !== this.ewSignal) {
      this.nsSignal = ns;
      this.ewSignal = ew;
      this.city.setSignalPhase(ns, ew);
    }
  }

  private updateMissionRuntime(dt: number, elapsed: number) {
    if (this.missionMgr.phase !== 'active' || !this.missionMgr.activeMission) {
      this.missionBeaconGroup.visible = false;
      this.gpsArrowGroup.visible = false;
      this.raceRingMesh.visible = false;
      return;
    }

    const res = this.missionMgr.stepTimer(dt);
    if (res === 'failed') {
      this.audio.playMissionFail();
      this.missionBeaconGroup.visible = false;
      this.gpsArrowGroup.visible = false;
      this.raceRingMesh.visible = false;
      this.callbacks.onToast('انتهى الوقت! حاول مجدداً أيها البطل', 'alert');
      return;
    }

    const m = this.missionMgr.activeMission;
    if (m.type === 'street_race') {
      const [cx, cz] = RACE_CHECKPOINTS[this.raceCheckpointIndex % RACE_CHECKPOINTS.length];
      this.raceRingMesh.visible = true;
      this.raceRingMesh.position.set(cx, 4.4, cz);
      this.raceRingMesh.rotation.y = elapsed * 2.2;
      if (Math.hypot(this.px - cx, this.pz - cz) < 8.5) {
        this.audio.playCheckpoint();
        this.raceCheckpointIndex++;
        this.advanceMissionObjective(1);
      }
    } else if (m.type === 'ambulance_rescue') {
      for (const c of this.citizens) {
        if (!c.missionNeeded) continue;
        if (c.missionBeacon) {
          c.missionBeacon.position.y = 2.5 + Math.sin(elapsed * 5) * 0.25;
        }
        if (Math.hypot(c.x - this.px, c.z - this.pz) < 7.0) {
          this.rescueCitizen(c);
        }
      }
    }

    const obj = this.getCurrentMissionObjective();
    if (obj.x !== null && obj.z !== null) {
      this.missionBeaconGroup.visible = true;
      this.missionBeaconGroup.position.set(obj.x, 0, obj.z);
      this.missionBeaconGroup.rotation.y = elapsed * 1.4;

      this.gpsArrowGroup.visible = true;
      const hoverY = this.mode === 'driving' ? (this.activeCarEntity?.rig.height ?? 1.6) + 1.55 : this.py + 2.85;
      this.gpsArrowGroup.position.set(this.px, hoverY, this.pz);
      this.gpsArrowGroup.rotation.y = Math.atan2(obj.x - this.px, obj.z - this.pz);
    } else {
      this.missionBeaconGroup.visible = false;
      this.gpsArrowGroup.visible = false;
    }
  }

  private resolveBuildingCollision(x: number, z: number, y: number, radius: number): [number, number] {
    if (!this.city) return [x, z];
    let rx = x;
    let rz = z;
    for (const c of this.city.colliders) {
      if (y > c.height) continue;
      if (rx + radius > c.minX && rx - radius < c.maxX && rz + radius > c.minZ && rz - radius < c.maxZ) {
        const penLeft = Math.abs(rx + radius - c.minX);
        const penRight = Math.abs(c.maxX - (rx - radius));
        const penTop = Math.abs(rz + radius - c.minZ);
        const penBot = Math.abs(c.maxZ - (rz - radius));
        const minPen = Math.min(penLeft, penRight, penTop, penBot);
        if (minPen === penLeft) rx = c.minX - radius;
        else if (minPen === penRight) rx = c.maxX + radius;
        else if (minPen === penTop) rz = c.minZ - radius;
        else rz = c.maxZ + radius;
      }
    }
    const distFromCenter = Math.hypot(rx, rz);
    if (distFromCenter > 218) {
      rx = (rx / distFromCenter) * 218;
      rz = (rz / distFromCenter) * 218;
    }
    return [rx, rz];
  }

  private isOnSidewalk(x: number, z: number): boolean {
    if (!this.city) return false;
    for (const rc of this.city.roadCoords) {
      if (Math.abs(x - rc) < 7.1 || Math.abs(z - rc) < 7.1) return false;
    }
    return Math.abs(x) < 152 && Math.abs(z) < 152;
  }

  private updatePlayer(dt: number, elapsed: number) {
    const hero = HEROES.find((h) => h.id === this.currentHeroId) ?? HEROES[0];

    let inForward = 0;
    let inRight = 0;
    let camTurn = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inForward -= 1;
    if (this.keys.has('KeyD')) inRight += 1;
    if (this.keys.has('KeyA')) inRight -= 1;

    if (this.keys.has('ArrowRight')) {
      if (this.mode === 'driving') inRight += 1;
      else camTurn -= 1;
    }
    if (this.keys.has('ArrowLeft')) {
      if (this.mode === 'driving') inRight -= 1;
      else camTurn += 1;
    }

    if (Math.abs(this.touchMove.x) > 0.05 || Math.abs(this.touchMove.y) > 0.05) {
      inRight = this.touchMove.x;
      inForward = -this.touchMove.y;
    }

    const boost =
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      this.touchDrive.boost ||
      this.speedBoostTimer > 0;

    // ==================== 1. DRIVING MODE ====================
    if (this.mode === 'driving' && this.activeCarEntity) {
      const car = this.activeCarEntity;
      const spec = car.rig.spec;

      // Apply tablet pedal inputs cleanly
      const driveSteer = Math.abs(this.touchDrive.steer) > 0.05 ? this.touchDrive.steer : inRight;
      let driveForward = inForward;
      if (this.touchDrive.throttle > 0.05) driveForward = this.touchDrive.throttle;
      else if (this.touchDrive.brake > 0.05) driveForward = -this.touchDrive.brake;

      const maxSpd = 24 + (spec.topSpeed / 100) * 44;
      const accel = 22 + (spec.acceleration / 100) * 34;

      car.isBraking = driveForward < -0.05;
      if (driveForward > 0.05) {
        this.carSpeed = Math.min(maxSpd * (boost ? 1.28 : 1), this.carSpeed + accel * driveForward * dt);
      } else if (driveForward < -0.05) {
        const brakePower = this.carSpeed > 2 ? accel * 1.9 : accel * 1.05;
        if (this.carSpeed > 14) this.audio.playTireScreech(0.65);
        this.carSpeed = Math.max(-18, this.carSpeed + brakePower * driveForward * dt);
      } else {
        this.carSpeed = THREE.MathUtils.damp(this.carSpeed, 0, 3.0, dt);
      }

      car.currentSpeed = this.carSpeed;
      for (const m of car.rig.taillightMats) {
        m.emissiveIntensity = car.isBraking ? 3.2 : 0.75;
      }

      const targetSteer = -THREE.MathUtils.clamp(driveSteer, -1, 1) * 0.55;
      this.carSteerAngle = THREE.MathUtils.damp(this.carSteerAngle, targetSteer, 10, dt);
      car.steerAngle = this.carSteerAngle;
      for (const piv of car.rig.frontWheelPivots) {
        piv.rotation.y = this.carSteerAngle;
      }

      const speedFactor = THREE.MathUtils.clamp(Math.abs(this.carSpeed) / 7, 0, 1);
      const highSpeedDamp = 1 - Math.min(0.42, Math.abs(this.carSpeed) / 110);
      const steerSign = this.carSpeed >= -0.3 ? 1 : -1;
      const turnMult = 0.7 + (spec.handling / 100) * 0.5;
      car.yaw += this.carSteerAngle * 3.8 * turnMult * speedFactor * highSpeedDamp * steerSign * dt;

      if (Math.abs(this.carSteerAngle) > 0.35 && Math.abs(this.carSpeed) > 22) {
        this.audio.playTireScreech(0.45);
      }

      const nx = car.x + Math.sin(car.yaw) * this.carSpeed * dt;
      const nz = car.z + Math.cos(car.yaw) * this.carSpeed * dt;
      const [rx, rz] = this.resolveBuildingCollision(nx, nz, car.y, car.rig.halfWidth * 1.15);
      if (Math.hypot(rx - nx, rz - nz) > 0.25) {
        if (Math.abs(this.carSpeed) > 8) {
          this.audio.playCarCrash(Math.min(1.2, Math.abs(this.carSpeed) / 28));
          this.shakeIntensity = Math.min(0.8, this.shakeIntensity + 0.35);
        }
        this.carSpeed *= -0.25;
      }
      car.x = rx;
      car.z = rz;

      // Stunt ramps
      let onRampY = 0;
      if (this.city) {
        for (const r of this.city.ramps) {
          if (Math.abs(car.x - r.x) < r.width * 0.65 && Math.abs(car.z - r.z) < r.length * 0.55) {
            const t = THREE.MathUtils.clamp((car.z - (r.z - r.length * 0.5)) / r.length, 0, 1);
            const frac = r.dirZ > 0 ? t : 1 - t;
            onRampY = Math.max(onRampY, frac * r.height);
            if (frac > 0.8 && Math.abs(this.carSpeed) > 16 && car.vy <= 1) {
              car.vy = Math.min(18, Math.abs(this.carSpeed) * 0.34);
            }
          }
        }
      }

      car.vy -= 26 * dt;
      car.y += car.vy * dt;
      if (car.y <= onRampY) {
        car.y = onRampY;
        car.vy = 0;
      }

      car.rig.root.position.set(car.x, car.y, car.z);
      car.rig.root.rotation.y = car.yaw;
      car.rig.root.rotation.x = THREE.MathUtils.damp(car.rig.root.rotation.x, -car.vy * 0.025, 8, dt);
      car.rig.root.rotation.z = THREE.MathUtils.damp(
        car.rig.root.rotation.z,
        -this.carSteerAngle * Math.min(1, Math.abs(this.carSpeed) / 35) * 0.14,
        8,
        dt
      );

      for (const w of car.rig.wheels) {
        w.rotation.x += car.rig.wheelSpinSign * this.carSpeed * dt * 2.2;
      }

      // Continuous realistic engine audio
      this.audio.updateEngine(
        true,
        Math.abs(this.carSpeed) * 3.6,
        Math.max(0, driveForward),
        car.role,
        spec.category === 'electric'
      );

      if (car.sirenOn) {
        if (car.role === 'police') this.audio.playPoliceSirenPulse(0.75);
        else if (car.role === 'ambulance') this.audio.playAmbulanceSirenPulse(0.75);
        else if (car.role === 'fire_truck') this.audio.playFireSirenPulse(0.75);
      }

      this.px = car.x;
      this.py = car.y;
      this.pz = car.z;
      this.playerYaw = car.yaw;

      if (!this.isDraggingCamera) {
        const diff = Math.atan2(Math.sin(car.yaw - this.camYaw), Math.cos(car.yaw - this.camYaw));
        this.camYaw += diff * Math.min(1, dt * 5.2);
      }

      const targetFov = 60 + Math.min(16, Math.abs(this.carSpeed) * 0.25);
      if (Math.abs(this.camera.fov - targetFov) > 0.1) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
        this.camera.updateProjectionMatrix();
      }

      for (const thief of [...this.thieves]) {
        if (Math.hypot(thief.x - car.x, thief.z - car.z) < 4.5 && Math.abs(this.carSpeed) > 8) {
          this.arrestThief(thief, car.role === 'police' ? 150 : 100);
        }
      }
      return;
    }

    this.audio.stopEngine();

    if (camTurn !== 0) {
      this.camYaw += camTurn * 2.15 * dt;
    } else if (!this.isDraggingCamera && Math.abs(inRight) > 0.1 && inForward > 0.1) {
      this.camYaw -= inRight * 1.15 * dt;
    }

    const fwdX = Math.sin(this.camYaw);
    const fwdZ = Math.cos(this.camYaw);
    const rightX = -Math.cos(this.camYaw);
    const rightZ = Math.sin(this.camYaw);

    let moveX = fwdX * inForward + rightX * inRight;
    let moveZ = fwdZ * inForward + rightZ * inRight;
    const mag = Math.hypot(moveX, moveZ);
    if (mag > 1) {
      moveX /= mag;
      moveZ /= mag;
    }

    // ==================== 2. FLYING MODE ====================
    if (this.mode === 'flying') {
      const flySpeed = hero.flightSpeed * (boost ? 1.55 : 1.0);
      this.pvx = THREE.MathUtils.damp(this.pvx, moveX * flySpeed, 6.5, dt);
      this.pvz = THREE.MathUtils.damp(this.pvz, moveZ * flySpeed, 6.5, dt);

      let vert = 0;
      if (this.keys.has('Space') || this.touchAscend) vert += 1;
      if (this.keys.has('KeyC') || this.keys.has('ControlLeft') || this.touchDescend) vert -= 1;
      const pitchClimb = inForward > 0.2 && vert === 0 ? -Math.sin(this.camPitch - 0.18) * 18 : 0;
      const targetVy = vert !== 0 ? vert * (boost ? 46 : 34) : pitchClimb;
      this.pvy = THREE.MathUtils.damp(this.pvy, targetVy, 7, dt);

      const nx = this.px + this.pvx * dt;
      const nz = this.pz + this.pvz * dt;
      const [rx, rz] = this.resolveBuildingCollision(nx, nz, this.py, 0.9);
      this.px = rx;
      this.pz = rz;
      this.py = THREE.MathUtils.clamp(this.py + this.pvy * dt, 0.35, 165);

      if (this.py <= 0.45 && vert < 0) {
        this.mode = 'walking';
        this.py = this.isOnSidewalk(this.px, this.pz) ? 0.28 : 0.04;
      }

      if (mag > 0.08) {
        const targetYaw = Math.atan2(moveX, moveZ);
        const diff = Math.atan2(Math.sin(targetYaw - this.playerYaw), Math.cos(targetYaw - this.playerYaw));
        this.playerYaw += diff * Math.min(1, dt * 11);
      } else {
        const diff = Math.atan2(Math.sin(this.camYaw - this.playerYaw), Math.cos(this.camYaw - this.playerYaw));
        this.playerYaw += diff * Math.min(1, dt * 8);
      }

      const speedNorm = Math.min(1, Math.hypot(this.pvx, this.pvz) / 40);
      this.heroRig.bodyGroup.rotation.x = THREE.MathUtils.damp(this.heroRig.bodyGroup.rotation.x, 0.22 + speedNorm * 0.95, 8, dt);
      this.heroRig.bodyGroup.rotation.z = THREE.MathUtils.damp(this.heroRig.bodyGroup.rotation.z, -inRight * 0.42, 8, dt);
      this.heroRig.leftArm.rotation.x = THREE.MathUtils.damp(this.heroRig.leftArm.rotation.x, -2.5, 9, dt);
      this.heroRig.rightArm.rotation.x = THREE.MathUtils.damp(this.heroRig.rightArm.rotation.x, -2.5, 9, dt);
      this.heroRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.heroRig.leftLeg.rotation.x, 0.2, 8, dt);
      this.heroRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.heroRig.rightLeg.rotation.x, 0.2, 8, dt);
      if (this.heroRig.cape) this.heroRig.cape.rotation.x = 0.65 + Math.sin(elapsed * 20) * 0.14;
      if (this.heroRig.flightFlame) {
        this.heroRig.flightFlame.visible = true;
        this.heroRig.flightFlame.scale.setScalar(0.85 + Math.sin(elapsed * 30) * 0.2);
      }
      const targetFov = 64 + speedNorm * 14;
      if (Math.abs(this.camera.fov - targetFov) > 0.1) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
        this.camera.updateProjectionMatrix();
      }
    } else {
      // ==================== 3. WALKING & RUNNING MODE ====================
      const walkSpeed = (boost ? 20.0 : 12.2) * (this.speedBoostTimer > 0 ? 1.25 : 1);
      this.pvx = THREE.MathUtils.damp(this.pvx, moveX * walkSpeed, 11, dt);
      this.pvz = THREE.MathUtils.damp(this.pvz, moveZ * walkSpeed, 11, dt);
      this.pvy -= 28 * dt;

      const nx = this.px + this.pvx * dt;
      const nz = this.pz + this.pvz * dt;
      const [rx, rz] = this.resolveBuildingCollision(nx, nz, this.py, 0.6);
      this.px = rx;
      this.pz = rz;
      this.py += this.pvy * dt;

      const floorY = this.isOnSidewalk(this.px, this.pz) ? 0.28 : 0.04;
      if (this.py <= floorY) {
        this.py = floorY;
        this.pvy = 0;
      }

      if (mag > 0.08) {
        const targetYaw = Math.atan2(moveX, moveZ);
        const diff = Math.atan2(Math.sin(targetYaw - this.playerYaw), Math.cos(targetYaw - this.playerYaw));
        this.playerYaw += diff * Math.min(1, dt * 13);
        this.walkPhase += dt * (boost ? 17 : 12);
        if (this.py <= floorY + 0.05) this.audio.playFootstep(boost);
      } else {
        this.walkPhase = THREE.MathUtils.damp(this.walkPhase, 0, 8, dt);
      }

      const swing = mag > 0.08 ? Math.sin(this.walkPhase) * 0.8 : 0;
      this.heroRig.bodyGroup.rotation.x = THREE.MathUtils.damp(this.heroRig.bodyGroup.rotation.x, 0, 12, dt);
      this.heroRig.bodyGroup.rotation.z = THREE.MathUtils.damp(this.heroRig.bodyGroup.rotation.z, 0, 12, dt);
      this.heroRig.leftLeg.rotation.x = -swing;
      this.heroRig.rightLeg.rotation.x = swing;
      this.heroRig.leftArm.rotation.x = swing * 0.85;
      this.heroRig.rightArm.rotation.x = -swing * 0.85;
      if (this.heroRig.cape) this.heroRig.cape.rotation.x = 0.16 + Math.abs(swing) * 0.3;
      if (this.heroRig.flightFlame) this.heroRig.flightFlame.visible = false;

      if (Math.abs(this.camera.fov - 60) > 0.1) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 60, 6, dt);
        this.camera.updateProjectionMatrix();
      }
    }

    this.heroRig.root.position.set(this.px, this.py, this.pz);
    this.heroRig.root.rotation.y = this.playerYaw;

    for (const thief of [...this.thieves]) {
      if (Math.hypot(thief.x - this.px, thief.z - this.pz) < 2.6 && Math.abs(thief.y - this.py) < 2.8) {
        this.arrestThief(thief);
      }
    }
  }

  private updateCamera(dt: number) {
    const dist =
      this.mode === 'driving'
        ? this.activeCarEntity?.role === 'fire_truck'
          ? 14.5
          : 9.8
        : this.mode === 'flying'
          ? 12.5
          : 8.8;
    const lookUp = this.mode === 'driving' ? 1.55 : 1.7;

    const horiz = Math.cos(this.camPitch) * dist;
    const vert = Math.sin(this.camPitch) * dist + (this.mode === 'flying' ? 2.5 : 2.3);

    const desiredX = this.px - Math.sin(this.camYaw) * horiz;
    const desiredZ = this.pz - Math.cos(this.camYaw) * horiz;
    const desiredY = Math.max(1.2, this.py + vert);

    _v1.set(desiredX, desiredY, desiredZ);
    this.camPos.lerp(_v1, 1 - Math.exp(-10 * dt));

    if (this.shakeIntensity > 0.01) {
      this.camPos.x += (Math.random() - 0.5) * this.shakeIntensity * 1.4;
      this.camPos.y += (Math.random() - 0.5) * this.shakeIntensity * 1.1;
      this.camPos.z += (Math.random() - 0.5) * this.shakeIntensity * 1.4;
    }

    this.camera.position.copy(this.camPos);

    if (this.mode === 'flying') {
      _v2.set(
        this.px + Math.sin(this.camYaw) * 14,
        this.py + lookUp - Math.sin(this.camPitch) * 11,
        this.pz + Math.cos(this.camYaw) * 14
      );
    } else {
      _v2.set(this.px + Math.sin(this.camYaw) * 4.5, this.py + lookUp, this.pz + Math.cos(this.camYaw) * 4.5);
    }
    this.camLook.lerp(_v2, 1 - Math.exp(-15 * dt));
    this.camera.lookAt(this.camLook);
  }

  // ==================== SOLID 2-CIRCLE CAPSULE VEHICLE COLLISIONS ====================

  private getCarCapsules(car: TrafficCarEntity) {
    const r = car.rig.halfWidth * 0.94;
    const off = Math.max(0.15, car.rig.halfLength - r);
    const sx = Math.sin(car.yaw) * off;
    const sz = Math.cos(car.yaw) * off;
    return {
      r,
      fx: car.x + sx,
      fz: car.z + sz,
      rx: car.x - sx,
      rz: car.z - sz,
    };
  }

  private resolveAllVehicleCollisions() {
    const n = this.trafficCars.length;
    for (let i = 0; i < n; i++) {
      const a = this.trafficCars[i];
      if (Math.abs(a.y) > 2.5) continue;
      const ca = this.getCarCapsules(a);

      for (let j = i + 1; j < n; j++) {
        const b = this.trafficCars[j];
        if (Math.abs(b.y) > 2.5) continue;
        const cb = this.getCarCapsules(b);
        const minDist = ca.r + cb.r;

        // Check all 4 capsule sphere pairs and take deepest overlap
        const pairs: [number, number, number, number][] = [
          [ca.fx, ca.fz, cb.fx, cb.fz],
          [ca.fx, ca.fz, cb.rx, cb.rz],
          [ca.rx, ca.rz, cb.fx, cb.fz],
          [ca.rx, ca.rz, cb.rx, cb.rz],
        ];
        let bestOverlap = 0;
        let nx = 0;
        let nz = 0;
        let contactX = (a.x + b.x) * 0.5;
        let contactZ = (a.z + b.z) * 0.5;

        for (const [ax, az, bx, bz] of pairs) {
          const dx = ax - bx;
          const dz = az - bz;
          const dist = Math.hypot(dx, dz);
          if (dist < minDist) {
            const overlap = minDist - dist;
            if (overlap > bestOverlap) {
              bestOverlap = overlap;
              if (dist > 0.001) {
                nx = dx / dist;
                nz = dz / dist;
              } else {
                nx = Math.cos(a.yaw);
                nz = -Math.sin(a.yaw);
              }
              contactX = (ax + bx) * 0.5;
              contactZ = (az + bz) * 0.5;
            }
          }
        }

        if (bestOverlap > 0.01) {
          const invA = 1 / a.mass;
          const invB = 1 / b.mass;
          const totalInv = invA + invB;
          const shareA = invA / totalInv;
          const shareB = invB / totalInv;

          a.x += nx * bestOverlap * shareA;
          a.z += nz * bestOverlap * shareA;
          b.x -= nx * bestOverlap * shareB;
          b.z -= nz * bestOverlap * shareB;

          const vaX = a === this.activeCarEntity ? Math.sin(a.yaw) * this.carSpeed : Math.sin(a.yaw) * a.currentSpeed + a.vx;
          const vaZ = a === this.activeCarEntity ? Math.cos(a.yaw) * this.carSpeed : Math.cos(a.yaw) * a.currentSpeed + a.vz;
          const vbX = b === this.activeCarEntity ? Math.sin(b.yaw) * this.carSpeed : Math.sin(b.yaw) * b.currentSpeed + b.vx;
          const vbZ = b === this.activeCarEntity ? Math.cos(b.yaw) * this.carSpeed : Math.cos(b.yaw) * b.currentSpeed + b.vz;

          const relSpeed = -(vaX - vbX) * nx - (vaZ - vbZ) * nz;
          if (relSpeed > 3.5) {
            const impact = Math.min(24, relSpeed);
            if (a === this.activeCarEntity) {
              this.carSpeed *= Math.max(0.25, 1 - shareA * 0.55);
              b.vx -= nx * impact * shareB * 1.4;
              b.vz -= nz * impact * shareB * 1.4;
              b.knockTimer = Math.max(b.knockTimer, 0.55);
            } else if (b === this.activeCarEntity) {
              this.carSpeed *= Math.max(0.25, 1 - shareB * 0.55);
              a.vx += nx * impact * shareA * 1.4;
              a.vz += nz * impact * shareA * 1.4;
              a.knockTimer = Math.max(a.knockTimer, 0.55);
            } else {
              a.currentSpeed *= 0.35;
              b.currentSpeed *= 0.35;
            }

            if ((a === this.activeCarEntity || b === this.activeCarEntity) && relSpeed > 6.5) {
              this.audio.playCarCrash(Math.min(1.2, relSpeed / 24));
              this.shakeIntensity = Math.min(0.75, this.shakeIntensity + relSpeed / 40);
              this.spawnExplosionVfx(contactX, 0.9, contactZ, 4.5, '#fb923c');
            }
          }

          a.rig.root.position.set(a.x, a.y, a.z);
          b.rig.root.position.set(b.x, b.y, b.z);
        }
      }
    }
  }

  // ==================== SMART TRAFFIC LIGHT & OBSTACLE-AVOIDANCE AI ====================

  private updateTrafficAndEmergencyAI(dt: number) {
    const flash = Math.floor(this.sirenFlashTimer * 8) % 2 === 0;

    for (let i = this.trafficCars.length - 1; i >= 0; i--) {
      const car = this.trafficCars[i];

      // Emergency flashing lightbars
      if (car.rig.sirenRedMats.length > 0 || car.rig.sirenBlueMats.length > 0) {
        const active =
          !car.wrecked &&
          (car.sirenOn || this.fires.length > 0 || (car.role === 'police' && this.thieves.length > 0));
        for (const m of car.rig.sirenRedMats) m.emissiveIntensity = active ? (flash ? 3.8 : 0.25) : 0.35;
        for (const m of car.rig.sirenBlueMats) m.emissiveIntensity = active ? (flash ? 0.25 : 3.8) : 0.35;
      }

      if (car === this.activeCarEntity) continue;

      if (car.wrecked) {
        car.wreckTimer -= dt;
        car.smokeTimer -= dt;
        if (car.smokeTimer <= 0) {
          car.smokeTimer = 0.45;
          this.spawnExplosionVfx(car.x, car.y + 1.1, car.z, 3.2, '#475569');
        }
        if (car.knockTimer > 0) {
          car.knockTimer -= dt;
          car.vy -= 26 * dt;
          car.x += car.vx * dt;
          car.z += car.vz * dt;
          car.y += car.vy * dt;
          if (car.y < 0) {
            car.y = 0;
            car.vy = 0;
            car.vx *= 0.65;
            car.vz *= 0.65;
          }
          car.rig.root.position.set(car.x, car.y, car.z);
        }
        if (car.wreckTimer <= 0) {
          this.scene.remove(car.rig.root);
          this.trafficCars.splice(i, 1);
        }
        continue;
      }

      if (car.knockTimer > 0) {
        car.knockTimer -= dt;
        car.vy -= 26 * dt;
        car.x += car.vx * dt;
        car.z += car.vz * dt;
        car.y += car.vy * dt;
        if (car.y < 0) {
          car.y = 0;
          car.vy = 0;
          car.vx *= 0.72;
          car.vz *= 0.72;
        }
        car.rig.root.position.set(car.x, car.y, car.z);
        continue;
      }

      if (car.frozenTimer > 0 || car.empTimer > 0) {
        if (car.frozenTimer > 0) car.frozenTimer -= dt;
        if (car.empTimer > 0) car.empTimer -= dt;
        continue;
      }

      if (car.userSpawned) continue;

      const distToPlayer = Math.hypot(car.x - this.px, car.z - this.pz);

      // Emergency Fire Truck AI
      if (car.role === 'fire_truck' && this.fires.length > 0) {
        const fire = this.fires[0];
        const dx = fire.x - car.x;
        const dz = fire.z - car.z;
        const dist = Math.hypot(dx, dz);
        car.sirenOn = true;
        if (distToPlayer < 95) this.audio.playFireSirenPulse(Math.max(0.2, 1 - distToPlayer / 95));
        if (dist > 15) {
          const desiredYaw = Math.atan2(dx, dz);
          const diff = Math.atan2(Math.sin(desiredYaw - car.yaw), Math.cos(desiredYaw - car.yaw));
          car.yaw += diff * Math.min(1, dt * 3.5);
          const [rx, rz] = this.resolveBuildingCollision(
            car.x + Math.sin(car.yaw) * 19 * dt,
            car.z + Math.cos(car.yaw) * 19 * dt,
            0,
            2.4
          );
          car.x = rx;
          car.z = rz;
        } else {
          car.waterTimer -= dt;
          if (car.waterTimer <= 0) {
            car.waterTimer = 0.14;
            this.fireWaterStreamFromTruck(car, fire.x, 1.2, fire.z, false);
          }
        }
        car.rig.root.position.set(car.x, car.y, car.z);
        car.rig.root.rotation.y = car.yaw;
        continue;
      }

      // Emergency Ambulance AI
      if (car.role === 'ambulance' && (this.fires.length > 0 || this.citizens.some((c) => c.injuredTimer > 0))) {
        const target = this.fires[0] ?? this.citizens.find((c) => c.injuredTimer > 0) ?? null;
        if (target) {
          const dx = target.x - car.x;
          const dz = target.z - car.z;
          const dist = Math.hypot(dx, dz);
          car.sirenOn = true;
          if (distToPlayer < 90) this.audio.playAmbulanceSirenPulse(Math.max(0.2, 1 - distToPlayer / 90));
          if (dist > 14) {
            const desiredYaw = Math.atan2(dx, dz);
            const diff = Math.atan2(Math.sin(desiredYaw - car.yaw), Math.cos(desiredYaw - car.yaw));
            car.yaw += diff * Math.min(1, dt * 3.6);
            const [rx, rz] = this.resolveBuildingCollision(
              car.x + Math.sin(car.yaw) * 20 * dt,
              car.z + Math.cos(car.yaw) * 20 * dt,
              0,
              2.2
            );
            car.x = rx;
            car.z = rz;
          } else {
            for (const c of this.citizens) {
              if (!c.missionNeeded && c.injuredTimer > 0 && Math.hypot(c.x - car.x, c.z - car.z) < 20) {
                c.injuredTimer = 0;
                c.panicTimer = 0;
                c.cheerTimer = 3.0;
              }
            }
          }
          car.rig.root.position.set(car.x, car.y, car.z);
          car.rig.root.rotation.y = car.yaw;
          continue;
        }
      }

      // Emergency Police AI
      if (car.role === 'police' && this.thieves.length > 0) {
        const target = this.thieves[0];
        const dx = target.x - car.x;
        const dz = target.z - car.z;
        const dist = Math.hypot(dx, dz);
        car.sirenOn = true;
        if (distToPlayer < 95) this.audio.playPoliceSirenPulse(Math.max(0.2, 1 - distToPlayer / 95));
        const desiredYaw = Math.atan2(dx, dz);
        const diff = Math.atan2(Math.sin(desiredYaw - car.yaw), Math.cos(desiredYaw - car.yaw));
        car.yaw += diff * Math.min(1, dt * 4.0);
        const [rx, rz] = this.resolveBuildingCollision(
          car.x + Math.sin(car.yaw) * 22 * dt,
          car.z + Math.cos(car.yaw) * 22 * dt,
          0,
          2.0
        );
        car.x = rx;
        car.z = rz;
        if (dist < 4.5) this.damageThief(target, 35, false);
        car.rig.root.position.set(car.x, car.y, car.z);
        car.rig.root.rotation.y = car.yaw;
        continue;
      }

      // ==================== NORMAL AVENUE PATROL WITH TRAFFIC LIGHTS & OBSTACLE SENSOR ====================
      car.sirenOn = false;
      let targetSpd = car.speed;
      car.isBraking = false;

      const fx = car.axis === 'z' ? 0 : car.dir;
      const fz = car.axis === 'z' ? car.dir : 0;

      // 1. Lookahead obstacle sensor (16m corridor)
      for (const other of this.trafficCars) {
        if (other === car || Math.abs(other.y) > 2) continue;
        const dx = other.x - car.x;
        const dz = other.z - car.z;
        const forwardDist = dx * fx + dz * fz;
        const lateralDist = Math.abs(dx * fz - dz * fx);
        const stopThreshold = car.rig.halfLength + other.rig.halfLength + 4.5;
        if (forwardDist > 0 && forwardDist < stopThreshold + 6 && lateralDist < 2.8) {
          if (forwardDist < stopThreshold) {
            targetSpd = 0;
            car.isBraking = true;
          } else {
            targetSpd = Math.min(targetSpd, Math.max(2, (forwardDist - stopThreshold) * 1.8));
          }
        }
      }

      // 2. Yield to player or dinosaurs in lane
      for (const c of this.creatures) {
        if (c.rig.canFly) continue;
        const dx = c.x - car.x;
        const dz = c.z - car.z;
        const fwd = dx * fx + dz * fz;
        const lat = Math.abs(dx * fz - dz * fx);
        if (fwd > 0 && fwd < car.rig.halfLength + 6 && lat < 3.0) {
          targetSpd = 0;
          car.isBraking = true;
        }
      }

      // 3. Synchronized Traffic Light Obedience at Stop Lines!
      const posAlong = car.axis === 'z' ? car.z : car.x;
      const axisSignal = car.axis === 'z' ? this.nsSignal : this.ewSignal;
      for (const rc of ROAD_COORDS) {
        if (Math.abs(rc) > 80) continue; // signalized central intersections [-64, -18, 18, 64]
        const stopLine = rc - car.dir * (JUNCTION_HALF + 1.0);
        const distToStop = (stopLine - posAlong) * car.dir;
        if (distToStop > 0 && distToStop < 11.5 + car.rig.halfLength) {
          if (axisSignal !== 'green') {
            targetSpd = 0;
            car.isBraking = true;
          }
        }
      }

      // Smooth realistic accel / brake
      const rate = targetSpd < car.currentSpeed ? 24 : 9;
      car.currentSpeed = THREE.MathUtils.damp(car.currentSpeed, targetSpd, rate, dt);

      for (const m of car.rig.taillightMats) {
        m.emissiveIntensity = car.isBraking ? 3.2 : 0.7;
      }

      if (car.axis === 'z') {
        car.z += car.dir * car.currentSpeed * dt;
        if (car.z > 138) car.z = -138;
        if (car.z < -138) car.z = 138;
      } else {
        car.x += car.dir * car.currentSpeed * dt;
        if (car.x > 138) car.x = -138;
        if (car.x < -138) car.x = 138;
      }
      car.rig.root.position.set(car.x, 0, car.z);
      car.rig.root.rotation.y = car.yaw;
      for (const w of car.rig.wheels) {
        w.rotation.x += car.rig.wheelSpinSign * car.currentSpeed * dt * 2.1;
      }
    }
  }

  private updateCitizens(dt: number) {
    const updateHuman = (cit: CitizenEntity) => {
      if (cit.missionNeeded) {
        cit.rig.leftArm.rotation.x = -2.6;
        cit.rig.rightArm.rotation.x = -2.6;
        cit.rig.root.position.set(cit.x, 0.28, cit.z);
        return;
      }
      if (cit.injuredTimer > 0) cit.injuredTimer = Math.max(0, cit.injuredTimer - dt);

      if (cit.cheerTimer > 0) {
        cit.cheerTimer -= dt;
        cit.rig.leftArm.rotation.x = -2.8;
        cit.rig.rightArm.rotation.x = -2.8;
        cit.rig.root.position.y = 0.28 + Math.abs(Math.sin(cit.cheerTimer * 12)) * 0.45;
        return;
      }

      let spd = cit.speed;
      if (cit.panicTimer > 0) {
        cit.panicTimer -= dt;
        spd = cit.speed * 2.1;
        cit.rig.leftArm.rotation.x = -2.5;
        cit.rig.rightArm.rotation.x = -2.5;
      } else {
        const dx = cit.targetX - cit.x;
        const dz = cit.targetZ - cit.z;
        if (Math.hypot(dx, dz) < 4) {
          cit.targetX = (Math.random() - 0.5) * 145;
          cit.targetZ = (Math.random() - 0.5) * 145;
        }
        cit.yaw = Math.atan2(dx, dz);
      }

      const [rx, rz] = this.resolveBuildingCollision(
        cit.x + Math.sin(cit.yaw) * spd * dt,
        cit.z + Math.cos(cit.yaw) * spd * dt,
        0.3,
        0.55
      );
      cit.x = rx;
      cit.z = rz;
      cit.walkPhase += dt * spd * 2.4;

      const swing = Math.sin(cit.walkPhase) * 0.65;
      cit.rig.leftLeg.rotation.x = -swing;
      cit.rig.rightLeg.rotation.x = swing;
      if (cit.panicTimer <= 0) {
        cit.rig.leftArm.rotation.x = swing;
        cit.rig.rightArm.rotation.x = -swing;
      }
      cit.rig.root.position.set(cit.x, this.isOnSidewalk(cit.x, cit.z) ? 0.28 : 0.04, cit.z);
      cit.rig.root.rotation.y = cit.yaw;
    };

    for (const c of this.citizens) updateHuman(c);
    for (const p of this.emergencyStaff) {
      if (this.thieves.length > 0) {
        p.targetX = this.thieves[0].x;
        p.targetZ = this.thieves[0].z;
      } else if (this.fires.length > 0) {
        p.targetX = this.fires[0].x + 6;
        p.targetZ = this.fires[0].z + 6;
      }
      updateHuman(p);
    }
  }

  private updateThieves(dt: number) {
    for (const thief of this.thieves) {
      if (thief.frozenTimer > 0) {
        thief.frozenTimer -= dt;
        if (thief.frozenTimer <= 0) thief.rig.iceBlock.visible = false;
        continue;
      }
      if (thief.empTimer > 0) {
        thief.empTimer -= dt;
        continue;
      }
      if (thief.knockTimer > 0) {
        thief.knockTimer -= dt;
        thief.x += thief.vx * dt;
        thief.z += thief.vz * dt;
        thief.vx *= 0.88;
        thief.vz *= 0.88;
      }

      const dx = thief.x - this.px;
      const dz = thief.z - this.pz;
      const dist = Math.hypot(dx, dz);
      const fleeYaw =
        dist < 55 ? Math.atan2(dx, dz) : thief.yaw + Math.sin(this.clock.elapsedTime + thief.id) * 0.45 * dt;
      const diff = Math.atan2(Math.sin(fleeYaw - thief.yaw), Math.cos(fleeYaw - thief.yaw));
      thief.yaw += diff * Math.min(1, dt * 3.5);

      const spd = thief.car ? 19.5 : 8.5;
      const [rx, rz] = this.resolveBuildingCollision(
        thief.x + Math.sin(thief.yaw) * spd * dt,
        thief.z + Math.cos(thief.yaw) * spd * dt,
        0.3,
        thief.car ? 2.1 : 0.65
      );
      if (
        Math.hypot(rx - (thief.x + Math.sin(thief.yaw) * spd * dt), rz - (thief.z + Math.cos(thief.yaw) * spd * dt)) >
        0.2
      ) {
        thief.yaw += Math.PI * 0.6;
      }
      thief.x = rx;
      thief.z = rz;

      if (thief.car) {
        thief.car.root.position.set(thief.x, 0, thief.z);
        thief.car.root.rotation.y = thief.yaw;
        for (const w of thief.car.wheels) w.rotation.x += thief.car.wheelSpinSign * spd * dt * 2.1;
      } else {
        thief.walkPhase += dt * 12;
        const sw = Math.sin(thief.walkPhase) * 0.78;
        thief.rig.leftLeg.rotation.x = -sw;
        thief.rig.rightLeg.rotation.x = sw;
        thief.rig.leftArm.rotation.x = sw;
        thief.rig.rightArm.rotation.x = -sw;
        thief.rig.root.position.set(thief.x, 0.28, thief.z);
        thief.rig.root.rotation.y = thief.yaw;
      }
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;

      // Active 3D Homing Missile Steering!
      if (p.guided && p.target) {
        const tgt = this.getTargetPosition(p.target);
        const dx = tgt.x - p.x;
        const dy = tgt.y - p.y;
        const dz = tgt.z - p.z;
        const len = Math.hypot(dx, dy, dz) || 1;
        const desiredVx = (dx / len) * p.speed;
        const desiredVy = (dy / len) * p.speed;
        const desiredVz = (dz / len) * p.speed;
        const turn = Math.min(1, dt * 8.5);
        p.vx = THREE.MathUtils.lerp(p.vx, desiredVx, turn);
        p.vy = THREE.MathUtils.lerp(p.vy, desiredVy, turn);
        p.vz = THREE.MathUtils.lerp(p.vz, desiredVz, turn);
        _v1.set(p.vx, p.vy, p.vz).normalize();
        p.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), _v1);

        p.smokeCd = (p.smokeCd ?? 0) - dt;
        if (p.smokeCd <= 0) {
          p.smokeCd = 0.06;
          this.spawnExplosionVfx(p.x, p.y, p.z, 1.4, '#cbd5e1');
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);

      let hit = p.y <= 0.25 || p.life <= 0;

      if (p.weaponId === 'freeze') {
        for (const f of [...this.fires]) {
          if (Math.hypot(f.x - p.x, f.z - p.z) < 5.5 && p.y < 6) {
            this.extinguishFire(f, true);
            hit = true;
          }
        }
      }

      if (!hit) {
        for (const t of this.thieves) {
          if (Math.hypot(t.x - p.x, t.z - p.z) < (t.car ? 3.2 : 2.2) && Math.abs(t.y + 1.2 - p.y) < 3.0) {
            hit = true;
            break;
          }
        }
      }
      if (!hit) {
        for (const c of this.creatures) {
          if (Math.hypot(c.x - p.x, c.z - p.z) < c.rig.boundingRadius + 1.4 && Math.abs(c.y + c.rig.height * 0.5 - p.y) < c.rig.height * 0.7) {
            hit = true;
            break;
          }
        }
      }
      if (!hit) {
        for (const car of this.trafficCars) {
          if (car === this.activeCarEntity || car.wrecked) continue;
          if (Math.hypot(car.x - p.x, car.z - p.z) < car.rig.halfLength && Math.abs(car.y + 1.2 - p.y) < 2.6) {
            hit = true;
            break;
          }
        }
      }
      if (!hit && this.city) {
        for (const b of this.city.destructibleBuildings) {
          if (b.collapsed) continue;
          if (p.x > b.collider.minX && p.x < b.collider.maxX && p.z > b.collider.minZ && p.z < b.collider.maxZ && p.y < b.h + 1) {
            hit = true;
            break;
          }
        }
      }

      if (hit) {
        const w = WEAPONS.find((item) => item.id === p.weaponId)!;
        if (w.gravityPull) {
          this.spawnVortexAt(p.x, Math.max(1.5, p.y), p.z, w.splashRadius, w.knockbackForce, w.damage, w.color, 1.4, false);
        } else if (w.id === 'missile' || w.id === 'plasma' || w.id === 'sonic') {
          this.detonateAt(p.x, Math.max(0.3, p.y), p.z, w.splashRadius, w.knockbackForce, w.damage, w.color, {
            igniteFire: w.id === 'plasma' || w.id === 'missile',
            buildingDamageMult: w.buildingDamageMult,
          });
        } else {
          this.applyDirectImpact(p.x, Math.max(0.3, p.y), p.z, w.damage, w.knockbackForce, w, p.vx, p.vz);
        }
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateBombs(dt: number) {
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i];
      b.vy -= 28 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.mesh.position.set(b.x, b.y, b.z);
      b.mesh.rotation.x += dt * 7;
      b.mesh.rotation.z += dt * 5;

      const hitGround = b.y <= 0.45;
      const hitTarget =
        this.thieves.some((t) => Math.hypot(t.x - b.x, t.z - b.z) < 3.2 && Math.abs(t.y + 1 - b.y) < 3) ||
        this.creatures.some((c) => Math.hypot(c.x - b.x, c.z - b.z) < c.rig.boundingRadius + 1.5 && Math.abs(c.y + 1 - b.y) < c.rig.height);

      if (hitGround || hitTarget) {
        const def = BOMBS.find((item) => item.id === b.bombId)!;

        if (b.bombId === 'blackhole') {
          this.spawnVortexAt(b.x, 2.2, b.z, b.radius, b.force, b.damage, b.color, def.vortexDuration ?? 1.8, true);
          this.audio.playWeapon('gravity');
        } else if (b.bombId === 'cluster' && !b.isMiniCluster) {
          this.detonateAt(b.x, 0.4, b.z, b.radius * 0.75, b.force * 0.7, b.damage * 0.65, b.color, {
            igniteFire: false,
            buildingDamageMult: def.buildingDamageMult,
          });
          const count = def.clusterCount ?? 5;
          for (let k = 0; k < count; k++) {
            const ang = (k / count) * Math.PI * 2;
            const grp = new THREE.Group();
            const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: '#fb923c' }));
            grp.add(m);
            grp.position.set(b.x, 1.2, b.z);
            this.scene.add(grp);
            this.bombs.push({
              mesh: grp,
              bombId: 'cluster',
              x: b.x,
              y: 1.2,
              z: b.z,
              vx: Math.cos(ang) * 14,
              vy: 9,
              vz: Math.sin(ang) * 14,
              radius: b.radius * 0.7,
              force: b.force * 0.75,
              damage: b.damage * 0.7,
              color: '#f97316',
              isMiniCluster: true,
            });
          }
        } else {
          this.detonateAt(b.x, 0.4, b.z, b.radius, b.force, b.damage, b.color, {
            empSec: def.empSec,
            igniteFire: Boolean(def.ignitesFire),
            buildingDamageMult: def.buildingDamageMult,
          });
        }
        this.scene.remove(b.mesh);
        this.bombs.splice(i, 1);
      }
    }
  }

  private updateVortices(dt: number, elapsed: number) {
    for (let i = this.vortices.length - 1; i >= 0; i--) {
      const v = this.vortices[i];
      v.life -= dt;
      v.ring.rotation.z = elapsed * 8;
      v.ring.rotation.x = Math.PI / 2 + Math.sin(elapsed * 5) * 0.35;
      const pulse = 1 + Math.sin(elapsed * 14) * 0.15;
      v.core.scale.setScalar(pulse);

      // Pull cars, thieves & creatures inward weighted by mass!
      for (const car of this.trafficCars) {
        if (car === this.activeCarEntity) continue;
        const dx = v.x - car.x;
        const dz = v.z - car.z;
        const dist = Math.hypot(dx, dz);
        if (dist < v.radius && dist > 1.5) {
          const pull = (v.force / Math.max(1.2, car.mass)) * dt * 2.2;
          car.vx += (dx / dist) * pull;
          car.vz += (dz / dist) * pull;
          car.vy = Math.max(car.vy, 4 * (1 / Math.max(1.2, car.mass)));
          car.knockTimer = 0.5;
        }
      }
      for (const c of this.creatures) {
        if (c.rig.canFly) continue;
        const dx = v.x - c.x;
        const dz = v.z - c.z;
        const dist = Math.hypot(dx, dz);
        if (dist < v.radius && dist > 1.5) {
          const pull = (v.force / Math.max(0.8, c.mass)) * dt * 2.2;
          c.vx += (dx / dist) * pull;
          c.vz += (dz / dist) * pull;
          c.knockTimer = 0.4;
        }
      }
      for (const t of this.thieves) {
        const dx = v.x - t.x;
        const dz = v.z - t.z;
        const dist = Math.hypot(dx, dz);
        if (dist < v.radius && dist > 1.0) {
          t.vx += (dx / dist) * v.force * dt * 2.0;
          t.vz += (dz / dist) * v.force * dt * 2.0;
          t.knockTimer = 0.4;
        }
      }

      if (v.life <= 0) {
        this.detonateAt(v.x, v.y, v.z, v.radius, v.force * 1.15, v.damage, v.color, {
          igniteFire: false,
          buildingDamageMult: v.isBlackhole ? 1.5 : 0.7,
        });
        this.scene.remove(v.group);
        this.vortices.splice(i, 1);
      }
    }
  }

  private updateLightningArcs(dt: number) {
    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      const a = this.lightningArcs[i];
      a.life -= dt;
      if (a.life <= 0) {
        this.scene.remove(a.line);
        a.line.geometry.dispose();
        this.lightningArcs.splice(i, 1);
      }
    }
  }

  private updateBuildings(dt: number) {
    if (!this.city) return;
    for (const b of this.city.destructibleBuildings) {
      if (b.collapsed && b.collapseProgress < 1) {
        b.collapseProgress = Math.min(1, b.collapseProgress + dt * 0.42);
        const t = b.collapseProgress;
        b.rootGroup.position.y = 0.28 - t * (b.h + 4);
        b.rootGroup.position.x = b.x + Math.sin(t * 48) * 0.55;
        b.rootGroup.rotation.z = t * 0.14;
        b.rubbleMesh.scale.set(1.15, Math.max(0.05, t * 0.85), 1.15);
        if (t >= 1) {
          b.rootGroup.visible = false;
        }
      }
    }
  }

  private updateDebris(dt: number) {
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= dt;
      d.vy -= 28 * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      d.mesh.rotation.x += d.rx * dt;
      d.mesh.rotation.z += d.rz * dt;
      if (d.mesh.position.y < 0.25) {
        d.mesh.position.y = 0.25;
        d.vy = Math.abs(d.vy) * 0.3;
        d.vx *= 0.65;
        d.vz *= 0.65;
      }
      if (d.life <= 0) {
        this.scene.remove(d.mesh);
        this.debris.splice(i, 1);
      }
    }
  }

  private updateWaterDrops(dt: number) {
    for (let i = this.waterDrops.length - 1; i >= 0; i--) {
      const d = this.waterDrops[i];
      d.life -= dt;
      d.vy -= 18 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      d.mesh.position.set(d.x, d.y, d.z);

      let remove = d.y <= 0.1 || d.life <= 0;
      for (const f of [...this.fires]) {
        if (Math.hypot(f.x - d.x, f.z - d.z) < 5.2 && d.y < 6.0) {
          f.intensity -= d.fromPlayer ? 0.15 : 0.06;
          remove = true;
          if (f.intensity <= 0) this.extinguishFire(f, d.fromPlayer);
          break;
        }
      }
      if (remove) {
        this.scene.remove(d.mesh);
        this.waterDrops.splice(i, 1);
      }
    }
  }

  private updateFires(dt: number, elapsed: number) {
    let nearestDist = 999;
    for (const f of this.fires) {
      f.age += dt;
      const sc = Math.max(0.35, f.intensity);
      f.flames.forEach((sp, idx) => {
        const flick = 0.85 + Math.sin(elapsed * 16 + idx * 2.1) * 0.25;
        sp.scale.set(3.0 * sc * flick, 4.4 * sc * flick, 1);
        sp.position.y = (1.3 + (idx % 2) * 0.5) * sc + Math.sin(elapsed * 12 + idx) * 0.18;
      });
      f.smokes.forEach((s) => {
        const cycle = ((elapsed * 1.4 + s.offset) % 5.6) / 5.6;
        s.sprite.position.y = 2.0 + cycle * 11 * sc;
        s.sprite.scale.setScalar((2.8 + cycle * 4.5) * sc);
        (s.sprite.material as THREE.SpriteMaterial).opacity = (1 - cycle) * 0.55 * sc;
      });
      const d = Math.hypot(f.x - this.px, f.z - this.pz);
      if (d < nearestDist) nearestDist = d;
    }
    if (nearestDist < 55) this.audio.playFireCrackle(Math.max(0.2, 1 - nearestDist / 55));
  }

  private updateCreatures(dt: number) {
    for (let i = this.creatures.length - 1; i >= 0; i--) {
      const c = this.creatures[i];
      if (!c.isMissionTarget) {
        c.life -= dt;
        if (c.life <= 0) {
          this.scene.remove(c.rig.root);
          this.creatures.splice(i, 1);
          continue;
        }
      }

      if (c.frozenTimer > 0) {
        c.frozenTimer -= dt;
        continue;
      }

      c.soundTimer -= dt;
      if (c.soundTimer <= 0) {
        c.soundTimer = 10 + Math.random() * 14;
        if (Math.hypot(c.x - this.px, c.z - this.pz) < 42) {
          this.audio.playAnimalSound(c.creatureId);
        }
      }

      if (c.rig.mixer) {
        c.rig.mixer.update(dt);
      }

      if (c.rig.canFly) {
        const target = this.thieves[0];
        let desiredYaw = c.yaw + dt * 0.52;
        if (target) desiredYaw = Math.atan2(target.x - c.x, target.z - c.z);
        const diff = Math.atan2(Math.sin(desiredYaw - c.yaw), Math.cos(desiredYaw - c.yaw));
        c.yaw += diff * Math.min(1, dt * 3.0);

        const targetAlt = target ? 14 : 26 + Math.sin(c.walkPhase * 0.3) * 8;
        c.y = THREE.MathUtils.damp(c.y, targetAlt, 2.5, dt);
        c.x += Math.sin(c.yaw) * c.speed * dt;
        c.z += Math.cos(c.yaw) * c.speed * dt;
        if (Math.hypot(c.x, c.z) > 175) c.yaw = Math.atan2(-c.x, -c.z);
        c.walkPhase += dt * 10;
        c.rig.root.position.set(c.x, c.y, c.z);
        c.rig.root.rotation.y = c.yaw;
        continue;
      }

      if (c.knockTimer > 0 || !c.landed) {
        if (c.knockTimer > 0) c.knockTimer -= dt;
        c.vy -= 26 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.z += c.vz * dt;
        c.vx *= 0.94;
        c.vz *= 0.94;
        if (c.y <= 0.28) {
          c.y = 0.28;
          c.vy = 0;
          if (!c.landed) {
            c.landed = true;
            this.spawnExplosionVfx(c.x, 0.4, c.z, 7, '#f59e0b');
          }
        }
      } else {
        if (c.agitatedTimer > 0) c.agitatedTimer -= dt;
        const target = this.thieves[0];
        if (target) {
          const dx = target.x - c.x;
          const dz = target.z - c.z;
          const desired = Math.atan2(dx, dz);
          const diff = Math.atan2(Math.sin(desired - c.yaw), Math.cos(desired - c.yaw));
          c.yaw += diff * Math.min(1, dt * 4.5);
          if (Math.hypot(dx, dz) < 4.5) this.arrestThief(target);
          c.rig.setAnimState('run');
        } else {
          c.yaw += Math.sin(this.clock.elapsedTime * 0.7 + i) * 0.35 * dt;
          c.rig.setAnimState(c.agitatedTimer > 0 ? 'run' : 'walk');
        }

        const moveSpd = c.speed * (c.agitatedTimer > 0 ? 1.15 : 0.75);
        const [rx, rz] = this.resolveBuildingCollision(
          c.x + Math.sin(c.yaw) * moveSpd * dt,
          c.z + Math.cos(c.yaw) * moveSpd * dt,
          0.5,
          c.rig.boundingRadius
        );
        if (
          Math.hypot(rx - (c.x + Math.sin(c.yaw) * moveSpd * dt), rz - (c.z + Math.cos(c.yaw) * moveSpd * dt)) > 0.15
        ) {
          c.yaw += 1.4;
        }
        c.x = rx;
        c.z = rz;
        c.walkPhase += dt * Math.min(12, moveSpd * 0.65);

        // Big dinosaurs push cars aside physically!
        if (c.mass >= 4.0) {
          for (const car of this.trafficCars) {
            if (Math.abs(car.y) > 2) continue;
            const d = Math.hypot(car.x - c.x, car.z - c.z);
            const pushR = c.rig.boundingRadius + car.rig.halfWidth;
            if (d < pushR && d > 0.05) {
              const nx = (car.x - c.x) / d;
              const nz = (car.z - c.z) / d;
              car.x += nx * (pushR - d);
              car.z += nz * (pushR - d);
              car.vx += nx * 12;
              car.vz += nz * 12;
              car.knockTimer = 0.6;
            }
          }
        }

        // Smooth procedural stride bob for static bear model
        if (!c.rig.mixer) {
          c.rig.bodyVisual.position.y = Math.abs(Math.sin(c.walkPhase)) * 0.12;
          c.rig.bodyVisual.rotation.z = Math.sin(c.walkPhase) * 0.06;
        }
      }

      c.rig.root.position.set(c.x, c.y, c.z);
      c.rig.root.rotation.y = c.yaw;
    }
  }

  private updateExplosions(dt: number) {
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.age += dt;
      const t = ex.age / ex.maxAge;
      if (t >= 1) {
        this.scene.remove(ex.ring);
        this.scene.remove(ex.core);
        ex.sparks.forEach((s) => this.scene.remove(s.mesh));
        this.explosions.splice(i, 1);
        continue;
      }

      const ringScale = 0.5 + t * ex.maxRadius;
      ex.ring.scale.set(ringScale, ringScale, 1);
      (ex.ring.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;

      const coreScale = (1 - t * 0.65) * (ex.maxRadius * 0.34);
      ex.core.scale.setScalar(Math.max(0.1, coreScale));
      (ex.core.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;

      for (const s of ex.sparks) {
        s.vy -= 22 * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.position.z += s.vz * dt;
        s.mesh.scale.setScalar(Math.max(0.05, 1 - t));
      }
    }
  }

  private emitHud() {
    const nearbyShop = this.mode !== 'driving' ? this.findNearbyShop() : null;

    let nearbyCarName: string | null = null;
    if (!nearbyShop && this.mode !== 'driving' && this.py < 8) {
      let best = 10.5;
      for (const car of this.trafficCars) {
        if (car.wrecked) continue;
        const d = Math.hypot(car.x - this.px, car.z - this.pz);
        if (d < best) {
          best = d;
          nearbyCarName = `${car.rig.spec.brandAr} ${car.rig.spec.modelAr}`;
        }
      }
    }

    const obj = this.getCurrentMissionObjective();
    const distToObj = obj.x !== null && obj.z !== null ? Math.hypot(obj.x - this.px, obj.z - this.pz) : 0;
    const missionSnap = this.missionMgr.buildSnapshot(obj.labelAr, obj.x, obj.z, distToObj);

    const blips: MiniMapBlip[] = [];
    for (const s of SHOPS) blips.push({ x: s.x, z: s.z, type: 'shop' });
    for (const f of this.fires) blips.push({ x: f.x, z: f.z, type: 'fire' });
    for (const c of this.creatures) blips.push({ x: c.x, z: c.z, type: 'dino' });
    for (const car of this.trafficCars) {
      if (!car.wrecked && car.role !== 'civilian') blips.push({ x: car.x, z: car.z, type: 'police' });
    }
    for (const t of this.thieves) blips.push({ x: t.x, z: t.z, type: 'thief' });
    if (obj.x !== null && obj.z !== null) {
      blips.push({ x: obj.x, z: obj.z, type: 'mission' });
    }

    const damagedCount = this.city
      ? this.city.destructibleBuildings.filter((b) => b.damageStage > 0 || b.collapsed).length
      : 0;

    const speedMps =
      this.mode === 'driving' ? Math.abs(this.carSpeed) : Math.hypot(this.pvx, this.pvz);

    this.callbacks.onHudUpdate({
      mode: this.mode,
      speedKmh: Math.round(speedMps * 3.6),
      altitude: Math.max(0, Math.round(this.py)),
      score: this.score,
      arrests: this.arrests,
      firesExtinguished: this.firesExtinguished,
      citizensRescued: this.citizensRescued,
      energy: Math.round(this.energy),
      activeCar: this.activeCarEntity?.rig.spec ?? null,
      activeVehicleRole: this.activeCarEntity?.role ?? null,
      sirenActive: Boolean(this.activeCarEntity?.sirenOn),
      nearbyCarName,
      nearbyShop,
      activeMissionText:
        missionSnap.phase === 'active' && missionSnap.mission
          ? `${missionSnap.mission.titleAr} (${missionSnap.completedCount}/${missionSnap.totalCount})`
          : this.fires.length > 0
            ? `حريق نشط (${this.fires.length}) — أطفئه بشاحنة المطافي أو الجليد!`
            : this.thieves.length > 0
              ? `مطاردة: لص هارب من ${this.thieves[0].robberyPlace}`
              : null,
      activeThievesCount: this.thieves.length,
      activeFiresCount: this.fires.length,
      activeDinosCount: this.creatures.length,
      damagedBuildingsCount: damagedCount,
      lockedTarget: this.buildLockedTargetInfo(),
      mission: missionSnap,
      playerX: this.px,
      playerZ: this.pz,
      playerYaw: this.playerYaw,
      blips,
    });
  }

  public dispose() {
    this.disposed = true;
    this.audio.stopEngine();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    canvas.removeEventListener('contextmenu', this.onContextMenu);
    canvas.removeEventListener('webglcontextlost', this.onContextLost);
    canvas.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.composer?.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}

export { MISSIONS };
