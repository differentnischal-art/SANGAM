import assert from "node:assert/strict";
import test from "node:test";
import { canOccupy, WORLD_BOUNDS, WORLD_BLOCKERS } from "./collision";

test("world collision keeps movement inside the forest boundary", () => {
  assert.equal(canOccupy(0, 0), true);
  assert.equal(canOccupy(WORLD_BOUNDS.minX - 1, 0), false);
  assert.equal(canOccupy(WORLD_BOUNDS.maxX + 1, 0), false);
  assert.equal(canOccupy(0, WORLD_BOUNDS.minZ - 1), false);
  assert.equal(canOccupy(0, WORLD_BOUNDS.maxZ + 1), false);
});

test("world collision blocks rocks while allowing nearby open ground", () => {
  const blocker = WORLD_BLOCKERS[0];
  assert.ok(blocker);
  assert.equal(canOccupy(blocker.x, blocker.z), false);
  assert.equal(canOccupy(blocker.x + blocker.radius + 1, blocker.z), true);
});

test("independent hazard colliders block river water and landslide debris but keep the bridge open", () => {
  assert.equal(canOccupy(-10.6, 0), false);
  assert.equal(canOccupy(0, 0), true);
  assert.equal(canOccupy(10.6, -6.4), false);
});
