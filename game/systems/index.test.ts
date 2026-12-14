import assert from "node:assert/strict";
import test from "node:test";
import type { GameAction, GameState, MissionTimer, PlayerRole } from "@/types";
import { cancelRoute, confirmRoute, bothPlayersConfirmed, proposeRoute } from "./route-decision";
import { scoutPath } from "./scouting";
import { addPenalty, getElapsedSeconds, getTimeRemainingSeconds, isTimerExpired, pauseTimer, resumeTimer } from "./timer";
import { CLUES } from "../data";

const timer = (overrides: Partial<MissionTimer> = {}): MissionTimer => ({ missionStartedAt: 1_000, totalDurationSeconds: 300, penaltySeconds: 0, pausedAt: null, accumulatedPauseMs: 0, ...overrides });
const state = (overrides: Partial<GameState> = {}): GameState => ({
  missionId: "the-lost-path", phase: "JUNCTION", sessionMode: "local", activeLocalRole: "blind-pathfinder",
  players: {
    "blind-pathfinder": { playerId: "blind-id", role: "blind-pathfinder", connected: true, ready: true, lastActiveAt: 0, currentPathFocus: null, confirmedRoute: null, discoveredClueIds: [] },
    "deaf-explorer": { playerId: "deaf-id", role: "deaf-explorer", connected: true, ready: true, lastActiveAt: 0, currentPathFocus: null, confirmedRoute: null, discoveredClueIds: [] },
  },
  timer: timer(), riddleSolved: false, scoutedPaths: { "river-trail": false, "wooden-bridge": false, "mountain-trail": false }, clues: [...CLUES], sharedClueIds: [], routeDecision: null, messages: [], outcomeReason: null, ...overrides,
});
const action = <T extends "SCOUT_PATH" | "PROPOSE_ROUTE" | "CONFIRM_ROUTE">(role: PlayerRole, type: T, pathId: "river-trail" | "wooden-bridge" | "mountain-trail"): Extract<GameAction, { type: T }> => ({ type, playerId: role === "blind-pathfinder" ? "blind-id" : "deaf-id", role, timestamp: 0, pathId } as Extract<GameAction, { type: T }>);

test("timer is timestamp-based, applies penalties, and never goes negative", () => {
  const base = timer();
  assert.equal(getElapsedSeconds(base, 2_999), 1);
  assert.equal(getElapsedSeconds(base, 3_000), 2);
  assert.equal(getTimeRemainingSeconds(addPenalty(base, 15), 6_000), 280);
  assert.equal(getTimeRemainingSeconds(timer({ totalDurationSeconds: 1 }), 5_000), 0);
  assert.equal(isTimerExpired(timer({ totalDurationSeconds: 1 }), 5_000), true);
});

test("pause and resume exclude disconnected time exactly", () => {
  const paused = pauseTimer(timer(), 3_000);
  assert.equal(getElapsedSeconds(paused, 10_000), 2);
  const resumed = resumeTimer(paused, 8_000);
  assert.equal(resumed.accumulatedPauseMs, 5_000);
  assert.equal(getElapsedSeconds(resumed, 10_000), 4);
  assert.deepEqual(pauseTimer(paused, 4_000), paused);
  assert.deepEqual(resumeTimer(resumed, 10_000), resumed);
});

test("scouting applies configured penalty and unlocks only each role's own clue", () => {
  const result = scoutPath(state(), action("blind-pathfinder", "SCOUT_PATH", "wooden-bridge"));
  assert.equal(result.valid, true);
  assert.equal(result.penaltySeconds, 20);
  assert.equal(result.state?.scoutedPaths["wooden-bridge"], true);
  assert.deepEqual(result.state?.players["blind-pathfinder"].discoveredClueIds, ["bridge-audio-creak"]);
  assert.deepEqual(result.state?.players["deaf-explorer"].discoveredClueIds, ["bridge-map-supports"]);
});

test("scouting rejects wrong identity, wrong phase, disconnected players, and duplicates", () => {
  const wrongIdentity = scoutPath(state(), { ...action("blind-pathfinder", "SCOUT_PATH", "river-trail"), playerId: "deaf-id" });
  assert.equal(wrongIdentity.valid, false);
  assert.equal(scoutPath(state({ phase: "RADIO_RIDDLE" }), action("blind-pathfinder", "SCOUT_PATH", "river-trail")).valid, false);
  assert.equal(scoutPath(state({ players: { ...state().players, "blind-pathfinder": { ...state().players["blind-pathfinder"], connected: false } } }), action("blind-pathfinder", "SCOUT_PATH", "river-trail")).valid, false);
  const first = scoutPath(state(), action("blind-pathfinder", "SCOUT_PATH", "river-trail"));
  assert.equal(scoutPath(first.state!, action("deaf-explorer", "SCOUT_PATH", "river-trail")).valid, false);
});

test("route proposals reset confirmations and both identities must confirm the same path", () => {
  const proposed = proposeRoute(state(), action("blind-pathfinder", "PROPOSE_ROUTE", "wooden-bridge"));
  assert.equal(proposed.valid, true);
  const one = confirmRoute(proposed.state!, action("blind-pathfinder", "CONFIRM_ROUTE", "wooden-bridge"));
  assert.equal(one.state?.phase, "BOTH_PLAYERS_CONFIRM");
  assert.equal(bothPlayersConfirmed(one.state!), false);
  assert.equal(confirmRoute(one.state!, action("deaf-explorer", "CONFIRM_ROUTE", "river-trail")).valid, false);
  const changed = proposeRoute(one.state!, action("deaf-explorer", "PROPOSE_ROUTE", "river-trail"));
  assert.deepEqual(changed.state?.routeDecision?.confirmedBy, []);
  assert.equal(changed.state?.players["blind-pathfinder"].confirmedRoute, null);
  const blind = confirmRoute(changed.state!, action("blind-pathfinder", "CONFIRM_ROUTE", "river-trail"));
  const both = confirmRoute(blind.state!, action("deaf-explorer", "CONFIRM_ROUTE", "river-trail"));
  assert.equal(both.state?.phase, "NAVIGATE_OBSTACLE");
  assert.equal(bothPlayersConfirmed(both.state!), true);
});

test("route cancellation clears proposal and confirmations", () => {
  const proposed = proposeRoute(state(), action("blind-pathfinder", "PROPOSE_ROUTE", "wooden-bridge"));
  const confirmed = confirmRoute(proposed.state!, action("blind-pathfinder", "CONFIRM_ROUTE", "wooden-bridge"));
  const cancelled = cancelRoute(confirmed.state!, { type: "CANCEL_ROUTE", playerId: "deaf-id", role: "deaf-explorer", timestamp: 0 } satisfies Extract<GameAction, { type: "CANCEL_ROUTE" }>);
  assert.equal(cancelled.valid, true);
  assert.equal(cancelled.state?.phase, "JUNCTION");
  assert.equal(cancelled.state?.routeDecision, null);
  assert.equal(cancelled.state?.players["blind-pathfinder"].confirmedRoute, null);
});
