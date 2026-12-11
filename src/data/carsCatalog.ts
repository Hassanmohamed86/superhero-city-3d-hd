export type CarCategory =
  | 'supercar'
  | 'sport'
  | 'suv'
  | 'luxury'
  | 'electric'
  | 'truck'
  | 'police';

export type VehicleRole = 'civilian' | 'police' | 'ambulance' | 'fire_truck';

export interface CarSpec {
  id: string;
  brand: string;
  brandAr: string;
  model: string;
  modelAr: string;
  category: CarCategory;
  glbPath: string;
  imagePath: string;
  primaryColor: string;
  accentColor: string;
  paintMetalness: number;
  paintRoughness: number;
  clearcoat: number;
  topSpeed: number; // 1..100 display rating & physics scaler
  acceleration: number; // 1..100
  handling: number; // 1..100
  mass: number; // relative collision mass
  targetLength: number; // metric length in meters
  facingFixY: number; // Y rotation offset so front faces +Z
  isPolice?: boolean;
  vehicleRole?: VehicleRole;
}

export interface BrandBadgeStyle {
  bg: string;
  fg: string;
  border: string;
  shape: 'shield' | 'circle' | 'oval' | 'hex' | 'rect';
  monogram: string;
}

export const BRAND_BADGES: Record<string, BrandBadgeStyle> = {
  Ferrari: { bg: '#facc15', fg: '#111827', border: '#dc2626', shape: 'shield', monogram: 'SF' },
  Lamborghini: { bg: '#111827', fg: '#facc15', border: '#eab308', shape: 'shield', monogram: 'LB' },
  Porsche: { bg: '#d97706', fg: '#111827', border: '#dc2626', shape: 'shield', monogram: 'P' },
  'Mercedes-Benz': { bg: '#0f172a', fg: '#e2e8f0', border: '#94a3b8', shape: 'circle', monogram: '★' },
  Jeep: { bg: '#14532d', fg: '#ffffff', border: '#86efac', shape: 'rect', monogram: 'Jeep' },
  Ford: { bg: '#1d4ed8', fg: '#ffffff', border: '#e2e8f0', shape: 'oval', monogram: 'Ford' },
  Tesla: { bg: '#dc2626', fg: '#ffffff', border: '#f8fafc', shape: 'shield', monogram: 'T' },
  BMW: { bg: '#0284c7', fg: '#ffffff', border: '#0f172a', shape: 'circle', monogram: 'BMW' },
  Audi: { bg: '#111827', fg: '#f8fafc', border: '#94a3b8', shape: 'oval', monogram: 'OOOO' },
  Dodge: { bg: '#111827', fg: '#ef4444', border: '#ef4444', shape: 'rect', monogram: '911' },
  Rescue: { bg: '#dc2626', fg: '#ffffff', border: '#f8fafc', shape: 'shield', monogram: 'EMS' },
  FireDept: { bg: '#b91c1c', fg: '#facc15', border: '#facc15', shape: 'shield', monogram: 'FD' },
  CityTaxi: { bg: '#f59e0b', fg: '#111827', border: '#111827', shape: 'rect', monogram: 'TAXI' },
  CityTransit: { bg: '#0284c7', fg: '#ffffff', border: '#e2e8f0', shape: 'rect', monogram: 'BUS' },
};

export const CAR_CATEGORIES: { id: CarCategory | 'all'; labelAr: string }[] = [
  { id: 'all', labelAr: 'الكل (12)' },
  { id: 'supercar', labelAr: 'سوبركار' },
  { id: 'sport', labelAr: 'رياضية' },
  { id: 'suv', labelAr: 'دفع رباعي' },
  { id: 'luxury', labelAr: 'فاخرة' },
  { id: 'electric', labelAr: 'كهربائية' },
  { id: 'truck', labelAr: 'بيك أب' },
  { id: 'police', labelAr: 'طوارئ وشرطة' },
];

export const CARS_CATALOG: CarSpec[] = [
  {
    id: 'ferrari-458',
    brand: 'Ferrari',
    brandAr: 'فيراري',
    model: '458 Italia',
    modelAr: '458 إيطاليا',
    category: 'supercar',
    glbPath: '/models/vehicles/ferrari.glb',
    imagePath: '/images/cars/ferrari-458.jpg',
    primaryColor: '#dc2626',
    accentColor: '#facc15',
    paintMetalness: 0.55,
    paintRoughness: 0.14,
    clearcoat: 1.0,
    topSpeed: 98,
    acceleration: 96,
    handling: 95,
    mass: 1.45,
    targetLength: 4.55,
    facingFixY: Math.PI,
    vehicleRole: 'civilian',
  },
  {
    id: 'lambo-supercar',
    brand: 'Lamborghini',
    brandAr: 'لامبورجيني',
    model: 'Huracán EVO',
    modelAr: 'هوراكان إيفو',
    category: 'supercar',
    glbPath: '/models/vehicles/car-supercar.glb',
    imagePath: '/images/cars/lambo-supercar.jpg',
    primaryColor: '#facc15',
    accentColor: '#111827',
    paintMetalness: 0.55,
    paintRoughness: 0.15,
    clearcoat: 1.0,
    topSpeed: 97,
    acceleration: 95,
    handling: 93,
    mass: 1.48,
    targetLength: 4.65,
    facingFixY: 0,
    vehicleRole: 'civilian',
  },
  {
    id: 'porsche-sport',
    brand: 'Porsche',
    brandAr: 'بورش',
    model: '911 Turbo S',
    modelAr: '911 تيربو إس',
    category: 'sport',
    glbPath: '/models/vehicles/car-sports.glb',
    imagePath: '/images/cars/porsche-sport.jpg',
    primaryColor: '#38bdf8',
    accentColor: '#e2e8f0',
    paintMetalness: 0.65,
    paintRoughness: 0.16,
    clearcoat: 1.0,
    topSpeed: 93,
    acceleration: 92,
    handling: 95,
    mass: 1.52,
    targetLength: 4.55,
    facingFixY: 0,
    vehicleRole: 'civilian',
  },
  {
    id: 'tesla-ev',
    brand: 'Tesla',
    brandAr: 'تيسلا',
    model: 'Model S Plaid',
    modelAr: 'موديل إس بليد',
    category: 'electric',
    glbPath: '/models/vehicles/car-ev.glb',
    imagePath: '/images/cars/tesla-ev.jpg',
    primaryColor: '#f1f5f9',
    accentColor: '#0f172a',
    paintMetalness: 0.42,
    paintRoughness: 0.18,
    clearcoat: 1.0,
    topSpeed: 95,
    acceleration: 99,
    handling: 89,
    mass: 1.9,
    targetLength: 4.75,
    facingFixY: 0,
    vehicleRole: 'civilian',
  },
  {
    id: 'bmw-convertible',
    brand: 'BMW',
    brandAr: 'بي إم دبليو',
    model: 'Z4 M40i',
    modelAr: 'Z4 رودستر مكشوفة',
    category: 'sport',
    glbPath: '/models/vehicles/car-convertible.glb',
    imagePath: '/images/cars/bmw-convertible.jpg',
    primaryColor: '#b91c1c',
    accentColor: '#f8fafc',
    paintMetalness: 0.58,
    paintRoughness: 0.16,
    clearcoat: 1.0,
    topSpeed: 88,
    acceleration: 87,
    handling: 91,
    mass: 1.48,
    targetLength: 4.45,
    facingFixY: 0,
    vehicleRole: 'civilian',
  },
  {
    id: 'audi-sedan',
    brand: 'Audi',
    brandAr: 'أودي',
    model: 'RS7 Sportback',
    modelAr: 'RS7 سيدان فاخرة',
    category: 'luxury',
    glbPath: '/models/vehicles/car-sedan.glb',
    imagePath: '/images/cars/audi-sedan.jpg',
    primaryColor: '#64748b',
    accentColor: '#0f172a',
    paintMetalness: 0.52,
    paintRoughness: 0.2,
    clearcoat: 0.95,
    topSpeed: 89,
    acceleration: 88,
    handling: 87,
    mass: 1.82,
    targetLength: 4.75,
    facingFixY: 0,
    vehicleRole: 'civilian',
  },
  {
    id: 'mercedes-suv',
    brand: 'Mercedes-Benz',
    brandAr: 'مرسيدس',
    model: 'G-Class AMG',
    modelAr: 'جي كلاس الدفع الرباعي',
    category: 'suv',
    glbPath: '/models/vehicles/car-suv.glb',
    imagePath: '/images/cars/mercedes-suv.jpg',
    primaryColor: '#1e293b',
    accentColor: '#94a3b8',
    paintMetalness: 0.35,
    paintRoughness: 0.34,
    clearcoat: 0.5,
    topSpeed: 80,
    acceleration: 78,
    handling: 79,
    mass: 2.35,
    targetLength: 4.85,
    facingFixY: 0,
    vehicleRole: 'civilian',
  },
  {
    id: 'jeep-offroader',
    brand: 'Jeep',
    brandAr: 'جيب',
    model: 'Wrangler Rubicon',
    modelAr: 'رانجلر روبيكون',
    category: 'suv',
    glbPath: '/models/vehicles/car-offroader.glb',
    imagePath: '/images/cars/jeep-offroader.jpg',
    primaryColor: '#15803d',
    accentColor: '#1e293b',
    paintMetalness: 0.4,
    paintRoughness: 0.28,
    clearcoat: 0.75,
    topSpeed: 76,
    acceleration: 75,
    handling: 82,
    mass: 2.25,
    targetLength: 4.75,
    facingFixY: 0,
    vehicleRole: 'civilian',
  },
  {
    id: 'ford-pickup',
    brand: 'Ford',
    brandAr: 'فورد',
    model: 'F-150 Raptor',
    modelAr: 'رابتور بيك أب',
    category: 'truck',
    glbPath: '/models/vehicles/car-pickup.glb',
    imagePath: '/images/cars/ford-pickup.jpg',
    primaryColor: '#1d4ed8',
    accentColor: '#0f172a',
    paintMetalness: 0.5,
    paintRoughness: 0.22,
    clearcoat: 0.9,
    topSpeed: 79,
    acceleration: 77,
    handling: 76,
    mass: 2.65,
    targetLength: 5.55,
    facingFixY: 0,
    vehicleRole: 'civilian',
  },
  {
    id: 'police-cruiser',
    brand: 'Dodge',
    brandAr: 'دورية الشرطة',
    model: 'Charger Interceptor',
    modelAr: 'سيارة شرطة سريعة',
    category: 'police',
    glbPath: '/models/vehicles/car-police.glb',
    imagePath: '/images/cars/police-cruiser.jpg',
    primaryColor: '#0f172a',
    accentColor: '#f8fafc',
    paintMetalness: 0.45,
    paintRoughness: 0.18,
    clearcoat: 0.95,
    topSpeed: 94,
    acceleration: 93,
    handling: 90,
    mass: 1.9,
    targetLength: 4.8,
    facingFixY: 0,
    isPolice: true,
    vehicleRole: 'police',
  },
  {
    id: 'ambulance-rescue',
    brand: 'Rescue',
    brandAr: 'سيارة الإسعاف',
    model: 'Sprinter EMS',
    modelAr: 'إسعاف الإنقاذ السريع',
    category: 'police',
    glbPath: '/models/vehicles/van-ambulance.glb',
    imagePath: '/images/cars/ambulance-rescue.jpg',
    primaryColor: '#f8fafc',
    accentColor: '#dc2626',
    paintMetalness: 0.25,
    paintRoughness: 0.24,
    clearcoat: 0.85,
    topSpeed: 82,
    acceleration: 80,
    handling: 76,
    mass: 3.1,
    targetLength: 6.1,
    facingFixY: 0,
    vehicleRole: 'ambulance',
  },
  {
    id: 'fire-truck',
    brand: 'FireDept',
    brandAr: 'شاحنة المطافي',
    model: 'Ladder Pumper 911',
    modelAr: 'مطافي بمدفع مياه',
    category: 'police',
    glbPath: '/models/vehicles/truck-fire.glb',
    imagePath: '/images/cars/fire-truck.jpg',
    primaryColor: '#dc2626',
    accentColor: '#facc15',
    paintMetalness: 0.35,
    paintRoughness: 0.2,
    clearcoat: 0.9,
    topSpeed: 77,
    acceleration: 74,
    handling: 68,
    mass: 5.5,
    targetLength: 9.8,
    facingFixY: 0,
    vehicleRole: 'fire_truck',
  },
];

export const TRAFFIC_EXTRA_VEHICLES: CarSpec[] = [
  {
    id: 'city-taxi',
    brand: 'CityTaxi',
    brandAr: 'تاكسي المدينة',
    model: 'City Cab',
    modelAr: 'تاكسي',
    category: 'luxury',
    glbPath: '/models/vehicles/car-taxi.glb',
    imagePath: '/images/cars/audi-sedan.jpg',
    primaryColor: '#eab308',
    accentColor: '#111827',
    paintMetalness: 0.3,
    paintRoughness: 0.25,
    clearcoat: 0.8,
    topSpeed: 74,
    acceleration: 72,
    handling: 76,
    mass: 1.75,
    targetLength: 4.73,
    facingFixY: 0,
    vehicleRole: 'civilian',
  },
  {
    id: 'city-bus',
    brand: 'CityTransit',
    brandAr: 'حافلة المدينة',
    model: 'Metro Bus',
    modelAr: 'أتوبيس المدينة',
    category: 'truck',
    glbPath: '/models/vehicles/bus-city.glb',
    imagePath: '/images/cars/ford-pickup.jpg',
    primaryColor: '#0284c7',
    accentColor: '#f8fafc',
    paintMetalness: 0.25,
    paintRoughness: 0.28,
    clearcoat: 0.7,
    topSpeed: 64,
    acceleration: 58,
    handling: 60,
    mass: 6.2,
    targetLength: 10.6,
    facingFixY: 0,
    vehicleRole: 'civilian',
  },
];

export const EMERGENCY_VEHICLES: Record<'police' | 'ambulance' | 'fire_truck', CarSpec> = {
  police: CARS_CATALOG.find((c) => c.id === 'police-cruiser')!,
  ambulance: CARS_CATALOG.find((c) => c.id === 'ambulance-rescue')!,
  fire_truck: CARS_CATALOG.find((c) => c.id === 'fire-truck')!,
};

export const UNIQUE_BRANDS: string[] = Array.from(new Set(CARS_CATALOG.map((c) => c.brand)));

const carPhotoModules = import.meta.glob<string>('../assets/images/cars/*.webp', {
  eager: true,
  import: 'default',
});
for (const car of [...CARS_CATALOG, ...TRAFFIC_EXTRA_VEHICLES]) {
  const filename = (car.imagePath.split('/').pop() ?? '').replace(/\.jpg$/i, '.webp');
  const bundled = carPhotoModules[`../assets/images/cars/${filename}`];
  if (bundled) {
    car.imagePath = bundled;
  }
}
