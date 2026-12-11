import React from 'react';
import type { MiniMapBlip } from '../game/CityGameEngine';
import { ROAD_COORDS } from '../game/cityBuilder';

interface MiniMapProps {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  blips: MiniMapBlip[];
  touchEnabled?: boolean;
}

export const MiniMap: React.FC<MiniMapProps> = ({
  playerX,
  playerZ,
  playerYaw,
  blips,
  touchEnabled = false,
}) => {
  const size = touchEnabled ? 96 : 124;
  const center = size / 2;
  const worldRange = 140;
  const scale = (size / 2 - 8) / worldRange;

  const toRadar = (wx: number, wz: number): [number, number] => {
    const dx = wx - playerX;
    const dz = wz - playerZ;
    return [center + dx * scale, center + dz * scale];
  };

  return (
    <div
      className={`pointer-events-none fixed z-20 flex-col items-center ${
        touchEnabled ? 'top-14 right-3 flex' : 'bottom-44 left-3 hidden sm:flex'
      }`}
    >
      <div className="relative rounded-full bg-slate-950/90 border-2 border-amber-400/50 shadow-2xl overflow-hidden" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Street Grid Lines from ROAD_COORDS */}
          {ROAD_COORDS.map((coord) => {
            const rx = center + (coord - playerX) * scale;
            const rz = center + (coord - playerZ) * scale;
            return (
              <g key={coord}>
                <line
                  x1={rx}
                  y1={0}
                  x2={rx}
                  y2={size}
                  stroke="#334155"
                  strokeWidth={5.5}
                />
                <line
                  x1={rx}
                  y1={0}
                  x2={rx}
                  y2={size}
                  stroke="#facc15"
                  strokeOpacity={0.35}
                  strokeWidth={0.8}
                  strokeDasharray="3 3"
                />
                <line
                  x1={0}
                  y1={rz}
                  x2={size}
                  y2={rz}
                  stroke="#334155"
                  strokeWidth={5.5}
                />
                <line
                  x1={0}
                  y1={rz}
                  x2={size}
                  y2={rz}
                  stroke="#facc15"
                  strokeOpacity={0.35}
                  strokeWidth={0.8}
                  strokeDasharray="3 3"
                />
              </g>
            );
          })}

          {/* Radar Rings */}
          <circle cx={center} cy={center} r={size * 0.24} fill="none" stroke="rgba(255,255,255,0.08)" />
          <circle cx={center} cy={center} r={size * 0.45} fill="none" stroke="rgba(255,255,255,0.1)" />

          {/* World Blips */}
          {blips.map((b, idx) => {
            const [bx, by] = toRadar(b.x, b.z);
            const distFromCenter = Math.hypot(bx - center, by - center);
            const maxR = size / 2 - 5;
            const clampedX =
              distFromCenter > maxR ? center + ((bx - center) / distFromCenter) * maxR : bx;
            const clampedY =
              distFromCenter > maxR ? center + ((by - center) / distFromCenter) * maxR : by;

            if (b.type === 'mission') {
              return (
                <g key={idx}>
                  <circle cx={clampedX} cy={clampedY} r={6.5} fill="#fbbf24" fillOpacity={0.35} />
                  <circle cx={clampedX} cy={clampedY} r={3.5} fill="#facc15" stroke="#0f172a" strokeWidth={1} />
                </g>
              );
            }

            const color =
              b.type === 'thief'
                ? '#ef4444'
                : b.type === 'police'
                  ? '#38bdf8'
                  : b.type === 'dino'
                    ? '#4ade80'
                    : b.type === 'fire'
                      ? '#fb923c'
                      : b.type === 'shop'
                        ? '#e2e8f0'
                        : '#94a3b8';

            const r = b.type === 'shop' ? 2.4 : b.type === 'car' ? 1.8 : 2.8;
            return <circle key={idx} cx={clampedX} cy={clampedY} r={r} fill={color} />;
          })}

          {/* Player Directional Arrow */}
          <g transform={`translate(${center}, ${center}) rotate(${(-playerYaw * 180) / Math.PI})`}>
            <polygon points="0,-6 4.5,5 0,2.5 -4.5,5" fill="#fbbf24" stroke="#020617" strokeWidth={1} />
          </g>
        </svg>
      </div>
      <div className="mt-1 px-2 py-0.5 rounded-full bg-slate-950/85 border border-white/10 text-[10px] font-bold text-slate-300">
        رادار المدينة
      </div>
    </div>
  );
};
