"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = __importDefault(require("node:test"));
const route_decision_1 = require("./route-decision");
const scouting_1 = require("./scouting");
const timer_1 = require("./timer");
const data_1 = require("../data");
const timer = (overrides = {}) => ({ missionStartedAt: 1_000, totalDurationSeconds: 300, penaltySeconds: 0, pausedAt: null, accumulatedPauseMs: 0, ...overrides });
const state = (overrides = {}) => ({
    missionId: "the-lost-path", phase: "JUNCTION", sessionMode: "local", activeLocalRole: "blind-pathfinder",
    players: {
        "blind-pathfinder": { playerId: "blind-id", role: "blind-pathfinder", connected: true, ready: true, lastActiveAt: 0, currentPathFocus: null, confirmedRoute: null, discoveredClueIds: [] },
        "deaf-explorer": { playerId: "deaf-id", role: "deaf-explorer", connected: true, ready: true, lastActiveAt: 0, currentPathFocus: null, confirmedRoute: null, discoveredClueIds: [] },
    },
    timer: timer(), riddleSolved: false, scoutedPaths: { "river-trail": false, "wooden-bridge": false, "mountain-trail": false }, clues: [...data_1.CLUES], sharedClueIds: [], routeDecision: null, messages: [], outcomeReason: null, ...overrides,
});
const action = (role, type, pathId) => ({ type, playerId: role === "blind-pathfinder" ? "blind-id" : "deaf-id", role, timestamp: 0, pathId });
(0, node_test_1.default)("timer is timestamp-based, applies penalties, and never goes negative", () => {
    const base = timer();
    strict_1.default.equal((0, timer_1.getElapsedSeconds)(base, 2_999), 1);
    strict_1.default.equal((0, timer_1.getElapsedSeconds)(base, 3_000), 2);
    strict_1.default.equal((0, timer_1.getTimeRemainingSeconds)((0, timer_1.addPenalty)(base, 15), 6_000), 280);
    strict_1.default.equal((0, timer_1.getTimeRemainingSeconds)(timer({ totalDurationSeconds: 1 }), 5_000), 0);
    strict_1.default.equal((0, timer_1.isTimerExpired)(timer({ totalDurationSeconds: 1 }), 5_000), true);
});
(0, node_test_1.default)("pause and resume exclude disconnected time exactly", () => {
    const paused = (0, timer_1.pauseTimer)(timer(), 3_000);
    strict_1.default.equal((0, timer_1.getElapsedSeconds)(paused, 10_000), 2);
    const resumed = (0, timer_1.resumeTimer)(paused, 8_000);
    strict_1.default.equal(resumed.accumulatedPauseMs, 5_000);
    strict_1.default.equal((0, timer_1.getElapsedSeconds)(resumed, 10_000), 4);
    strict_1.default.deepEqual((0, timer_1.pauseTimer)(paused, 4_000), paused);
    strict_1.default.deepEqual((0, timer_1.resumeTimer)(resumed, 10_000), resumed);
});
(0, node_test_1.default)("scouting applies configured penalty and unlocks only each role's own clue", () => {
    const result = (0, scouting_1.scoutPath)(state(), action("blind-pathfinder", "SCOUT_PATH", "wooden-bridge"));
    strict_1.default.equal(result.valid, true);
    strict_1.default.equal(result.penaltySeconds, 20);
    strict_1.default.equal(result.state?.scoutedPaths["wooden-bridge"], true);
    strict_1.default.deepEqual(result.state?.players["blind-pathfinder"].discoveredClueIds, ["bridge-audio-creak"]);
    strict_1.default.deepEqual(result.state?.players["deaf-explorer"].discoveredClueIds, ["bridge-map-supports"]);
});
(0, node_test_1.default)("scouting rejects wrong identity, wrong phase, disconnected players, and duplicates", () => {
    const wrongIdentity = (0, scouting_1.scoutPath)(state(), { ...action("blind-pathfinder", "SCOUT_PATH", "river-trail"), playerId: "deaf-id" });
    strict_1.default.equal(wrongIdentity.valid, false);
    strict_1.default.equal((0, scouting_1.scoutPath)(state({ phase: "RADIO_RIDDLE" }), action("blind-pathfinder", "SCOUT_PATH", "river-trail")).valid, false);
    strict_1.default.equal((0, scouting_1.scoutPath)(state({ players: { ...state().players, "blind-pathfinder": { ...state().players["blind-pathfinder"], connected: false } } }), action("blind-pathfinder", "SCOUT_PATH", "river-trail")).valid, false);
    const first = (0, scouting_1.scoutPath)(state(), action("blind-pathfinder", "SCOUT_PATH", "river-trail"));
    strict_1.default.equal((0, scouting_1.scoutPath)(first.state, action("deaf-explorer", "SCOUT_PATH", "river-trail")).valid, false);
});
(0, node_test_1.default)("route proposals reset confirmations and both identities must confirm the same path", () => {
    const proposed = (0, route_decision_1.proposeRoute)(state(), action("blind-pathfinder", "PROPOSE_ROUTE", "wooden-bridge"));
    strict_1.default.equal(proposed.valid, true);
    const one = (0, route_decision_1.confirmRoute)(proposed.state, action("blind-pathfinder", "CONFIRM_ROUTE", "wooden-bridge"));
    strict_1.default.equal(one.state?.phase, "BOTH_PLAYERS_CONFIRM");
    strict_1.default.equal((0, route_decision_1.bothPlayersConfirmed)(one.state), false);
    strict_1.default.equal((0, route_decision_1.confirmRoute)(one.state, action("deaf-explorer", "CONFIRM_ROUTE", "river-trail")).valid, false);
    const changed = (0, route_decision_1.proposeRoute)(one.state, action("deaf-explorer", "PROPOSE_ROUTE", "river-trail"));
    strict_1.default.deepEqual(changed.state?.routeDecision?.confirmedBy, []);
    strict_1.default.equal(changed.state?.players["blind-pathfinder"].confirmedRoute, null);
    const blind = (0, route_decision_1.confirmRoute)(changed.state, action("blind-pathfinder", "CONFIRM_ROUTE", "river-trail"));
    const both = (0, route_decision_1.confirmRoute)(blind.state, action("deaf-explorer", "CONFIRM_ROUTE", "river-trail"));
    strict_1.default.equal(both.state?.phase, "NAVIGATE_OBSTACLE");
    strict_1.default.equal((0, route_decision_1.bothPlayersConfirmed)(both.state), true);
});
(0, node_test_1.default)("route cancellation clears proposal and confirmations", () => {
    const proposed = (0, route_decision_1.proposeRoute)(state(), action("blind-pathfinder", "PROPOSE_ROUTE", "wooden-bridge"));
    const confirmed = (0, route_decision_1.confirmRoute)(proposed.state, action("blind-pathfinder", "CONFIRM_ROUTE", "wooden-bridge"));
    const cancelled = (0, route_decision_1.cancelRoute)(confirmed.state, { type: "CANCEL_ROUTE", playerId: "deaf-id", role: "deaf-explorer", timestamp: 0 });
    strict_1.default.equal(cancelled.valid, true);
    strict_1.default.equal(cancelled.state?.phase, "JUNCTION");
    strict_1.default.equal(cancelled.state?.routeDecision, null);
    strict_1.default.equal(cancelled.state?.players["blind-pathfinder"].confirmedRoute, null);
});
