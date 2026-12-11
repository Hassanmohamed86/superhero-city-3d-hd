import {
  MISSION_KEY_STARS_STORAGE,
} from './missionConstants';
import {
  MISSIONS,
  MissionDefinition,
  MissionPhase,
  MissionProgressSnapshot,
} from '../data/missionsData';

export const RACE_CHECKPOINTS: [number, number][] = [
  [-18, -42],
  [-18, -64],
  [18, -64],
  [64, -18],
  [64, 18],
  [18, 64],
  [-18, 64],
  [-18, 18],
];

export class CityMissionManager {
  public phase: MissionPhase = 'free_roam';
  public activeMission: MissionDefinition | null = null;
  public completedCount = 0;
  public totalCount = 0;
  public remainingSec = 0;
  public elapsedSec = 0;
  public earnedStars = 0;
  public earnedBonus = 0;
  public bestStarsByMission: Record<string, number> = {};

  constructor() {
    this.loadStars();
  }

  private loadStars() {
    try {
      const raw = localStorage.getItem(MISSION_KEY_STARS_STORAGE);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          this.bestStarsByMission = parsed;
        }
      }
    } catch {
      // Ignore storage errors
    }
  }

  private saveStars() {
    try {
      localStorage.setItem(MISSION_KEY_STARS_STORAGE, JSON.stringify(this.bestStarsByMission));
    } catch {
      // Ignore storage errors
    }
  }

  public openBriefing(missionId?: string) {
    const target = missionId
      ? MISSIONS.find((m) => m.id === missionId) ?? MISSIONS[0]
      : this.activeMission ?? MISSIONS[0];
    this.activeMission = target;
    this.phase = 'briefing';
  }

  public startMission(missionId?: string): MissionDefinition {
    const def = missionId
      ? MISSIONS.find((m) => m.id === missionId) ?? MISSIONS[0]
      : this.activeMission ?? MISSIONS[0];
    this.activeMission = def;
    this.phase = 'active';
    this.completedCount = 0;
    this.totalCount = def.targetCount;
    this.remainingSec = def.timeLimitSec;
    this.elapsedSec = 0;
    this.earnedStars = 0;
    this.earnedBonus = 0;
    return def;
  }

  public abortToFreeRoam() {
    this.phase = 'free_roam';
    this.activeMission = null;
    this.completedCount = 0;
    this.totalCount = 0;
    this.remainingSec = 0;
    this.elapsedSec = 0;
  }

  public getNextMission(): MissionDefinition | null {
    if (!this.activeMission) return MISSIONS[0];
    const idx = MISSIONS.findIndex((m) => m.id === this.activeMission?.id);
    if (idx >= 0 && idx + 1 < MISSIONS.length) {
      return MISSIONS[idx + 1];
    }
    return MISSIONS[0];
  }

  public advanceProgress(delta = 1): 'ongoing' | 'victory' {
    if (this.phase !== 'active' || !this.activeMission) return 'ongoing';
    this.completedCount = Math.min(this.totalCount, this.completedCount + delta);
    if (this.completedCount >= this.totalCount) {
      this.completeVictory();
      return 'victory';
    }
    return 'ongoing';
  }

  public stepTimer(dt: number): 'ongoing' | 'failed' {
    if (this.phase !== 'active') return 'ongoing';
    this.elapsedSec += dt;
    this.remainingSec = Math.max(0, this.remainingSec - dt);
    if (this.remainingSec <= 0) {
      this.phase = 'failed';
      this.earnedStars = 0;
      this.earnedBonus = 0;
      return 'failed';
    }
    return 'ongoing';
  }

  private completeVictory() {
    if (!this.activeMission) return;
    this.phase = 'victory';
    const [s3, s2] = this.activeMission.starThresholdsSec;
    const stars = this.remainingSec >= s3 ? 3 : this.remainingSec >= s2 ? 2 : 1;
    this.earnedStars = stars;
    this.earnedBonus = this.activeMission.rewardScore + stars * 100;
    const prev = this.bestStarsByMission[this.activeMission.id] ?? 0;
    if (stars > prev) {
      this.bestStarsByMission = {
        ...this.bestStarsByMission,
        [this.activeMission.id]: stars,
      };
      this.saveStars();
    }
  }

  public buildSnapshot(
    objectiveLabelAr: string,
    objectiveX: number | null,
    objectiveZ: number | null,
    distanceMeters: number
  ): MissionProgressSnapshot {
    return {
      phase: this.phase,
      mission: this.activeMission,
      completedCount: this.completedCount,
      totalCount: this.totalCount,
      remainingSec: this.remainingSec,
      elapsedSec: this.elapsedSec,
      distanceMeters: Math.round(distanceMeters),
      objectiveLabelAr,
      objectiveX,
      objectiveZ,
      earnedStars: this.earnedStars,
      earnedBonus: this.earnedBonus,
      bestStarsByMission: this.bestStarsByMission,
    };
  }
}
