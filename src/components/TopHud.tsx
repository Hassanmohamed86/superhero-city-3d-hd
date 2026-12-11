import React from 'react';
import {
  Car,
  Flag,
  Footprints,
  Gauge,
  Hammer,
  HelpCircle,
  Moon,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Sun,
  Sunset,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TimeOfDay } from '../data/gameData';
import { MISSIONS } from '../data/missionsData';
import type { GraphicsQuality, HudSnapshot } from '../game/CityGameEngine';

interface TopHudProps {
  hud: HudSnapshot;
  timeOfDay: TimeOfDay;
  muted: boolean;
  touchEnabled: boolean;
  graphicsQuality: GraphicsQuality;
  onChangeTimeOfDay: (tod: TimeOfDay) => void;
  onToggleMuted: () => void;
  onToggleTouch: () => void;
  onToggleGraphicsQuality: () => void;
  onOpenMissions: () => void;
  onRepairCity: () => void;
  onOpenShowroom: () => void;
  onOpenCreatureCatalog: () => void;
  onOpenHelp: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  hud,
  timeOfDay,
  muted,
  touchEnabled,
  graphicsQuality,
  onChangeTimeOfDay,
  onToggleMuted,
  onToggleTouch,
  onToggleGraphicsQuality,
  onOpenMissions,
  onRepairCity,
  onOpenShowroom,
  onOpenCreatureCatalog,
  onOpenHelp,
}) => {
  const totalStars = MISSIONS.reduce(
    (acc, m) => acc + (hud.mission.bestStarsByMission[m.id] ?? 0),
    0
  );

  return (
    <div className="pointer-events-none fixed top-0 inset-x-0 z-20 p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2">
      {/* Left/Right Stats & Missions */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-950/88 border border-white/15 text-xs">
          <Trophy className="w-4 h-4 text-amber-400" />
          <span className="font-mono-num font-bold text-white">{hud.score.toLocaleString('en-US')}</span>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-950/88 border border-white/15 text-xs">
          <ShieldCheck className="w-4 h-4 text-sky-400" />
          <span className="text-slate-400 hidden md:inline">قبض:</span>
          <span className="font-mono-num font-bold text-white">{hud.arrests}</span>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-950/88 border border-white/15 text-xs">
          <Gauge className="w-4 h-4 text-emerald-400" />
          <span className="font-mono-num font-bold text-white">{Math.round(hud.speedKmh)}</span>
          <span className="text-[10px] text-slate-400">كم/س</span>
          {hud.mode === 'flying' && (
            <span className="text-[11px] font-mono-num text-sky-300 mr-1">
              ↑{Math.round(hud.altitude)}م
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenMissions}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-display font-bold text-xs cursor-pointer transition-colors ${
            hud.mission.phase === 'active'
              ? 'bg-emerald-500 text-slate-950'
              : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
          }`}
        >
          <Flag className="w-3.5 h-3.5" />
          <span>
            {hud.mission.phase === 'active' && hud.mission.mission
              ? `مهمة ${hud.mission.mission.number}`
              : 'المهام'}
          </span>
          <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-950/20 font-mono-num text-[10px]">
            <Star className="w-3 h-3 fill-current" />
            {totalStars}
          </span>
        </button>

        {hud.damagedBuildingsCount > 0 && (
          <button
            type="button"
            onClick={onRepairCity}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 border border-emerald-300/30 text-white text-xs font-bold cursor-pointer transition-colors"
            title="إصلاح كل المباني المتضررة في المدينة"
          >
            <Hammer className="w-3.5 h-3.5" />
            <span>إصلاح المباني ({hud.damagedBuildingsCount})</span>
          </button>
        )}
      </div>

      {/* Showroom, Creatures, Graphics, Time, Sound, Controls */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onOpenShowroom}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/88 hover:bg-slate-800 border border-amber-400/40 text-amber-300 font-display font-bold text-xs cursor-pointer transition-colors"
        >
          <Car className="w-4 h-4" />
          <span className="hidden sm:inline">معرض السيارات HD</span>
          <span className="sm:hidden">سيارات</span>
        </button>

        <button
          type="button"
          onClick={onOpenCreatureCatalog}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/88 hover:bg-slate-800 border border-emerald-400/40 text-emerald-300 font-display font-bold text-xs cursor-pointer transition-colors"
        >
          <Footprints className="w-4 h-4" />
          <span className="hidden sm:inline">11 كائن 3D</span>
          <span className="sm:hidden">وحوش</span>
        </button>

        <button
          type="button"
          onClick={onToggleGraphicsQuality}
          title={graphicsQuality === 'hd' ? 'جودة HD + HDR Bloom (اضغط للتبديل للوضع السريع)' : 'الوضع السريع للأجهزة اللوحية'}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-mono-num font-bold cursor-pointer transition-colors ${
            graphicsQuality === 'hd'
              ? 'bg-slate-950/92 border-sky-400/75 text-sky-300'
              : 'bg-slate-950/92 border-white/20 text-slate-300'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{graphicsQuality === 'hd' ? 'HD' : 'FAST'}</span>
        </button>

        <div className="flex items-center rounded-xl bg-slate-950/88 border border-white/15 p-0.5">
          {(
            [
              ['day', Sun, 'نهار'],
              ['sunset', Sunset, 'غروب'],
              ['night', Moon, 'ليل'],
            ] as const
          ).map(([tod, Icon, label]) => (
            <button
              key={tod}
              type="button"
              onClick={() => onChangeTimeOfDay(tod)}
              title={label}
              className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                timeOfDay === tod
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggleTouch}
          title="أزرار ودواسات التابلت اللمسية"
          className={`p-2 rounded-xl border cursor-pointer transition-colors ${
            touchEnabled
              ? 'bg-sky-500 text-slate-950 border-sky-400'
              : 'bg-slate-950/88 text-slate-300 border-white/15 hover:text-white'
          }`}
        >
          <Smartphone className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleMuted}
          title={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
          className="p-2 rounded-xl bg-slate-950/88 hover:bg-slate-800 border border-white/15 text-slate-200 cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
        </button>

        <button
          type="button"
          onClick={onOpenHelp}
          title="دليل التحكم"
          className="p-2 rounded-xl bg-slate-950/88 hover:bg-slate-800 border border-white/15 text-slate-200 cursor-pointer"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
