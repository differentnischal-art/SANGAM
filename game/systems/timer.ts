import type { MissionTimer } from "@/types";

const nonNegative = (value: number): number => Math.max(0, value);

/** Calculates elapsed active mission seconds from timestamps only. */
export const getElapsedSeconds = (timer: MissionTimer, now: number): number => {
  if (timer.missionStartedAt === null) return 0;
  const effectiveNow = timer.pausedAt === null ? now : Math.min(now, timer.pausedAt);
  const activeMs = effectiveNow - timer.missionStartedAt - timer.accumulatedPauseMs;
  return Math.floor(nonNegative(activeMs) / 1000);
};

export const getTimeRemainingSeconds = (timer: MissionTimer, now: number): number =>
  Math.max(0, timer.totalDurationSeconds - getElapsedSeconds(timer, now) - timer.penaltySeconds);

export const isTimerExpired = (timer: MissionTimer, now: number): boolean =>
  getTimeRemainingSeconds(timer, now) <= 0;

export const addPenalty = (timer: MissionTimer, penaltySeconds: number): MissionTimer => ({
  ...timer,
  penaltySeconds: timer.penaltySeconds + nonNegative(penaltySeconds),
});

export const pauseTimer = (timer: MissionTimer, now: number): MissionTimer => {
  if (timer.missionStartedAt === null || timer.pausedAt !== null) return timer;
  return { ...timer, pausedAt: now };
};

export const resumeTimer = (timer: MissionTimer, now: number): MissionTimer => {
  if (timer.pausedAt === null) return timer;
  return { ...timer, pausedAt: null, accumulatedPauseMs: timer.accumulatedPauseMs + Math.max(0, now - timer.pausedAt) };
};

export const startTimer = (timer: MissionTimer, startedAt: number): MissionTimer => ({ ...timer, missionStartedAt: startedAt, pausedAt: null, accumulatedPauseMs: 0 });
