import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { CARS_CATALOG, CarSpec, TRAFFIC_EXTRA_VEHICLES } from '../data/carsCatalog';
import { CREATURES_CATALOG, CreatureDefinition } from '../data/creaturesCatalog';
import asphaltDiffUrl from '../assets/textures/asphalt_diff.webp';
import asphaltNorUrl from '../assets/textures/asphalt_nor.webp';
import asphaltRoughUrl from '../assets/textures/asphalt_rough.webp';
import concreteDiffUrl from '../assets/textures/concrete_diff.webp';
import concreteNorUrl from '../assets/textures/concrete_nor.webp';
import concreteRoughUrl from '../assets/textures/concrete_rough.webp';

export interface LoadedPbrTextureSet {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
}

export interface LoadedPropData {
  scene: THREE.Group;
  materialsByName: Map<string, THREE.MeshStandardMaterial>;
}

const PROP_PATHS = [
  '/models/props/TrafficLight.glb',
  '/models/props/Streetlight_Double.glb',
  '/models/props/Sign_Stop.glb',
];

function resolveAssetUrl(url: string): string {
  if (!url.startsWith('/')) return url;
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${url.slice(1)}`;
}

class GameAssetManager {
  private gltfLoader: GLTFLoader;
  private dracoLoader: DRACOLoader;
  private hdrLoader = new HDRLoader();
  private texLoader = new THREE.TextureLoader();

  private gltfCache = new Map<string, GLTF>();
  private gltfPromises = new Map<string, Promise<GLTF>>();
  private texCache = new Map<string, THREE.Texture>();

  public envMap: THREE.Texture | null = null;
  public asphaltSet: LoadedPbrTextureSet | null = null;
  public concreteSet: LoadedPbrTextureSet | null = null;
  public loaded = false;

  constructor() {
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath(resolveAssetUrl('/draco/'));
    this.gltfLoader = new GLTFLoader();
    this.gltfLoader.setDRACOLoader(this.dracoLoader);
  }

  public loadGltf(url: string): Promise<GLTF> {
    const cached = this.gltfCache.get(url);
    if (cached) return Promise.resolve(cached);

    const existing = this.gltfPromises.get(url);
    if (existing) return existing;

    const promise = new Promise<GLTF>((resolve, reject) => {
      this.gltfLoader.load(
        resolveAssetUrl(url),
        (gltf) => {
          this.gltfCache.set(url, gltf);
          resolve(gltf);
        },
        undefined,
        (err) => {
          this.gltfPromises.delete(url);
          reject(err);
        }
      );
    });
    this.gltfPromises.set(url, promise);
    return promise;
  }

  public getCachedGltf(url: string): GLTF | null {
    return this.gltfCache.get(url) ?? null;
  }

  private loadTexture(
    url: string,
    srgb: boolean,
    repeatX: number,
    repeatY: number,
    anisotropy: number
  ): Promise<THREE.Texture> {
    const key = `${url}|${srgb}|${repeatX}|${repeatY}`;
    const existing = this.texCache.get(key);
    if (existing) return Promise.resolve(existing);

    return new Promise((resolve, reject) => {
      this.texLoader.load(
        url,
        (tex) => {
          tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(repeatX, repeatY);
          tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
          tex.needsUpdate = true;
          this.texCache.set(key, tex);
          resolve(tex);
        },
        undefined,
        reject
      );
    });
  }

  public async preloadAll(
    renderer: THREE.WebGLRenderer,
    maxAnisotropy: number,
    onProgress?: (percent: number, labelAr: string) => void
  ): Promise<void> {
    if (this.loaded) {
      onProgress?.(100, 'المدينة جاهزة للانطلاق!');
      return;
    }

    const vehicleUrls = Array.from(
      new Set([...CARS_CATALOG, ...TRAFFIC_EXTRA_VEHICLES].map((c) => c.glbPath))
    );
    const creatureUrls = Array.from(new Set(CREATURES_CATALOG.map((c) => c.glbPath)));
    const allGlbs = [...vehicleUrls, ...creatureUrls, ...PROP_PATHS];

    // +7 for HDRI + 6 PBR textures
    const totalTasks = allGlbs.length + 7;
    let doneCount = 0;

    const bump = (labelAr: string) => {
      doneCount++;
      const pct = Math.min(99, Math.round((doneCount / totalTasks) * 100));
      onProgress?.(pct, labelAr);
    };

    onProgress?.(5, 'جاري تحميل الإضاءة السماوية وخامات الشوارع...');

    // 1. Load Sky HDRI + Poly Haven 1K PBR asphalt & concrete
    const hdriPromise = new Promise<void>((resolve) => {
      this.hdrLoader.load(
        resolveAssetUrl('/hdri/sky_1k.hdr'),
        (hdrTex) => {
          try {
            const pmrem = new THREE.PMREMGenerator(renderer);
            pmrem.compileEquirectangularShader();
            this.envMap = pmrem.fromEquirectangular(hdrTex).texture;
            pmrem.dispose();
            hdrTex.dispose();
          } catch {
            // Keep graceful fallback
          }
          bump('تم تحميل إضاءة السماء الواقعية HDRI');
          resolve();
        },
        undefined,
        () => {
          bump('تم تهيئة الإضاءة');
          resolve();
        }
      );
    });

    const pbrMap: Record<'asphalt' | 'concrete', { diff: string; nor: string; rough: string }> = {
      asphalt: { diff: asphaltDiffUrl, nor: asphaltNorUrl, rough: asphaltRoughUrl },
      concrete: { diff: concreteDiffUrl, nor: concreteNorUrl, rough: concreteRoughUrl },
    };

    const loadPbr = async (prefix: 'asphalt' | 'concrete', rx: number, ry: number): Promise<LoadedPbrTextureSet | null> => {
      try {
        const urls = pbrMap[prefix];
        const [map, normalMap, roughnessMap] = await Promise.all([
          this.loadTexture(urls.diff, true, rx, ry, maxAnisotropy).finally(() =>
            bump('جاري تحميل خامات الأسفلت والأرصفة HD...')
          ),
          this.loadTexture(urls.nor, false, rx, ry, maxAnisotropy).finally(() =>
            bump('جاري تحميل خرائط العمق والخشونة PBR...')
          ),
          this.loadTexture(urls.rough, false, rx, ry, maxAnisotropy).finally(() =>
            bump('جاري تجهيز انعكاسات الشوارع...')
          ),
        ]);
        return { map, normalMap, roughnessMap };
      } catch {
        return null;
      }
    };

    const [asphaltSet, concreteSet] = await Promise.all([
      loadPbr('asphalt', 1, 1),
      loadPbr('concrete', 1, 1),
      hdriPromise,
    ]);
    this.asphaltSet = asphaltSet;
    this.concreteSet = concreteSet;

    // 2. Preload all GLB models in parallel batches
    await Promise.all(
      allGlbs.map((url) =>
        this.loadGltf(url)
          .catch((e) => {
            console.warn('Asset preload warning:', url, e);
          })
          .finally(() => {
            if (url.includes('/vehicles/')) bump('جاري تحميل مجسمات السيارات 3D...');
            else if (url.includes('/creatures/')) bump('جاري تحميل مجسمات الديناصورات والحيوانات 3D...');
            else bump('جاري تجهيز إشارات المرور والإنارة...');
          })
      )
    );

    this.loaded = true;
    onProgress?.(100, 'المدينة جاهزة — اختر مهمتك وانطلق!');
  }

  public cloneProp(url: string, targetHeight: number): LoadedPropData | null {
    const gltf = this.getCachedGltf(url);
    if (!gltf) return null;

    const root = new THREE.Group();
    const inner = gltf.scene.clone(true);
    const materialsByName = new Map<string, THREE.MeshStandardMaterial>();

    inner.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const cloneMat = (m: THREE.Material): THREE.Material => {
          const cloned = m.clone();
          if (cloned instanceof THREE.MeshStandardMaterial && cloned.name) {
            materialsByName.set(cloned.name, cloned);
          }
          return cloned;
        };
        mesh.material = Array.isArray(mesh.material)
          ? mesh.material.map(cloneMat)
          : cloneMat(mesh.material);
      }
    });

    root.add(inner);
    inner.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(inner);
    const h = box.max.y - box.min.y;
    if (h > 0.0001) {
      const s = targetHeight / h;
      inner.scale.multiplyScalar(s);
    }
    inner.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(inner);
    inner.position.x -= (box2.min.x + box2.max.x) * 0.5;
    inner.position.z -= (box2.min.z + box2.max.z) * 0.5;
    inner.position.y -= box2.min.y;

    return { scene: root, materialsByName };
  }

  public cloneCreatureScene(def: CreatureDefinition): {
    inner: THREE.Group;
    mixer?: THREE.AnimationMixer;
    actions: Record<string, THREE.AnimationAction>;
    width: number;
    height: number;
    length: number;
  } | null {
    const gltf = this.getCachedGltf(def.glbPath);
    if (!gltf) return null;

    const inner = new THREE.Group();
    const clonedScene = SkeletonUtils.clone(gltf.scene) as THREE.Group;
    inner.add(clonedScene);
    inner.rotation.y = def.facingFixY;

    clonedScene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false; // prevents skinned meshes popping near camera edges
      }
    });

    let mixer: THREE.AnimationMixer | undefined;
    const actions: Record<string, THREE.AnimationAction> = {};

    if (gltf.animations && gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(clonedScene);
      const clips = gltf.animations;

      const findClip = (re: RegExp) => clips.find((c) => re.test(c.name));
      const idleClip = findClip(/idle/i) ?? clips[0];
      const walkClip = findClip(/walk/i) ?? findClip(/run|gallop/i) ?? clips[0];
      const runClip = findClip(/run|gallop/i) ?? walkClip ?? clips[0];
      const attackClip = findClip(/attack|bite|headbutt/i) ?? runClip ?? clips[0];

      if (idleClip) actions.idle = mixer.clipAction(idleClip);
      if (walkClip) actions.walk = mixer.clipAction(walkClip);
      if (runClip) actions.run = mixer.clipAction(runClip);
      if (attackClip) actions.attack = mixer.clipAction(attackClip);

      // Step the default animation once before measuring bounding box so posed bones match ground level
      const initial = actions.walk ?? actions.idle;
      if (initial) {
        initial.play();
        mixer.update(0.02);
      }
    }

    inner.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(inner);
    const curH = box.max.y - box.min.y;
    if (curH > 0.0001 && Number.isFinite(curH)) {
      const s = def.targetHeight / curH;
      inner.scale.multiplyScalar(s);
    }

    inner.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(inner);
    if (Number.isFinite(box2.min.y)) {
      inner.position.x -= (box2.min.x + box2.max.x) * 0.5;
      inner.position.z -= (box2.min.z + box2.max.z) * 0.5;
      inner.position.y -= box2.min.y;
    }

    const size = new THREE.Vector3();
    box2.getSize(size);

    return {
      inner,
      mixer,
      actions,
      width: Math.max(0.6, size.x),
      height: Math.max(0.6, size.y),
      length: Math.max(0.6, size.z),
    };
  }
}

export const AssetManager = new GameAssetManager();
