import assert from "node:assert/strict";
import test from "node:test";
import { getWorldObservation, getZone } from "./world-layout";

test("world layout exposes distinct hazards and the hospital destination", () => {
  assert.equal(getWorldObservation(-10, 5).hazard, "fast-water");
  assert.equal(getWorldObservation(0, 0).hazard, "flooded-bridge");
  assert.equal(getWorldObservation(10, -6).hazard, "landslide");
  assert.equal(getZone(0, -17), "hospital");
});

test("world guidance points the Navigator toward the hospital", () => {
  const observation = getWorldObservation(0, 8);
  assert.equal(observation.directionToHospital, "north");
  assert.ok(observation.distanceToHospital > 20);
});
