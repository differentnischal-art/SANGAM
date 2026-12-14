import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const modelsRoot = join(process.cwd(), "public", "models");
const downloadedRoot = join(modelsRoot, "downloaded");
const characterRoot = join(modelsRoot, "characters", "Universal Base Characters[Standard]", "Base Characters", "Godot - UE");

test("selected downloaded landmarks are valid GLB containers", () => {
  const names = ["bridge.glb", "fishing_village_house.glb", "mountain_range_01.glb", "waterfall_mountain_river.glb"];
  for (const name of names) {
    const file = join(downloadedRoot, name);
    assert.equal(existsSync(file), true, `${name} should exist`);
    const data = readFileSync(file);
    assert.equal(data.toString("ascii", 0, 4), "glTF", `${name} should have a GLB magic header`);
    assert.equal(data.readUInt32LE(4), 2, `${name} should use glTF 2.0`);
    assert.equal(data.readUInt32LE(8), statSync(file).size, `${name} length should match its GLB header`);
  }
});

test("character GLTF texture and binary dependencies are present", () => {
  for (const name of ["Superhero_Female_FullBody.gltf", "Superhero_Male_FullBody.gltf"]) {
    const file = join(characterRoot, name);
    const document = JSON.parse(readFileSync(file, "utf8")) as { buffers?: { uri?: string }[]; images?: { uri?: string }[] };
    for (const dependency of [...(document.buffers ?? []), ...(document.images ?? [])]) {
      if (dependency.uri && !dependency.uri.startsWith("data:")) assert.equal(existsSync(join(characterRoot, decodeURIComponent(dependency.uri))), true, `${name} dependency ${dependency.uri} should exist`);
    }
  }
  assert.ok(readdirSync(downloadedRoot).some((name) => name === "rigged_female_character_leather_jacket__boots.glb"));
});
