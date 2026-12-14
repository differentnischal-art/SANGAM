# SANGAM — Core Game Engine Implementation Plan

**Mission:** The Lost Path  
**Related documents:** [prd.md](../prd.md), [architecture.md](../architecture.md), [shared-contracts.md](./shared-contracts.md)  
**Status:** Phase 3 implemented; awaiting approval before Phase 4

---

## 1. Core Modules & Responsibilities

All modules live under `game/`, `lib/`, and `types/` as defined in `architecture.md`:

| Module | Path | Responsibilities | Must Not Own |
|---|---|---|---|
| **Shared Types** | `types/index.ts` | Canonical types for roles, paths, events, clues, messages, and state | Business logic or UI state |
| **Game Data** | `game/data/` | Static mission config: radio riddle, outdated map landmarks, 3 paths, role-specific environmental clues, timer/scouting costs | Runtime state or audio/UI rendering |
| **Game Events** | `game/events/` | Typed event bus (`emit`, `subscribe`, `unsubscribe`) decoupling gameplay from audio, captions, and UI | Direct DOM, Web Audio, or 3D scene calls |
| **Game Core** | `game/core/` | Pure deterministic mission state machine, action validation, role-scoped state projection, and win/loss evaluation | Network transport, 3D movement, or TTS |
| **Game Systems** | `game/systems/` | Pure subsystems: `timerSystem` (timestamp-based), `scoutingSystem`, `routeDecisionSystem` | Direct React/Three.js dependencies |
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
- `playerId: string`
- `role: PlayerRole`
- `connected: boolean`
- `ready: boolean`
- `lastActiveAt: number` (epoch ms)
- `currentPathFocus: PathId | null`
- `confirmedRoute: PathId | null`
- `discoveredClueIds: string[]` (only clues visible to this player's role)

### 2.3 Game State (`GameState`)
- `missionId: string` (`"the-lost-path"`)
- `phase: MissionPhase`
- `sessionMode: SessionMode` (`"local"` | `"multiplayer"`)
- `activeLocalRole: PlayerRole` (used in Local Demo mode to switch perspectives)
- `players: Record<PlayerRole, PlayerState>`
- `timer: { missionStartedAt: number | null; totalDurationSeconds: number; penaltySeconds: number; pausedAt: number | null; accumulatedPauseMs: number }`
- `riddleSolved: boolean`
- `scoutedPaths: Record<PathId, boolean>`
- `clues: EnvironmentalClue[]` (each tagged with `targetRole: PlayerRole`)
- `routeDecision: RouteDecision | null`
- `messages: GameMessage[]`
- `outcomeReason: string | null`

---

## 3. Complementary Clues & Role-Based Visibility

- **Complementary clue design:**
  - `blind-pathfinder` receives **audio/spatial clues** (e.g., water flow intensity, bridge creaking, distant rockfall).
  - `deaf-explorer` receives **visual/map clues** (e.g., outdated map markings, terrain landmarks, visual structural signs).
  - Neither role's clues alone are sufficient to reliably identify the safe route; **both roles' information is required** to complete the mission.
- **Strict role-based visibility:**
  - `getVisibleStateForRole(state, role)` filters `clues` and `discoveredClueIds` so each player only sees clues belonging to their own role, plus any clues explicitly shared by the partner.
  - The engine **never automatically exposes** another role's exclusive clues.
  - **Intentional clue sharing:** A player can dispatch `SHARE_CLUE(clueId)` for a clue they have discovered. This marks the clue as intentionally shared (`sharedClueIds`), allowing the receiving player to inspect and replay it via `REVIEW_CLUE(clueId)` in their own accessible format (captions/text for `deaf-explorer`, spoken description/audio for `blind-pathfinder`).

---

## 4. Timer, Event System & State Transitions

### 4.1 Timestamp-Based Timer (`timerSystem`)
- Browser `setInterval` is **never** the source of truth.
- Remaining time is computed deterministically from timestamps:
  - `elapsedSeconds = Math.floor((now - missionStartedAt - accumulatedPauseMs) / 1000)`
  - `timeRemainingSeconds = Math.max(0, totalDurationSeconds - elapsedSeconds - penaltySeconds)`
- Scouting a path adds to `penaltySeconds` rather than mutating a local counter.
- `now` is passed into pure functions so server-authoritative multiplayer and unit tests produce identical results.

### 4.2 Event System (`game/events/`)
- Synchronous, typed pub/sub dispatcher keyed by `GameEventType` (`MISSION_STARTED`, `RIDDLE_PRESENTED`, `RIDDLE_SOLVED`, `PATH_SCOUTED`, `AUDIO_CLUE_TRIGGERED`, `CLUE_REVIEWED`, `ROUTE_PROPOSED`, `ROUTE_CONFIRMED`, `TIMER_UPDATED`, `MISSION_COMPLETED`, `MISSION_FAILED`, `MISSION_RESTARTED`).

### 4.3 Key State Transitions & Shared Route Confirmation
1. `ROLE_ASSIGNMENT` → `MISSION_BRIEFING`: `START_MISSION` (requires both players `ready` and `connected`) → sets `missionStartedAt`, emits `MISSION_STARTED`.
2. `MISSION_BRIEFING` → `RADIO_RIDDLE`: `ADVANCE_TO_RIDDLE` → emits `RIDDLE_PRESENTED`.
3. `RADIO_RIDDLE` → `JUNCTION`: `ENTER_JUNCTION` (or `SOLVE_RIDDLE` → emits `RIDDLE_SOLVED`).
4. `JUNCTION`:
   - `SCOUT_PATH(pathId)`: Adds scouting `penaltySeconds`, marks path scouted, unlocks role-specific clue(s) → emits `PATH_SCOUTED`, `AUDIO_CLUE_TRIGGERED`, `TIMER_UPDATED`.
   - `REVIEW_CLUE(clueId)`: Re-triggers clue for the requesting role → emits `CLUE_REVIEWED`, `AUDIO_CLUE_TRIGGERED`.
   - `PROPOSE_ROUTE(role, pathId)`: Sets `routeDecision = { proposedBy: role, pathId, confirmedBy: [] }`. **Any proposal change resets previous confirmations (`confirmedBy: []`) and `players[*].confirmedRoute = null`.** Emits `ROUTE_PROPOSED`, transitions to `BOTH_PLAYERS_CONFIRM`.
5. `BOTH_PLAYERS_CONFIRM`:
   - `CONFIRM_ROUTE(role, pathId)`: Valid only if `action.playerId === state.players[action.role].playerId`, `pathId === routeDecision.pathId`, and both players are `connected`. A player can only confirm using their own identity and role. Adds `role` to `confirmedBy`. When **both** `blind-pathfinder` and `deaf-explorer` have confirmed the same `pathId` → emits `ROUTE_CONFIRMED`, transitions to `NAVIGATE_OBSTACLE`.
   - `PROPOSE_ROUTE` with a different `pathId` resets `confirmedBy` to `[]`.
   - `CANCEL_ROUTE`: Returns to `JUNCTION` and resets `confirmedBy`.
6. `NAVIGATE_OBSTACLE` → `DELIVER_MEDICINE` → `MISSION_SUCCESS`:
   - `COMPLETE_OBSTACLE`: Required in `NAVIGATE_OBSTACLE` before advancing to `DELIVER_MEDICINE` (if unsafe route or `timeRemainingSeconds <= 0`, transitions to `MISSION_FAILURE`).
   - `DELIVER_MEDICINE`: Required in `DELIVER_MEDICINE` to reach `MISSION_SUCCESS` (if `timeRemainingSeconds > 0`), emitting `MISSION_COMPLETED`.

---

## 5. Failure, Restart, Invalid-Action & Disconnection Handling

- **Failure:** Triggered when `timeRemainingSeconds <= 0` or an unsafe route is confirmed and navigated. Transitions to `MISSION_FAILURE` with a clear `outcomeReason` accessible via both text and speech.
- **Restart:**
  - **Permissions:** Either connected player may trigger `RESTART_MISSION` from `MISSION_SUCCESS` or `MISSION_FAILURE` (and in `LocalSession` at any time).
  - **Consistent reset:** `RESTART_MISSION` resets `phase` to `MISSION_BRIEFING`, clears `scoutedPaths`, `sharedClueIds`, `routeDecision`, `messages`, `outcomeReason`, resets all `players` (`ready: false`, `currentPathFocus: null`, `confirmedRoute: null`, `discoveredClueIds: []`), resets `timer` (`missionStartedAt: now`, `penaltySeconds: 0`, `pausedAt: null`, `accumulatedPauseMs: 0`), and emits `MISSION_RESTARTED`.
- **Invalid-action handling:** Pure action validation (`validateAction(state, action, now)`) returns `{ valid: false, reason }` without mutating state (e.g., confirming a mismatched `pathId`, confirming with a mismatched `playerId`/role, scouting when not in `JUNCTION`, or acting while disconnected).
- **Disconnected-player handling:**
  - Disconnecting **either** player (`connected: false`) pauses the **entire mission timer** (`pausedAt = now`, if not already paused) and blocks `START_MISSION`, `CONFIRM_ROUTE`, `COMPLETE_OBSTACLE`, and `DELIVER_MEDICINE` until both players are `connected: true`.
  - On reconnect (once **both** players are `connected: true`), `accumulatedPauseMs += now - pausedAt`, `pausedAt = null`, the timer resumes from the exact remaining time, and the reconnecting player receives their role-filtered state snapshot.

---

## 6. Module Dependencies & Multiplayer Reusability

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
                 └── components/* (dispatches actions via session, renders role-filtered state)
```

- **Server-authoritative multiplayer readiness:** All `GameAction` payloads include `{ playerId, role, timestamp }`, and `game/core/` is a pure deterministic reducer. A future FastAPI/WebSocket server or Node authoritative host can run the exact same validation and state transitions without changing `GameAction` or `SessionAdapter`.

---

## 7. Interfaces & Testing Requirements

### 7.1 Core Interfaces
- `GameAction`: Discriminated union (`START_MISSION`, `SET_PLAYER_READY`, `SOLVE_RIDDLE`, `SCOUT_PATH`, `REVIEW_CLUE`, `SHARE_CLUE`, `PROPOSE_ROUTE`, `CONFIRM_ROUTE`, `CANCEL_ROUTE`, `TICK_TIMER`, `SET_PLAYER_CONNECTION`, `SEND_MESSAGE`, `RESTART_MISSION`).
- `SessionAdapter`:
  - `getState(role?: PlayerRole): GameState`
  - `dispatch(action: GameAction): ActionResult`
  - `subscribe(listener: (state: GameState) => void): () => void`
  - `sendMessage(senderRole: PlayerRole, text: string): void`

### 7.2 Unit & Integration Tests
- State transitions for every `MissionPhase` and invalid-action rejection.
- Timestamp-based timer calculation, scouting penalty deduction, pause/resume on disconnect, and `timeRemainingSeconds <= 0` failure.
- Route proposal change resetting `confirmedBy` and `confirmedRoute`.
- Full end-to-end `LocalSession` mission run.

### 7.3 Acceptance Tests (Proving Both Roles Are Essential)
1. **Solo confirmation blocked:** A single player proposing and confirming a route cannot advance past `BOTH_PLAYERS_CONFIRM` without the second player's confirmation.
2. **Clue isolation enforced:** `getVisibleStateForRole(state, "blind-pathfinder")` never contains `deaf-explorer` visual/map clues, and vice versa.
3. **Complementary dependency:** Neither role's isolated clue set is sufficient to distinguish the safe route; both roles must scout/share findings and confirm the same route to reach `MISSION_SUCCESS`.

---

## 8. Implementation Priority & Initial Mocks

1. **Phase 1 — Contracts & Data:** Finalize `types/index.ts` and `game/data/` (riddle, 3 paths, role-tagged clues, timer config).
2. **Phase 2 — Event Bus & Systems:** Implement `game/events/` and `game/systems/` (timestamp timer, scouting, route decision).
3. **Phase 3 — Core State Machine & Local Session:** Implement `game/core/` reducer/validator/role-projection and `lib/session/LocalSession.ts`.
4. **Phase 4 — Accessible UI & Audio/Caption Wiring:** Connect `app/game/page.tsx` with semantic controls, live-region captions, and Web Audio/TTS.
5. **Phase 5 — Multiplayer Session (Optional):** Add `MultiplayerSession` over WebSocket using the same `SessionAdapter` and `GameAction` contracts.

**Initial Mocks:** `LocalSession` (single-browser role switcher), semantic path controls before 3D, Web Audio synthesized tones/placeholders, and keyboard text/quick messages before optional STT.
