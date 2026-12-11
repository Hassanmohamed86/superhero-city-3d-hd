export type MissionType =
  | 'chase_thieves'
  | 'extinguish_fires'
  | 'dino_rampage'
  | 'ambulance_rescue'
  | 'street_race'
  | 'city_finale';

export type MissionPhase = 'free_roam' | 'briefing' | 'active' | 'victory' | 'failed';

export interface MissionDefinition {
  id: string;
  number: number;
  titleAr: string;
  subtitleAr: string;
  briefingAr: string;
  type: MissionType;
  timeLimitSec: number;
  targetCount: number;
  recommendedVehicleId: string;
  recommendedVehicleLabelAr: string;
  rewardScore: number;
  starThresholdsSec: [number, number, number]; // min remaining seconds for 3, 2, 1 stars
}

export interface MissionProgressSnapshot {
  phase: MissionPhase;
  mission: MissionDefinition | null;
  completedCount: number;
  totalCount: number;
  remainingSec: number;
  elapsedSec: number;
  distanceMeters: number;
  objectiveLabelAr: string;
  objectiveX: number | null;
  objectiveZ: number | null;
  earnedStars: number;
  earnedBonus: number;
  bestStarsByMission: Record<string, number>;
}

export const MISSIONS: MissionDefinition[] = [
  {
    id: 'mission_heist',
    number: 1,
    titleAr: 'مطاردة لصوص البنك',
    subtitleAr: 'مهمة الشرطة — القبض على اللصوص الهاربين',
    briefingAr:
      'قام 2 من اللصوص بسرقة البنك المركزي ويهربون الآن في شوارع المدينة! اتبع السهم الذهبي وأوقفهم بدورية الشرطة أو بأسلحتك الخارقة قبل انتهاء الوقت.',
    type: 'chase_thieves',
    timeLimitSec: 120,
    targetCount: 2,
    recommendedVehicleId: 'police-cruiser',
    recommendedVehicleLabelAr: 'دورية الشرطة السريعة',
    rewardScore: 500,
    starThresholdsSec: [65, 35, 1],
  },
  {
    id: 'mission_inferno',
    number: 2,
    titleAr: 'حريق وسط المدينة',
    subtitleAr: 'مهمة الإطفاء — إخماد 3 حرائق خطيرة',
    briefingAr:
      'اندلعت 3 حرائق ضخمة عند المحلات التجارية! قد شاحنة المطافي (مدفع المياه بالضغط أو Space) أو استخدم شعاع التجميد لإطفاء كل النيران سريعاً.',
    type: 'extinguish_fires',
    timeLimitSec: 115,
    targetCount: 3,
    recommendedVehicleId: 'fire-truck',
    recommendedVehicleLabelAr: 'شاحنة المطافي بمدفع المياه',
    rewardScore: 600,
    starThresholdsSec: [60, 30, 1],
  },
  {
    id: 'mission_trex',
    number: 3,
    titleAr: 'غضب الديناصورات',
    subtitleAr: 'مهمة الأبطال — تهدئة الديناصورات الهائجة',
    briefingAr:
      'هرب تي-ريكس عملاق مع 2 فيلوسيرابتور نحو الساحة الرئيسية! استخدم الطيران والأسلحة الخارقة والقنابل لتهدئتهم وإنقاذ المدينة.',
    type: 'dino_rampage',
    timeLimitSec: 120,
    targetCount: 3,
    recommendedVehicleId: 'ferrari-458',
    recommendedVehicleLabelAr: 'فيراري 458 أو الطيران الخارق',
    rewardScore: 750,
    starThresholdsSec: [60, 30, 1],
  },
  {
    id: 'mission_ambulance',
    number: 4,
    titleAr: 'إنقاذ عاجل بالإسعاف',
    subtitleAr: 'مهمة الإسعاف — علاج 4 مواطنين مصابين',
    briefingAr:
      'هناك 4 مواطنين مصابين في شوارع المدينة ينتظرون سيارة الإسعاف! اتجه نحو كل إشارة حمراء على الخريطة واضغط Space عند الوصول لإنقاذهم.',
    type: 'ambulance_rescue',
    timeLimitSec: 115,
    targetCount: 4,
    recommendedVehicleId: 'ambulance-rescue',
    recommendedVehicleLabelAr: 'سيارة الإسعاف السريع',
    rewardScore: 650,
    starThresholdsSec: [55, 25, 1],
  },
  {
    id: 'mission_race',
    number: 5,
    titleAr: 'سباق الأبطال الخارقين',
    subtitleAr: 'مهمة السرعة — 8 نقاط تفتيش في الشوارع',
    briefingAr:
      'انطلق بالفيراري أو اللامبورجيني عبر حلبة شوارع المدينة! مرّ من وسط الحلقات الذهبية الـ 8 بالترتيب قبل نفاد المؤقت، وتجنب الاصطدام بالسيارات.',
    type: 'street_race',
    timeLimitSec: 95,
    targetCount: 8,
    recommendedVehicleId: 'ferrari-458',
    recommendedVehicleLabelAr: 'فيراري 458 إيطاليا',
    rewardScore: 800,
    starThresholdsSec: [35, 15, 1],
  },
  {
    id: 'mission_finale',
    number: 6,
    titleAr: 'الدفاع الكبير عن المدينة',
    subtitleAr: 'المهمة النهائية — حرائق + لصوص + ديناصور ألفا',
    briefingAr:
      'حالة طوارئ قصوى! أطفئ حريقين، واقبض على لصين، وأوقف ديناصور ألفا تي-ريكس لإنقاذ مدينة الأبطال بالكامل!',
    type: 'city_finale',
    timeLimitSec: 180,
    targetCount: 5,
    recommendedVehicleId: 'police-cruiser',
    recommendedVehicleLabelAr: 'دورية الشرطة أو القوى الخارقة',
    rewardScore: 1200,
    starThresholdsSec: [75, 35, 1],
  },
];
