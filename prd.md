# SANGAM — The Lost Path
## Product Requirements Document (PRD)

**Project:** SANGAM  
**Mission:** The Lost Path  
**Purpose:** A cooperative accessibility game designed to be played together by a real blind player and a real Deaf player.  
**Primary principle:** Different perspectives. One shared goal.  
**Prototype priority:** A complete, stable, playable mission before advanced visuals or optional systems.

---

## 1. Product vision

SANGAM is a cooperative game in which a blind player and a Deaf player work together to deliver urgent medicine to a village cut off by a landslide.

This is not a game where two sighted, hearing players simply pretend to be disabled. It is intended for real players with different access needs to participate together. The game must make both players active contributors and must not require either player to use the sensory channel they cannot access.

The central design principle is:

> **Different perspectives. One shared goal. Neither player has the complete picture, but together they can make an informed decision.**

The game should demonstrate that accessible design is not about making one person dependent on another. It is about designing a shared task in which information, controls and communication are accessible to both people.

### 1.1 Target players

- **Player A:** A blind or low-vision player. The core experience must be playable without relying on sight.
- **Player B:** A Deaf or hard-of-hearing player. The core experience must be playable without relying on hearing.
- The initial prototype focuses on one blind player and one Deaf player cooperating in the same mission.
- The game should not assume that all blind people, Deaf people or people with additional disabilities have identical preferences or abilities. Provide adjustable access settings wherever practical.

### 1.2 What success looks like

A blind player and a Deaf player can:
1. Join the same mission.
2. Understand the objective and their available actions through their accessible channels.
3. independently contribute useful information and decisions.
4. communicate with each other without a mandatory voice-only or text-only channel.
5. jointly select a route and complete the mission.
6. understand the outcome without missing information because it was presented only visually or only through sound.

---

## 2. The core experience

### Mission story

A landslide has cut off a remote Himalayan village. A person in the village urgently needs medicine. Two rescuers reach a mountain junction with three possible routes. They must interpret an old map, a radio message and environmental clues to choose a route before time runs out.

### Core gameplay loop

1. Receive the mission briefing.
2. Listen to/read a radio riddle.
3. Study the outdated map and identify relevant landmarks.
4. Scout possible paths.
5. Receive and interpret environmental information through accessible feedback.
6. Discuss findings with the other player.
7. Agree on a route.
8. Navigate a simple obstacle.
9. Deliver the medicine and see the mission result.

The riddle provides an advantage, not a guaranteed answer. If players do not solve it, they can still scout the paths, but this costs time.

---

## 3. Player roles and equal participation

Roles describe the information and interaction responsibilities in this particular mission. They are not claims about what every blind or Deaf person can or cannot do. Do not describe one role as the helper and the other as the person being helped.

### 3.1 Player A — Blind Pathfinder / Environmental Listener

**Primary contribution:** Interprets environmental clues and helps the team understand what may be happening along the route.

The blind player must be able to access the mission without needing to read the screen, identify visual objects, or follow visual-only prompts.

Core interactions:
- Receive environmental clues through spatial or directional audio where feasible.
- Hear spoken descriptions of relevant nearby landmarks, path changes and interactions.
- Use keyboard controls or another accessible input method to move and interact.
- Receive spoken feedback for important game states, choices, errors and mission progress.
- Communicate observations to Player B using voice input or accessible text-to-speech.
- Request repetition of the latest clue or objective.

Examples of environmental clues:
- Strong water flow and occasional splashes near the river trail.
- Intermittent creaking near the wooden bridge.
- Distant rumbling or cracking near the mountain trail.

These clues should be informative but not simply announce “safe” or “unsafe.” The player should interpret evidence and communicate it.

**Blind-player accessibility requirements:**
- Do not make colour, icons, map reading, visual aiming or visual-only menus necessary to complete the mission.
- Provide screen-reader-compatible menus and controls where supported by the chosen technology.
- Provide clear spoken descriptions of the current location, nearby options, relevant landmarks and available actions.
- Provide keyboard navigation with predictable, remappable controls.
- Provide adjustable speech rate, volume and audio mix.
- Do not rely only on stereo positioning to communicate a critical clue; include a clear spoken or non-visual alternative.
- Avoid overlapping dialogue and important environmental clues. Allow replay.
- Provide a non-visual way to identify and select paths.

### 3.2 Player B — Deaf Explorer / Map Reader

**Primary contribution:** Explores the environment, interprets the outdated map and identifies how the map and radio riddle relate to the visible terrain.

The Deaf player must be able to access the mission without needing to hear speech, music, environmental sounds or audio warnings.

Core interactions:
- Explore the low-poly 3D environment and inspect the three paths.
- Read the outdated map and compare it with visible landmarks.
- Read the radio riddle as text, with the same information provided in the spoken version.
- Scout a path and trigger the relevant environmental clue event.
- Receive environmental information through captions, text descriptions and optional visual indicators.
- Communicate findings through text chat, quick messages or another accessible communication method.
- Make route suggestions and take part in the final route decision.

**Deaf-player accessibility requirements:**
- Every spoken instruction, radio message and essential dialogue must have synchronised captions or an equivalent readable transcript.
- Important environmental sounds must have meaningful text descriptions, such as `[water flowing strongly]`, `[bridge creaking]` or `[distant rock rumbling]`.
- Do not communicate danger, success, failure, timers or interaction availability through sound alone.
- Use clear visual status indicators and text labels, not colour alone.
- Provide adjustable caption size, contrast, background and display duration.
- Make text chat and quick-message communication available without requiring speech.
- Do not use flashing effects or colour as the only warning mechanism.

### 3.3 Shared decisions and communication

Neither player should possess all the information needed to make the best decision.

- Player A receives accessible environmental information.
- Player B explores and interprets the map and visible environment.
- Both can propose, question and confirm a route.
- The final route selection should require a shared confirmation or clearly show both players' input.
- The game must not allow one player to silently make every important decision while the other watches.

**Communication must work across sensory channels.** Provide at least:
- Text chat that the blind player can access through speech output or a screen reader.
- A way for the blind player to send a message by voice or accessible keyboard input.
- Speech-to-text or a practical text-entry alternative so the Deaf player can understand the blind player's message.
- Text-to-speech or spoken output so the blind player can access messages written by the Deaf player.
- A small set of quick messages (for example: “Scout this path,” “Repeat the clue,” “I suspect this route,” and “Let's decide”) as a fallback.

Speech recognition is optional for the prototype. If it is unreliable or unavailable, keyboard-accessible text and text-to-speech must still support the mission. Do not make cloud AI a requirement for core gameplay.

---

## 4. Radio riddle and outdated map

Before reaching the junction, both players receive a radio transmission.

Example:

> “Three roads lead beyond the mountain. One drinks from the river, one sleeps beneath the wooden guardian, and one trembles when the mountain whispers. Trust not the path that answers the mountain's call.”

Requirements:
- The riddle is available as audio and readable text.
- The blind player can access the map's relevant information through structured spoken descriptions.
- The Deaf player can read the riddle and inspect the visual map.
- The map is historical and may not fully match the current terrain.
- Solving the riddle identifies a suspected route or gives a useful clue; it must not reveal every answer.
- If the players cannot solve it, they can scout all three paths at a time cost.
- Riddle wording may vary between sessions if this can be implemented reliably. A fixed riddle is acceptable for the first stable prototype.

---

## 5. Junction scouting and environmental clues

The junction has three possible paths:
1. River trail.
2. Wooden bridge.
3. Mountain trail.

Player B can move towards or select a path to initiate scouting. The game then presents the relevant environmental information to both players in accessible forms.

| Path | Environmental event | Blind player's access | Deaf player's access |
|---|---|---|---|
| River trail | Strong water flow and splashes | Audio clue and spoken description | Caption and visual/text indicator |
| Wooden bridge | Occasional creaking | Audio clue and spoken description | Caption and visual/text indicator |
| Mountain trail | Distant rumbling and intermittent cracking | Audio clue and spoken description | Caption and visual/text indicator |

Rules:
- Clues are evidence, not direct “safe/unsafe” labels.
- Do not make a critical clue available only through sound or only through sight.
- Scouting costs time so that the team must decide how much information it needs.
- The players should be able to replay or review clues.
- The team must have enough information to make a reasoned choice, not rely on random guessing.

---

## 6. Accessibility requirements — release blockers

Accessibility is part of the core game, not a later cosmetic enhancement. The prototype is not considered complete if a blind player must rely on sight or a Deaf player must rely on hearing to finish the mission.

### 6.1 Blind-player support
- Screen-reader-compatible HTML interface for menus, settings, chat and status where technically supported.
- Keyboard-first navigation and remappable controls.
- Spoken mission briefing, objectives, prompts, menus, path options and mission results.
- Non-visual path selection and confirmation.
- Spoken descriptions for important spatial changes and interactions.
- Replayable audio clues and adjustable audio settings.
- No critical information communicated through visual effects alone.
- Avoid requiring mouse-only interaction, drag-and-drop or visual aiming.

### 6.2 Deaf-player support
- Captions/transcripts for all speech and radio messages.
- Captions for meaningful environmental sounds.
- Visual/text equivalents for warnings, countdowns, state changes and interaction feedback.
- Text-based communication with the other player.
- Adjustable caption size, contrast, background and duration.
- No critical information communicated through audio alone.

### 6.3 Accessibility for both players
- Clear onboarding explaining controls and each role.
- Adjustable text size and contrast.
- Simple, consistent controls.
- Pause and replay options.
- Do not rely on colour alone to distinguish paths or states.
- Avoid rapid flashing, unnecessary motion and harsh camera movement.
- Provide an accessible way to report an issue or request help.
- Test with actual blind and Deaf participants; do not treat automated checks or sighted/hearing simulations as proof of accessibility.

### 6.4 Respectful design
- Do not portray disability as helplessness, a superpower or a puzzle to be fixed.
- Do not assume all blind players use the same screen reader or all Deaf players use the same communication method.
- Offer preferences where feasible and explain any limitations honestly.
- Use “blind player” and “Deaf player” respectfully; follow participant preferences for terminology.
- The game should reward collaboration, not frame either player as a burden.

---

## 7. Game flow and interface

### Screens
1. Main menu.
2. Accessibility and control setup.
3. Join/create session or local demo mode.
4. Role selection / player assignment.
5. Mission briefing and radio riddle.
6. Junction and map exploration.
7. Path scouting and clue review.
8. Shared route decision.
9. Simple obstacle and final delivery.
10. Mission result and replay.

### Local demo mode
A one-device demo mode is required as a development and presentation fallback. It must allow a tester to switch between Player A and Player B interfaces.

**Important:** Local demo mode is useful for development and judging, but it does not replace testing with two real participants using their own access methods. The intended experience is two people cooperating.

### Multiplayer
- Optional lightweight room code and WebSocket synchronisation.
- Keep player state, scouting events, chat and route decisions synchronised.
- If multiplayer is not stable in the available time, preserve local demo mode and make the multiplayer limitation clear.
- Do not let a backend failure prevent the core local prototype from running.

---

## 8. Visual and audio direction

### Visuals
- Small, stylised, low-poly Himalayan setting.
- One junction, three paths, terrain, rocks, trees, a river, one bridge and a destination marker.
- Clear visual landmarks that correspond to the map.
- Simple character model and basic idle/walk animation if available.
- Avoid photorealism, heavy shadows, complex physics and expensive post-processing.
- Visual design supports the Deaf player's access but must not be the only way to understand the game.

### Audio
- Distinct environmental sounds for water, bridge creaking and mountain rumbling.
- Clear speech and adjustable volume.
- Avoid unnecessary background music competing with speech or clues.
- Audio design supports the blind player's access but must not be the only way to understand the game.
- Provide captions and spoken descriptions for the same essential events.

---

## 9. Technical direction

### Suggested stack
- Frontend: Next.js + TypeScript.
- Game scene: Three.js / React Three Fiber if stable.
- UI: HTML/CSS components for menus, map, chat, captions, settings and status.
- Audio: Web Audio API or Three.js audio where appropriate.
- Optional backend: FastAPI WebSocket for room synchronisation.
- Deployment: Vercel for frontend; a WebSocket-capable host for backend if multiplayer is implemented.

### Architecture principles
- Separate environment, gameplay, audio/accessibility, communication and session modules.
- Define shared event names and TypeScript interfaces before parallel feature development.
- Keep core game logic independent of optional speech recognition or external AI services.
- Avoid unnecessary databases, cloud AI calls and dependencies.
- Preserve a working build while adding features.
- Include graceful fallbacks when a browser or device does not support a feature.

### Performance and reliability
- Reliability is more important than visual polish.
- Keep the scene small and lightweight.
- Avoid complex physics and large assets.
- Test on the target Intel-powered Windows laptop and in the deployed browser.
- If 3D causes crashes or poor performance, simplify the scene or fall back to a 2.5D/isometric implementation. Do not replace the interactive world with a static image.
- Test keyboard operation, screen reader behaviour, captions and audio in the actual target browser.

---

## 10. Development phases

### Phase 1 — Complete playable foundation
- Project setup and modular architecture.
- Main menu and role interfaces.
- Basic environment and player movement.
- Three-path junction and map.
- One complete mission flow with a fixed riddle.
- Basic environmental clue events.
- Local demo mode.

### Phase 2 — Essential accessibility
- Screen-reader-compatible menus and controls.
- Spoken prompts and non-visual path selection.
- Captions and text descriptions for speech and environmental events.
- Text communication and accessible message output.
- Keyboard controls and access settings.
- Ensure no critical information is audio-only or visual-only.

### Phase 3 — Cooperative play
- Shared scouting and route decisions.
- Session synchronisation if time permits.
- Reconnection/error handling if multiplayer is implemented.
- Mission success/failure and replay.

### Phase 4 — Testing and deployment
- Test with at least one real blind participant and one real Deaf participant, ideally together.
- Observe whether both can independently understand the objective, use their controls, access clues and communicate.
- Record blockers and fix them before adding polish.
- Test the production deployment on the target device.
- Keep a local demo fallback for presentation.

---

## 11. Acceptance criteria

The prototype is complete only when all critical criteria below are met:

### Gameplay
- [ ] A player can start the mission and understand the objective.
- [ ] The radio riddle and outdated map are available.
- [ ] Three paths can be scouted.
- [ ] Scouting generates distinct environmental clues.
- [ ] Players can discuss and make a shared route decision.
- [ ] The selected route leads to a simple obstacle and mission ending.
- [ ] Success, failure, restart and replay work.
- [ ] The mission can be completed in local demo mode.

### Blind-player access
- [ ] A blind tester can navigate menus and start the mission without sighted assistance.
- [ ] The objective, riddle, path choices, clues, status and result are available through speech or screen-reader-accessible output.
- [ ] The player can select and confirm a path without visual aiming.
- [ ] Important clues can be replayed.
- [ ] No essential information is visual-only.

### Deaf-player access
- [ ] A Deaf tester can understand all instructions and dialogue without hearing them.
- [ ] The radio riddle and meaningful environmental sounds have readable equivalents.
- [ ] Warnings, timers, decisions and mission results have visual/text equivalents.
- [ ] The player can communicate without speaking.
- [ ] No essential information is audio-only.

### Cooperation and real-user validation
- [ ] Both players contribute information or decisions that matter to the mission.
- [ ] Neither player is forced into a passive observer role.
- [ ] The communication channel works across the players' access methods.
- [ ] A real blind participant and a real Deaf participant have tested the experience together.
- [ ] Feedback from those participants has been used to fix critical barriers.

### Technical
- [ ] Production build succeeds.
- [ ] No critical runtime crashes in the mission.
- [ ] Controls work on the target device/browser.
- [ ] Deployed version is tested, not just localhost.
- [ ] Local demo mode remains usable if multiplayer is unavailable.

---

## 12. Out of scope for the first prototype

To protect delivery time and stability, do not build:
- A large open world or multiple chapters.
- Combat, crafting or complex inventory.
- Advanced physics or realistic simulation.
- Complex cinematic cutscenes.
- AI-generated story or cloud AI as a core dependency.
- Full voice recognition if it threatens reliability.
- Multiple character classes or a large progression system.
- Complex matchmaking or account systems.

---

## 13. Key product decision

**SANGAM is a cooperative game for real blind and Deaf players, not a disability simulation.** Accessibility must be designed into the information, controls, interface and communication from the start.

The first release should prove one meaningful thing: when a blind player and a Deaf player receive information through accessible but different channels, both can contribute equally, communicate and reach a shared goal.
