"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createGameEventBus = exports.GameEventBus = void 0;
/** Synchronous, transport-independent event dispatcher. */
class GameEventBus {
    listeners = {};
    subscribe(type, listener) {
        const listeners = (this.listeners[type] ??= new Set());
        listeners.add(listener);
        return () => this.unsubscribe(type, listener);
    }
    unsubscribe(type, listener) {
        this.listeners[type]?.delete(listener);
    }
    emit(event) {
        const listeners = this.listeners[event.type];
        if (!listeners)
            return;
        for (const listener of [...listeners])
            listener(event);
    }
}
exports.GameEventBus = GameEventBus;
const createGameEventBus = () => new GameEventBus();
exports.createGameEventBus = createGameEventBus;
