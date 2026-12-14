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
export type GameAction =
  | ({ type: "START_MISSION" | "ADVANCE_TO_RIDDLE" | "ENTER_JUNCTION" | "SOLVE_RIDDLE" | "CANCEL_ROUTE" | "COMPLETE_OBSTACLE" | "DELIVER_MEDICINE" | "RESTART_MISSION" | "TICK_TIMER" } & ActionContext)
  | ({ type: "SCOUT_PATH" | "PROPOSE_ROUTE" | "CONFIRM_ROUTE" } & ActionContext & { pathId: PathId })
  | ({ type: "REVIEW_CLUE" | "SHARE_CLUE" } & ActionContext & { clueId: string })
  | ({ type: "SET_PLAYER_CONNECTION" } & ActionContext & { connected: boolean })
  | ({ type: "SEND_MESSAGE" } & ActionContext & { text: string });
export interface ActionResult { valid: boolean; reason?: string; state?: GameState; }

export interface RouteDecision {
  proposedBy: PlayerRole;
  pathId: PathId;
  confirmedBy: PlayerRole[];
}
