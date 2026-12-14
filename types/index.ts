/**
 * Shared TypeScript contracts for SANGAM — The Lost Path.
 * Keep shared types in one location and import them via `@/types`.
 */

export type PlayerRole = "blind-pathfinder" | "deaf-explorer";

export type PathId = "river-trail" | "wooden-bridge" | "mountain-trail";

export type SessionMode = "local" | "multiplayer";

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
  text: string;
  createdAt: number;
}

export interface EnvironmentalClue {
  id: string;
  pathId: PathId;
  audioAsset?: string;
  caption: string;
  spokenDescription: string;
}

export interface RouteDecision {
  proposedBy: PlayerRole;
  pathId: PathId;
  confirmedBy: PlayerRole[];
}
