"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createLocalSession = exports.LocalSession = void 0;
const core_1 = require("../../game/core");
const events_1 = require("../../game/events");
/** In-memory two-player adapter for local testing; it contains no game rules. */
class LocalSession {
    state;
    activeRole;
    now;
    listeners = new Set();
    events;
    constructor(options = {}) {
        this.now = options.now ?? (() => Date.now());
        this.state = (0, core_1.createInitialGameState)({ sessionMode: "local", now: this.now(), playerIds: options.playerIds });
        this.activeRole = this.state.activeLocalRole;
        this.events = new events_1.GameEventBus();
    }
    getState(role = this.activeRole) {
        return (0, core_1.getVisibleStateForRole)(this.state, role);
    }
    switchRole(role) {
        this.activeRole = role;
        this.state = { ...this.state, activeLocalRole: role };
        this.notify();
        return this.getState();
    }
    dispatch(action) {
        const result = (0, core_1.dispatchGameAction)(this.state, action, this.events);
        if (!result.valid || !result.state)
            return result;
        this.state = result.state;
        this.notify();
        return { ...result, state: this.getState() };
    }
    subscribe(listener) {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }
    sendMessage(senderRole, text) {
        const player = this.state.players[senderRole];
        this.dispatch({ type: "SEND_MESSAGE", playerId: player.playerId, role: senderRole, timestamp: this.now(), text });
    }
    notify() {
        const visibleState = this.getState();
        for (const listener of [...this.listeners])
            listener(visibleState);
    }
}
exports.LocalSession = LocalSession;
const createLocalSession = (options) => new LocalSession(options);
exports.createLocalSession = createLocalSession;
