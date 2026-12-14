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

## Module Ownership

- `components/environment/`: 3D scene, terrain, paths, landmarks, movement.
- `game/`: Mission state, rules, event dispatcher, data, systems (timer, scouting, route decision).
- `lib/audio/` & `components/audio/`: Environmental sound playback, clue selection, volume/mix.
- `lib/accessibility/` & `components/accessibility/`: Captions, spoken announcements, keyboard helpers, preferences.
- `components/communication/`: Text chat, quick messages, optional speech adapters.
- `lib/session/` & `components/session/`: Session adapter (`LocalSession` default, optional `MultiplayerSession`).
