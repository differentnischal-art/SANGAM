"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = __importDefault(require("node:test"));
const events_1 = require("../events");
const data_1 = require("../data");
const index_1 = require("./index");
const action = (state, role, type, extra = {}, timestamp = 0) => ({ type, playerId: state.players[role].playerId, role, timestamp, ...extra });
const apply = (state, next) => { const result = (0, index_1.reduceGameState)(state, next); strict_1.default.equal(result.valid, true, result.reason); strict_1.default.ok(result.state); return result.state; };
const toJunction = () => {
    let state = (0, index_1.createInitialGameState)({ now: 0 });
    state = apply(state, action(state, "blind-pathfinder", "SET_PLAYER_READY", { ready: true }, 1));
    state = apply(state, action(state, "deaf-explorer", "SET_PLAYER_READY", { ready: true }, 2));
    state = apply(state, action(state, "blind-pathfinder", "START_MISSION", {}, 3));
    state = apply(state, action(state, "blind-pathfinder", "ADVANCE_TO_RIDDLE", {}, 4));
    state = apply(state, action(state, "blind-pathfinder", "ENTER_JUNCTION", {}, 5));
    return state;
};
(0, node_test_1.default)("valid reducer transitions cover role assignment through junction", () => {
    let state = toJunction();
    strict_1.default.equal(state.phase, "JUNCTION");
    state = apply(state, action(state, "deaf-explorer", "SCOUT_PATH", { pathId: "wooden-bridge" }, 6));
    strict_1.default.equal(state.timer.penaltySeconds, 20);
    state = apply(state, action(state, "blind-pathfinder", "SHARE_CLUE", { clueId: "bridge-audio-creak" }, 7));
    strict_1.default.deepEqual(state.sharedClueIds, ["bridge-audio-creak"]);
});
(0, node_test_1.default)("invalid actions return no state and do not mutate the source", () => {
    const state = toJunction();
    const before = structuredClone(state);
    const invalid = (0, index_1.reduceGameState)(state, { type: "DELIVER_MEDICINE", playerId: "blind-pathfinder", role: "blind-pathfinder", timestamp: 10 });
    strict_1.default.equal(invalid.valid, false);
    strict_1.default.equal(invalid.state, undefined);
    strict_1.default.deepEqual(state, before);
    strict_1.default.equal((0, index_1.validateAction)(state, { type: "SCOUT_PATH", playerId: "deaf-id", role: "blind-pathfinder", timestamp: 10, pathId: "river-trail" }).valid, false);
});
(0, node_test_1.default)("solve riddle enters the junction and emits the expected event sequence", () => {
    let state = (0, index_1.createInitialGameState)({ now: 0 });
    const events = [];
    const bus = new events_1.GameEventBus();
    for (const type of ["MISSION_STARTED", "RIDDLE_PRESENTED", "RIDDLE_SOLVED"])
        bus.subscribe(type, () => events.push(type));
    state = applyDispatch(state, action(state, "blind-pathfinder", "SET_PLAYER_READY", { ready: true }, 1), bus);
    state = applyDispatch(state, action(state, "deaf-explorer", "SET_PLAYER_READY", { ready: true }, 2), bus);
    state = applyDispatch(state, action(state, "blind-pathfinder", "START_MISSION", {}, 3), bus);
    state = applyDispatch(state, action(state, "blind-pathfinder", "ADVANCE_TO_RIDDLE", {}, 4), bus);
    state = applyDispatch(state, action(state, "deaf-explorer", "SOLVE_RIDDLE", {}, 5), bus);
    strict_1.default.equal(state.phase, "JUNCTION");
    strict_1.default.equal(state.riddleSolved, true);
    strict_1.default.deepEqual(events, ["MISSION_STARTED", "RIDDLE_PRESENTED", "RIDDLE_SOLVED"]);
});
const applyDispatch = (state, next, bus) => { const result = (0, index_1.dispatchGameAction)(state, next, bus); strict_1.default.equal(result.valid, true, result.reason); strict_1.default.ok(result.state); return result.state; };
(0, node_test_1.default)("role projection hides exclusive clues until intentional sharing", () => {
    const scouted = (0, index_1.reduceGameState)(toJunction(), { type: "SCOUT_PATH", playerId: "local-blind-pathfinder", role: "blind-pathfinder", timestamp: 6, pathId: index_1.SAFE_ROUTE_ID }).state;
    const blind = (0, index_1.getVisibleStateForRole)(scouted, "blind-pathfinder");
    const deaf = (0, index_1.getVisibleStateForRole)(scouted, "deaf-explorer");
    strict_1.default.deepEqual(blind.clues.map((clue) => clue.id), ["bridge-audio-creak"]);
    strict_1.default.deepEqual(deaf.clues.map((clue) => clue.id), ["bridge-map-supports"]);
    const shared = (0, index_1.reduceGameState)(scouted, { type: "SHARE_CLUE", playerId: "local-blind-pathfinder", role: "blind-pathfinder", timestamp: 7, clueId: "bridge-audio-creak" }).state;
    const sharedDeaf = (0, index_1.getVisibleStateForRole)(shared, "deaf-explorer");
    strict_1.default.ok(sharedDeaf.clues.some((clue) => clue.id === "bridge-audio-creak"));
    strict_1.default.ok(!sharedDeaf.clues.some((clue) => clue.targetRole === "blind-pathfinder" && clue.id !== "bridge-audio-creak"));
    strict_1.default.equal((0, index_1.reduceGameState)(scouted, { type: "SHARE_CLUE", playerId: "local-deaf-explorer", role: "deaf-explorer", timestamp: 7, clueId: "bridge-audio-creak" }).valid, false);
    strict_1.default.equal(data_1.CLUES.filter((clue) => clue.targetRole === "blind-pathfinder").length, 3);
});
(0, node_test_1.default)("both players must confirm the same route before obstacle navigation", () => {
    let state = toJunction();
    state = apply(state, action(state, "blind-pathfinder", "PROPOSE_ROUTE", { pathId: index_1.SAFE_ROUTE_ID }, 6));
    state = apply(state, action(state, "blind-pathfinder", "CONFIRM_ROUTE", { pathId: index_1.SAFE_ROUTE_ID }, 7));
    strict_1.default.equal(state.phase, "BOTH_PLAYERS_CONFIRM");
    const solo = (0, index_1.reduceGameState)(state, action(state, "blind-pathfinder", "CONFIRM_ROUTE", { pathId: index_1.SAFE_ROUTE_ID }, 8));
    strict_1.default.equal(solo.state?.phase, "BOTH_PLAYERS_CONFIRM");
    strict_1.default.equal((0, index_1.reduceGameState)(state, action(state, "deaf-explorer", "CONFIRM_ROUTE", { pathId: "river-trail" }, 8)).valid, false);
    state = apply(state, action(state, "deaf-explorer", "CONFIRM_ROUTE", { pathId: index_1.SAFE_ROUTE_ID }, 9));
    strict_1.default.equal(state.phase, "NAVIGATE_OBSTACLE");
    strict_1.default.deepEqual(state.routeDecision?.confirmedBy.sort(), ["blind-pathfinder", "deaf-explorer"].sort());
});
(0, node_test_1.default)("proposal changes reset both confirmations and cancellation returns to junction", () => {
    let state = toJunction();
    state = apply(state, action(state, "blind-pathfinder", "PROPOSE_ROUTE", { pathId: index_1.SAFE_ROUTE_ID }, 6));
    state = apply(state, action(state, "blind-pathfinder", "CONFIRM_ROUTE", { pathId: index_1.SAFE_ROUTE_ID }, 7));
    state = apply(state, action(state, "deaf-explorer", "PROPOSE_ROUTE", { pathId: "river-trail" }, 8));
    strict_1.default.deepEqual(state.routeDecision?.confirmedBy, []);
    strict_1.default.equal(state.players["blind-pathfinder"].confirmedRoute, null);
    state = apply(state, action(state, "blind-pathfinder", "CANCEL_ROUTE", {}, 9));
    strict_1.default.equal(state.phase, "JUNCTION");
    strict_1.default.equal(state.routeDecision, null);
});
(0, node_test_1.default)("obstacle and medicine are explicit, and unsafe route fails", () => {
    let state = toJunction();
    state = apply(state, action(state, "blind-pathfinder", "PROPOSE_ROUTE", { pathId: "river-trail" }, 6));
    state = apply(state, action(state, "blind-pathfinder", "CONFIRM_ROUTE", { pathId: "river-trail" }, 7));
    state = apply(state, action(state, "deaf-explorer", "CONFIRM_ROUTE", { pathId: "river-trail" }, 8));
    strict_1.default.equal(state.phase, "NAVIGATE_OBSTACLE");
    state = apply(state, action(state, "blind-pathfinder", "COMPLETE_OBSTACLE", {}, 9));
    strict_1.default.equal(state.phase, "MISSION_FAILURE");
    const restarted = (0, index_1.reduceGameState)(state, { type: "RESTART_MISSION", playerId: "local-blind-pathfinder", role: "blind-pathfinder", timestamp: 20 });
    strict_1.default.equal(restarted.state?.phase, "MISSION_BRIEFING");
    strict_1.default.equal(restarted.state?.timer.missionStartedAt, 20);
    strict_1.default.equal(restarted.state?.sharedClueIds.length, 0);
});
(0, node_test_1.default)("timeout fails deterministically and disconnect/reconnect pauses the entire timer", () => {
    let state = toJunction();
    state = { ...state, timer: { ...state.timer, totalDurationSeconds: 10 } };
    const timedOut = (0, index_1.reduceGameState)(state, action(state, "blind-pathfinder", "TICK_TIMER", {}, 13_000));
    strict_1.default.equal(timedOut.state?.phase, "MISSION_FAILURE");
    state = toJunction();
    const disconnected = apply(state, { type: "SET_PLAYER_CONNECTION", playerId: "local-blind-pathfinder", role: "blind-pathfinder", connected: false, timestamp: 10 });
    strict_1.default.equal(disconnected.timer.pausedAt, 10);
    strict_1.default.equal((0, index_1.reduceGameState)(disconnected, action(disconnected, "blind-pathfinder", "PROPOSE_ROUTE", { pathId: index_1.SAFE_ROUTE_ID }, 11)).valid, false);
    const reconnected = apply(disconnected, { type: "SET_PLAYER_CONNECTION", playerId: "local-blind-pathfinder", role: "blind-pathfinder", connected: true, timestamp: 110 });
    strict_1.default.equal(reconnected.timer.pausedAt, null);
    strict_1.default.equal(reconnected.timer.accumulatedPauseMs, 100);
});
