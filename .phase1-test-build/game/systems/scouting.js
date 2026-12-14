"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.scoutPath = void 0;
const data_1 = require("../data");
const timer_1 = require("./timer");
const invalid = (reason) => ({ valid: false, reason });
const playerMatchesAction = (state, action) => { const player = state.players[action.role]; return player.playerId === action.playerId && player.connected; };
/** Scouts one path and unlocks each role's own clue without exposing it to the other role. */
const scoutPath = (state, action) => {
    if (state.phase !== "JUNCTION")
        return invalid("Paths can only be scouted from the junction.");
    if (!playerMatchesAction(state, action))
        return invalid("The player identity, role, or connection is invalid.");
    if (state.scoutedPaths[action.pathId])
        return invalid("This path has already been scouted.");
    const path = data_1.PATHS.find((candidate) => candidate.id === action.pathId);
    if (!path)
        return invalid("The requested path does not exist.");
    const clueIds = state.clues.filter((clue) => clue.pathId === path.id).map((clue) => clue.id);
    const players = {
        ...state.players,
        "blind-pathfinder": { ...state.players["blind-pathfinder"], discoveredClueIds: unlockRoleClues(state, "blind-pathfinder", clueIds) },
        "deaf-explorer": { ...state.players["deaf-explorer"], discoveredClueIds: unlockRoleClues(state, "deaf-explorer", clueIds) },
    };
    const nextState = { ...state, players, timer: (0, timer_1.addPenalty)(state.timer, path.scoutingPenaltySeconds), scoutedPaths: { ...state.scoutedPaths, [path.id]: true } };
    return { valid: true, state: nextState, clueIds, penaltySeconds: path.scoutingPenaltySeconds };
};
exports.scoutPath = scoutPath;
const unlockRoleClues = (state, role, clueIds) => {
    const eligible = new Set(state.clues.filter((clue) => clue.targetRole === role).map((clue) => clue.id));
    return [...new Set([...state.players[role].discoveredClueIds, ...clueIds.filter((id) => eligible.has(id))])];
};
