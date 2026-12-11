import * as THREE from 'three';
import { CreatureDefinition } from '../../data/creaturesCatalog';
import { AssetManager } from '../assetManager';
import { getContactShadowTexture } from '../hdTextures';

export type CreatureAnimState = 'idle' | 'walk' | 'run' | 'attack';

export interface CartoonCreatureRig {
  root: THREE.Group;
  bodyVisual: THREE.Group;
  legs: THREE.Object3D[];
  wings?: THREE.Object3D[];
  head?: THREE.Object3D;
  tail?: THREE.Object3D;
  mixer?: THREE.AnimationMixer;
  actions: Record<string, THREE.AnimationAction>;
  activeAnim?: CreatureAnimState;
  setAnimState: (state: CreatureAnimState) => void;
  canFly: boolean;
  boundingRadius: number;
  height: number;
}

const shadowMat = new THREE.MeshBasicMaterial({
  map: getContactShadowTexture(),
  transparent: true,
  depthWrite: false,
  opacity: 0.5,
});

function hydrateCreatureRig(def: CreatureDefinition, rig: CartoonCreatureRig): boolean {
  const cloned = AssetManager.cloneCreatureScene(def);
  if (!cloned) return false;

  rig.bodyVisual.clear();
  rig.bodyVisual.add(cloned.inner);
  rig.mixer = cloned.mixer;
  rig.actions = cloned.actions;
  rig.height = cloned.height;
  rig.boundingRadius = Math.max(0.55, Math.min(2.8, Math.max(cloned.width, cloned.length) * 0.38));

  // Scale contact shadow to creature footprint
  const shadow = rig.root.getObjectByName('creature_shadow') as THREE.Mesh | undefined;
  if (shadow) {
    const s = Math.max(1.1, Math.max(cloned.width, cloned.length) * 0.95);
    shadow.scale.set(s, s, 1);
  }

  rig.activeAnim = 'walk';
  return true;
}

/**
 * Builds a real animated 3D GLB Dinosaur or Wildlife Creature rig with skeletal AnimationMixer.
 */
export function buildCartoonCreature(def: CreatureDefinition): CartoonCreatureRig {
  const root = new THREE.Group();
  const bodyVisual = new THREE.Group();
  root.add(bodyVisual);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat);
  shadow.name = 'creature_shadow';
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  const rig: CartoonCreatureRig = {
    root,
    bodyVisual,
    legs: [],
    actions: {},
    canFly: Boolean(def.canFly),
    boundingRadius: Math.max(0.7, def.targetHeight * 0.4),
    height: def.targetHeight,
    setAnimState(state: CreatureAnimState) {
      if (!this.mixer || this.activeAnim === state) return;
      const prevAction = this.activeAnim ? this.actions[this.activeAnim] : undefined;
      const nextAction = this.actions[state] ?? this.actions.walk ?? this.actions.idle;
      if (!nextAction || nextAction === prevAction) return;

      nextAction.reset();
      nextAction.setEffectiveTimeScale(1);
      nextAction.setEffectiveWeight(1);
      nextAction.play();
      if (prevAction && prevAction.isRunning()) {
        nextAction.crossFadeFrom(prevAction, 0.22, true);
      }
      this.activeAnim = state;
    },
  };

  if (hydrateCreatureRig(def, rig)) {
    return rig;
  }

  // Fallback capsule while async GLB loads (if ever called before preload completes)
  const placeholder = new THREE.Mesh(
    new THREE.CapsuleGeometry(def.targetHeight * 0.22, def.targetHeight * 0.45, 6, 10),
    new THREE.MeshStandardMaterial({ color: def.primaryColor, roughness: 0.7 })
  );
  placeholder.position.y = def.targetHeight * 0.45;
  placeholder.castShadow = true;
  bodyVisual.add(placeholder);

  AssetManager.loadGltf(def.glbPath)
    .then(() => {
      hydrateCreatureRig(def, rig);
    })
    .catch(() => {});

  return rig;
}
