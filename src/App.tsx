import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Car,
  Compass,
  Crosshair,
  Flame,
  Siren,
  Store,
} from 'lucide-react';
import {
  BombId,
  CreatureId,
  HEROES,
  HeroId,
  ShopDefinition,
  TimeOfDay,
  WeaponId,
} from './data/gameData';
import type { MissionProgressSnapshot } from './data/missionsData';
import {
  CityGameEngine,
  GraphicsQuality,
  HudSnapshot,
} from './game/CityGameEngine';
import { BottomActionDock } from './components/BottomActionDock';
import { CarShowroomModal } from './components/CarShowroomModal';
import { CreatureCatalogModal } from './components/CreatureCatalogModal';
import { HelpModal } from './components/HelpModal';
import { HeroSelectModal } from './components/HeroSelectModal';
import { MiniMap } from './components/MiniMap';
import { MissionOverlay } from './components/MissionOverlay';
import { ShopInteriorModal } from './components/ShopInteriorModal';
import { TopHud } from './components/TopHud';
import { TouchControls } from './components/TouchControls';

const INITIAL_MISSION: MissionProgressSnapshot = {
  phase: 'free_roam',
  mission: null,
  completedCount: 0,
  totalCount: 0,
  remainingSec: 0,
  elapsedSec: 0,
  distanceMeters: 0,
  objectiveLabelAr: '',
  objectiveX: null,
  objectiveZ: null,
  earnedStars: 0,
  earnedBonus: 0,
  bestStarsByMission: {},
};

const INITIAL_HUD: HudSnapshot = {
  mode: 'walking',
  speedKmh: 0,
  altitude: 0,
  score: 0,
  arrests: 0,
  firesExtinguished: 0,
  citizensRescued: 0,
  energy: 100,
  activeCar: null,
  activeVehicleRole: null,
  sirenActive: false,
  nearbyCarName: null,
  nearbyShop: null,
  activeMissionText: null,
  activeThievesCount: 0,
  activeFiresCount: 0,
  activeDinosCount: 0,
  damagedBuildingsCount: 0,
  lockedTarget: null,
  mission: INITIAL_MISSION,
  playerX: 0,
  playerZ: 0,
  playerYaw: 0,
  blips: [],
};

interface ToastItem {
  id: number;
  message: string;
  tone: 'info' | 'gold' | 'alert';
}

export function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CityGameEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [heroSelectOpen, setHeroSelectOpen] = useState(true);
  const [loadProgress, setLoadProgress] = useState<{ percent: number; labelAr: string }>({
    percent: 0,
    labelAr: 'جاري تهيئة عالم 3D HD...',
  });

  const [selectedHero, setSelectedHero] = useState<HeroId>('falcon');
  const [selectedWeapon, setSelectedWeapon] = useState<WeaponId>('laser');
  const [selectedBomb, setSelectedBomb] = useState<BombId>('fire');
  const [selectedCreature, setSelectedCreature] = useState<CreatureId>('trex');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');
  const [muted, setMuted] = useState(false);
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>('hd');

  const [touchEnabled, setTouchEnabled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth <= 1024
    );
  });
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth <= 1024
    );
  });

  const [showroomOpen, setShowroomOpen] = useState(false);
  const [creatureCatalogOpen, setCreatureCatalogOpen] = useState(false);
  const [activeShop, setActiveShop] = useState<ShopDefinition | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastIdRef = useRef(1);

  const pushToast = (message: string, tone: 'info' | 'gold' | 'alert' = 'info') => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new CityGameEngine(container, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onToast: (message, tone) => pushToast(message, tone ?? 'info'),
      onOpenShowroom: () => setShowroomOpen(true),
      onOpenShop: (shop) => setActiveShop(shop),
      onContextLost: (lost) => setContextLost(lost),
      onLoadProgress: (percent, labelAr) => setLoadProgress({ percent, labelAr }),
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleSelectHero = (heroId: HeroId) => {
    const def = HEROES.find((h) => h.id === heroId);
    setSelectedHero(heroId);
    if (def) {
      setSelectedWeapon(def.defaultWeapon);
      setSelectedBomb(def.defaultBomb);
    }
    engineRef.current?.setHero(heroId);
  };

  const handleStartWithMission = () => {
    setHeroSelectOpen(false);
    engineRef.current?.startGame(selectedHero, 'mission_heist');
  };

  const handleStartFreeRoam = () => {
    setHeroSelectOpen(false);
    engineRef.current?.startGame(selectedHero);
  };

  const handleToggleGraphics = () => {
    const next: GraphicsQuality = graphicsQuality === 'hd' ? 'fast' : 'hd';
    setGraphicsQuality(next);
    engineRef.current?.setGraphicsQuality(next);
  };

  const locked = hud.lockedTarget;
  const lockedHpPct = locked ? Math.max(0, Math.min(100, (locked.hp / Math.max(1, locked.maxHp)) * 100)) : 0;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans select-none">
      {/* 3D WebGL Canvas Mount */}
      <div ref={mountRef} className="w-full h-full cursor-crosshair" />

      {/* Center Target Reticle + Dynamic Lock-On Telemetry */}
      {!heroSelectOpen && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div className="relative flex flex-col items-center">
            {locked && (
              <div className="mb-4 px-3 py-1.5 rounded-xl bg-slate-950/90 border border-amber-400/70 shadow-xl min-w-[210px] text-center">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                  <span className="text-amber-300 truncate max-w-[165px]">{locked.nameAr}</span>
                  <span className="font-mono-num text-sky-300">{Math.round(locked.distanceMeters)}م</span>
                </div>
                <div className="flex items-center justify-between gap-2 mt-0.5 text-[10px] text-slate-400">
                  <span>{locked.sizeLabelAr}</span>
                  <span className="font-mono-num text-white">
                    {Math.max(0, Math.round(locked.hp))}/{Math.round(locked.maxHp)}
                  </span>
                </div>
                <div className="mt-1 w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      lockedHpPct > 50 ? 'bg-emerald-400' : lockedHpPct > 25 ? 'bg-amber-400' : 'bg-red-500'
                    }`}
                    style={{ width: `${lockedHpPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="relative flex items-center justify-center">
              <div
                className={`w-6 h-6 rounded-full border-2 transition-all duration-150 ${
                  locked
                    ? 'border-amber-400 scale-110 shadow-[0_0_12px_rgba(251,191,36,0.8)]'
                    : 'border-white/60'
                }`}
              />
              <div
                className={`absolute w-1.5 h-1.5 rounded-full ${
                  locked ? 'bg-red-500' : 'bg-amber-400'
                }`}
              />
            </div>
          </div>
        </div>
      )}

      {/* Top HUD */}
      {!heroSelectOpen && (
        <TopHud
          hud={hud}
          timeOfDay={timeOfDay}
          muted={muted}
          touchEnabled={touchEnabled}
          graphicsQuality={graphicsQuality}
          onChangeTimeOfDay={(tod) => {
            setTimeOfDay(tod);
            engineRef.current?.setTimeOfDay(tod);
          }}
          onToggleMuted={() => {
            const next = !muted;
            setMuted(next);
            engineRef.current?.setMuted(next);
          }}
          onToggleTouch={() => {
            setTouchEnabled((prev) => {
              const next = !prev;
              setDockCollapsed(next);
              return next;
            });
          }}
          onToggleGraphicsQuality={handleToggleGraphics}
          onOpenMissions={() => engineRef.current?.openMissionBriefing()}
          onRepairCity={() => engineRef.current?.repairCity()}
          onOpenShowroom={() => setShowroomOpen(true)}
          onOpenCreatureCatalog={() => setCreatureCatalogOpen(true)}
          onOpenHelp={() => setHelpOpen(true)}
        />
      )}

      {/* Mission Banner + Briefing + Victory/Failure Modals */}
      {!heroSelectOpen && (
        <MissionOverlay
          missionState={hud.mission}
          onStartMission={(id) => engineRef.current?.startMission(id)}
          onStartNextMission={() => engineRef.current?.startNextMission()}
          onAbortMission={() => engineRef.current?.abortMission()}
          onDismissModal={() => engineRef.current?.abortMission()}
        />
      )}

      {/* Toast Stack */}
      <div
        className={`pointer-events-none fixed ${
          touchEnabled ? 'top-44' : 'top-28'
        } right-3 z-30 flex flex-col gap-1.5 items-end max-w-xs`}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold shadow-xl backdrop-blur-md ${
              t.tone === 'gold'
                ? 'bg-amber-950/90 border-amber-400 text-amber-200'
                : t.tone === 'alert'
                  ? 'bg-red-950/90 border-red-400 text-red-200'
                  : 'bg-slate-950/90 border-white/15 text-slate-100'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>

      {/* Nearby Contextual Prompt / Active Vehicle Strip */}
      {!heroSelectOpen && (
        <div className="pointer-events-none fixed top-28 left-3 z-20 flex flex-col gap-1.5 items-start">
          {hud.nearbyShop && (
            <button
              type="button"
              onClick={() => engineRef.current?.interactOrToggleCar()}
              className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 font-display font-black text-xs shadow-lg cursor-pointer"
            >
              <Store className="w-4 h-4" />
              <span>[E] دخول {hud.nearbyShop.nameAr}</span>
            </button>
          )}

          {hud.mode !== 'driving' && hud.nearbyCarName && (
            <button
              type="button"
              onClick={() => engineRef.current?.interactOrToggleCar()}
              className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-xl bg-sky-500 text-slate-950 font-display font-black text-xs shadow-lg cursor-pointer"
            >
              <Car className="w-4 h-4" />
              <span>[E] ركوب {hud.nearbyCarName}</span>
            </button>
          )}

          {hud.mode === 'driving' && hud.activeCar && (
            <div className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950/90 border border-amber-400/40 text-xs shadow-lg">
              <Car className="w-4 h-4 text-amber-400" />
              <span className="font-bold text-white">
                {hud.activeCar.brandAr} {hud.activeCar.modelAr}
              </span>
              {hud.activeVehicleRole && hud.activeVehicleRole !== 'civilian' && (
                <>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.toggleVehicleSiren()}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded-md font-bold cursor-pointer ${
                      hud.sirenActive ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    <Siren className="w-3 h-3" />
                    <span>G</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.triggerVehicleAction()}
                    className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 font-black cursor-pointer"
                  >
                    {hud.activeVehicleRole === 'fire_truck' ? (
                      <Flame className="w-3 h-3" />
                    ) : (
                      <Crosshair className="w-3 h-3" />
                    )}
                    <span>Space</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => engineRef.current?.interactOrToggleCar()}
                className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
              >
                نزول [E]
              </button>
            </div>
          )}

          {hud.activeFiresCount > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-950/85 border border-red-500/40 text-red-200 text-xs font-bold">
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              <span>حرائق نشطة: {hud.activeFiresCount}</span>
            </div>
          )}

          {hud.activeThievesCount > 0 && hud.mission.phase !== 'active' && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/85 border border-white/15 text-slate-200 text-xs font-bold">
              <Compass className="w-3.5 h-3.5 text-amber-400" />
              <span>لصوص في المدينة: {hud.activeThievesCount}</span>
            </div>
          )}
        </div>
      )}

      {/* Radar MiniMap */}
      {!heroSelectOpen && (
        <MiniMap
          playerX={hud.playerX}
          playerZ={hud.playerZ}
          playerYaw={hud.playerYaw}
          blips={hud.blips}
          touchEnabled={touchEnabled}
        />
      )}

      {/* Tablet Touch Controls */}
      {!heroSelectOpen && (
        <TouchControls
          visible={touchEnabled}
          dockExpanded={!dockCollapsed}
          mode={hud.mode}
          activeVehicleRole={hud.activeVehicleRole}
          sirenActive={hud.sirenActive}
          onMoveVector={(x, y) => engineRef.current?.setTouchMove(x, y)}
          onDriveVector={(steer, throttle, brake, boost) =>
            engineRef.current?.setTouchDrive(steer, throttle, brake, boost)
          }
          onVertical={(asc, desc) => engineRef.current?.setTouchVertical(asc, desc)}
          onFireWeapon={() => engineRef.current?.fireWeapon()}
          onDropBomb={() => engineRef.current?.dropBomb()}
          onThrowCreature={() => engineRef.current?.throwCreature()}
          onToggleFlight={() => engineRef.current?.toggleFlight()}
          onTriggerSuperpower={() => engineRef.current?.triggerSuperpower()}
          onInteractCar={() => engineRef.current?.interactOrToggleCar()}
          onToggleSiren={() => engineRef.current?.toggleVehicleSiren()}
          onVehicleAction={() => engineRef.current?.triggerVehicleAction()}
        />
      )}

      {/* Bottom Dock */}
      {!heroSelectOpen && (
        <BottomActionDock
          mode={hud.mode}
          selectedHero={selectedHero}
          selectedWeapon={selectedWeapon}
          selectedBomb={selectedBomb}
          selectedCreature={selectedCreature}
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
          onSelectHero={handleSelectHero}
          onSelectWeapon={(w) => {
            setSelectedWeapon(w);
            engineRef.current?.setWeapon(w);
          }}
          onSelectBomb={(b) => {
            setSelectedBomb(b);
            engineRef.current?.setBomb(b);
          }}
          onSelectCreature={(c) => {
            setSelectedCreature(c);
            engineRef.current?.setCreature(c);
          }}
          onFireWeapon={() => engineRef.current?.fireWeapon()}
          onDropBomb={() => engineRef.current?.dropBomb()}
          onThrowCreature={() => engineRef.current?.throwCreature()}
          onTriggerSuperpower={() => engineRef.current?.triggerSuperpower()}
          onToggleFlight={() => engineRef.current?.toggleFlight()}
          onSpawnCar={(carId) => engineRef.current?.spawnRealCar(carId, true)}
          onSpawnEmergency={(role) => engineRef.current?.spawnEmergencyVehicle(role, true)}
          onOpenShowroom={() => setShowroomOpen(true)}
          onOpenCreatureCatalog={() => setCreatureCatalogOpen(true)}
        />
      )}

      {/* Modals */}
      <HeroSelectModal
        open={heroSelectOpen}
        selectedHero={selectedHero}
        loadProgress={loadProgress}
        onSelectHero={handleSelectHero}
        onStartWithMission={handleStartWithMission}
        onStartFreeRoam={handleStartFreeRoam}
      />

      <CarShowroomModal
        open={showroomOpen}
        onClose={() => setShowroomOpen(false)}
        onSelectCar={(carId, enterNow) => engineRef.current?.spawnRealCar(carId, enterNow)}
      />

      <CreatureCatalogModal
        open={creatureCatalogOpen}
        onClose={() => setCreatureCatalogOpen(false)}
        selectedCreatureId={selectedCreature}
        onSpawnCreature={(creatureId) => {
          setSelectedCreature(creatureId);
          engineRef.current?.setCreature(creatureId);
          engineRef.current?.throwCreature(creatureId);
        }}
        onSpawnHerd={(creatureId) => {
          setSelectedCreature(creatureId);
          engineRef.current?.setCreature(creatureId);
          engineRef.current?.throwCreatureHerd(creatureId, 3);
        }}
      />

      <ShopInteriorModal
        shop={activeShop}
        score={hud.score}
        onClose={() => setActiveShop(null)}
        onBuyItem={(shopId, itemId) => engineRef.current?.purchaseShopItem(shopId, itemId)}
      />

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />

      {/* WebGL Context Lost Overlay */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6">
          <div className="max-w-sm rounded-2xl bg-slate-900 border border-red-400/50 p-6 text-center">
            <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto mb-3" />
            <h2 className="font-display font-black text-lg text-white">
              انقطع سياق الرسوميات الثلاثية الأبعاد
            </h2>
            <p className="text-xs text-slate-300 mt-1.5">
              أعد تحميل الصفحة أو بدّل للجودة السريعة FAST لتقليل استهلاك الذاكرة.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs cursor-pointer"
            >
              إعادة التحميل الآن
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
