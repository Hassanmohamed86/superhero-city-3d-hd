import * as THREE from 'three';
import { CarSpec, VehicleRole } from '../../data/carsCatalog';
import { AssetManager } from '../assetManager';
import { getContactShadowTexture } from '../hdTextures';

export interface CarRig {
  root: THREE.Group;
  wheels: THREE.Object3D[];
  frontWheelPivots: THREE.Object3D[];
  wheelSpinSign: number;
  sirenRed?: THREE.Mesh;
  sirenBlue?: THREE.Mesh;
  sirenRedMats: THREE.MeshStandardMaterial[];
  sirenBlueMats: THREE.MeshStandardMaterial[];
  headlightMats: THREE.MeshStandardMaterial[];
  taillightMats: THREE.MeshStandardMaterial[];
  waterTurret?: THREE.Group;
  spec: CarSpec;
  role: VehicleRole;
  length: number;
  width: number;
  height: number;
  halfLength: number;
  halfWidth: number;
}

const contactShadowMat = new THREE.MeshBasicMaterial({
  map: getContactShadowTexture(),
  transparent: true,
  depthWrite: false,
  opacity: 0.54,
});

function buildCarFromCachedGltf(spec: CarSpec, root: THREE.Group): Partial<CarRig> | null {
  const gltf = AssetManager.getCachedGltf(spec.glbPath);
  if (!gltf) return null;

  const modelWrap = new THREE.Group();
  const cloned = gltf.scene.clone(true);
  modelWrap.add(cloned);
  modelWrap.rotation.y = spec.facingFixY;

  const sirenRedMats: THREE.MeshStandardMaterial[] = [];
  const sirenBlueMats: THREE.MeshStandardMaterial[] = [];
  const headlightMats: THREE.MeshStandardMaterial[] = [];
  const taillightMats: THREE.MeshStandardMaterial[] = [];
  const wheels: THREE.Object3D[] = [];
  const frontWheelPivots: THREE.Object3D[] = [];

  // Identify Ferrari wheel nodes if present
  for (const wName of ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr']) {
    const node = cloned.getObjectByName(wName);
    if (node) {
      wheels.push(node);
      if (wName === 'wheel_fl' || wName === 'wheel_fr') {
        frontWheelPivots.push(node);
      }
    }
  }

  cloned.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const upgradeMaterial = (orig: THREE.Material): THREE.Material => {
      const mName = orig.name || '';

      // Body Paint: physical metallic clearcoat finish
      if (mName === 'paint' || mName === 'Body_Color') {
        return new THREE.MeshPhysicalMaterial({
          name: mName,
          color: new THREE.Color(spec.primaryColor),
          metalness: spec.paintMetalness,
          roughness: spec.paintRoughness,
          clearcoat: spec.clearcoat,
          clearcoatRoughness: 0.08,
          envMapIntensity: 1.35,
        });
      }

      // Tinted Reflective Windshield & Cabin Glass
      if (mName === 'glass' || mName === 'Glass_Gray') {
        return new THREE.MeshPhysicalMaterial({
          name: mName,
          color: 0x0f172a,
          metalness: 0.12,
          roughness: 0.06,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
          transparent: true,
          opacity: 0.84,
          envMapIntensity: 1.6,
        });
      }

      // Chrome & Alloy Rims
      if (mName === 'chrome' || mName === 'metal_chrome' || mName === 'rim' || mName === 'aluminium') {
        return new THREE.MeshStandardMaterial({
          name: mName,
          color: 0xe2e8f0,
          metalness: 0.88,
          roughness: 0.18,
          envMapIntensity: 1.4,
        });
      }

      // Headlights
      if (mName === 'headlight' || mName === 'Projector_Glass') {
        const mat = new THREE.MeshStandardMaterial({
          name: mName,
          color: 0xfffbeb,
          emissive: 0xfef3c7,
          emissiveIntensity: 1.5,
          roughness: 0.12,
          metalness: 0.1,
        });
        headlightMats.push(mat);
        return mat;
      }

      // Dynamic Braking Taillights
      if (mName === 'taillight' || mName === 'Taillight_Glass') {
        const mat = new THREE.MeshStandardMaterial({
          name: mName,
          color: 0xdc2626,
          emissive: 0xef4444,
          emissiveIntensity: 0.75,
          roughness: 0.18,
          metalness: 0.1,
        });
        taillightMats.push(mat);
        return mat;
      }

      // Flashing Emergency Lightbars
      if (mName === 'light-red') {
        const mat = new THREE.MeshStandardMaterial({
          name: mName,
          color: 0xef4444,
          emissive: 0xff1a1a,
          emissiveIntensity: 0.5,
          roughness: 0.15,
        });
        sirenRedMats.push(mat);
        return mat;
      }
      if (mName === 'light-blue' || mName === 'light-white') {
        const isBlue = mName === 'light-blue';
        const mat = new THREE.MeshStandardMaterial({
          name: mName,
          color: isBlue ? 0x3b82f6 : 0xe0f2fe,
          emissive: isBlue ? 0x2563eb : 0x38bdf8,
          emissiveIntensity: 0.5,
          roughness: 0.15,
        });
        sirenBlueMats.push(mat);
        return mat;
      }

      const clonedMat = orig.clone();
      if (clonedMat instanceof THREE.MeshStandardMaterial) {
        clonedMat.envMapIntensity = 1.0;
      }
      return clonedMat;
    };

    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map(upgradeMaterial)
      : upgradeMaterial(mesh.material);
  });

  // Normalize length, center X/Z, and ground Y=0 accurately
  modelWrap.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(modelWrap);
  const curLen = box.max.z - box.min.z;
  if (curLen > 0.1) {
    const scale = spec.targetLength / curLen;
    modelWrap.scale.multiplyScalar(scale);
  }
  modelWrap.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(modelWrap);
  modelWrap.position.x -= (box2.min.x + box2.max.x) * 0.5;
  modelWrap.position.z -= (box2.min.z + box2.max.z) * 0.5;
  modelWrap.position.y -= box2.min.y;

  const finalSize = new THREE.Vector3();
  box2.getSize(finalSize);
  const width = Math.max(1.75, finalSize.x);
  const height = Math.max(1.05, finalSize.y);
  const length = Math.max(3.6, finalSize.z);

  root.add(modelWrap);

  // Soft realistic contact shadow beneath tires & chassis
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 1.18, length * 1.06),
    contactShadowMat
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  // Optional water turret anchor for Fire Truck water cannon
  let waterTurret: THREE.Group | undefined;
  if (spec.vehicleRole === 'fire_truck') {
    waterTurret = new THREE.Group();
    waterTurret.position.set(0, height * 0.94, length * 0.28);
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, 0.75, 10),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.22 })
    );
    nozzle.rotation.x = Math.PI / 2 - 0.15;
    waterTurret.add(nozzle);
    root.add(waterTurret);
  }

  return {
    wheels,
    frontWheelPivots,
    wheelSpinSign: spec.facingFixY !== 0 ? -1 : 1,
    sirenRedMats,
    sirenBlueMats,
    headlightMats,
    taillightMats,
    waterTurret,
    length,
    width,
    height,
    halfLength: length * 0.5,
    halfWidth: width * 0.5,
  };
}

/**
 * Builds a real 3D GLB vehicle rig immediately from AssetManager's preloaded cache
 * (or attaches a clean fallback and hydrates asynchronously if called before preload finishes).
 */
export function buildRealBrandCar(spec: CarSpec): CarRig {
  const role: VehicleRole = spec.vehicleRole ?? (spec.isPolice ? 'police' : 'civilian');
  const root = new THREE.Group();

  const rig: CarRig = {
    root,
    wheels: [],
    frontWheelPivots: [],
    wheelSpinSign: 1,
    sirenRedMats: [],
    sirenBlueMats: [],
    headlightMats: [],
    taillightMats: [],
    spec,
    role,
    length: spec.targetLength,
    width: role === 'fire_truck' ? 2.55 : 2.1,
    height: role === 'fire_truck' ? 3.05 : role === 'ambulance' ? 2.75 : 1.45,
    halfLength: spec.targetLength * 0.5,
    halfWidth: (role === 'fire_truck' ? 2.55 : 2.1) * 0.5,
  };

  const built = buildCarFromCachedGltf(spec, root);
  if (built) {
    Object.assign(rig, built);
    return rig;
  }

  // Fallback minimalist chassis while GLB loads asynchronously
  const tempBody = new THREE.Mesh(
    new THREE.BoxGeometry(rig.width * 0.88, rig.height * 0.65, rig.length * 0.9),
    new THREE.MeshStandardMaterial({ color: spec.primaryColor, roughness: 0.3, metalness: 0.5 })
  );
  tempBody.position.y = rig.height * 0.4;
  tempBody.castShadow = true;
  root.add(tempBody);

  AssetManager.loadGltf(spec.glbPath)
    .then(() => {
      root.remove(tempBody);
      const hydrated = buildCarFromCachedGltf(spec, root);
      if (hydrated) Object.assign(rig, hydrated);
    })
    .catch(() => {});

  return rig;
}
