export type HeroId = 'falcon' | 'blaze' | 'frost' | 'titan' | 'volt';
export type WeaponId =
  | 'laser'
  | 'minigun'
  | 'plasma'
  | 'missile'
  | 'freeze'
  | 'lightning_gun'
  | 'sonic'
  | 'gravity';
export type BombId = 'fire' | 'lightning' | 'cluster' | 'blackhole' | 'mega';
export type CreatureId = string;
export type TimeOfDay = 'day' | 'sunset' | 'night';

export interface HeroDefinition {
  id: HeroId;
  nameAr: string;
  titleAr: string;
  powerNameAr: string;
  powerDescAr: string;
  suitColor: string;
  accentColor: string;
  capeColor: string;
  hairColor: string;
  skinColor: string;
  auraColor: string;
  flightSpeed: number;
  defaultWeapon: WeaponId;
  defaultBomb: BombId;
}

export interface WeaponDefinition {
  id: WeaponId;
  nameAr: string;
  descAr: string;
  color: string;
  cooldown: number;
  speed: number;
  splashRadius: number;
  damage: number;
  knockbackForce: number;
  buildingDamageMult: number;
  vehicleDamageMult: number;
  creatureDamageMult: number;
  guided?: boolean;
  freezeSec?: number;
  empSec?: number;
  gravityPull?: boolean;
}

export interface BombDefinition {
  id: BombId;
  nameAr: string;
  descAr: string;
  color: string;
  radius: number;
  force: number;
  cooldown: number;
  damage: number;
  buildingDamageMult: number;
  ignitesFire?: boolean;
  empSec?: number;
  clusterCount?: number;
  vortexDuration?: number;
}

export interface CreatureDefinition {
  id: CreatureId;
  nameAr: string;
  kindAr: 'ديناصور' | 'حيوان';
  descAr: string;
  primaryColor: string;
  accentColor: string;
  scale: number;
  speed: number;
}

export type ShopItemAction =
  | 'speed_boost'
  | 'super_charge'
  | 'weapon_upgrade'
  | 'bomb_upgrade'
  | 'open_showroom'
  | 'spawn_police'
  | 'spawn_ambulance'
  | 'spawn_firetruck'
  | 'spawn_pet_dog'
  | 'spawn_pet_lion'
  | 'spawn_pet_trex'
  | 'spawn_pet_ptero'
  | 'start_mission'
  | 'call_backup';

export interface ShopItem {
  id: string;
  nameAr: string;
  descAr: string;
  price: number;
  action: ShopItemAction;
}

export interface ShopDefinition {
  id: string;
  nameAr: string;
  subtitleAr: string;
  activityAr: string;
  color: string;
  accentColor: string;
  x: number;
  z: number;
  doorZ: number;
  rewardType: 'showroom' | 'restaurant' | 'armory' | 'pet_shop' | 'hospital' | 'emergency_hq';
  items: ShopItem[];
}

export const HEROES: HeroDefinition[] = [
  {
    id: 'falcon',
    nameAr: 'صقر السماء',
    titleAr: 'بطل الطيران السريع',
    powerNameAr: 'انطلاقة الصقر الصاروخية',
    powerDescAr: 'سرعة خارقة مع موجة ضوء ذهبية تطيح باللصوص',
    suitColor: '#0284c7',
    accentColor: '#f59e0b',
    capeColor: '#dc2626',
    hairColor: '#291c14',
    skinColor: '#f2c29b',
    auraColor: '#38bdf8',
    flightSpeed: 64,
    defaultWeapon: 'laser',
    defaultBomb: 'fire',
  },
  {
    id: 'blaze',
    nameAr: 'شعلة البركان',
    titleAr: 'بطل النار والانفجارات',
    powerNameAr: 'عاصفة النيازك النارية',
    powerDescAr: 'يطلق 6 قنابل نارية ملتهبة حوله وتشعل الحرائق!',
    suitColor: '#b91c1c',
    accentColor: '#fb923c',
    capeColor: '#f59e0b',
    hairColor: '#c2410c',
    skinColor: '#ebb78f',
    auraColor: '#fb923c',
    flightSpeed: 58,
    defaultWeapon: 'plasma',
    defaultBomb: 'mega',
  },
  {
    id: 'frost',
    nameAr: 'بطل الجليد',
    titleAr: 'حارس العاصفة الثلجية',
    powerNameAr: 'تجميد الشارع وإطفاء الحرائق',
    powerDescAr: 'يجمد اللصوص ويخمد الحرائق القريبة فوراً!',
    suitColor: '#0891b2',
    accentColor: '#e0f2fe',
    capeColor: '#0284c7',
    hairColor: '#cbd5e1',
    skinColor: '#f7d1b2',
    auraColor: '#67e8f9',
    flightSpeed: 56,
    defaultWeapon: 'freeze',
    defaultBomb: 'lightning',
  },
  {
    id: 'titan',
    nameAr: 'العملاق الخارق',
    titleAr: 'قوة الزلزال والدفع',
    powerNameAr: 'زلزال الموجة الصدمية',
    powerDescAr: 'ضربة أرضية هائلة تقذف السيارات واللصوص في الهواء',
    suitColor: '#15803d',
    accentColor: '#facc15',
    capeColor: '#166534',
    hairColor: '#1e293b',
    skinColor: '#dfaa80',
    auraColor: '#4ade80',
    flightSpeed: 54,
    defaultWeapon: 'sonic',
    defaultBomb: 'mega',
  },
  {
    id: 'volt',
    nameAr: 'بطلة البرق',
    titleAr: 'أسرع من الصاعقة',
    powerNameAr: 'عاصفة الصواعق المزدوجة',
    powerDescAr: 'صواعق كهربائية تلاحق اللصوص تلقائياً من السماء',
    suitColor: '#4338ca',
    accentColor: '#fde047',
    capeColor: '#eab308',
    hairColor: '#eab308',
    skinColor: '#f4c49c',
    auraColor: '#fde047',
    flightSpeed: 68,
    defaultWeapon: 'laser',
    defaultBomb: 'lightning',
  },
];

export const WEAPONS: WeaponDefinition[] = [
  {
    id: 'laser',
    nameAr: 'شعاع الليزر',
    descAr: 'طلقات ليزر دقيقة وسريعة تصيب الأهداف المباشرة',
    color: '#38bdf8',
    cooldown: 0.16,
    speed: 165,
    splashRadius: 3.5,
    damage: 24,
    knockbackForce: 10,
    buildingDamageMult: 0.55,
    vehicleDamageMult: 0.9,
    creatureDamageMult: 1.0,
  },
  {
    id: 'minigun',
    nameAr: 'رشاش سريع',
    descAr: 'إطلاق ناري فائق السرعة لتمزيق اللصوص والمركبات',
    color: '#fde047',
    cooldown: 0.085,
    speed: 190,
    splashRadius: 2.0,
    damage: 15,
    knockbackForce: 7,
    buildingDamageMult: 0.45,
    vehicleDamageMult: 1.05,
    creatureDamageMult: 0.95,
  },
  {
    id: 'plasma',
    nameAr: 'مدفع البلازما',
    descAr: 'كرات طاقة حارقة تدفع السيارات وتفجر المباني',
    color: '#f97316',
    cooldown: 0.34,
    speed: 118,
    splashRadius: 9,
    damage: 52,
    knockbackForce: 28,
    buildingDamageMult: 1.15,
    vehicleDamageMult: 1.25,
    creatureDamageMult: 1.15,
  },
  {
    id: 'missile',
    nameAr: 'صواريخ موجّهة',
    descAr: 'صواريخ تتبع تلقائي (Lock-On) تطارد اللصوص والسيارات والديناصورات!',
    color: '#ef4444',
    cooldown: 0.52,
    speed: 78,
    splashRadius: 12,
    damage: 88,
    knockbackForce: 45,
    buildingDamageMult: 1.55,
    vehicleDamageMult: 1.45,
    creatureDamageMult: 1.35,
    guided: true,
  },
  {
    id: 'freeze',
    nameAr: 'شعاع التجميد',
    descAr: 'يجمد اللصوص والسيارات والديناصورات في الجليد ويطفئ الحرائق',
    color: '#67e8f9',
    cooldown: 0.25,
    speed: 132,
    splashRadius: 7,
    damage: 18,
    knockbackForce: 5,
    buildingDamageMult: 0.2,
    vehicleDamageMult: 0.4,
    creatureDamageMult: 0.7,
    freezeSec: 6.0,
  },
  {
    id: 'lightning_gun',
    nameAr: 'مدفع البرق',
    descAr: 'صاعقة فورية تقفز لـ 3 أهداف قريبة وتعطل السيارات كهربائياً!',
    color: '#facc15',
    cooldown: 0.4,
    speed: 220,
    splashRadius: 11,
    damage: 44,
    knockbackForce: 18,
    buildingDamageMult: 0.75,
    vehicleDamageMult: 1.2,
    creatureDamageMult: 1.15,
    empSec: 5.0,
  },
  {
    id: 'sonic',
    nameAr: 'الموجة الصوتية',
    descAr: 'انفجار دفع جبار يطيح بالسيارات والوحوش حسب وزنها!',
    color: '#a855f7',
    cooldown: 0.44,
    speed: 105,
    splashRadius: 15,
    damage: 32,
    knockbackForce: 72,
    buildingDamageMult: 1.25,
    vehicleDamageMult: 0.85,
    creatureDamageMult: 0.9,
  },
  {
    id: 'gravity',
    nameAr: 'مدفع الجاذبية',
    descAr: 'دوامة جاذبية تسحب السيارات واللصوص والحيوانات ثم تقذفها!',
    color: '#2dd4bf',
    cooldown: 0.68,
    speed: 88,
    splashRadius: 16,
    damage: 36,
    knockbackForce: 52,
    buildingDamageMult: 0.65,
    vehicleDamageMult: 0.9,
    creatureDamageMult: 1.0,
    gravityPull: true,
  },
];

export const BOMBS: BombDefinition[] = [
  {
    id: 'fire',
    nameAr: 'قنبلة حارقة',
    descAr: 'انفجار ناري يشعل حرائق تستدعي المطافي والإسعاف!',
    color: '#ef4444',
    radius: 16,
    force: 38,
    cooldown: 0.55,
    damage: 95,
    buildingDamageMult: 1.1,
    ignitesFire: true,
  },
  {
    id: 'lightning',
    nameAr: 'قنبلة EMP صاعقة',
    descAr: 'شحنات كهربائية تعطل السيارات واللصوص فوراً',
    color: '#facc15',
    radius: 20,
    force: 28,
    cooldown: 0.65,
    damage: 82,
    buildingDamageMult: 0.85,
    empSec: 7.0,
  },
  {
    id: 'cluster',
    nameAr: 'قنبلة عنقودية',
    descAr: 'تنشطر عند السقوط إلى 5 قنابل متفجرة تغطي الشارع!',
    color: '#fb923c',
    radius: 13,
    force: 32,
    cooldown: 0.78,
    damage: 72,
    buildingDamageMult: 1.35,
    clusterCount: 5,
    ignitesFire: true,
  },
  {
    id: 'blackhole',
    nameAr: 'قنبلة الثقب الأسود',
    descAr: 'تبتلع السيارات واللصوص والوحوش نحو المركز ثم تنفجر بقوة!',
    color: '#38bdf8',
    radius: 24,
    force: 68,
    cooldown: 0.95,
    damage: 135,
    buildingDamageMult: 1.5,
    vortexDuration: 1.8,
  },
  {
    id: 'mega',
    nameAr: 'القنبلة العملاقة',
    descAr: 'أقوى قنبلة مدمرة قادرة على هدم ناطحات السحاب والديناصورات!',
    color: '#dc2626',
    radius: 30,
    force: 88,
    cooldown: 1.05,
    damage: 245,
    buildingDamageMult: 2.25,
    ignitesFire: true,
  },
];

export const CREATURES: CreatureDefinition[] = [
  {
    id: 'trex',
    nameAr: 'تي-ريكس عملاق',
    kindAr: 'ديناصور',
    descAr: 'يزأر ويطارد اللصوص ويدفع السيارات بقوة!',
    primaryColor: '#22c55e',
    accentColor: '#fef08a',
    scale: 1.56,
    speed: 14,
  },
];

export const SHOPS: ShopDefinition[] = [
  {
    id: 'showroom',
    nameAr: 'معرض السيارات HD',
    subtitleAr: 'ادخل المعرض لتجربة وشراء السيارات الفاخرة',
    activityAr: 'توكيل سيارات عالمية',
    color: '#dc2626',
    accentColor: '#fef08a',
    x: -44,
    z: -44,
    doorZ: -33,
    rewardType: 'showroom',
    items: [
      { id: 'open_100', nameAr: 'فتح معرض السيارات HD مجاناً', descAr: 'اختر أي ماركة عالمية وقدها فوراً', price: 0, action: 'open_showroom' },
      { id: 'buy_police', nameAr: 'تجهيز دورية شرطة سريعة', descAr: 'استدعِ سيارة شرطة بسارينة للقبض على اللصوص', price: 0, action: 'spawn_police' },
      { id: 'buy_fire', nameAr: 'تجهيز شاحنة مطافي بمدفع مياه', descAr: 'قد شاحنة الإطفاء وأطفئ حرائق المدينة!', price: 0, action: 'spawn_firetruck' },
    ],
  },
  {
    id: 'restaurant',
    nameAr: 'مطعم البرجر والبيتزا',
    subtitleAr: 'وجبات ساخنة تمنحك سرعة وطاقة خارقة!',
    activityAr: 'مطعم ومقهى المدينة',
    color: '#ea580c',
    accentColor: '#fde68a',
    x: -44,
    z: 44,
    doorZ: 33,
    rewardType: 'restaurant',
    items: [
      { id: 'burger', nameAr: 'برجر الأبطال المزدوج', descAr: 'شحن الطاقة 100% + سرعة خارقة لمدة 25 ثانية', price: 25, action: 'speed_boost' },
      { id: 'energy_drink', nameAr: 'مشروب الطاقة الفوري', descAr: 'إعادة شحن القوة الخارقة فوراً بدون انتظار', price: 20, action: 'super_charge' },
      { id: 'free_snack', nameAr: 'وجبة ضيافة مجانية للبطل', descAr: 'شحن سريع لطاقة الطيران والقتال', price: 0, action: 'super_charge' },
    ],
  },
  {
    id: 'armory',
    nameAr: 'ورشة الأسلحة والتطوير',
    subtitleAr: 'طوّر قوة أسلحتك وقنابلك الجوية والأرضية',
    activityAr: 'معدات وتطوير الأسلحة',
    color: '#0284c7',
    accentColor: '#7dd3fc',
    x: 44,
    z: -44,
    doorZ: -33,
    rewardType: 'armory',
    items: [
      { id: 'upg_weapon', nameAr: 'ترقية سرعة إطلاق الأسلحة ×2', descAr: 'إطلاق أسرع لليزر والبلازما أثناء المشي والطيران', price: 60, action: 'weapon_upgrade' },
      { id: 'upg_bomb', nameAr: 'ترقية قوة الانفجار والمدى', descAr: 'قنابل أقوى بمدى تدمير وحرائق أكبر', price: 80, action: 'bomb_upgrade' },
      { id: 'charge_pack', nameAr: 'بطارية طاقة خارقة', descAr: 'طاقة كاملة 100% وشحن فوري', price: 0, action: 'super_charge' },
    ],
  },
  {
    id: 'pet_shop',
    nameAr: 'متجر الحيوانات والديناصورات',
    subtitleAr: 'اشترِ وتبنّ حيوانات وديناصورات حقيقية!',
    activityAr: 'حديقة ومتجر الحيوانات',
    color: '#15803d',
    accentColor: '#bbf7d0',
    x: 44,
    z: 44,
    doorZ: 33,
    rewardType: 'pet_shop',
    items: [
      { id: 'pet_dog', nameAr: 'الذئب الرمادي السريع', descAr: 'ينطلق أمام المتجر لمساعدتك ومطاردة اللصوص', price: 0, action: 'spawn_pet_dog' },
      { id: 'pet_lion', nameAr: 'الأسد الملك الأفريقي', descAr: 'أسد حقيقي يزأر ويطارد اللصوص', price: 30, action: 'spawn_pet_lion' },
      { id: 'pet_trex', nameAr: 'ديناصور تي-ريكس عملاق', descAr: 'ملك الديناصورات بمجسم 3D متحرك ضخم!', price: 50, action: 'spawn_pet_trex' },
      { id: 'pet_ptero', nameAr: 'الببغاء الملكي الطائر', descAr: 'يحلق فوق المباني معك في السماء', price: 40, action: 'spawn_pet_ptero' },
    ],
  },
  {
    id: 'hospital',
    nameAr: 'المستشفى المركزي والإسعاف',
    subtitleAr: 'علاج فوري وقيادة سيارة الإسعاف لإنقاذ الناس',
    activityAr: 'مركز طبي وإسعاف',
    color: '#e11d48',
    accentColor: '#fecdd3',
    x: 0,
    z: -102,
    doorZ: -91,
    rewardType: 'hospital',
    items: [
      { id: 'drive_amb', nameAr: 'قيادة سيارة الإسعاف (وظيفة المسعف)', descAr: 'شغّل سارينة الإسعاف وعالج المصابين قرب الحرائق!', price: 0, action: 'spawn_ambulance' },
      { id: 'medkit', nameAr: 'حقيبة إسعافات وطاقة 100%', descAr: 'استعادة كاملة لطاقة البطل وسرعة الجري', price: 0, action: 'speed_boost' },
      { id: 'dispatch_ems', nameAr: 'استدعاء فرق الطوارئ للمدينة', descAr: 'إرسال إسعاف ومطافي وشرطة فوراً', price: 0, action: 'call_backup' },
    ],
  },
  {
    id: 'emergency_hq',
    nameAr: 'مركز الشرطة والمطافي',
    subtitleAr: 'قد سيارة الشرطة أو المطافي وانطلق لمهمات الإنقاذ!',
    activityAr: 'قيادة الشرطة والإطفاء',
    color: '#1d4ed8',
    accentColor: '#93c5fd',
    x: 0,
    z: 102,
    doorZ: 91,
    rewardType: 'emergency_hq',
    items: [
      { id: 'drive_fire', nameAr: 'قيادة شاحنة المطافي (مدفع مياه)', descAr: 'شغّل سارينة المطافي وأطفئ الحرائق بمدفع المياه!', price: 0, action: 'spawn_firetruck' },
      { id: 'drive_pol', nameAr: 'قيادة دورية الشرطة (مطاردة)', descAr: 'شغّل السارينة واقبض على اللصوص فوراً!', price: 0, action: 'spawn_police' },
      { id: 'start_chase', nameAr: 'بدء بلاغ ومطاردة لصوص', descAr: 'تفعيل مهمة مطاردة جديدة في المدينة', price: 0, action: 'start_mission' },
    ],
  },
];
