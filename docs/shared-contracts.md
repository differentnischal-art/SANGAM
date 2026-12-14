# SANGAM — Shared Contracts

This document defines the shared TypeScript types, event names, and module boundaries referenced by `architecture.md`.

All modules must import shared types from `@/types` (`types/index.ts`) rather than duplicating definitions.

## Roles

- `blind-pathfinder` — Player A
- `deaf-explorer` — Player B

## Paths

- `river-trail`
- `wooden-bridge`
- `mountain-trail`

## Core Events (`GameEventType`)

- `MISSION_STARTED`
- `RIDDLE_PRESENTED`
- `RIDDLE_SOLVED`
- `PATH_SCOUTED`
- `AUDIO_CLUE_TRIGGERED`
- `CLUE_REVIEWED`
- `ROUTE_PROPOSED`
- `ROUTE_CONFIRMED`
- `TIMER_UPDATED`
- `MISSION_COMPLETED`
- `MISSION_FAILED`
- `MISSION_RESTARTED`

## Phase 1 clue-sharing contract

`EnvironmentalClue.targetRole` is the only role that receives an exclusive clue by default. The game state owns an explicit `sharedClueIds: string[]`; a future reducer may add an id only after validating a `SHARE_CLUE` action from the discovering player. The other role can then use `REVIEW_CLUE` to receive that clue in its accessible representation. Exclusive clues are never implicitly shared.

All actions carry `playerId`, `role`, and `timestamp` through `ActionContext`. This keeps identity and role validation server-authoritative without coupling the contracts to a transport. Persistence is intentionally outside the game/data boundary; Supabase variables are placeholders in `.env.example` for a future data-access layer.

## Phase 2 systems

`game/events/` provides a synchronous typed `GameEventBus`. `game/systems/timer.ts` derives elapsed and remaining time from timestamps, pause state, accumulated pause time, and penalties; it does not use browser intervals. `scouting.ts` and `route-decision.ts` are immutable state transformations that validate action identity, role, connection, phase, and route agreement. They do not own the Phase 3 reducer or session lifecycle.

## Phase 3 core and local session

`game/core/` now owns the pure reducer, central action validation, deterministic mission transitions, timeout/failure handling, role-scoped projections, and event publication through the Phase 2 bus. Invalid actions return `{ valid: false, reason }` without a state and do not mutate the input. `getVisibleStateForRole` exposes only discovered clues for the requested role plus explicitly shared clue ids.

`lib/session/` provides the transport-neutral `SessionAdapter` and in-memory `LocalSession`. It maintains two temporary player identities, role switching, projected subscriptions, message dispatch, and the shared event bus. It contains no game rules; a future multiplayer adapter can dispatch the same `GameAction` values through the same core entry points.

## Module Ownership

- `components/environment/`: 3D scene, terrain, paths, landmarks, movement.
- `game/`: Mission state, rules, event dispatcher, data, systems (timer, scouting, route decision).
- `lib/audio/` & `components/audio/`: Environmental sound playback, clue selection, volume/mix.
- `lib/accessibility/` & `components/accessibility/`: Captions, spoken announcements, keyboard helpers, preferences.
- `components/communication/`: Text chat, quick messages, optional speech adapters.
- `lib/session/` & `components/session/`: Session adapter (`LocalSession` default, optional `MultiplayerSession`).
