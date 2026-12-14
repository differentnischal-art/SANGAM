import assert from "node:assert/strict";
import test from "node:test";
import { createGameEventBus } from "./index";

test("event bus emits typed events synchronously and unsubscribes", () => {
  const bus = createGameEventBus();
  const received: string[] = [];
  const listener = (event: Parameters<typeof bus.emit>[0]) => received.push(event.type);
  const remove = bus.subscribe("PATH_SCOUTED", listener);
  bus.emit({ type: "PATH_SCOUTED", timestamp: 1000, payload: { pathId: "river-trail", scoutedBy: "blind-pathfinder", clueIds: ["river-audio-current"], penaltySeconds: 20 } });
  assert.deepEqual(received, ["PATH_SCOUTED"]);
  remove();
  bus.emit({ type: "PATH_SCOUTED", timestamp: 2000, payload: { pathId: "river-trail", scoutedBy: "blind-pathfinder", clueIds: [], penaltySeconds: 20 } });
  assert.deepEqual(received, ["PATH_SCOUTED"]);
});

test("event bus isolates event types and supports explicit unsubscribe", () => {
  const bus = createGameEventBus();
  let count = 0;
  const listener = () => { count += 1; };
  bus.subscribe("MISSION_STARTED", listener);
  bus.unsubscribe("MISSION_STARTED", listener);
  bus.emit({ type: "MISSION_STARTED", timestamp: 0, payload: { missionId: "the-lost-path", startedAt: 0 } });
  bus.emit({ type: "RIDDLE_PRESENTED", timestamp: 0, payload: { riddleId: "riddle" } });
  assert.equal(count, 0);
});
