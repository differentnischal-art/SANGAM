import { dispatchGameAction, createInitialGameState, getVisibleStateForRole } from "../../game/core";
import { GameEventBus } from "../../game/events";
import type { ActionResult, GameAction, GameState, PlayerRole } from "@/types";

export interface SessionAdapter {
  getState(role?: PlayerRole): GameState;
  dispatch(action: GameAction): ActionResult;
  subscribe(listener: (state: GameState) => void): () => void;
  sendMessage(senderRole: PlayerRole, text: string): void;
}

export interface LocalSessionOptions {
  now?: () => number;
  playerIds?: Partial<Record<PlayerRole, string>>;
}

/** In-memory two-player adapter for local testing; it contains no game rules. */
export class LocalSession implements SessionAdapter {
  private state: GameState;
  private activeRole: PlayerRole;
  private readonly now: () => number;
  private readonly listeners = new Set<(state: GameState) => void>();
  readonly events: GameEventBus;

  constructor(options: LocalSessionOptions = {}) {
    this.now = options.now ?? (() => Date.now());
    this.state = createInitialGameState({ sessionMode: "local", now: this.now(), playerIds: options.playerIds });
    this.activeRole = this.state.activeLocalRole;
    this.events = new GameEventBus();
  }

  getState(role: PlayerRole = this.activeRole): GameState {
    return getVisibleStateForRole(this.state, role);
  }

  switchRole(role: PlayerRole): GameState {
    this.activeRole = role;
    this.state = { ...this.state, activeLocalRole: role };
    this.notify();
    return this.getState();
  }

  dispatch(action: GameAction): ActionResult {
    const result = dispatchGameAction(this.state, action, this.events);
    if (!result.valid || !result.state) return result;
    this.state = result.state;
    this.notify();
    return { ...result, state: this.getState() };
  }

  subscribe(listener: (state: GameState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  sendMessage(senderRole: PlayerRole, text: string): void {
    const player = this.state.players[senderRole];
    this.dispatch({ type: "SEND_MESSAGE", playerId: player.playerId, role: senderRole, timestamp: this.now(), text });
  }

  private notify(): void {
    const visibleState = this.getState();
    for (const listener of [...this.listeners]) listener(visibleState);
  }
}

export const createLocalSession = (options?: LocalSessionOptions): LocalSession => new LocalSession(options);
