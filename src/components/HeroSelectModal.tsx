import React from 'react';
import { Flag, Loader2, Play, Shield, Sparkles, Wind } from 'lucide-react';
import { HEROES, HeroId } from '../data/gameData';

interface HeroSelectModalProps {
  open: boolean;
  selectedHero: HeroId;
  loadProgress?: { percent: number; labelAr: string } | null;
  onSelectHero: (id: HeroId) => void;
  onStartWithMission: () => void;
  onStartFreeRoam: () => void;
}

export const HeroSelectModal: React.FC<HeroSelectModalProps> = ({
  open,
  selectedHero,
  loadProgress,
  onSelectHero,
  onStartWithMission,
  onStartFreeRoam,
}) => {
  if (!open) return null;

  const current = HEROES.find((h) => h.id === selectedHero) ?? HEROES[0];
  const isLoading = Boolean(loadProgress && loadProgress.percent < 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/88 backdrop-blur-sm">
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto custom-scroll rounded-3xl bg-slate-900 border border-white/15 p-5 sm:p-7 shadow-2xl">
        <div className="text-center mb-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>النسخة المطورة HD — مجسمات 3D حقيقية، شوارع PBR، ومهمات متكاملة</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-black text-white">
            مدينة الأبطال الخارقين 3D
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1.5">
            12 سيارة ثلاثية الأبعاد + 11 ديناصور وحيوان متحرك + 8 أسلحة موجّهة + 5 قنابل + 6 مهمات بالنجوم
          </p>
        </div>

        {/* Asset Preload Progress Bar */}
        {loadProgress && (
          <div className="mb-5 p-3 rounded-2xl bg-slate-950 border border-white/10">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="flex items-center gap-2 text-slate-200 font-bold">
                {isLoading && <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin" />}
                {loadProgress.labelAr}
              </span>
              <span className="font-mono-num font-bold text-amber-300">
                {Math.round(loadProgress.percent)}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-300"
                style={{ width: `${Math.min(100, loadProgress.percent)}%` }}
              />
            </div>
          </div>
        )}

        {/* 5 Heroes */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-5">
          {HEROES.map((hero) => {
            const active = hero.id === selectedHero;
            return (
              <button
                key={hero.id}
                type="button"
                onClick={() => onSelectHero(hero.id)}
                className={`p-3 rounded-2xl border text-right transition-all cursor-pointer ${
                  active
                    ? 'bg-slate-800 border-amber-400 scale-[1.02] shadow-lg'
                    : 'bg-slate-950/75 border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className="w-8 h-8 rounded-xl border border-white/25 flex items-center justify-center shrink-0"
                    style={{ backgroundColor: hero.suitColor }}
                  >
                    <Shield className="w-4 h-4 text-white" />
                  </span>
                  <span className="text-[11px] font-bold text-amber-300 leading-tight">
                    {hero.titleAr}
                  </span>
                </div>
                <div className="font-display font-black text-sm text-white">{hero.nameAr}</div>
              </button>
            );
          })}
        </div>

        {/* Selected Hero Card */}
        <div className="p-4 rounded-2xl bg-slate-950/90 border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-5">
          <div>
            <div className="text-xs text-sky-400 font-bold flex items-center gap-1.5">
              <Wind className="w-3.5 h-3.5" />
              <span>القوة الخاصة: {current.powerNameAr}</span>
            </div>
            <p className="text-sm text-slate-200 mt-1">{current.powerDescAr}</p>
          </div>
          <div className="text-xs font-mono-num text-slate-400 shrink-0">
            سرعة الطيران: {current.flightSpeed} م/ث
          </div>
        </div>

        {/* Start Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            type="button"
            disabled={isLoading}
            onClick={onStartWithMission}
            className="flex-1 flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-2xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-display font-black text-base cursor-pointer transition-colors shadow-lg"
          >
            <Flag className="w-5 h-5" />
            <span>{isLoading ? 'جاري تحميل مجسمات 3D HD...' : 'ابدأ المهمة 1 — مطاردة البنك'}</span>
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={onStartFreeRoam}
            className="flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 border border-white/15 text-white font-display font-bold text-sm cursor-pointer transition-colors"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>استكشاف المدينة الحر</span>
          </button>
        </div>
      </div>
    </div>
  );
};
