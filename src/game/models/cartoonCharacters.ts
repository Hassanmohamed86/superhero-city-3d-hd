import * as THREE from 'three';
import { HeroDefinition } from '../../data/gameData';
import { getContactShadowTexture } from '../hdTextures';

export interface CartoonCharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  cape?: THREE.Mesh;
  flightFlame?: THREE.Group;
  iceBlock: THREE.Mesh;
}

const iceBlockMat = new THREE.MeshPhysicalMaterial({
  color: 0x7dd3fc,
  roughness: 0.12,
  metalness: 0.08,
  transparent: true,
  opacity: 0.56,
});

const contactShadowMat = new THREE.MeshBasicMaterial({
  map: getContactShadowTexture(),
  transparent: true,
  depthWrite: false,
  opacity: 0.52,
});

const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });
const bootMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.15 });
const beltMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5, metalness: 0.3 });
const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.85 });

interface HumanBuildConfig {
  suitColor: string;
  pantsColor: string;
  accentColor: string;
  skinColor: string;
  hairColor: string;
  capeColor?: string;
  auraColor?: string;
  maskColor?: string;
  hatStyle?: 'none' | 'police' | 'beanie' | 'firefighter' | 'paramedic';
  hasLootBag?: boolean;
  heightScale?: number;
}

/**
 * Builds an anatomically proportioned HD 1.80m human figure (bottom-center pivot at y = 0)
 * using smooth sculpted capsules, spheres, and tapered cylinders so scale matches realistic cars & dinosaurs.
 */
function buildRealisticHuman(cfg: HumanBuildConfig): CartoonCharacterRig {
  const root = new THREE.Group();
  const s = cfg.heightScale ?? 1.0;

  // Ground contact shadow
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), contactShadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const suitMat = new THREE.MeshStandardMaterial({
    color: cfg.suitColor,
    roughness: 0.52,
    metalness: 0.12,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: cfg.pantsColor,
    roughness: 0.68,
    metalness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: cfg.accentColor,
    roughness: 0.34,
    metalness: 0.42,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: cfg.skinColor,
    roughness: 0.62,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: cfg.hairColor,
    roughness: 0.72,
    metalness: 0.05,
  });

  // 1. Sculpted Legs (hips at y = 0.88m, grounded feet at y = 0.0m)
  const buildLeg = (xOff: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOff, 0.88, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.34, 6, 12), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    legGroup.add(thigh);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.32, 6, 12), pantsMat);
    shin.position.y = -0.58;
    shin.castShadow = true;
    legGroup.add(shin);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.26), bootMat);
    shoe.position.set(0, -0.83, 0.05);
    shoe.castShadow = true;
    legGroup.add(shoe);

    return legGroup;
  };

  const leftLeg = buildLeg(-0.125);
  const rightLeg = buildLeg(0.125);
  bodyGroup.add(leftLeg, rightLeg);

  // 2. Pelvis, Waist Belt & Tapered Athletic Torso (y = 0.86m to 1.46m)
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.18, 12), pantsMat);
  pelvis.scale.set(1.15, 1, 0.76);
  pelvis.position.y = 0.92;
  pelvis.castShadow = true;
  bodyGroup.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.065, 12), beltMat);
  belt.scale.set(1.16, 1, 0.78);
  belt.position.y = 0.99;
  bodyGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.04), goldMat);
  buckle.position.set(0, 0.99, 0.145);
  bodyGroup.add(buckle);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.175, 0.48, 14), suitMat);
  torso.scale.set(1.15, 1, 0.72);
  torso.position.y = 1.24;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Sculpted shoulder caps & chest emblem / vest stripes
  for (const sx of [-0.26, 0.26]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), suitMat);
    shoulder.position.set(sx, 1.42, 0);
    bodyGroup.add(shoulder);
  }

  if (cfg.capeColor) {
    // Superhero chest crest
    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 6), accentMat);
    crest.rotation.x = Math.PI / 2;
    crest.position.set(0, 1.32, 0.165);
    bodyGroup.add(crest);
  } else if (cfg.hatStyle === 'firefighter' || cfg.hatStyle === 'paramedic') {
    const hiVis = new THREE.Mesh(new THREE.CylinderGeometry(0.228, 0.185, 0.08, 12), accentMat);
    hiVis.scale.set(1.16, 1, 0.74);
    hiVis.position.y = 1.15;
    bodyGroup.add(hiVis);
  }

  // 3. Articulated Sculpted Arms with hands
  const buildArm = (xOff: number) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xOff, 1.42, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.24, 6, 10), suitMat);
    upper.position.y = -0.15;
    upper.castShadow = true;
    armGroup.add(upper);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 6, 10), suitMat);
    forearm.position.y = -0.39;
    forearm.castShadow = true;
    armGroup.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), cfg.capeColor ? accentMat : skinMat);
    hand.position.y = -0.54;
    armGroup.add(hand);

    return armGroup;
  };

  const leftArm = buildArm(-0.29);
  const rightArm = buildArm(0.29);
  bodyGroup.add(leftArm, rightArm);

  // 4. Neck & Realistic Sculpted Head (top of head ~1.80m!)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.11, 10), skinMat);
  neck.position.y = 1.51;
  bodyGroup.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 1.66, 0);
  bodyGroup.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.138, 16, 14), skinMat);
  cranium.scale.set(0.92, 1.08, 0.98);
  cranium.castShadow = true;
  head.add(cranium);

  // Subtle nose & ears for authentic silhouette
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.055, 6), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.01, 0.135);
  head.add(nose);

  for (const ex of [-0.125, 0.125]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), skinMat);
    ear.scale.set(0.5, 1.2, 0.8);
    ear.position.set(ex, -0.005, 0);
    head.add(ear);
  }

  // Realistic Eyes & Brows
  for (const ex of [-0.048, 0.048]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeWhiteMat);
    eye.position.set(ex, 0.025, 0.118);
    head.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), pupilMat);
    pupil.position.set(ex, 0.025, 0.134);
    head.add(pupil);
  }

  // Hero / Bandit Mask
  if (cfg.maskColor) {
    const maskMat = new THREE.MeshStandardMaterial({ color: cfg.maskColor, roughness: 0.45 });
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.065, 0.06), maskMat);
    mask.position.set(0, 0.028, 0.112);
    head.add(mask);
  }

  // Hair or Role Helmet/Cap
  if (cfg.hatStyle === 'police') {
    const capMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45 });
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.132, 0.1, 14), capMat);
    crown.position.set(0, 0.11, 0);
    head.add(crown);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 12, 1, false, -0.8, 1.6), beltMat);
    brim.position.set(0, 0.065, 0.07);
    head.add(brim);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.02), goldMat);
    badge.position.set(0, 0.105, 0.142);
    head.add(badge);
  } else if (cfg.hatStyle === 'firefighter') {
    const helmMat = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.22, clearcoat: 0.9 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.152, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), helmMat);
    dome.position.set(0, 0.05, 0);
    head.add(dome);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.185, 0.025, 14), helmMat);
    brim.position.set(0, 0.045, -0.025);
    head.add(brim);
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.075, 0.025), goldMat);
    shield.position.set(0, 0.11, 0.148);
    head.add(shield);
  } else if (cfg.hatStyle === 'beanie') {
    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.148, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), beltMat);
    beanie.position.set(0, 0.045, 0);
    head.add(beanie);
  } else {
    // Sculpted natural hair cap
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.146, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.scale.set(0.95, 1.04, 1.02);
    hair.position.set(0, 0.032, -0.01);
    head.add(hair);
  }

  // Optional Flowing Superhero Cape & Flight Thruster Jet Flames
  let cape: THREE.Mesh | undefined;
  let flightFlame: THREE.Group | undefined;
  if (cfg.capeColor) {
    const capeMat = new THREE.MeshStandardMaterial({
      color: cfg.capeColor,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    const capeGeo = new THREE.PlaneGeometry(0.46, 0.98);
    capeGeo.translate(0, -0.49, 0);
    cape = new THREE.Mesh(capeGeo, capeMat);
    cape.position.set(0, 1.44, -0.15);
    cape.rotation.x = 0.14;
    cape.castShadow = true;
    bodyGroup.add(cape);

    flightFlame = new THREE.Group();
    const flameMat = new THREE.MeshBasicMaterial({
      color: cfg.auraColor ?? '#38bdf8',
      transparent: true,
      opacity: 0.85,
    });
    for (const fx of [-0.125, 0.125]) {
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.72, 10), flameMat);
      jet.rotation.x = Math.PI;
      jet.position.set(fx, -0.35, -0.04);
      flightFlame.add(jet);
    }
    flightFlame.visible = false;
    bodyGroup.add(flightFlame);
  }

  if (cfg.hasLootBag) {
    const bagMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), bagMat);
    bag.scale.set(0.9, 1.15, 0.85);
    bag.position.set(0.16, 1.24, -0.22);
    bodyGroup.add(bag);
  }

  // Freeze block (hidden unless frozen by Ice beam)
  const iceBlock = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.95, 0.95), iceBlockMat);
  iceBlock.position.y = 0.98;
  iceBlock.visible = false;
  root.add(iceBlock);

  root.scale.setScalar(s);

  return {
    root,
    bodyGroup,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    cape,
    flightFlame,
    iceBlock,
  };
}

export function buildCartoonHero(def: HeroDefinition): CartoonCharacterRig {
  return buildRealisticHuman({
    suitColor: def.suitColor,
    pantsColor: def.suitColor,
    accentColor: def.accentColor,
    skinColor: def.skinColor,
    hairColor: def.hairColor,
    capeColor: def.capeColor,
    auraColor: def.auraColor,
    maskColor: def.id === 'falcon' || def.id === 'volt' ? def.suitColor : undefined,
    heightScale: 1.02, // ~1.84m heroic stature
  });
}

const CITIZEN_SHIRTS = ['#2563eb', '#e11d48', '#059669', '#d97706', '#7c3aed', '#0891b2', '#475569', '#db2777'];
const CITIZEN_PANTS = ['#1e293b', '#334155', '#1e3a8a', '#3f3f46', '#44403c'];
const SKIN_TONES = ['#f5cba7', '#e5b28a', '#c68642', '#8d5524', '#fad7b8'];
const HAIR_TONES = ['#1c1917', '#451a03', '#78350f', '#d97706', '#334155'];

export function buildCartoonCitizen(seed: number): CartoonCharacterRig {
  return buildRealisticHuman({
    suitColor: CITIZEN_SHIRTS[seed % CITIZEN_SHIRTS.length],
    pantsColor: CITIZEN_PANTS[(seed * 3) % CITIZEN_PANTS.length],
    accentColor: '#f8fafc',
    skinColor: SKIN_TONES[(seed * 5) % SKIN_TONES.length],
    hairColor: HAIR_TONES[(seed * 7) % HAIR_TONES.length],
    heightScale: 0.93 + ((seed % 5) * 0.03), // 1.67m - 1.88m natural variation
  });
}

export function buildCartoonPolice(seed: number): CartoonCharacterRig {
  return buildRealisticHuman({
    suitColor: '#1d4ed8',
    pantsColor: '#0f172a',
    accentColor: '#facc15',
    skinColor: SKIN_TONES[seed % SKIN_TONES.length],
    hairColor: '#1e293b',
    hatStyle: 'police',
    heightScale: 1.0,
  });
}

export function buildFirefighter(seed: number): CartoonCharacterRig {
  return buildRealisticHuman({
    suitColor: '#b91c1c',
    pantsColor: '#1e293b',
    accentColor: '#facc15',
    skinColor: SKIN_TONES[seed % SKIN_TONES.length],
    hairColor: '#1e293b',
    hatStyle: 'firefighter',
    heightScale: 1.01,
  });
}

export function buildParamedic(seed: number): CartoonCharacterRig {
  return buildRealisticHuman({
    suitColor: '#f8fafc',
    pantsColor: '#1e3a8a',
    accentColor: '#ef4444',
    skinColor: SKIN_TONES[seed % SKIN_TONES.length],
    hairColor: '#3b2416',
    hatStyle: 'paramedic',
    heightScale: 0.98,
  });
}

export function buildCartoonThief(seed: number): CartoonCharacterRig {
  return buildRealisticHuman({
    suitColor: '#1f2937',
    pantsColor: '#111827',
    accentColor: '#ef4444',
    skinColor: SKIN_TONES[seed % SKIN_TONES.length],
    hairColor: '#0f172a',
    maskColor: '#09090b',
    hatStyle: 'beanie',
    hasLootBag: true,
    heightScale: 1.0,
  });
}
