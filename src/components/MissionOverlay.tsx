import React, { useEffect, useState } from 'react';
import {
  Award,
  Car,
  CheckCircle2,
  Clock,
  Compass,
  Flag,
  Play,
  RotateCcw,
  Star,
  Target,
  X,
  XCircle,
} from 'lucide-react';
import { MISSIONS, MissionDefinition, MissionProgressSnapshot } from '../data/missionsData';

interface MissionOverlayProps {
  missionState: MissionProgressSnapshot;
  onStartMission: (missionId: string) => void;
  onStartNextMission: () => void;
  onAbortMission: () => void;
  onDismissModal: () => void;
}

function formatTimer(sec: number): string {
  const clamped = Math.max(0, Math.ceil(sec));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const MissionOverlay: React.FC<MissionOverlayProps> = ({
  missionState,
  onStartMission,
  onStartNextMission,
  onAbortMission,
  onDismissModal,
}) => {
  const [selectedId, setSelectedId] = useState<string>(missionState.mission?.id ?? MISSIONS[0].id);

  useEffect(() => {
    if (missionState.mission?.id) {
      setSelectedId(missionState.mission.id);
    }
  }, [missionState.mission?.id, missionState.phase]);

  const totalStars = MISSIONS.reduce(
    (sum, m) => sum + (missionState.bestStarsByMission[m.id] ?? 0),
    0
  );
  const maxStars = MISSIONS.length * 3;
  const activeBriefingMission: MissionDefinition =
    MISSIONS.find((m) => m.id === selectedId) ?? MISSIONS[0];

  // 1) Active Mission Top Banner
  if (missionState.phase === 'active' && missionState.mission) {
    const isUrgent = missionState.remainingSec <= 20;
    const progressPct = Math.min(
      100,
      Math.round((missionState.completedCount / Math.max(1, missionState.totalCount)) * 100)
    );

    return (
      <div className="pointer-events-none fixed top-16 inset-x-0 z-20 flex justify-center px-3">
        <div className="pointer-events-auto flex flex-wrap items-center gap-3 px-4 py-2 rounded-2xl bg-slate-950/90 border border-amber-400/40 shadow-2xl max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-amber-500 text-slate-950 font-display font-black text-xs flex items-center justify-center">
              {missionState.mission.number}
            </span>
            <div>
              <div className="font-display font-bold text-xs text-white leading-tight">
                {missionState.mission.titleAr}
              </div>
              <div className="text-[11px] text-amber-300 leading-tight mt-0.5">
                {missionState.objectiveLabelAr}
              </div>
            </div>
          </div>

          <div className="h-6 w-px bg-white/10 hidden sm:block" />

          <div className="flex items-center gap-2 text-xs">
            <span className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 border border-white/10 text-emerald-300 font-mono-num font-bold">
              <Target className="w-3.5 h-3.5" />
              {missionState.completedCount}/{missionState.totalCount}
            </span>

            <span className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 border border-white/10 text-sky-300 font-mono-num font-bold">
              <Compass className="w-3.5 h-3.5" />
              {Math.round(missionState.distanceMeters)}م
            </span>

            <span
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border font-mono-num font-bold ${
                isUrgent
                  ? 'bg-red-950 border-red-400 text-red-200 animate-pulse'
                  : 'bg-slate-900 border-white/10 text-amber-300'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {formatTimer(missionState.remainingSec)}
            </span>
          </div>

          <div className="w-20 h-1.5 rounded-full bg-slate-800 overflow-hidden hidden md:block">
            <div
              className="h-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <button
            type="button"
            onClick={onAbortMission}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-red-700 text-slate-200 hover:text-white text-[11px] font-bold cursor-pointer transition-colors"
          >
            إنهاء
          </button>
        </div>
      </div>
    );
  }

  // 2) Mission Briefing / Selection Modal
  if (missionState.phase === 'briefing') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85">
        <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl bg-slate-900 border border-white/15 shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10 bg-slate-950/60">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center">
                <Flag className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-xl font-black text-white">مركز مهام المدينة</h2>
                <p className="text-xs text-slate-400">
                  اختر مهمة واضحة لها بداية، هدف محدد بسهم 3D، ونجوم تقييم عند الفوز
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 border border-amber-400/30 text-amber-300 text-xs font-mono-num font-bold">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span>
                  {totalStars} / {maxStars}
                </span>
              </div>
              <button
                type="button"
                onClick={onDismissModal}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-5 overflow-y-auto custom-scroll">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {MISSIONS.map((m) => {
                const selected = m.id === activeBriefingMission.id;
                const bestStars = missionState.bestStarsByMission[m.id] ?? 0;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedId(m.id)}
                    className={`text-right p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      selected
                        ? 'bg-slate-800 border-amber-400 shadow-lg'
                        : 'bg-slate-950/70 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-mono-num text-[11px] font-bold">
                        مهمة {m.number}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= bestStars
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <h3 className="font-display font-bold text-sm text-white">{m.titleAr}</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{m.subtitleAr}</p>
                    <div className="flex items-center justify-between mt-2.5 text-[11px] font-mono-num text-slate-400">
                      <span>{m.timeLimitSec} ثانية</span>
                      <span className="text-emerald-400 font-bold">+{m.rewardScore} نقطة</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between p-4 rounded-2xl bg-slate-950 border border-white/10">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 text-xs font-bold mb-2">
                  <span>المهمة {activeBriefingMission.number} من {MISSIONS.length}</span>
                </div>
                <h3 className="font-display text-xl font-black text-white">
                  {activeBriefingMission.titleAr}
                </h3>
                <p className="text-xs text-sky-300 font-bold mt-1">
                  {activeBriefingMission.subtitleAr}
                </p>

                <p className="mt-3 text-sm text-slate-200 leading-relaxed bg-slate-900/90 p-3 rounded-xl border border-white/5">
                  {activeBriefingMission.briefingAr}
                </p>

                <div className="mt-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900 border border-white/10">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Car className="w-3.5 h-3.5 text-amber-400" />
                      المركبة المقترحة
                    </span>
                    <span className="text-white font-bold">
                      {activeBriefingMission.recommendedVehicleLabelAr}
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900 border border-white/10">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-sky-400" />
                      الوقت المتاح
                    </span>
                    <span className="font-mono-num text-white font-bold">
                      {activeBriefingMission.timeLimitSec} ثانية
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900 border border-white/10">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-emerald-400" />
                      مكافأة الفوز
                    </span>
                    <span className="font-mono-num text-emerald-300 font-bold">
                      +{activeBriefingMission.rewardScore} نقطة + بونص وقت
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => onStartMission(activeBriefingMission.id)}
                  className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-black text-sm cursor-pointer transition-colors"
                >
                  <Play className="w-4 h-4 fill-slate-950" />
                  <span>ابدأ المهمة الآن</span>
                </button>
                <button
                  type="button"
                  onClick={onDismissModal}
                  className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
                >
                  استكشاف حر
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3) Mission Victory or Failed Modal
  if ((missionState.phase === 'victory' || missionState.phase === 'failed') && missionState.mission) {
    const isVictory = missionState.phase === 'victory';
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80">
        <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-white/15 p-6 text-center shadow-2xl">
          <div className="flex justify-center mb-3">
            {isVictory ? (
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-400" />
              </div>
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-red-500/20 border border-red-400/50 flex items-center justify-center">
                <XCircle className="w-10 h-10 text-red-400" />
              </div>
            )}
          </div>

          <h2 className="font-display text-2xl font-black text-white">
            {isVictory ? 'انتصار بطولي! تمت المهمة' : 'انتهى الوقت! حاول مجدداً'}
          </h2>
          <p className="text-sm text-slate-300 mt-1">{missionState.mission.titleAr}</p>

          {isVictory ? (
            <>
              <div className="flex items-center justify-center gap-2 my-5">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-9 h-9 transition-transform ${
                      s <= missionState.earnedStars
                        ? 'fill-amber-400 text-amber-400 scale-110'
                        : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5 mb-5 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-white/10">
                  <div className="text-slate-400">النقاط المكتسبة</div>
                  <div className="font-mono-num text-lg font-black text-emerald-400 mt-0.5">
                    +{missionState.earnedBonus}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-white/10">
                  <div className="text-slate-400">زمن التنفيذ</div>
                  <div className="font-mono-num text-lg font-black text-sky-300 mt-0.5">
                    {Math.round(missionState.elapsedSec)} ث
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="my-5 p-3.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-slate-300">
              أنجزت{' '}
              <span className="font-mono-num font-bold text-amber-300">
                {missionState.completedCount} من {missionState.totalCount}
              </span>{' '}
              أهداف. جرّب استخدام المركبة المقترحة أو الصواريخ الموجّهة!
            </div>
          )}

          <div className="flex flex-col gap-2">
            {isVictory && (
              <button
                type="button"
                onClick={onStartNextMission}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-black text-sm cursor-pointer transition-colors"
              >
                المهمة التالية
              </button>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onStartMission(missionState.mission!.id)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-bold text-xs cursor-pointer ${
                  isVictory
                    ? 'bg-slate-800 hover:bg-slate-700 text-white'
                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-black'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إعادة المحاولة</span>
              </button>
              <button
                type="button"
                onClick={onDismissModal}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
              >
                اللعب الحر
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
