import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bomb,
  Car,
  Crosshair,
  Flame,
  Footprints,
  Gauge,
  Octagon,
  Siren,
  Sparkles,
  Wind,
  Zap,
} from 'lucide-react';
import type { VehicleRole } from '../data/carsCatalog';
import type { PlayerMode } from '../game/CityGameEngine';

interface TouchControlsProps {
  visible: boolean;
  dockExpanded?: boolean;
  mode: PlayerMode;
  activeVehicleRole: VehicleRole | null;
  sirenActive: boolean;
  onMoveVector: (x: number, y: number) => void;
  onDriveVector: (steer: number, throttle: number, brake: number, boost: boolean) => void;
  onVertical: (ascend: boolean, descend: boolean) => void;
  onFireWeapon: () => void;
  onDropBomb: () => void;
  onThrowCreature: () => void;
  onToggleFlight: () => void;
  onTriggerSuperpower: () => void;
  onInteractCar: () => void;
  onToggleSiren: () => void;
  onVehicleAction: () => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  visible,
  dockExpanded = false,
  mode,
  activeVehicleRole,
  sirenActive,
  onMoveVector,
  onDriveVector,
  onVertical,
  onFireWeapon,
  onDropBomb,
  onThrowCreature,
  onToggleFlight,
  onTriggerSuperpower,
  onInteractCar,
  onToggleSiren,
  onVehicleAction,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [driveState, setDriveState] = useState({
    steer: 0,
    throttle: 0,
    brake: 0,
    boost: false,
  });

  if (!visible) return null;

  const updateDrive = (partial: Partial<typeof driveState>) => {
    const next = { ...driveState, ...partial };
    setDriveState(next);
    onDriveVector(next.steer, next.throttle, next.brake, next.boost);
  };

  const handlePointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width / 2 - 14;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    const nx = dx / maxR;
    const ny = dy / maxR;
    setKnob({ x: dx, y: dy });
    onMoveVector(nx, ny);
    if (mode === 'driving') {
      updateDrive({ steer: nx });
    }
  };

  const resetStick = () => {
    setKnob({ x: 0, y: 0 });
    onMoveVector(0, 0);
    if (mode === 'driving') {
      updateDrive({ steer: 0 });
    }
  };

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-30 flex items-end justify-between px-4 sm:px-6 select-none transition-all duration-150 ${
        dockExpanded ? 'bottom-40' : 'bottom-10'
      }`}
    >
      {/* Virtual Joystick: Walk / Fly / Steer */}
      <div className="flex flex-col items-center gap-1">
        <div
          ref={padRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            handlePointer(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0) handlePointer(e);
          }}
          onPointerUp={resetStick}
          onPointerCancel={resetStick}
          className="pointer-events-auto relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-slate-950/80 border-2 border-white/25 backdrop-blur-md touch-none flex items-center justify-center shadow-2xl"
        >
          <div className="w-14 h-14 rounded-full border border-white/10" />
          <div
            className="absolute w-10 h-10 rounded-full bg-amber-400/95 border-2 border-white shadow-lg"
            style={{
              transform: `translate(${knob.x}px, ${knob.y}px)`,
            }}
          />
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-slate-950/85 border border-white/10 text-[10px] font-bold text-slate-300">
          {mode === 'driving' ? 'توجيه السيارة' : 'تحرك / طيران'}
        </span>
      </div>

      {/* Action Cluster: Switches seamlessly between Driving Pedals & Hero Combat */}
      {mode === 'driving' ? (
        <div className="pointer-events-auto flex flex-col items-end gap-2 touch-none">
          {/* Emergency / Action Row */}
          <div className="flex items-center gap-2">
            {activeVehicleRole && activeVehicleRole !== 'civilian' && (
              <>
                <button
                  type="button"
                  onClick={onToggleSiren}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    sirenActive
                      ? 'bg-blue-600 border-blue-300 text-white animate-pulse'
                      : 'bg-slate-950/85 border-white/20 text-slate-200'
                  }`}
                >
                  <Siren className="w-4 h-4" />
                  <span>سارينة</span>
                </button>
                <button
                  type="button"
                  onPointerDown={onVehicleAction}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black cursor-pointer"
                >
                  <Flame className="w-4 h-4" />
                  <span>
                    {activeVehicleRole === 'fire_truck'
                      ? 'مدفع المياه'
                      : activeVehicleRole === 'ambulance'
                        ? 'علاج'
                        : 'قبض'}
                  </span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onInteractCar}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/88 border border-white/20 text-white text-xs font-bold cursor-pointer"
            >
              <Car className="w-4 h-4 text-amber-400" />
              <span>نزول</span>
            </button>
          </div>

          {/* Gas, Brake/Reverse, and Nitro Pedals */}
          <div className="flex items-end gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                updateDrive({ boost: true, throttle: 1 });
              }}
              onPointerUp={() => updateDrive({ boost: false, throttle: 0 })}
              onPointerCancel={() => updateDrive({ boost: false, throttle: 0 })}
              className="w-14 h-14 rounded-2xl bg-sky-500/90 active:scale-95 border-2 border-sky-200 text-slate-950 font-display font-black text-xs flex flex-col items-center justify-center shadow-lg"
            >
              <Zap className="w-4 h-4" />
              <span>توربو</span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                updateDrive({ brake: 1, throttle: 0 });
              }}
              onPointerUp={() => updateDrive({ brake: 0 })}
              onPointerCancel={() => updateDrive({ brake: 0 })}
              className="w-14 h-16 rounded-2xl bg-red-600/90 active:scale-95 border-2 border-red-300 text-white font-display font-black text-xs flex flex-col items-center justify-center shadow-lg"
            >
              <Octagon className="w-4 h-4 mb-0.5" />
              <span>فرامل</span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                updateDrive({ throttle: 1, brake: 0 });
              }}
              onPointerUp={() => updateDrive({ throttle: 0 })}
              onPointerCancel={() => updateDrive({ throttle: 0 })}
              className="w-16 h-20 rounded-2xl bg-emerald-500/95 active:scale-95 border-2 border-emerald-200 text-slate-950 font-display font-black text-xs flex flex-col items-center justify-center shadow-xl"
            >
              <Gauge className="w-5 h-5 mb-0.5" />
              <span>بنزين</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="pointer-events-auto flex flex-col items-end gap-2 touch-none">
          {mode === 'flying' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onPointerDown={() => onVertical(true, false)}
                onPointerUp={() => onVertical(false, false)}
                onPointerCancel={() => onVertical(false, false)}
                className="w-12 h-12 rounded-2xl bg-sky-500/90 text-slate-950 border border-white/30 flex items-center justify-center active:scale-95"
                title="صعود"
              >
                <ArrowUp className="w-6 h-6" />
              </button>
              <button
                type="button"
                onPointerDown={() => onVertical(false, true)}
                onPointerUp={() => onVertical(false, false)}
                onPointerCancel={() => onVertical(false, false)}
                className="w-12 h-12 rounded-2xl bg-slate-800/90 text-sky-300 border border-white/25 flex items-center justify-center active:scale-95"
                title="هبوط"
              >
                <ArrowDown className="w-6 h-6" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onFireWeapon}
              className="w-14 h-14 rounded-2xl bg-sky-500/95 active:scale-95 text-slate-950 font-bold text-[11px] flex flex-col items-center justify-center shadow-lg"
            >
              <Crosshair className="w-5 h-5" />
              <span>إطلاق</span>
            </button>
            <button
              type="button"
              onClick={onDropBomb}
              className="w-14 h-14 rounded-2xl bg-red-600/95 active:scale-95 text-white font-bold text-[11px] flex flex-col items-center justify-center shadow-lg"
            >
              <Bomb className="w-5 h-5" />
              <span>قنبلة</span>
            </button>
            <button
              type="button"
              onClick={onThrowCreature}
              className="w-14 h-14 rounded-2xl bg-emerald-500/95 active:scale-95 text-slate-950 font-bold text-[11px] flex flex-col items-center justify-center shadow-lg"
            >
              <Footprints className="w-5 h-5" />
              <span>وحش</span>
            </button>
            <button
              type="button"
              onClick={onToggleFlight}
              className="w-14 h-14 rounded-2xl bg-slate-800/95 active:scale-95 border border-sky-400/50 text-sky-300 font-bold text-[11px] flex flex-col items-center justify-center"
            >
              <Wind className="w-5 h-5" />
              <span>{mode === 'flying' ? 'هبوط' : 'طيران'}</span>
            </button>
            <button
              type="button"
              onClick={onTriggerSuperpower}
              className="w-14 h-14 rounded-2xl bg-amber-500/95 active:scale-95 text-slate-950 font-bold text-[11px] flex flex-col items-center justify-center shadow-lg"
            >
              <Sparkles className="w-5 h-5" />
              <span>خارقة</span>
            </button>
            <button
              type="button"
              onClick={onInteractCar}
              className="w-14 h-14 rounded-2xl bg-slate-800/95 active:scale-95 border border-white/25 text-white font-bold text-[11px] flex flex-col items-center justify-center"
            >
              <Car className="w-5 h-5 text-amber-400" />
              <span>ركوب</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
