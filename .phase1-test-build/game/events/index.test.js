"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = __importDefault(require("node:test"));
const index_1 = require("./index");
(0, node_test_1.default)("event bus emits typed events synchronously and unsubscribes", () => {
    const bus = (0, index_1.createGameEventBus)();
    const received = [];
    const listener = (event) => received.push(event.type);
    const remove = bus.subscribe("PATH_SCOUTED", listener);
    bus.emit({ type: "PATH_SCOUTED", timestamp: 1000, payload: { pathId: "river-trail", scoutedBy: "blind-pathfinder", clueIds: ["river-audio-current"], penaltySeconds: 20 } });
    strict_1.default.deepEqual(received, ["PATH_SCOUTED"]);
    remove();
    bus.emit({ type: "PATH_SCOUTED", timestamp: 2000, payload: { pathId: "river-trail", scoutedBy: "blind-pathfinder", clueIds: [], penaltySeconds: 20 } });
    strict_1.default.deepEqual(received, ["PATH_SCOUTED"]);
});
(0, node_test_1.default)("event bus isolates event types and supports explicit unsubscribe", () => {
    const bus = (0, index_1.createGameEventBus)();
    let count = 0;
    const listener = () => { count += 1; };
    bus.subscribe("MISSION_STARTED", listener);
    bus.unsubscribe("MISSION_STARTED", listener);
    bus.emit({ type: "MISSION_STARTED", timestamp: 0, payload: { missionId: "the-lost-path", startedAt: 0 } });
    bus.emit({ type: "RIDDLE_PRESENTED", timestamp: 0, payload: { riddleId: "riddle" } });
    strict_1.default.equal(count, 0);
});
