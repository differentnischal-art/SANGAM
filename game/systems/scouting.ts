import { PATHS } from "../data";
import type { ActionResult, EnvironmentalClue, GameAction, GameState, PlayerRole } from "@/types";
import { addPenalty } from "./timer";

type ScoutAction = Extract<GameAction, { type: "SCOUT_PATH" }>;
export interface ScoutingResult extends ActionResult { clueIds?: string[]; penaltySeconds?: number; }
const invalid = (reason: string): ScoutingResult => ({ valid: false, reason });
const playerMatchesAction = (state: GameState, action: ScoutAction): boolean => { const player = state.players[action.role]; return player.playerId === action.playerId && player.connected; };

/** Scouts one path and unlocks each role's own clue without exposing it to the other role. */
export const scoutPath = (state: GameState, action: ScoutAction): ScoutingResult => {
  if (state.phase !== "JUNCTION") return invalid("Paths can only be scouted from the junction.");
  if (!playerMatchesAction(state, action)) return invalid("The player identity, role, or connection is invalid.");
  if (state.scoutedPaths[action.pathId]) return invalid("This path has already been scouted.");
  const path = PATHS.find((candidate) => candidate.id === action.pathId);
  if (!path) return invalid("The requested path does not exist.");
  const clueIds = state.clues.filter((clue) => clue.pathId === path.id).map((clue) => clue.id);
  const players = {
    ...state.players,
    "blind-pathfinder": { ...state.players["blind-pathfinder"], discoveredClueIds: unlockRoleClues(state, "blind-pathfinder", clueIds) },
    "deaf-explorer": { ...state.players["deaf-explorer"], discoveredClueIds: unlockRoleClues(state, "deaf-explorer", clueIds) },
  };
  const nextState: GameState = { ...state, players, timer: addPenalty(state.timer, path.scoutingPenaltySeconds), scoutedPaths: { ...state.scoutedPaths, [path.id]: true } };
  return { valid: true, state: nextState, clueIds, penaltySeconds: path.scoutingPenaltySeconds };
};

const unlockRoleClues = (state: GameState, role: PlayerRole, clueIds: string[]): string[] => {
  const eligible = new Set(state.clues.filter((clue: EnvironmentalClue) => clue.targetRole === role).map((clue) => clue.id));
  return [...new Set([...state.players[role].discoveredClueIds, ...clueIds.filter((id) => eligible.has(id))])];
};
