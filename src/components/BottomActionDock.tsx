import React, { useState } from 'react';
import {
  Bomb,
  Car,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Footprints,
  Sparkles,
  UserCheck,
  Wind,
} from 'lucide-react';
import {
  BOMBS,
  BombId,
  CreatureId,
  HEROES,
  HeroId,
  WEAPONS,
  WeaponId,
} from '../data/gameData';
import { CARS_CATALOG } from '../data/carsCatalog';
import { CREATURES_CATALOG } from '../data/creaturesCatalog';
import type { PlayerMode } from '../game/CityGameEngine';

interface BottomActionDockProps {
  mode: PlayerMode;
  selectedHero: HeroId;
  selectedWeapon: WeaponId;
  selectedBomb: BombId;
  selectedCreature: CreatureId;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSelectHero: (id: HeroId) => void;
  onSelectWeapon: (id: WeaponId) => void;
  onSelectBomb: (id: BombId) => void;
  onSelectCreature: (id: CreatureId) => void;
  onFireWeapon: () => void;
  onDropBomb: () => void;
  onThrowCreature: () => void;
  onTriggerSuperpower: () => void;
  onToggleFlight: () => void;
  onSpawnCar: (carId: string) => void;
  onSpawnEmergency: (role: 'police' | 'ambulance' | 'fire_truck') => void;
  onOpenShowroom: () => void;
  onOpenCreatureCatalog: () => void;
}

type DockTab = 'heroes' | 'weapons' | 'creatures' | 'cars';

export const BottomActionDock: React.FC<BottomActionDockProps> = ({
  mode,
  selectedHero,
  selectedWeapon,
  selectedBomb,
  selectedCreature,
  collapsed,
  onToggleCollapse,
  onSelectHero,
  onSelectWeapon,
  onSelectBomb,
  onSelectCreature,
  onFireWeapon,
  onDropBomb,
  onThrowCreature,
  onTriggerSuperpower,
  onToggleFlight,
  onSpawnCar,
  onSpawnEmergency,
  onOpenShowroom,
  onOpenCreatureCatalog,
}) => {
  const [tab, setTab] = useState<DockTab>('weapons');

  const featuredCars = CARS_CATALOG.filter(
    (c) => !c.isPolice && c.vehicleRole !== 'ambulance' && c.vehicleRole !== 'fire_truck'
  ).slice(0, 6);
  const featuredCreatures = CREATURES_CATALOG.slice(0, 6);

  return (
    <div className="pointer-events-none fixed bottom-1.5 inset-x-0 z-20 flex flex-col items-center px-3">
      {/* Collapse Toggle Pill */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="pointer-events-auto mb-1 flex items-center gap-1 px-3 py-0.5 rounded-full bg-slate-950/90 border border-white/15 text-[11px] font-bold text-slate-300 hover:text-white cursor-pointer"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5 text-amber-400" />
            <span>إظهار شريط الأسلحة والمركبات</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            <span>إخفاء الشريط</span>
          </>
        )}
      </button>

      {!collapsed && (
        <div className="pointer-events-auto w-full max-w-5xl rounded-2xl bg-slate-950/90 border border-white/15 backdrop-blur-md p-2 shadow-2xl">
          {/* Top Tabs + Quick Powers */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5 mb-1.5 border-b border-white/10">
            <div className="flex items-center gap-1 overflow-x-auto">
              <button
                type="button"
                onClick={() => setTab('heroes')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'heroes'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>الأبطال الـ 5</span>
              </button>

              <button
                type="button"
                onClick={() => setTab('weapons')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'weapons'
                    ? 'bg-red-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Bomb className="w-3.5 h-3.5" />
                <span>أسلحة (8) وقنابل (5)</span>
              </button>

              <button
                type="button"
                onClick={() => setTab('creatures')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'creatures'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Footprints className="w-3.5 h-3.5" />
                <span>11 كائن 3D</span>
              </button>

              <button
                type="button"
                onClick={() => setTab('cars')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'cars'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Car className="w-3.5 h-3.5" />
                <span>12 سيارة HD</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleFlight}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'flying'
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-800 hover:bg-slate-700 text-sky-300'
                }`}
              >
                <Wind className="w-3.5 h-3.5" />
                <span>{mode === 'flying' ? 'هبوط' : 'طيران (V)'}</span>
              </button>

              <button
                type="button"
                onClick={onTriggerSuperpower}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>قوة خارقة (F)</span>
              </button>
            </div>
          </div>

          {/* Tab Content */}
          {tab === 'heroes' && (
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {HEROES.map((hero, idx) => {
                const active = hero.id === selectedHero;
                return (
                  <button
                    key={hero.id}
                    type="button"
                    onClick={() => onSelectHero(hero.id)}
                    className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-slate-800 border-amber-400 text-white'
                        : 'bg-slate-900/90 border-white/10 text-slate-300 hover:border-white/30'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: hero.suitColor }}
                    />
                    <span className="font-display font-bold text-xs">{hero.nameAr}</span>
                    <span className="font-mono-num text-[11px] text-slate-400">{idx + 1}</span>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'weapons' && (
            <div className="space-y-1.5">
              {/* 8 Weapons */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {WEAPONS.map((w) => {
                  const active = w.id === selectedWeapon;
                  const tag = w.guided
                    ? 'موجّه'
                    : w.empSec
                      ? 'EMP'
                      : w.freezeSec
                        ? 'تجميد'
                        : w.gravityPull
                          ? 'جاذبية'
                          : null;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      title={w.descAr}
                      onClick={() => {
                        onSelectWeapon(w.id);
                        onFireWeapon();
                      }}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-slate-800 border-sky-400 text-white'
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      <Crosshair className="w-3.5 h-3.5 shrink-0" style={{ color: w.color }} />
                      <span>{w.nameAr}</span>
                      {tag && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-950/90 text-[9px] text-amber-300 border border-white/10">
                          {tag}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* 5 Bombs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {BOMBS.map((b) => {
                  const active = b.id === selectedBomb;
                  const bTag = b.clusterCount
                    ? `×${b.clusterCount}`
                    : b.vortexDuration
                      ? 'سحب'
                      : b.empSec
                        ? 'تعطيل'
                        : b.buildingDamageMult >= 2
                          ? 'هدم مباني'
                          : null;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      title={b.descAr}
                      onClick={() => {
                        onSelectBomb(b.id);
                        onDropBomb();
                      }}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-red-950/90 border-red-400 text-white'
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      <Bomb className="w-3.5 h-3.5 shrink-0" style={{ color: b.color }} />
                      <span>{b.nameAr}</span>
                      {bTag && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-950/90 text-[9px] text-red-300 border border-white/10">
                          {bTag}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'creatures' && (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {featuredCreatures.map((c) => {
                  const active = c.id === selectedCreature;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        onSelectCreature(c.id);
                        onThrowCreature();
                      }}
                      className={`flex items-center gap-2 pl-2.5 pr-1.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-emerald-950/90 border-emerald-400 text-white'
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      <img
                        src={c.imagePath}
                        alt={c.nameAr}
                        className="w-6 h-5 rounded object-cover bg-slate-800 shrink-0"
                      />
                      <span>{c.nameAr}</span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={onOpenCreatureCatalog}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-black text-xs cursor-pointer whitespace-nowrap shrink-0"
              >
                كل الكائنات (11)
              </button>
            </div>
          )}

          {tab === 'cars' && (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => onSpawnEmergency('fire_truck')}
                  className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 border border-red-300/40 text-white text-xs font-display font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  مطافي
                </button>
                <button
                  type="button"
                  onClick={() => onSpawnEmergency('ambulance')}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 border border-emerald-300/40 text-white text-xs font-display font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  إسعاف
                </button>
                <button
                  type="button"
                  onClick={() => onSpawnEmergency('police')}
                  className="px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-600 border border-blue-300/40 text-white text-xs font-display font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  شرطة
                </button>

                {featuredCars.map((car) => (
                  <button
                    key={car.id}
                    type="button"
                    onClick={() => onSpawnCar(car.id)}
                    className="flex items-center gap-2 pl-2.5 pr-1.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-100 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <img
                      src={car.imagePath}
                      alt={car.modelAr}
                      className="w-7 h-5 rounded object-cover bg-slate-800 shrink-0"
                    />
                    <span>{car.brandAr}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onOpenShowroom}
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-black text-xs cursor-pointer whitespace-nowrap shrink-0"
              >
                معرض HD
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
