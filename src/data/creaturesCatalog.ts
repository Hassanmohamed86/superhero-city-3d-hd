export type CreatureCategory = 'dinosaur' | 'safari' | 'wild';

export interface CreatureDefinition {
  id: string;
  nameAr: string;
  nameEn: string;
  category: CreatureCategory;
  kindAr: 'ديناصور' | 'حيوان مفترس' | 'حيوان بري وطائر';
  descAr: string;
  glbPath: string;
  imagePath: string;
  primaryColor: string;
  accentColor: string;
  targetHeight: number; // realistic height in meters relative to 1.8m hero
  facingFixY: number; // Y rotation offset so front faces +Z
  speed: number;
  canFly?: boolean;
  hasBakedAnimations: boolean;
  roarKind: 'dino' | 'lion' | 'elephant' | 'panda' | 'bird' | 'wolf';
}

export const CREATURE_CATEGORIES: { id: CreatureCategory | 'all'; labelAr: string }[] = [
  { id: 'all', labelAr: 'الكل (11)' },
  { id: 'dinosaur', labelAr: 'ديناصورات (5)' },
  { id: 'safari', labelAr: 'مفترسات وغابة (3)' },
  { id: 'wild', labelAr: 'برية وطيور (3)' },
];

export const CREATURES_CATALOG: CreatureDefinition[] = [
  // ==================== 5 ANIMATED 3D DINOSAURS ====================
  {
    id: 'trex',
    nameAr: 'تي-ريكس عملاق',
    nameEn: 'T-Rex',
    category: 'dinosaur',
    kindAr: 'ديناصور',
    descAr: 'ملك الديناصورات بمجسم 3D متحرك بالكامل يزأر ويدفع السيارات!',
    glbPath: '/models/creatures/Trex.glb',
    imagePath: '/images/creatures/trex.jpg',
    primaryColor: '#22c55e',
    accentColor: '#15803d',
    targetHeight: 4.8,
    facingFixY: 0,
    speed: 14,
    hasBakedAnimations: true,
    roarKind: 'dino',
  },
  {
    id: 'triceratops',
    nameAr: 'ترايسيراتوبس',
    nameEn: 'Triceratops',
    category: 'dinosaur',
    kindAr: 'ديناصور',
    descAr: 'ديناصور مدرع بثلاثة قرون ضخمة يركض بقوة في الشوارع',
    glbPath: '/models/creatures/Triceratops.glb',
    imagePath: '/images/creatures/triceratops.jpg',
    primaryColor: '#ea580c',
    accentColor: '#fed7aa',
    targetHeight: 3.1,
    facingFixY: 0,
    speed: 13,
    hasBakedAnimations: true,
    roarKind: 'dino',
  },
  {
    id: 'raptor',
    nameAr: 'فيلوسيرابتور',
    nameEn: 'Velociraptor',
    category: 'dinosaur',
    kindAr: 'ديناصور',
    descAr: 'مفترس سريع للغاية يطارد اللصوص بين السيارات',
    glbPath: '/models/creatures/Velociraptor.glb',
    imagePath: '/images/creatures/raptor.jpg',
    primaryColor: '#dc2626',
    accentColor: '#fca5a5',
    targetHeight: 1.95,
    facingFixY: 0,
    speed: 19,
    hasBakedAnimations: true,
    roarKind: 'dino',
  },
  {
    id: 'stegosaurus',
    nameAr: 'ستيغوصورس',
    nameEn: 'Stegosaurus',
    category: 'dinosaur',
    kindAr: 'ديناصور',
    descAr: 'ديناصور بألواح ظهرية مميزة وذيل شوكي ضخم',
    glbPath: '/models/creatures/Stegosaurus.glb',
    imagePath: '/images/creatures/stegosaurus.jpg',
    primaryColor: '#059669',
    accentColor: '#facc15',
    targetHeight: 3.5,
    facingFixY: 0,
    speed: 11,
    hasBakedAnimations: true,
    roarKind: 'dino',
  },
  {
    id: 'brachiosaurus',
    nameAr: 'أباتوصورس عملاق',
    nameEn: 'Apatosaurus',
    category: 'dinosaur',
    kindAr: 'ديناصور',
    descAr: 'ديناصور عملاق طويل العنق يطل من فوق المباني والأشجار',
    glbPath: '/models/creatures/Apatosaurus.glb',
    imagePath: '/images/creatures/brachiosaurus.jpg',
    primaryColor: '#0d9488',
    accentColor: '#99f6e4',
    targetHeight: 6.4,
    facingFixY: 0,
    speed: 9.5,
    hasBakedAnimations: true,
    roarKind: 'dino',
  },

  // ==================== 3 PREDATORS & FOREST WILDLIFE ====================
  {
    id: 'lion',
    nameAr: 'الأسد الأفريقي',
    nameEn: 'African Lion',
    category: 'safari',
    kindAr: 'حيوان مفترس',
    descAr: 'ملك الغابة بلبدة ذهبية وزئير قوي يطارد اللصوص',
    glbPath: '/models/creatures/lion.glb',
    imagePath: '/images/creatures/lion.jpg',
    primaryColor: '#d97706',
    accentColor: '#78350f',
    targetHeight: 1.35,
    facingFixY: Math.PI / 2,
    speed: 16.5,
    hasBakedAnimations: true,
    roarKind: 'lion',
  },
  {
    id: 'bear',
    nameAr: 'الدب البني الضخم',
    nameEn: 'Grizzly Bear',
    category: 'safari',
    kindAr: 'حيوان مفترس',
    descAr: 'دب غابات قوي وضخم يتجول في المدينة والحديقة',
    glbPath: '/models/creatures/strong_bear.glb',
    imagePath: '/images/creatures/bear.jpg',
    primaryColor: '#92400e',
    accentColor: '#451a03',
    targetHeight: 1.75,
    facingFixY: 0,
    speed: 12.5,
    hasBakedAnimations: false,
    roarKind: 'panda',
  },
  {
    id: 'wolf',
    nameAr: 'الذئب الرمادي',
    nameEn: 'Timber Wolf',
    category: 'safari',
    kindAr: 'حيوان مفترس',
    descAr: 'ذئب سريع ورشيق بحركة جري ووثب حقيقية',
    glbPath: '/models/creatures/Wolf.glb',
    imagePath: '/images/creatures/wolf.jpg',
    primaryColor: '#64748b',
    accentColor: '#e2e8f0',
    targetHeight: 1.05,
    facingFixY: 0,
    speed: 17.5,
    hasBakedAnimations: true,
    roarKind: 'wolf',
  },

  // ==================== 3 NOBLE WILD & FLYING ANIMALS ====================
  {
    id: 'horse',
    nameAr: 'الحصان العربي الأصيل',
    nameEn: 'Arabian Horse',
    category: 'wild',
    kindAr: 'حيوان بري وطائر',
    descAr: 'حصان عربي رشيق يركض بخطوات واقعية في الشوارع',
    glbPath: '/models/creatures/Horse.glb',
    imagePath: '/images/creatures/horse.jpg',
    primaryColor: '#7c2d12',
    accentColor: '#451a03',
    targetHeight: 1.72,
    facingFixY: 0,
    speed: 18.5,
    hasBakedAnimations: true,
    roarKind: 'wolf',
  },
  {
    id: 'stag',
    nameAr: 'الأيل الملكي',
    nameEn: 'Royal Stag',
    category: 'wild',
    kindAr: 'حيوان بري وطائر',
    descAr: 'غزال ملكي بقرون متشعبة مهيبة',
    glbPath: '/models/creatures/Stag.glb',
    imagePath: '/images/creatures/stag.jpg',
    primaryColor: '#b45309',
    accentColor: '#fde68a',
    targetHeight: 1.68,
    facingFixY: 0,
    speed: 17,
    hasBakedAnimations: true,
    roarKind: 'wolf',
  },
  {
    id: 'parrot',
    nameAr: 'الببغاء الملكي الطائر',
    nameEn: 'Scarlet Macaw',
    category: 'wild',
    kindAr: 'حيوان بري وطائر',
    descAr: 'طائر ملون يحلق فوق ناطحات السحاب بأجنحة متحركة',
    glbPath: '/models/creatures/Parrot.glb',
    imagePath: '/images/creatures/parrot.jpg',
    primaryColor: '#ef4444',
    accentColor: '#3b82f6',
    targetHeight: 0.95,
    facingFixY: 0,
    speed: 22,
    canFly: true,
    hasBakedAnimations: true,
    roarKind: 'bird',
  },
];

const creaturePhotoModules = import.meta.glob<string>('../assets/images/creatures/*.webp', {
  eager: true,
  import: 'default',
});
for (const creature of CREATURES_CATALOG) {
  const filename = (creature.imagePath.split('/').pop() ?? '').replace(/\.jpg$/i, '.webp');
  const bundled = creaturePhotoModules[`../assets/images/creatures/${filename}`];
  if (bundled) {
    creature.imagePath = bundled;
  }
}
