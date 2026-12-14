import assert from "node:assert/strict";
import test from "node:test";
import { LocalSession } from "./index";

test("LocalSession runs a complete two-player mission with role switching", () => {
  let clock = 0;
  const session = new LocalSession({ now: () => clock, playerIds: { "blind-pathfinder": "a", "deaf-explorer": "b" } });
  const updates: string[] = [];
  session.subscribe((state) => updates.push(state.phase));
  const dispatch = (role: "blind-pathfinder" | "deaf-explorer", type: string, extra: Record<string, unknown> = {}) => {
    const playerId = role === "blind-pathfinder" ? "a" : "b";
    const result = session.dispatch({ type, playerId, role, timestamp: clock, ...extra } as never);
    assert.equal(result.valid, true, result.reason);
    return result;
  };
  dispatch("blind-pathfinder", "SET_PLAYER_READY", { ready: true }); clock += 1;
  dispatch("deaf-explorer", "SET_PLAYER_READY", { ready: true }); clock += 1;
  dispatch("blind-pathfinder", "START_MISSION"); clock += 1;
  dispatch("blind-pathfinder", "ADVANCE_TO_RIDDLE"); clock += 1;
  dispatch("deaf-explorer", "SOLVE_RIDDLE"); clock += 1;
  dispatch("blind-pathfinder", "SCOUT_PATH", { pathId: "wooden-bridge" }); clock += 1;
  session.switchRole("deaf-explorer");
  assert.ok(session.getState().clues.some((clue) => clue.targetRole === "deaf-explorer"));
  assert.ok(!session.getState().clues.some((clue) => clue.targetRole === "blind-pathfinder"));
  dispatch("blind-pathfinder", "PROPOSE_ROUTE", { pathId: "wooden-bridge" }); clock += 1;
  dispatch("blind-pathfinder", "CONFIRM_ROUTE", { pathId: "wooden-bridge" }); clock += 1;
  dispatch("deaf-explorer", "CONFIRM_ROUTE", { pathId: "wooden-bridge" }); clock += 1;
  dispatch("blind-pathfinder", "COMPLETE_OBSTACLE"); clock += 1;
  session.sendMessage("blind-pathfinder", "We made it");
  assert.equal(session.getState().messages.at(-1)?.text, "We made it");
  dispatch("deaf-explorer", "DELIVER_MEDICINE");
  assert.equal(session.getState().phase, "MISSION_SUCCESS");
  assert.ok(updates.includes("NAVIGATE_OBSTACLE") && updates.includes("MISSION_SUCCESS"));
});

test("LocalSession returns projected state and rejects forged identities", () => {
  const session = new LocalSession({ now: () => 0, playerIds: { "blind-pathfinder": "a", "deaf-explorer": "b" } });
  const result = session.dispatch({ type: "SET_PLAYER_READY", playerId: "b", role: "blind-pathfinder", ready: true, timestamp: 0 });
  assert.equal(result.valid, false);
  assert.equal(result.state, undefined);
  assert.equal(session.getState().players["blind-pathfinder"].ready, false);
  session.switchRole("deaf-explorer");
  assert.equal(session.getState().activeLocalRole, "deaf-explorer");
});
