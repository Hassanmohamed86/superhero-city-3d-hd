import React, { useMemo, useState } from 'react';
import { Car, Gauge, Play, Search, Shield, Sparkles, X, Zap } from 'lucide-react';
import {
  CAR_CATEGORIES,
  CARS_CATALOG,
  CarCategory,
  UNIQUE_BRANDS,
} from '../data/carsCatalog';
import { BrandBadge } from './BrandBadge';

interface CarShowroomModalProps {
  open: boolean;
  onClose: () => void;
  onSelectCar: (carId: string, enterNow: boolean) => void;
}

export const CarShowroomModal: React.FC<CarShowroomModalProps> = ({
  open,
  onClose,
  onSelectCar,
}) => {
  const [search, setSearch] = useState('');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<CarCategory | 'all'>('all');

  const brandFilters = useMemo(() => {
    return UNIQUE_BRANDS.map((brand) => {
      const matching = CARS_CATALOG.filter((c) => c.brand === brand);
      return {
        brand,
        brandAr: matching[0]?.brandAr ?? brand,
        count: matching.length,
      };
    });
  }, []);

  const filteredCars = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CARS_CATALOG.filter((car) => {
      if (selectedBrand !== 'all' && car.brand !== selectedBrand) return false;
      if (selectedCategory !== 'all' && car.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        car.brand.toLowerCase().includes(q) ||
        car.brandAr.includes(q) ||
        car.model.toLowerCase().includes(q) ||
        car.modelAr.includes(q)
      );
    });
  }, [search, selectedBrand, selectedCategory]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85">
      <div className="w-full max-w-6xl h-[88vh] flex flex-col rounded-3xl bg-slate-900 border border-white/15 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10 bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-black text-white">
                معرض السيارات العالمية HD 3D
              </h2>
              <p className="text-xs text-slate-400">
                12 موديل ثلاثي الأبعاد بمقاييس حقيقية وطلاء ميتاليك لامع — انقر لقيادة السيارة فوراً
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-1 sm:flex-initial justify-end">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث عن ماركة أو موديل..."
                className="w-full pr-9 pl-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              aria-label="إغلاق المعرض"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="px-5 py-3 border-b border-white/10 bg-slate-950/40 space-y-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CAR_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  selectedCategory === cat.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {cat.labelAr}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedBrand('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                selectedBrand === 'all'
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              كل العلامات ({CARS_CATALOG.length})
            </button>
            {brandFilters.map((b) => (
              <button
                key={b.brand}
                type="button"
                onClick={() => setSelectedBrand(b.brand)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                  selectedBrand === b.brand
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <BrandBadge brand={b.brand} size={16} />
                <span>{b.brandAr}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Cars Grid */}
        <div className="flex-1 overflow-y-auto custom-scroll p-5">
          {filteredCars.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <Car className="w-10 h-10 mb-2 text-slate-600" />
              <p className="text-sm font-bold">لا توجد سيارات مطابقة للبحث</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredCars.map((car) => (
                <div
                  key={car.id}
                  className="group flex flex-col rounded-2xl bg-slate-950/90 border border-white/10 hover:border-amber-400/60 overflow-hidden transition-all"
                >
                  {/* Studio HD Car Photo */}
                  <div className="relative h-40 bg-slate-900 overflow-hidden">
                    <img
                      src={car.imagePath}
                      alt={`${car.brandAr} ${car.modelAr}`}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-black/30" />

                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                      <BrandBadge brand={car.brand} size={26} />
                      {car.vehicleRole && car.vehicleRole !== 'civilian' && (
                        <span className="px-2 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-bold">
                          طوارئ بسارينة
                        </span>
                      )}
                    </div>

                    <div
                      className="absolute bottom-2.5 left-2.5 w-4 h-4 rounded-full border border-white/70"
                      style={{ backgroundColor: car.primaryColor }}
                      title="لون الطلاء"
                    />

                    <div className="absolute bottom-2 right-3">
                      <span className="text-[11px] font-bold text-amber-300">{car.brandAr}</span>
                      <h3 className="font-display text-base font-black text-white leading-tight">
                        {car.modelAr}
                      </h3>
                    </div>
                  </div>

                  {/* Performance Stats */}
                  <div className="p-3.5 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5 text-[11px]">
                      <div className="flex items-center gap-2">
                        <Gauge className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="text-slate-400 w-12">السرعة</span>
                        <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-amber-400"
                            style={{ width: `${car.topSpeed}%` }}
                          />
                        </div>
                        <span className="font-mono-num text-white w-7 text-left">{car.topSpeed}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Zap className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        <span className="text-slate-400 w-12">التسارع</span>
                        <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-sky-400"
                            style={{ width: `${car.acceleration}%` }}
                          />
                        </div>
                        <span className="font-mono-num text-white w-7 text-left">
                          {car.acceleration}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span className="text-slate-400 w-12">التحكم</span>
                        <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-emerald-400"
                            style={{ width: `${car.handling}%` }}
                          />
                        </div>
                        <span className="font-mono-num text-white w-7 text-left">{car.handling}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-white/5">
                      <span className="flex items-center gap-1">
                        <Shield className="w-3 h-3 text-slate-400" />
                        الصلابة: {car.mass.toFixed(1)}×
                      </span>
                      <span className="font-mono-num">الطول: {car.targetLength.toFixed(1)}م</span>
                    </div>

                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCar(car.id, true);
                          onClose();
                        }}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-black text-xs cursor-pointer transition-colors"
                      >
                        <Play className="w-3.5 h-3.5 fill-slate-950" />
                        <span>قيادة فوراً</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCar(car.id, false);
                          onClose();
                        }}
                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
                      >
                        إنزال
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
