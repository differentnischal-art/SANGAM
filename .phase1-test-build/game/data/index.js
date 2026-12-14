"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCluesForRole = exports.THE_LOST_PATH = exports.CLUES = exports.PATHS = exports.RADIO_RIDDLE = void 0;
exports.RADIO_RIDDLE = { id: "lost-path-radio-riddle", text: "Three roads lead beyond the mountain. One drinks from the river, one sleeps beneath the wooden guardian, and one trembles when the mountain whispers. Trust not the path that answers the mountain's call.", spokenText: "Three roads lead beyond the mountain. One drinks from the river, one sleeps beneath the wooden guardian, and one trembles when the mountain whispers. Trust not the path that answers the mountain's call.", answerHint: "The mountain's warning rules out one route, but the remaining evidence must be compared." };
exports.PATHS = [
    { id: "river-trail", name: "River trail", landmark: "A low river bend below the junction", scoutingPenaltySeconds: 20 },
    { id: "wooden-bridge", name: "Wooden bridge", landmark: "An old timber bridge beneath a cedar guardian", scoutingPenaltySeconds: 20 },
    { id: "mountain-trail", name: "Mountain trail", landmark: "A narrow ledge below the whispering mountain", scoutingPenaltySeconds: 20 },
];
exports.CLUES = [
    { id: "river-audio-current", pathId: "river-trail", targetRole: "blind-pathfinder", channel: "audio-spatial", audioAsset: "river-current", caption: "Water surges hard against stone; spray reaches the near bank.", spokenDescription: "The river is forceful and close, with spray striking the near bank.", discoveryHint: "Evidence about the river's present strength, not a verdict." },
    { id: "river-map-floodmark", pathId: "river-trail", targetRole: "deaf-explorer", channel: "visual-map", caption: "The old map marks a seasonal flood channel beside this trail.", spokenDescription: "The historical map marks a seasonal flood channel beside the river trail.", discoveryHint: "The map is old; compare its landmark with the path now." },
    { id: "bridge-audio-creak", pathId: "wooden-bridge", targetRole: "blind-pathfinder", channel: "audio-spatial", audioAsset: "bridge-creak", caption: "A slow creak answers each measured gust; no beam snaps.", spokenDescription: "The bridge creaks slowly with the wind, but you hear no snapping beams.", discoveryHint: "A sound can indicate age without proving failure." },
    { id: "bridge-map-supports", pathId: "wooden-bridge", targetRole: "deaf-explorer", channel: "visual-map", caption: "The map's cedar-bridge mark aligns with two intact stone supports.", spokenDescription: "The cedar-bridge landmark aligns with two stone supports that are still intact.", discoveryHint: "Visual evidence corroborates structure, but needs the other role's report." },
    { id: "mountain-audio-rockfall", pathId: "mountain-trail", targetRole: "blind-pathfinder", channel: "audio-spatial", audioAsset: "distant-rockfall", caption: "Distant rumbling is followed by intermittent cracking above the ledge.", spokenDescription: "You hear distant rumbling and intermittent cracking above the ledge.", discoveryHint: "This matches the radio's warning about the mountain's call." },
    { id: "mountain-map-crack", pathId: "mountain-trail", targetRole: "deaf-explorer", channel: "visual-map", caption: "A fresh crack crosses the ledge symbol, unlike the faded historical line.", spokenDescription: "A fresh crack crosses the ledge symbol, separate from the faded historical line.", discoveryHint: "The current terrain may be more dangerous than the old map suggests." },
];
exports.THE_LOST_PATH = { missionId: "the-lost-path", radioRiddle: exports.RADIO_RIDDLE, paths: exports.PATHS, clues: exports.CLUES, totalDurationSeconds: 300 };
const getCluesForRole = (role) => exports.CLUES.filter((item) => item.targetRole === role);
exports.getCluesForRole = getCluesForRole;
