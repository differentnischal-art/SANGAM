/**
 * Shared TypeScript contracts for SANGAM — The Lost Path.
 * Keep shared types in one location and import them via `@/types`.
 */

export const PLAYER_ROLES = ["blind-pathfinder", "deaf-explorer"] as const;
export type PlayerRole = (typeof PLAYER_ROLES)[number];

export type PathId = "river-trail" | "wooden-bridge" | "mountain-trail";

export type SessionMode = "local" | "multiplayer";

export type MissionPhase = "MAIN_MENU" | "ACCESSIBILITY_SETUP" | "ROLE_ASSIGNMENT" | "MISSION_BRIEFING" | "RADIO_RIDDLE" | "JUNCTION" | "BOTH_PLAYERS_CONFIRM" | "NAVIGATE_OBSTACLE" | "DELIVER_MEDICINE" | "MISSION_SUCCESS" | "MISSION_FAILURE";

export interface PlayerState { playerId: string; role: PlayerRole; connected: boolean; ready: boolean; lastActiveAt: number; currentPathFocus: PathId | null; confirmedRoute: PathId | null; discoveredClueIds: string[]; }
export interface MissionTimer { missionStartedAt: number | null; totalDurationSeconds: number; penaltySeconds: number; pausedAt: number | null; accumulatedPauseMs: number; }

export type GameEventType =
  | "MISSION_STARTED"
  | "RIDDLE_PRESENTED"
  | "RIDDLE_SOLVED"
  | "PATH_SCOUTED"
  | "AUDIO_CLUE_TRIGGERED"
  | "CLUE_REVIEWED"
  | "ROUTE_PROPOSED"
  | "ROUTE_CONFIRMED"
  | "TIMER_UPDATED"
  | "MISSION_COMPLETED"
  | "MISSION_FAILED"
  | "MISSION_RESTARTED";

export interface GameMessage {
  id: string;
  senderRole: PlayerRole;
  senderPlayerId: string;
  text: string;
  createdAt: number;
}

export interface EnvironmentalClue {
  id: string;
  pathId: PathId;
  targetRole: PlayerRole;
  channel: "audio-spatial" | "visual-map";
  audioAsset?: string;
  caption: string;
  spokenDescription: string;
  discoveryHint: string;
}

export interface GameState { missionId: "the-lost-path"; phase: MissionPhase; sessionMode: SessionMode; activeLocalRole: PlayerRole; players: Record<PlayerRole, PlayerState>; timer: MissionTimer; riddleSolved: boolean; scoutedPaths: Record<PathId, boolean>; clues: EnvironmentalClue[]; sharedClueIds: string[]; routeDecision: RouteDecision | null; messages: GameMessage[]; outcomeReason: string | null; }

export interface ActionContext { playerId: string; role: PlayerRole; timestamp: number; }
type Action<T extends string, P extends object = object> = { type: T } & ActionContext & P;
export type GameAction =
  | Action<"START_MISSION"> | Action<"ADVANCE_TO_RIDDLE"> | Action<"ENTER_JUNCTION"> | Action<"SOLVE_RIDDLE">
  | Action<"CANCEL_ROUTE"> | Action<"COMPLETE_OBSTACLE"> | Action<"DELIVER_MEDICINE"> | Action<"RESTART_MISSION"> | Action<"TICK_TIMER">
  | Action<"SET_PLAYER_READY", { ready: boolean }>
  | Action<"SCOUT_PATH", { pathId: PathId }> | Action<"PROPOSE_ROUTE", { pathId: PathId }> | Action<"CONFIRM_ROUTE", { pathId: PathId }>
  | Action<"REVIEW_CLUE", { clueId: string }> | Action<"SHARE_CLUE", { clueId: string }>
  | Action<"SET_PLAYER_CONNECTION", { connected: boolean }>
  | Action<"SEND_MESSAGE", { text: string }>;
export interface ActionResult { valid: boolean; reason?: string; state?: GameState; }

export interface RouteDecision {
  proposedBy: PlayerRole;
  pathId: PathId;
  confirmedBy: PlayerRole[];
}
