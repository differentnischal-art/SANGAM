"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startTimer = exports.resumeTimer = exports.pauseTimer = exports.addPenalty = exports.isTimerExpired = exports.getTimeRemainingSeconds = exports.getElapsedSeconds = void 0;
const nonNegative = (value) => Math.max(0, value);
/** Calculates elapsed active mission seconds from timestamps only. */
const getElapsedSeconds = (timer, now) => {
    if (timer.missionStartedAt === null)
        return 0;
    const effectiveNow = timer.pausedAt === null ? now : Math.min(now, timer.pausedAt);
    const activeMs = effectiveNow - timer.missionStartedAt - timer.accumulatedPauseMs;
    return Math.floor(nonNegative(activeMs) / 1000);
};
exports.getElapsedSeconds = getElapsedSeconds;
const getTimeRemainingSeconds = (timer, now) => Math.max(0, timer.totalDurationSeconds - (0, exports.getElapsedSeconds)(timer, now) - timer.penaltySeconds);
exports.getTimeRemainingSeconds = getTimeRemainingSeconds;
const isTimerExpired = (timer, now) => (0, exports.getTimeRemainingSeconds)(timer, now) <= 0;
exports.isTimerExpired = isTimerExpired;
const addPenalty = (timer, penaltySeconds) => ({
    ...timer,
    penaltySeconds: timer.penaltySeconds + nonNegative(penaltySeconds),
});
exports.addPenalty = addPenalty;
const pauseTimer = (timer, now) => {
    if (timer.missionStartedAt === null || timer.pausedAt !== null)
        return timer;
    return { ...timer, pausedAt: now };
};
exports.pauseTimer = pauseTimer;
const resumeTimer = (timer, now) => {
    if (timer.pausedAt === null)
        return timer;
    return { ...timer, pausedAt: null, accumulatedPauseMs: timer.accumulatedPauseMs + Math.max(0, now - timer.pausedAt) };
};
exports.resumeTimer = resumeTimer;
const startTimer = (timer, startedAt) => ({ ...timer, missionStartedAt: startedAt, pausedAt: null, accumulatedPauseMs: 0 });
exports.startTimer = startTimer;
