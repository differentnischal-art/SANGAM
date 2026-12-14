"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bothPlayersConfirmed = exports.cancelRoute = exports.confirmRoute = exports.proposeRoute = void 0;
const data_1 = require("../data");
const ROLES = ["blind-pathfinder", "deaf-explorer"];
const invalid = (reason) => ({ valid: false, reason });
const validPlayer = (state, action) => { const player = state.players[action.role]; return player.playerId === action.playerId && player.connected; };
const clearConfirmations = (state) => ({ ...state, players: { ...state.players, "blind-pathfinder": { ...state.players["blind-pathfinder"], confirmedRoute: null }, "deaf-explorer": { ...state.players["deaf-explorer"], confirmedRoute: null } } });
const proposeRoute = (state, action) => {
    if (state.phase !== "JUNCTION" && state.phase !== "BOTH_PLAYERS_CONFIRM")
        return invalid("A route can only be proposed at the junction.");
    if (!validPlayer(state, action))
        return invalid("The player identity, role, or connection is invalid.");
    if (!data_1.PATHS.some((path) => path.id === action.pathId))
        return invalid("The requested path does not exist.");
    const reset = clearConfirmations(state);
    const routeDecision = { proposedBy: action.role, pathId: action.pathId, confirmedBy: [] };
    return { valid: true, state: { ...reset, phase: "BOTH_PLAYERS_CONFIRM", routeDecision } };
};
exports.proposeRoute = proposeRoute;
const confirmRoute = (state, action) => {
    if (state.phase !== "BOTH_PLAYERS_CONFIRM" || state.routeDecision === null)
        return invalid("There is no route awaiting confirmation.");
    if (!validPlayer(state, action))
        return invalid("The player identity, role, or connection is invalid.");
    if (!state.players["blind-pathfinder"].connected || !state.players["deaf-explorer"].connected)
        return invalid("Both players must be connected to confirm a route.");
    if (action.pathId !== state.routeDecision.pathId)
        return invalid("The confirmation does not match the proposed route.");
    const confirmedBy = state.routeDecision.confirmedBy.includes(action.role) ? state.routeDecision.confirmedBy : [...state.routeDecision.confirmedBy, action.role];
    const players = { ...state.players, [action.role]: { ...state.players[action.role], confirmedRoute: action.pathId } };
    const complete = ROLES.every((role) => confirmedBy.includes(role));
    return { valid: true, state: { ...state, players, routeDecision: { ...state.routeDecision, confirmedBy }, phase: complete ? "NAVIGATE_OBSTACLE" : "BOTH_PLAYERS_CONFIRM" } };
};
exports.confirmRoute = confirmRoute;
const cancelRoute = (state, action) => {
    if (state.phase !== "BOTH_PLAYERS_CONFIRM" || state.routeDecision === null)
        return invalid("There is no route to cancel.");
    if (!validPlayer(state, action))
        return invalid("The player identity, role, or connection is invalid.");
    return { valid: true, state: { ...clearConfirmations(state), phase: "JUNCTION", routeDecision: null } };
};
exports.cancelRoute = cancelRoute;
const bothPlayersConfirmed = (state) => state.routeDecision !== null && ROLES.every((role) => state.routeDecision.confirmedBy.includes(role));
exports.bothPlayersConfirmed = bothPlayersConfirmed;
