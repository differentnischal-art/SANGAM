import assert from "node:assert/strict";
import test from "node:test";
import { GameEventBus } from "../events";
import { CLUES } from "../data";
import type { GameAction, GameState } from "@/types";
import { createInitialGameState, dispatchGameAction, getVisibleStateForRole, reduceGameState, SAFE_ROUTE_ID, validateAction } from "./index";

const action = (state: GameState, role: "blind-pathfinder" | "deaf-explorer", type: GameAction["type"], extra: Record<string, unknown> = {}, timestamp = 0): GameAction => ({ type, playerId: state.players[role].playerId, role, timestamp, ...extra } as GameAction);
const apply = (state: GameState, next: GameAction): GameState => { const result = reduceGameState(state, next); assert.equal(result.valid, true, result.reason); assert.ok(result.state); return result.state; };

const toJunction = (): GameState => {
  let state = createInitialGameState({ now: 0 });
  state = apply(state, action(state, "blind-pathfinder", "SET_PLAYER_READY", { ready: true }, 1));
  state = apply(state, action(state, "deaf-explorer", "SET_PLAYER_READY", { ready: true }, 2));
  state = apply(state, action(state, "blind-pathfinder", "START_MISSION", {}, 3));
  state = apply(state, action(state, "blind-pathfinder", "ADVANCE_TO_RIDDLE", {}, 4));
  state = apply(state, action(state, "blind-pathfinder", "ENTER_JUNCTION", {}, 5));
  return state;
};

test("valid reducer transitions cover role assignment through junction", () => {
  let state = toJunction();
  assert.equal(state.phase, "JUNCTION");
  state = apply(state, action(state, "deaf-explorer", "SCOUT_PATH", { pathId: "wooden-bridge" }, 6));
  assert.equal(state.timer.penaltySeconds, 20);
  state = apply(state, action(state, "blind-pathfinder", "SHARE_CLUE", { clueId: "bridge-audio-creak" }, 7));
  assert.deepEqual(state.sharedClueIds, ["bridge-audio-creak"]);
});

test("invalid actions return no state and do not mutate the source", () => {
  const state = toJunction();
  const before = structuredClone(state);
  const invalid = reduceGameState(state, { type: "DELIVER_MEDICINE", playerId: "blind-pathfinder", role: "blind-pathfinder", timestamp: 10 });
  assert.equal(invalid.valid, false);
  assert.equal(invalid.state, undefined);
  assert.deepEqual(state, before);
  assert.equal(validateAction(state, { type: "SCOUT_PATH", playerId: "deaf-id", role: "blind-pathfinder", timestamp: 10, pathId: "river-trail" }).valid, false);
});

test("solve riddle enters the junction and emits the expected event sequence", () => {
  let state = createInitialGameState({ now: 0 });
  const events: string[] = [];
  const bus = new GameEventBus();
  for (const type of ["MISSION_STARTED", "RIDDLE_PRESENTED", "RIDDLE_SOLVED"] as const) bus.subscribe(type, () => events.push(type));
  state = applyDispatch(state, action(state, "blind-pathfinder", "SET_PLAYER_READY", { ready: true }, 1), bus);
  state = applyDispatch(state, action(state, "deaf-explorer", "SET_PLAYER_READY", { ready: true }, 2), bus);
  state = applyDispatch(state, action(state, "blind-pathfinder", "START_MISSION", {}, 3), bus);
  state = applyDispatch(state, action(state, "blind-pathfinder", "ADVANCE_TO_RIDDLE", {}, 4), bus);
  state = applyDispatch(state, action(state, "deaf-explorer", "SOLVE_RIDDLE", {}, 5), bus);
  assert.equal(state.phase, "JUNCTION");
  assert.equal(state.riddleSolved, true);
  assert.deepEqual(events, ["MISSION_STARTED", "RIDDLE_PRESENTED", "RIDDLE_SOLVED"]);
});

const applyDispatch = (state: GameState, next: GameAction, bus: GameEventBus): GameState => { const result = dispatchGameAction(state, next, bus); assert.equal(result.valid, true, result.reason); assert.ok(result.state); return result.state; };

test("role projection hides exclusive clues until intentional sharing", () => {
  const scouted = reduceGameState(toJunction(), { type: "SCOUT_PATH", playerId: "local-blind-pathfinder", role: "blind-pathfinder", timestamp: 6, pathId: SAFE_ROUTE_ID }).state!;
  const blind = getVisibleStateForRole(scouted, "blind-pathfinder");
  const deaf = getVisibleStateForRole(scouted, "deaf-explorer");
  assert.deepEqual(blind.clues.map((clue) => clue.id), ["bridge-audio-creak"]);
  assert.deepEqual(deaf.clues.map((clue) => clue.id), ["bridge-map-supports"]);
  const shared = reduceGameState(scouted, { type: "SHARE_CLUE", playerId: "local-blind-pathfinder", role: "blind-pathfinder", timestamp: 7, clueId: "bridge-audio-creak" }).state!;
  const sharedDeaf = getVisibleStateForRole(shared, "deaf-explorer");
  assert.ok(sharedDeaf.clues.some((clue) => clue.id === "bridge-audio-creak"));
  assert.ok(!sharedDeaf.clues.some((clue) => clue.targetRole === "blind-pathfinder" && clue.id !== "bridge-audio-creak"));
  assert.equal(reduceGameState(scouted, { type: "SHARE_CLUE", playerId: "local-deaf-explorer", role: "deaf-explorer", timestamp: 7, clueId: "bridge-audio-creak" }).valid, false);
  assert.equal(CLUES.filter((clue) => clue.targetRole === "blind-pathfinder").length, 3);
});

test("both players must confirm the same route before obstacle navigation", () => {
  let state = toJunction();
  state = apply(state, action(state, "blind-pathfinder", "PROPOSE_ROUTE", { pathId: SAFE_ROUTE_ID }, 6));
  state = apply(state, action(state, "blind-pathfinder", "CONFIRM_ROUTE", { pathId: SAFE_ROUTE_ID }, 7));
  assert.equal(state.phase, "BOTH_PLAYERS_CONFIRM");
  const solo = reduceGameState(state, action(state, "blind-pathfinder", "CONFIRM_ROUTE", { pathId: SAFE_ROUTE_ID }, 8));
  assert.equal(solo.state?.phase, "BOTH_PLAYERS_CONFIRM");
  assert.equal(reduceGameState(state, action(state, "deaf-explorer", "CONFIRM_ROUTE", { pathId: "river-trail" }, 8)).valid, false);
  state = apply(state, action(state, "deaf-explorer", "CONFIRM_ROUTE", { pathId: SAFE_ROUTE_ID }, 9));
  assert.equal(state.phase, "NAVIGATE_OBSTACLE");
  assert.deepEqual(state.routeDecision?.confirmedBy.sort(), ["blind-pathfinder", "deaf-explorer"].sort());
});

test("proposal changes reset both confirmations and cancellation returns to junction", () => {
  let state = toJunction();
  state = apply(state, action(state, "blind-pathfinder", "PROPOSE_ROUTE", { pathId: SAFE_ROUTE_ID }, 6));
  state = apply(state, action(state, "blind-pathfinder", "CONFIRM_ROUTE", { pathId: SAFE_ROUTE_ID }, 7));
  state = apply(state, action(state, "deaf-explorer", "PROPOSE_ROUTE", { pathId: "river-trail" }, 8));
  assert.deepEqual(state.routeDecision?.confirmedBy, []);
  assert.equal(state.players["blind-pathfinder"].confirmedRoute, null);
  state = apply(state, action(state, "blind-pathfinder", "CANCEL_ROUTE", {}, 9));
  assert.equal(state.phase, "JUNCTION");
  assert.equal(state.routeDecision, null);
});

test("obstacle and medicine are explicit, and unsafe route fails", () => {
  let state = toJunction();
  state = apply(state, action(state, "blind-pathfinder", "PROPOSE_ROUTE", { pathId: "river-trail" }, 6));
  state = apply(state, action(state, "blind-pathfinder", "CONFIRM_ROUTE", { pathId: "river-trail" }, 7));
  state = apply(state, action(state, "deaf-explorer", "CONFIRM_ROUTE", { pathId: "river-trail" }, 8));
  assert.equal(state.phase, "NAVIGATE_OBSTACLE");
  state = apply(state, action(state, "blind-pathfinder", "COMPLETE_OBSTACLE", {}, 9));
  assert.equal(state.phase, "MISSION_FAILURE");
  const restarted = reduceGameState(state, { type: "RESTART_MISSION", playerId: "local-blind-pathfinder", role: "blind-pathfinder", timestamp: 20 });
  assert.equal(restarted.state?.phase, "MISSION_BRIEFING");
  assert.equal(restarted.state?.timer.missionStartedAt, 20);
  assert.equal(restarted.state?.sharedClueIds.length, 0);
});

test("timeout fails deterministically and disconnect/reconnect pauses the entire timer", () => {
  let state = toJunction();
  state = { ...state, timer: { ...state.timer, totalDurationSeconds: 10 } };
  const timedOut = reduceGameState(state, action(state, "blind-pathfinder", "TICK_TIMER", {}, 13_000));
  assert.equal(timedOut.state?.phase, "MISSION_FAILURE");

  state = toJunction();
  const disconnected = apply(state, { type: "SET_PLAYER_CONNECTION", playerId: "local-blind-pathfinder", role: "blind-pathfinder", connected: false, timestamp: 10 });
  assert.equal(disconnected.timer.pausedAt, 10);
  assert.equal(reduceGameState(disconnected, action(disconnected, "blind-pathfinder", "PROPOSE_ROUTE", { pathId: SAFE_ROUTE_ID }, 11)).valid, false);
  const reconnected = apply(disconnected, { type: "SET_PLAYER_CONNECTION", playerId: "local-blind-pathfinder", role: "blind-pathfinder", connected: true, timestamp: 110 });
  assert.equal(reconnected.timer.pausedAt, null);
  assert.equal(reconnected.timer.accumulatedPauseMs, 100);
});
