"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getVisibleStateForRole = exports.dispatchGameAction = exports.reduceGameState = exports.validateAction = exports.createInitialGameState = exports.SAFE_ROUTE_ID = void 0;
const data_1 = require("../data");
const route_decision_1 = require("../systems/route-decision");
const scouting_1 = require("../systems/scouting");
const timer_1 = require("../systems/timer");
exports.SAFE_ROUTE_ID = "wooden-bridge";
const ROLES = ["blind-pathfinder", "deaf-explorer"];
const ACTIVE_PHASES = new Set(["MISSION_BRIEFING", "RADIO_RIDDLE", "JUNCTION", "BOTH_PLAYERS_CONFIRM", "NAVIGATE_OBSTACLE", "DELIVER_MEDICINE"]);
const emptyScoutedPaths = () => Object.fromEntries(data_1.PATHS.map((path) => [path.id, false]));
const invalid = (reason) => ({ valid: false, reason });
const playerFor = (state, role) => state.players[role];
const createInitialGameState = (options = {}) => {
    const now = options.now ?? 0;
    const blindId = options.playerIds?.["blind-pathfinder"] ?? "local-blind-pathfinder";
    const deafId = options.playerIds?.["deaf-explorer"] ?? "local-deaf-explorer";
    const player = (role, playerId) => ({ playerId, role, connected: true, ready: false, lastActiveAt: now, currentPathFocus: null, confirmedRoute: null, discoveredClueIds: [] });
    return {
        missionId: "the-lost-path", phase: "ROLE_ASSIGNMENT", sessionMode: options.sessionMode ?? "local", activeLocalRole: "blind-pathfinder",
        players: { "blind-pathfinder": player("blind-pathfinder", blindId), "deaf-explorer": player("deaf-explorer", deafId) },
        timer: { missionStartedAt: null, totalDurationSeconds: data_1.THE_LOST_PATH.totalDurationSeconds, penaltySeconds: 0, pausedAt: null, accumulatedPauseMs: 0 },
        riddleSolved: false, scoutedPaths: emptyScoutedPaths(), clues: [...data_1.CLUES], sharedClueIds: [], routeDecision: null, messages: [], outcomeReason: null,
    };
};
exports.createInitialGameState = createInitialGameState;
const actorMatches = (state, action, allowDisconnected = false) => {
    const player = playerFor(state, action.role);
    return player.playerId === action.playerId && (allowDisconnected || player.connected);
};
const phaseIs = (state, ...phases) => phases.includes(state.phase);
const clueFor = (state, clueId) => state.clues.find((clue) => clue.id === clueId);
const clueVisibleToRole = (state, role, clueId) => {
    const clue = clueFor(state, clueId);
    if (!clue)
        return false;
    return (clue.targetRole === role && playerFor(state, role).discoveredClueIds.includes(clueId)) || state.sharedClueIds.includes(clueId);
};
/** Central, side-effect-free action validation. */
const validateAction = (state, action, _now = action.timestamp) => {
    if (!Number.isFinite(action.timestamp))
        return invalid("Action timestamp must be finite.");
    if (!playerFor(state, action.role) || playerFor(state, action.role).playerId !== action.playerId)
        return invalid("The player identity does not match the claimed role.");
    if (state.phase === "MISSION_SUCCESS" || state.phase === "MISSION_FAILURE") {
        if (action.type !== "RESTART_MISSION")
            return invalid("The mission has ended; restart is the only available action.");
    }
    if (action.type === "SET_PLAYER_CONNECTION")
        return { valid: true };
    if (!actorMatches(state, action))
        return invalid("The player is disconnected.");
    switch (action.type) {
        case "SET_PLAYER_READY":
            return state.phase === "ROLE_ASSIGNMENT" ? { valid: true } : invalid("Readiness can only be changed during role assignment.");
        case "START_MISSION":
            if (state.phase !== "ROLE_ASSIGNMENT")
                return invalid("The mission can only start during role assignment.");
            if (!ROLES.every((role) => playerFor(state, role).connected && playerFor(state, role).ready))
                return invalid("Both connected players must be ready before the mission starts.");
            return { valid: true };
        case "ADVANCE_TO_RIDDLE": return state.phase === "MISSION_BRIEFING" ? { valid: true } : invalid("The mission briefing must be active first.");
        case "ENTER_JUNCTION":
        case "SOLVE_RIDDLE": return state.phase === "RADIO_RIDDLE" ? { valid: true } : invalid("The radio riddle must be active first.");
        case "SCOUT_PATH": return state.phase === "JUNCTION" ? { valid: true } : invalid("Paths can only be scouted from the junction.");
        case "REVIEW_CLUE":
            return phaseIs(state, "JUNCTION", "BOTH_PLAYERS_CONFIRM") && clueVisibleToRole(state, action.role, action.clueId) ? { valid: true } : invalid("This clue is not visible to the requesting role.");
        case "SHARE_CLUE": {
            const clue = clueFor(state, action.clueId);
            return phaseIs(state, "JUNCTION", "BOTH_PLAYERS_CONFIRM") && clue?.targetRole === action.role && playerFor(state, action.role).discoveredClueIds.includes(action.clueId) ? { valid: true } : invalid("Only a discovered clue belonging to the requesting role can be shared.");
        }
        case "PROPOSE_ROUTE": return phaseIs(state, "JUNCTION", "BOTH_PLAYERS_CONFIRM") ? { valid: true } : invalid("A route can only be proposed at the junction.");
        case "CONFIRM_ROUTE": return state.phase === "BOTH_PLAYERS_CONFIRM" && state.routeDecision !== null ? { valid: true } : invalid("There is no route awaiting confirmation.");
        case "CANCEL_ROUTE": return state.phase === "BOTH_PLAYERS_CONFIRM" && state.routeDecision !== null ? { valid: true } : invalid("There is no route to cancel.");
        case "COMPLETE_OBSTACLE": return state.phase === "NAVIGATE_OBSTACLE" ? { valid: true } : invalid("The obstacle is not ready to be completed.");
        case "DELIVER_MEDICINE": return state.phase === "DELIVER_MEDICINE" ? { valid: true } : invalid("Medicine can only be delivered after the obstacle.");
        case "TICK_TIMER": return ACTIVE_PHASES.has(state.phase) ? { valid: true } : invalid("The mission timer is not active.");
        case "SEND_MESSAGE": return state.phase !== "MAIN_MENU" && action.text.trim().length > 0 ? { valid: true } : invalid("Messages require non-empty text during an active session.");
        case "RESTART_MISSION": return state.sessionMode === "local" || state.phase === "MISSION_SUCCESS" || state.phase === "MISSION_FAILURE" ? { valid: true } : invalid("A multiplayer mission can only be restarted after it ends.");
        default: return invalid("Unsupported action.");
    }
};
exports.validateAction = validateAction;
const touch = (state, action) => ({ ...state, players: { ...state.players, [action.role]: { ...state.players[action.role], lastActiveAt: action.timestamp } } });
const failure = (state, reason) => ({ ...state, phase: "MISSION_FAILURE", outcomeReason: reason });
const resetPlayers = (state) => ({
    "blind-pathfinder": { ...state.players["blind-pathfinder"], ready: false, currentPathFocus: null, confirmedRoute: null, discoveredClueIds: [] },
    "deaf-explorer": { ...state.players["deaf-explorer"], ready: false, currentPathFocus: null, confirmedRoute: null, discoveredClueIds: [] },
});
const restart = (state, timestamp) => ({
    ...state, phase: "MISSION_BRIEFING", players: resetPlayers(state), timer: (0, timer_1.startTimer)({ ...state.timer, penaltySeconds: 0, pausedAt: null, accumulatedPauseMs: 0 }, timestamp), riddleSolved: false, scoutedPaths: emptyScoutedPaths(), sharedClueIds: [], routeDecision: null, messages: [], outcomeReason: null,
});
/** Pure deterministic reducer. Invalid actions return no state and never mutate the input. */
const reduceGameState = (state, action) => {
    const validation = (0, exports.validateAction)(state, action);
    if (!validation.valid)
        return validation;
    if (action.type !== "RESTART_MISSION" && ACTIVE_PHASES.has(state.phase) && (0, timer_1.isTimerExpired)(state.timer, action.timestamp))
        return { valid: true, state: failure(state, "Time ran out before the action could be completed.") };
    switch (action.type) {
        case "SET_PLAYER_READY": return { valid: true, state: touch({ ...state, players: { ...state.players, [action.role]: { ...state.players[action.role], ready: action.ready } } }, action) };
        case "START_MISSION": return { valid: true, state: touch({ ...state, phase: "MISSION_BRIEFING", timer: (0, timer_1.startTimer)(state.timer, action.timestamp) }, action) };
        case "ADVANCE_TO_RIDDLE": return { valid: true, state: touch({ ...state, phase: "RADIO_RIDDLE" }, action) };
        case "ENTER_JUNCTION": return { valid: true, state: touch({ ...state, phase: "JUNCTION" }, action) };
        case "SOLVE_RIDDLE": return { valid: true, state: touch({ ...state, phase: "JUNCTION", riddleSolved: true }, action) };
        case "SCOUT_PATH": {
            const result = (0, scouting_1.scoutPath)(state, action);
            return result.state ? { ...result, state: touch(result.state, action) } : result;
        }
        case "PROPOSE_ROUTE": {
            const result = (0, route_decision_1.proposeRoute)(state, action);
            return result.state ? { ...result, state: touch(result.state, action) } : result;
        }
        case "CONFIRM_ROUTE": {
            const result = (0, route_decision_1.confirmRoute)(state, action);
            return result.state ? { ...result, state: touch(result.state, action) } : result;
        }
        case "CANCEL_ROUTE": {
            const result = (0, route_decision_1.cancelRoute)(state, action);
            return result.state ? { ...result, state: touch(result.state, action) } : result;
        }
        case "REVIEW_CLUE": return { valid: true, state: touch(state, action) };
        case "SHARE_CLUE": return { valid: true, state: touch({ ...state, sharedClueIds: state.sharedClueIds.includes(action.clueId) ? state.sharedClueIds : [...state.sharedClueIds, action.clueId] }, action) };
        case "COMPLETE_OBSTACLE": {
            if (!state.routeDecision || state.routeDecision.pathId !== exports.SAFE_ROUTE_ID)
                return { valid: true, state: failure(state, "The selected route was unsafe and the obstacle could not be crossed.") };
            return { valid: true, state: touch({ ...state, phase: "DELIVER_MEDICINE" }, action) };
        }
        case "DELIVER_MEDICINE": return { valid: true, state: touch({ ...state, phase: "MISSION_SUCCESS", outcomeReason: "Medicine reached the village in time." }, action) };
        case "TICK_TIMER": return { valid: true, state };
        case "SET_PLAYER_CONNECTION": {
            const current = playerFor(state, action.role);
            const players = { ...state.players, [action.role]: { ...current, connected: action.connected, lastActiveAt: action.timestamp } };
            let timer = state.timer;
            if (!action.connected)
                timer = (0, timer_1.pauseTimer)(timer, action.timestamp);
            else if (players["blind-pathfinder"].connected && players["deaf-explorer"].connected)
                timer = (0, timer_1.resumeTimer)(timer, action.timestamp);
            return { valid: true, state: { ...state, players, timer } };
        }
        case "SEND_MESSAGE": return { valid: true, state: touch({ ...state, messages: [...state.messages, { id: `${action.playerId}-${action.timestamp}-${state.messages.length}`, senderRole: action.role, senderPlayerId: action.playerId, text: action.text.trim(), createdAt: action.timestamp }] }, action) };
        case "RESTART_MISSION": return { valid: true, state: touch(restart(state, action.timestamp), action) };
        default: return invalid("Unsupported action.");
    }
};
exports.reduceGameState = reduceGameState;
const timerChanged = (before, after) => before.missionStartedAt !== after.missionStartedAt || before.penaltySeconds !== after.penaltySeconds || before.pausedAt !== after.pausedAt || before.accumulatedPauseMs !== after.accumulatedPauseMs;
const emit = (bus, type, timestamp, payload) => bus.emit({ type, timestamp, payload });
/** Applies the pure reducer and publishes typed domain events after a successful transition. */
const dispatchGameAction = (state, action, bus) => {
    const result = (0, exports.reduceGameState)(state, action);
    if (!result.valid || !result.state)
        return result;
    const next = result.state;
    if (state.phase === "ROLE_ASSIGNMENT" && next.phase === "MISSION_BRIEFING")
        emit(bus, "MISSION_STARTED", action.timestamp, { missionId: next.missionId, startedAt: action.timestamp });
    if (state.phase === "MISSION_BRIEFING" && next.phase === "RADIO_RIDDLE")
        emit(bus, "RIDDLE_PRESENTED", action.timestamp, { riddleId: "lost-path-radio-riddle" });
    if (action.type === "SOLVE_RIDDLE")
        emit(bus, "RIDDLE_SOLVED", action.timestamp, { riddleId: "lost-path-radio-riddle", solvedBy: action.role });
    if (action.type === "SCOUT_PATH" && next.scoutedPaths[action.pathId] && !state.scoutedPaths[action.pathId]) {
        const clueIds = next.clues.filter((clue) => clue.pathId === action.pathId).map((clue) => clue.id);
        const path = data_1.PATHS.find((candidate) => candidate.id === action.pathId);
        emit(bus, "PATH_SCOUTED", action.timestamp, { pathId: action.pathId, scoutedBy: action.role, clueIds, penaltySeconds: path.scoutingPenaltySeconds });
        for (const clue of next.clues.filter((item) => clueIds.includes(item.id)))
            emit(bus, "AUDIO_CLUE_TRIGGERED", action.timestamp, { clueId: clue.id, role: clue.targetRole, pathId: clue.pathId });
    }
    if (action.type === "REVIEW_CLUE") {
        const clue = clueFor(next, action.clueId);
        if (clue) {
            emit(bus, "CLUE_REVIEWED", action.timestamp, { clueId: clue.id, role: action.role });
            emit(bus, "AUDIO_CLUE_TRIGGERED", action.timestamp, { clueId: clue.id, role: action.role, pathId: clue.pathId });
        }
    }
    if (action.type === "SHARE_CLUE") { /* Sharing is intentionally represented in state; no legacy event type exists for it. */ }
    if (action.type === "PROPOSE_ROUTE")
        emit(bus, "ROUTE_PROPOSED", action.timestamp, { pathId: action.pathId, proposedBy: action.role });
    if (action.type === "CONFIRM_ROUTE" && next.phase === "NAVIGATE_OBSTACLE")
        emit(bus, "ROUTE_CONFIRMED", action.timestamp, { pathId: action.pathId, confirmedBy: next.routeDecision?.confirmedBy ?? [] });
    if (timerChanged(state.timer, next.timer) || action.type === "TICK_TIMER")
        emit(bus, "TIMER_UPDATED", action.timestamp, { timeRemainingSeconds: (0, timer_1.getTimeRemainingSeconds)(next.timer, action.timestamp), penaltySeconds: next.timer.penaltySeconds });
    if (state.phase !== "MISSION_FAILURE" && next.phase === "MISSION_FAILURE")
        emit(bus, "MISSION_FAILED", action.timestamp, { reason: next.outcomeReason ?? "Mission failed." });
    if (state.phase !== "MISSION_SUCCESS" && next.phase === "MISSION_SUCCESS")
        emit(bus, "MISSION_COMPLETED", action.timestamp, { completedAt: action.timestamp });
    if (action.type === "RESTART_MISSION")
        emit(bus, "MISSION_RESTARTED", action.timestamp, { restartedAt: action.timestamp });
    return result;
};
exports.dispatchGameAction = dispatchGameAction;
/** Returns only clues discovered by the role or explicitly shared with it. */
const getVisibleStateForRole = (state, role) => {
    const ownIds = new Set(playerFor(state, role).discoveredClueIds);
    const visibleIds = new Set(state.clues.filter((clue) => (clue.targetRole === role && ownIds.has(clue.id)) || state.sharedClueIds.includes(clue.id)).map((clue) => clue.id));
    const sharedIds = state.sharedClueIds.filter((id) => visibleIds.has(id));
    const visibleClues = state.clues.filter((clue) => visibleIds.has(clue.id));
    const projectedPlayers = {
        ...state.players,
        [role]: { ...state.players[role], discoveredClueIds: [...visibleIds] },
        [ROLES.find((candidate) => candidate !== role)]: { ...state.players[ROLES.find((candidate) => candidate !== role)], discoveredClueIds: sharedIds },
    };
    return { ...state, players: projectedPlayers, clues: visibleClues, sharedClueIds: sharedIds, messages: [...state.messages], routeDecision: state.routeDecision ? { ...state.routeDecision, confirmedBy: [...state.routeDecision.confirmedBy] } : null };
};
exports.getVisibleStateForRole = getVisibleStateForRole;
