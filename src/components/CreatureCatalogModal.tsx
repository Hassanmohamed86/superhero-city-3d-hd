import React, { useMemo, useState } from 'react';
import { Footprints, Gauge, Ruler, Search, Sparkles, Wind, X } from 'lucide-react';
import {
  CREATURE_CATEGORIES,
  CREATURES_CATALOG,
  CreatureCategory,
} from '../data/creaturesCatalog';

interface CreatureCatalogModalProps {
  open: boolean;
  onClose: () => void;
  selectedCreatureId: string;
  onSpawnCreature: (creatureId: string) => void;
  onSpawnHerd: (creatureId: string) => void;
}

export const CreatureCatalogModal: React.FC<CreatureCatalogModalProps> = ({
  open,
  onClose,
  selectedCreatureId,
  onSpawnCreature,
  onSpawnHerd,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CreatureCategory | 'all'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CREATURES_CATALOG.filter((c) => {
      if (selectedCategory !== 'all' && c.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        c.nameAr.includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.descAr.includes(q)
      );
    });
  }, [search, selectedCategory]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85">
      <div className="w-full max-w-6xl h-[88vh] flex flex-col rounded-3xl bg-slate-900 border border-white/15 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10 bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center">
              <Footprints className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-black text-white">
                موسوعة الديناصورات والحيوانات 3D HD
              </h2>
              <p className="text-xs text-slate-400">
                11 مجسم ثلاثي الأبعاد متحرك (Skeletal Rigged) تتفاعل مع الأسلحة والقنابل حسب حجمها الحقيقي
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
                placeholder="ابحث عن ديناصور أو حيوان..."
                className="w-full pr-9 pl-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
              />
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="px-5 py-3 border-b border-white/10 bg-slate-950/40 flex items-center gap-1.5 overflow-x-auto">
          {CREATURE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {cat.labelAr}
            </button>
          ))}
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto custom-scroll p-5">
          {filtered.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <Footprints className="w-10 h-10 mb-2 text-slate-600" />
              <p className="text-sm font-bold">لا توجد نتائج مطابقة</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filtered.map((creature) => {
                const isSelected = creature.id === selectedCreatureId;
                return (
                  <div
                    key={creature.id}
                    className={`flex flex-col rounded-2xl bg-slate-950/90 border overflow-hidden transition-all ${
                      isSelected
                        ? 'border-emerald-400 shadow-lg'
                        : 'border-white/10 hover:border-emerald-400/50'
                    }`}
                  >
                    {/* HD Real/Illustration Photo */}
                    <div className="relative h-40 bg-slate-900 overflow-hidden">
                      <img
                        src={creature.imagePath}
                        alt={creature.nameAr}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-black/30" />

                      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-slate-950/85 border border-white/15 text-[10px] font-bold text-emerald-300">
                          {creature.kindAr}
                        </span>
                        {creature.canFly && (
                          <span className="flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-sky-500/90 text-slate-950 text-[10px] font-bold">
                            <Wind className="w-3 h-3" />
                            يطير 3D
                          </span>
                        )}
                      </div>

                      <div className="absolute bottom-2 right-3 left-3 flex items-end justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-mono-num text-slate-300">
                            {creature.nameEn}
                          </div>
                          <h3 className="font-display text-base font-black text-white leading-tight">
                            {creature.nameAr}
                          </h3>
                        </div>
                      </div>
                    </div>

                    {/* Details & Actions */}
                    <div className="p-3.5 flex-1 flex flex-col justify-between space-y-3">
                      <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                        {creature.descAr}
                      </p>

                      <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                        <div className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-900 border border-white/10 whitespace-nowrap">
                          <Ruler className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span className="text-slate-400">الارتفاع:</span>
                          <span className="font-mono-num font-bold text-white">
                            {creature.targetHeight.toFixed(1)}م
                          </span>
                        </div>

                        <div className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-900 border border-white/10 whitespace-nowrap">
                          <Gauge className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                          <span className="text-slate-400">السرعة:</span>
                          <span className="font-mono-num font-bold text-white">
                            {creature.speed} م/ث
                          </span>
                        </div>
                      </div>

                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            onSpawnCreature(creature.id);
                            onClose();
                          }}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-black text-xs cursor-pointer transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>إطلاق كائن</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSpawnHerd(creature.id);
                            onClose();
                          }}
                          className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs cursor-pointer"
                        >
                          قطيع ×3
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
