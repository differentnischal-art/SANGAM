/**
 * Game Events module boundary.
 * Owns typed event names and event dispatcher.
 */
import type { GameEventType, PathId, PlayerRole } from "@/types";

export interface GameEventPayloads {
  MISSION_STARTED: { missionId: string; startedAt: number };
  RIDDLE_PRESENTED: { riddleId: string };
  RIDDLE_SOLVED: { riddleId: string; solvedBy: PlayerRole };
  PATH_SCOUTED: { pathId: PathId; scoutedBy: PlayerRole; clueIds: string[]; penaltySeconds: number };
  AUDIO_CLUE_TRIGGERED: { clueId: string; role: PlayerRole; pathId: PathId };
  CLUE_REVIEWED: { clueId: string; role: PlayerRole };
  ROUTE_PROPOSED: { pathId: PathId; proposedBy: PlayerRole };
  ROUTE_CONFIRMED: { pathId: PathId; confirmedBy: PlayerRole[] };
  TIMER_UPDATED: { timeRemainingSeconds: number; penaltySeconds: number };
  MISSION_COMPLETED: { completedAt: number };
  MISSION_FAILED: { reason: string };
  MISSION_RESTARTED: { restartedAt: number };
}

export type GameEvent<K extends GameEventType = GameEventType> = { type: K; timestamp: number; payload: GameEventPayloads[K] };
export type GameEventListener<K extends GameEventType> = (event: GameEvent<K>) => void;
type ListenerMap = Partial<Record<GameEventType, Set<GameEventListener<GameEventType>>>>;

/** Synchronous, transport-independent event dispatcher. */
export class GameEventBus {
  private readonly listeners: ListenerMap = {};

  subscribe<K extends GameEventType>(type: K, listener: GameEventListener<K>): () => void {
    const listeners = (this.listeners[type] ??= new Set<GameEventListener<GameEventType>>());
    listeners.add(listener as GameEventListener<GameEventType>);
    return () => this.unsubscribe(type, listener);
  }

  unsubscribe<K extends GameEventType>(type: K, listener: GameEventListener<K>): void {
    this.listeners[type]?.delete(listener as GameEventListener<GameEventType>);
  }

  emit<K extends GameEventType>(event: GameEvent<K>): void {
    const listeners = this.listeners[event.type] as Set<GameEventListener<K>> | undefined;
    if (!listeners) return;
    for (const listener of [...listeners]) listener(event);
  }
}

export const createGameEventBus = (): GameEventBus => new GameEventBus();
