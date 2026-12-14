# SANGAM — Core Game Engine Implementation Plan

**Mission:** The Lost Path  
**Related documents:** [prd.md](../prd.md), [architecture.md](../architecture.md), [shared-contracts.md](./shared-contracts.md)  
**Status:** Proposed plan (awaiting approval; no code implemented yet)

---

## 1. Core Modules & Responsibilities

All modules live under `game/`, `lib/`, and `types/` as defined in `architecture.md`:

| Module | Path | Responsibilities | Must Not Own |
|---|---|---|---|
| **Shared Types** | `types/index.ts` | Canonical types for roles, paths, events, clues, messages, and state | Business logic or UI state |
| **Game Data** | `game/data/` | Static mission config: radio riddle, outdated map landmarks, 3 paths, environmental clues, timer/scouting costs | Runtime state or audio/UI rendering |
| **Game Events** | `game/events/` | Typed event bus (`emit`, `subscribe`, `unsubscribe`) decoupling gameplay from audio, captions, and UI | Direct DOM, Web Audio, or 3D scene calls |
| **Game Core** | `game/core/` | Mission state machine, action validation, state reducer/store, and win/loss evaluation | Network transport, 3D movement, or TTS |
| **Game Systems** | `game/systems/` | Pure/isolated subsystems: `timerSystem`, `scoutingSystem`, `routeDecisionSystem` | Direct React/Three.js dependencies |
| **Session Adapter** | `lib/session/` | Common `SessionAdapter` interface; `LocalSession` (default) and optional `MultiplayerSession` | Game rules or clue logic |
| **Audio & Accessibility** | `lib/audio/`, `lib/accessibility/` | Subscribe to `GameEventType` events to play audio clues, render captions, and trigger screen-reader/TTS announcements | Mission state or route correctness |

---

## 2. Game State, Player State & Mission State

### 2.1 Mission State (`MissionPhase`)
Follows Section 8 of `architecture.md`:
- `MAIN_MENU`
- `ACCESSIBILITY_SETUP`
- `ROLE_ASSIGNMENT`
- `MISSION_BRIEFING`
- `RADIO_RIDDLE` (includes outdated map inspection)
- `JUNCTION` (active scouting, clue review, discussion, route proposal)
- `BOTH_PLAYERS_CONFIRM`
- `NAVIGATE_OBSTACLE`
- `DELIVER_MEDICINE`
- `MISSION_SUCCESS` | `MISSION_FAILURE`

### 2.2 Player State (`PlayerState`)
Tracked per `PlayerRole` (`"blind-pathfinder"` | `"deaf-explorer"`):
- `role: PlayerRole`
- `connected: boolean`
- `ready: boolean`
- `currentPathFocus: PathId | null`
- `confirmedRoute: PathId | null`

### 2.3 Game State (`GameState`)
- `missionId: string` (`"the-lost-path"`)
- `phase: MissionPhase`
- `sessionMode: SessionMode` (`"local"` | `"multiplayer"`)
- `activeLocalRole: PlayerRole` (used in Local Demo mode to switch perspectives)
- `timeRemainingSeconds: number`
- `riddleSolved: boolean`
- `scoutedPaths: Record<PathId, boolean>`
- `cluesDiscovered: EnvironmentalClue[]`
- `routeDecision: RouteDecision | null`
- `messages: GameMessage[]`
- `outcomeReason: string | null`

---

## 3. Event System & State Transitions

### 3.1 Event System (`game/events/`)
- Synchronous, typed pub/sub dispatcher keyed by `GameEventType` (`MISSION_STARTED`, `RIDDLE_PRESENTED`, `RIDDLE_SOLVED`, `PATH_SCOUTED`, `AUDIO_CLUE_TRIGGERED`, `CLUE_REVIEWED`, `ROUTE_PROPOSED`, `ROUTE_CONFIRMED`, `TIMER_UPDATED`, `MISSION_COMPLETED`, `MISSION_FAILED`, `MISSION_RESTARTED`).
- Every state transition emits the corresponding event(s) so **Audio**, **Captions**, **Spoken Feedback**, and **UI** react independently without coupling.

### 3.2 Key State Transitions
1. `ROLE_ASSIGNMENT` → `MISSION_BRIEFING`: `START_MISSION` → emits `MISSION_STARTED`.
2. `MISSION_BRIEFING` → `RADIO_RIDDLE`: `ADVANCE_TO_RIDDLE` → emits `RIDDLE_PRESENTED`.
3. `RADIO_RIDDLE` → `JUNCTION`: `ENTER_JUNCTION` (or `SOLVE_RIDDLE` → emits `RIDDLE_SOLVED`).
4. `JUNCTION`:
   - `SCOUT_PATH(pathId)`: Deducts scouting time cost, marks path scouted, adds clue → emits `PATH_SCOUTED`, `AUDIO_CLUE_TRIGGERED`, `TIMER_UPDATED`.
   - `REVIEW_CLUE(clueId)`: Re-triggers clue for replay → emits `CLUE_REVIEWED`, `AUDIO_CLUE_TRIGGERED`.
   - `PROPOSE_ROUTE(role, pathId)`: Sets `routeDecision` → emits `ROUTE_PROPOSED`, transitions to `BOTH_PLAYERS_CONFIRM`.
5. `BOTH_PLAYERS_CONFIRM`:
   - `CONFIRM_ROUTE(role)`: Adds `role` to `confirmedBy`. When both roles confirm → emits `ROUTE_CONFIRMED`, transitions to `NAVIGATE_OBSTACLE`.
   - `CANCEL_ROUTE`: Returns to `JUNCTION`.
6. `NAVIGATE_OBSTACLE` → `DELIVER_MEDICINE` → `MISSION_SUCCESS` (if safe route & time > 0) or `MISSION_FAILURE` (if unsafe route or `timeRemainingSeconds <= 0`) → emits `MISSION_COMPLETED` or `MISSION_FAILED`.
7. `MISSION_SUCCESS` / `MISSION_FAILURE` → `MISSION_BRIEFING`: `RESTART_MISSION` → emits `MISSION_RESTARTED`.

---

## 4. Module Dependencies

```text
types/index.ts (no dependencies)
   ▲
   ├── game/data/ (depends on types)
   ├── game/events/ (depends on types)
   ├── game/systems/ (depends on types, game/data)
   └── game/core/ (depends on types, game/data, game/events, game/systems)
          ▲
          └── lib/session/ (wraps game/core actions & events)
                 ▲
                 ├── lib/audio/ (subscribes to game/events)
                 ├── lib/accessibility/ (subscribes to game/events)
                 └── components/* (dispatches actions via session, renders state)
```

**Rule:** `game/core/` and `game/systems/` never import from `components/`, `lib/audio/`, `lib/accessibility/`, or Three.js.

---

## 5. Interfaces & Testing Requirements

### 5.1 Core Interfaces
- `GameAction`: Discriminated union of all valid player/system actions (`START_MISSION`, `SOLVE_RIDDLE`, `SCOUT_PATH`, `REVIEW_CLUE`, `PROPOSE_ROUTE`, `CONFIRM_ROUTE`, `TICK_TIMER`, `SEND_MESSAGE`, `RESTART_MISSION`).
- `SessionAdapter`:
  - `getState(): GameState`
  - `dispatch(action: GameAction): void`
  - `subscribe(listener: (state: GameState) => void): () => void`
  - `sendMessage(senderRole: PlayerRole, text: string): void`

### 5.2 Testing Requirements
- **Unit tests (pure logic):**
  - State transitions for every `MissionPhase`.
  - Scouting time deduction and `timeRemainingSeconds <= 0` triggering `MISSION_FAILED`.
  - Shared confirmation rule (both `blind-pathfinder` and `deaf-explorer` must confirm before `NAVIGATE_OBSTACLE`).
  - `game/events/` pub/sub delivery and cleanup.
- **Integration tests:**
  - Full end-to-end mission run in `LocalSession` (start → riddle → scout → propose → confirm → deliver → restart).
  - Verify every critical event produces both audio-clue/spoken metadata and caption/text metadata.

---

## 6. Implementation Priority (One Complete Playable Mission)

1. **Phase 1 — Contracts & Data:** Finalize `types/index.ts` and `game/data/` (fixed riddle, 3 paths, 3 clues, timer config).
2. **Phase 2 — Event Bus & Systems:** Implement `game/events/` and `game/systems/` (timer, scouting, route decision).
3. **Phase 3 — Core State Machine & Local Session:** Implement `game/core/` reducer/engine and `lib/session/LocalSession.ts`.
4. **Phase 4 — Accessible UI & Audio/Caption Wiring:** Connect `app/game/page.tsx` with semantic controls, live-region captions, and Web Audio/TTS.
5. **Phase 5 — Multiplayer Session (Optional):** Add `MultiplayerSession` over WebSocket using the exact same `SessionAdapter` interface.

---

## 7. What Can Be Mocked Initially

- **Multiplayer backend:** Mocked via `LocalSession` (single browser with role-switcher between Player A and Player B).
- **3D environment:** Mocked/stubbed with accessible semantic path cards and keyboard controls before Three.js scene integration.
- **Audio assets:** Mocked with Web Audio API synthesized tones or placeholder `.mp3`/`.wav` files while keeping `EnvironmentalClue.audioAsset` paths intact.
- **Speech-to-Text (STT):** Mocked/omitted initially; keyboard text input + quick messages serve as the primary reliable channel.
