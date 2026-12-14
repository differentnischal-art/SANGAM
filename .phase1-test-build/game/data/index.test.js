"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = __importDefault(require("node:test"));
const index_1 = require("./index");
(0, node_test_1.default)("The Lost Path has three paths and a non-decisive riddle", () => { strict_1.default.equal(index_1.PATHS.length, 3); strict_1.default.match(index_1.RADIO_RIDDLE.text, /mountain/i); strict_1.default.equal(new Set(index_1.CLUES.map((item) => item.pathId)).size, 3); });
(0, node_test_1.default)("neither isolated role clue set identifies the safe route", () => { const blind = index_1.CLUES.filter((item) => item.targetRole === "blind-pathfinder"); const deaf = index_1.CLUES.filter((item) => item.targetRole === "deaf-explorer"); strict_1.default.notEqual(blind.find((item) => item.pathId === "wooden-bridge")?.discoveryHint, "safe"); strict_1.default.notEqual(deaf.find((item) => item.pathId === "wooden-bridge")?.discoveryHint, "safe"); strict_1.default.ok(blind.some((item) => item.pathId === "wooden-bridge") && deaf.some((item) => item.pathId === "wooden-bridge")); strict_1.default.match(blind.find((item) => item.id === "bridge-audio-creak").spokenDescription, /creak/i); strict_1.default.match(deaf.find((item) => item.id === "bridge-map-supports").caption, /supports/i); });
