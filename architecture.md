# SANGAM — The Lost Path
## Software Architecture & Development Workflow

**Status:** Initial implementation guide  
**Related document:** `prd.md`  
**Product principle:** Different perspectives. One shared goal.  
**Architecture goal:** Keep the first playable mission small, accessible, modular and reliable so multiple developers and coding agents can work without constantly editing the same files.

> This document defines the intended architecture and workflow. Confirm the actual repository, installed dependencies and existing code before implementing or changing the structure. Do not replace working code just to match this document.

---

## 1. Product and architecture overview

SANGAM is a cooperative accessibility game intended to be played by a real blind player and a real Deaf player.

- The blind player must be able to understand and play without depending on visual information.
- The Deaf player must be able to understand and play without depending on audio information.
- Both players receive useful, complementary information and make meaningful decisions.
- Essential information must never be available through only one sensory channel.

The first release is one complete mission: **The Lost Path**. Two players interpret a radio riddle and an outdated map, scout three paths, communicate, select a route and deliver medicine to a village affected by a landslide.

### Architecture priorities

1. Complete playable mission before visual polish.
2. Accessibility is part of the core architecture, not a final add-on.
3. Local demo mode must work without a backend.
4. Multiplayer is optional and must not block the local prototype.
5. Keep modules independent and interfaces explicit.
6. Avoid unnecessary AI, cloud services, databases and dependencies.

---

## 2. Recommended technology direction

Use the following as the default direction, but inspect the repository before installing or replacing anything.

| Area | Preferred direction | Notes |
|---|---|---|
| Application | Next.js + TypeScript | Main app, routing and UI |
| Game world | Three.js / React Three Fiber | Use only if stable and performant |
| Interface | Semantic HTML + CSS | Menus, map, chat, captions, settings and status |
| Audio | Web Audio API / Three.js audio | Environmental clues, speech and adjustable audio |
| Accessibility | Keyboard support, semantic controls, screen-reader testing, captions | Must be built into each module |
| Local state | React state/context or a small existing state solution | Keep prototype state simple |
| Multiplayer | Optional FastAPI + WebSocket | Add only after local gameplay works |
| Deployment | Vercel frontend; WebSocket-capable backend host if needed | Configure HTTPS/WSS and environment variables |

Do not add a backend merely because the final game may support multiplayer. The first complete prototype should run locally with no network dependency.

### Technical fallback

If the 3D implementation becomes unstable or too slow:
1. Simplify models, lighting, shadows and effects.
2. Replace complex assets with simple geometry or lightweight static assets.
3. Use a 2.5D/isometric implementation if necessary.
4. Preserve an interactive environment and all accessibility interactions. Do not replace the game with a static image or video.

---

## 3. High-level system architecture

```text
                 SANGAM APPLICATION
                         |
        +----------------+----------------+
        |                |                |
   Game Interface    Game World       Accessibility
        |                |                |
  Menus / Map       Movement /        Screen-reader
  Chat / Captions   Junction /        output / Speech
  Timer / Status    Paths / Objects   Captions / Keyboard
        |                |                |
        +----------------+----------------+
                         |
                  GAMEPLAY CORE
                         |
        +----------------+----------------+
        |                |                |
   Mission State     Game Events     Communication
   Riddle / Timer    Scouting        Text / Quick messages
   Route / Outcome   Clue triggers   Optional voice tools
                         |
                SESSION ADAPTER
                   /         \
             Local Demo    Multiplayer
             (default)     (optional)
                              |
                         WebSocket API
```

### Main design rule

Gameplay logic must not depend directly on the 3D scene, audio output, captions or network connection.

For example, the gameplay core should emit a `PATH_SCOUTED` event. The audio module can play the relevant clue, the caption module can display its text equivalent, and the game UI can update the scouting status. This keeps the same game event accessible through different channels.

---

## 4. Suggested project folder structure

Adapt this to the existing repository. Do not move or rename existing files without checking their imports and build first.

```text
sangam/
├── app/
│   ├── page.tsx                    # Main menu / entry point
│   ├── game/
│   │   └── page.tsx                # Game screen
│   └── settings/
│       └── page.tsx                # Accessibility settings
│
├── components/
│   ├── ui/                         # Shared buttons, dialogs, panels
│   ├── environment/                # Scene, terrain, paths, landmarks
│   ├── gameplay/                   # Riddle, map, scouting, route choice
│   ├── audio/                      # Audio controls and clue playback UI
│   ├── accessibility/              # Captions, announcements, preferences
│   ├── communication/              # Chat and quick messages
│   └── session/                    # Local demo / multiplayer status
│
├── game/
│   ├── core/                       # Mission state and game rules
│   ├── events/                     # Event names and event dispatcher
│   ├── data/                       # Paths, clues, riddle and mission config
│   └── systems/                    # Timer, scouting and route decision
│
├── hooks/                          # Reusable React hooks
├── lib/
│   ├── accessibility/              # Speech, announcements, keyboard helpers
│   ├── audio/                      # Audio engine and sound definitions
│   └── session/                    # Session adapter and local implementation
│
├── types/                          # Shared TypeScript types
├── public/
│   ├── audio/
│   ├── images/
│   └── models/
│
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   └── shared-contracts.md
│
├── .env.example
├── README.md
└── package.json
```

This is a suggested logical separation, not a requirement to create every folder immediately. Create folders when the corresponding feature is implemented.

---

## 5. Core modules and ownership boundaries

### 5.1 Environment module

**Owns:**
- Low-poly Himalayan environment.
- Junction, three paths, river, bridge, rocks, trees and destination.
- Character visuals, camera and movement.
- Path landmarks and interaction zones.

**Must expose:**
- Player movement/interaction state needed by gameplay.
- A way for gameplay to identify which path is being approached or selected.
- Landmark identifiers that match the map and mission data.

**Must not own:**
- Mission rules, timer decisions, route correctness or communication logic.

### 5.2 Gameplay module

**Owns:**
- Mission state and progression.
- Radio riddle and outdated-map logic.
- Scouting rules and time cost.
- Route proposals and shared confirmation.
- Obstacle, medicine delivery, success, failure and restart.

**Must expose:**
- Typed game events and current mission state.
- Available actions for each player.
- Clear state changes for the interface and accessibility modules.

**Must not own:**
- Direct audio playback, caption rendering or 3D model implementation.

### 5.3 Audio module

**Owns:**
- Environmental sound playback.
- Audio clue selection and replay.
- Volume and speech/audio settings.
- Optional spatial audio.

**Must expose:**
- A stable function or event subscription for playing a clue.
- A way to stop, replay and adjust audio.

**Must not be the only source of critical game information.** Every meaningful clue must also have a text/caption equivalent.

### 5.4 Accessibility module

**Owns:**
- Captions and sound descriptions.
- Spoken announcements and text-to-speech integration.
- Screen-reader-friendly status updates.
- Keyboard navigation and accessible focus behaviour.
- Accessibility preferences such as text size, contrast, caption display and speech rate.

**Requirements:**
- Use semantic HTML controls for menus and forms.
- Announce important state changes without repeatedly interrupting the player.
- Avoid duplicate or overlapping speech announcements.
- Keep all essential actions keyboard accessible.
- Provide non-visual path selection and confirmation.
- Provide readable equivalents for all speech and meaningful environmental audio.

### 5.5 Communication module

**Owns:**
- Text chat and quick messages.
- Message history.
- Optional speech-to-text and text-to-speech adapters.

**Fallback:**
- Text entry and quick messages must work without speech recognition.
- Messages sent by the Deaf player must be available to the blind player through accessible spoken output or a screen reader.
- Messages sent by the blind player must be readable by the Deaf player.
- Do not make a cloud AI service mandatory for communication.

### 5.6 Session module

Expose a common session interface so gameplay does not need to know whether it is running locally or online.

- `LocalSession`: default for prototype and fallback.
- `MultiplayerSession`: optional WebSocket implementation.

Both implementations should support the same core operations: send a game action, receive game events, send a chat message and observe connection/session status.

---

## 6. Shared game state and event contracts

Before feature branches are created, agree on common names and data shapes in `docs/shared-contracts.md`. All developers and coding agents must use those contracts rather than inventing their own event names.

### Suggested event names

```ts
export type GameEventType =
  | "MISSION_STARTED"
  | "RIDDLE_PRESENTED"
  | "RIDDLE_SOLVED"
  | "PATH_SCOUTED"
  | "AUDIO_CLUE_TRIGGERED"
  | "CLUE_REVIEWED"
  | "ROUTE_PROPOSED"
  | "ROUTE_CONFIRMED"
  | "TIMER_UPDATED"
  | "MISSION_COMPLETED"
  | "MISSION_FAILED"
  | "MISSION_RESTARTED";
```

### Suggested shared types

```ts
export type PlayerRole = "blind-pathfinder" | "deaf-explorer";

export type PathId = "river-trail" | "wooden-bridge" | "mountain-trail";

export interface GameMessage {
  id: string;
  senderRole: PlayerRole;
  text: string;
  createdAt: number;
}

export interface EnvironmentalClue {
  id: string;
  pathId: PathId;
  audioAsset?: string;
  caption: string;
  spokenDescription: string;
}

export interface RouteDecision {
  proposedBy: PlayerRole;
  pathId: PathId;
  confirmedBy: PlayerRole[];
}
```

These are starting examples. Review and finalise them with the actual gameplay implementation before treating them as permanent APIs. Keep shared types in one location and import them; do not duplicate definitions in feature modules.

### Event handling rule

One gameplay event may have multiple accessible outputs:

```text
PATH_SCOUTED
     |
     +--> Audio module: play environmental clue
     |
     +--> Caption module: show sound description
     |
     +--> Spoken feedback: announce clue availability
     |
     +--> Gameplay UI: update scouting history
```

Do not encode the game outcome only inside an audio or visual component.

---

## 7. Accessibility and information flow

Accessibility must be considered for every important event.

| Information/event | Blind player's access | Deaf player's access |
|---|---|---|
| Mission briefing | Spoken output / screen reader | Readable text |
| Radio riddle | Audio and accessible text | Captions / readable text |
| Map landmarks | Structured spoken descriptions | Visual map and labels |
| Environmental clue | Audio plus spoken description | Caption plus visual/text indicator |
| Path selection | Keyboard-accessible spoken options | Visible controls and text labels |
| Timer | Spoken updates, adjustable frequency | Persistent visual/text timer |
| Chat | Screen reader / text-to-speech | Text chat |
| Mission result | Spoken result | Visible text result |

Do not assume stereo audio alone is accessible to every blind player. Do not assume colour or icons alone are accessible to every Deaf player. Provide clear text and spoken equivalents for critical information.

---

## 8. Mission state flow

```text
MAIN_MENU
   |
ACCESSIBILITY_SETUP
   |
ROLE_ASSIGNMENT / LOCAL_DEMO
   |
MISSION_BRIEFING
   |
RADIO_RIDDLE + OLD_MAP
   |
JUNCTION
   |
SCOUT_PATHS <----> REVIEW_CLUES
   |
DISCUSS_AND_PROPOSE_ROUTE
   |
BOTH_PLAYERS_CONFIRM
   |
NAVIGATE_OBSTACLE
   |
DELIVER_MEDICINE
   |
MISSION_SUCCESS / MISSION_FAILURE
   |
REPLAY
```

The riddle can provide an advantage by helping players identify a suspected route. It must not reveal the complete answer. Players who do not solve it can scout more paths at a time cost.

---

## 9. Local demo and multiplayer

### Local demo mode — required first

- One browser/device can switch between Player A and Player B interfaces.
- The same gameplay core and event contracts are used as in multiplayer.
- It must not require a server, account or network connection.
- Clearly label the mode as a development/demo fallback.
- It is not a replacement for testing with two real participants.

### Multiplayer — optional after the local mission works

- Use a room code and lightweight WebSocket synchronisation if time allows.
- Synchronise mission state, scouting events, route proposals/confirmation and chat.
- Validate incoming messages and handle disconnects.
- Keep the local session implementation available if the network fails.
- Do not allow backend failure to prevent local play.

---

## 10. Git branch and team development workflow

### Agreed approach: prototype in `dev` first, then parallel feature branches

The project will not begin with every developer building separate incomplete pieces. The project owner first creates a working foundation and a complete playable prototype in `dev`. Once the architecture and module boundaries are clear, friends can branch from that shared foundation and improve separate modules in parallel.

### Branch structure

```text
main
└── dev
    ├── feature/environment
    ├── feature/gameplay
    └── feature/audio-accessibility
```

There are five branches total: `main`, `dev` and three feature branches.

### Branch responsibilities

| Branch | Owner | Responsibility |
|---|---|---|
| `main` | Project owner | Stable, tested release only |
| `dev` | Project owner | Prototype, integration, shared interfaces and testing |
| `feature/environment` | Friend / assigned agent | Scene, terrain, characters, movement and visual improvements |
| `feature/gameplay` | Friend / assigned agent | Riddle, map, scouting, timer, route choice and mission flow |
| `feature/audio-accessibility` | Friend / assigned agent | Environmental audio, captions, spoken feedback and accessibility improvements |

If multiplayer becomes a substantial task, add a separate `feature/multiplayer` branch only when needed. Do not create extra branches without a clear owner and scope.

### Phase A — Project owner builds the prototype in `dev`

1. Create the GitHub repository with `main`.
2. Create and push `dev`.
3. Work on `dev` using Antigravity.
4. Build a complete end-to-end local mission, even if visuals are simple.
5. Include the basic environment, movement, riddle, map, scouting, clues, route decision, mission ending and local demo mode.
6. Add the initial shared TypeScript types/events and document the module boundaries.
7. Test the complete flow and ensure the production build works.
8. Commit and push the working foundation to GitHub.

**Do not start parallel feature branches before there is a stable foundation and clear module ownership.** The first prototype is a starting point for collaboration, not a requirement to polish every feature before friends join.

### Phase B — Create feature branches from the latest `dev`

Once the foundation is ready:

1. Update local `dev` from GitHub.
2. Create each feature branch from that latest `dev`.
3. Push the branches and assign one owner to each.
4. Give each friend the PRD, this architecture document and their specific task.
5. Each friend works only on their assigned branch and opens a Pull Request into `dev`.

Example commands:

```bash
# Ensure dev is current
git checkout dev
git pull origin dev

# Create environment branch from dev
git checkout -b feature/environment
git push -u origin feature/environment

# Return to dev and create gameplay branch
git checkout dev
git checkout -b feature/gameplay
git push -u origin feature/gameplay

# Return to dev and create audio/accessibility branch
git checkout dev
git checkout -b feature/audio-accessibility
git push -u origin feature/audio-accessibility
```

### Phase C — Work in parallel

After branches are created:
- The project owner can continue work and integration in `dev`.
- Friends can independently improve their assigned feature branches.
- Each branch should have clear file ownership.
- Avoid multiple people/agents editing the same shared files at the same time.
- Changes to shared types or contracts must be discussed and reviewed before merging.
- Keep commits small and descriptive.

### Phase D — Keep feature branches up to date

A feature branch is a snapshot of `dev` from the day it was created. It does not automatically receive later changes from `dev`.

When the owner has added important changes to `dev`, the feature developer should bring those changes into their branch:

```bash
git fetch origin
git checkout feature/environment
git merge origin/dev
```

Resolve conflicts carefully, run the build and test the feature, then push the branch. Use the same process for the other feature branches. If the team prefers rebasing and everyone understands it, agree on that workflow first; do not mix merge and rebase habits without coordination.

### Phase E — Review and integrate

1. Open a Pull Request from each feature branch into `dev`.
2. Review changed files and check for overlapping work.
3. Run the production build and test the complete mission after each important merge.
4. Fix integration problems in `dev`.
5. Do not merge untested feature work directly into `main`.
6. When the integrated `dev` version is stable and the deployed game is tested, merge `dev` into `main`.

### Git safety rules

- Never use `main` for everyday development.
- Do not force-push shared branches.
- Do not commit secrets, API keys or `.env` files.
- Keep `.env.example` updated when environment variables are introduced.
- Pull the latest branch before starting work.
- One person/agent owns a feature branch at a time.
- Do not rewrite the entire project to add one feature.
- Run the build and relevant tests before opening a Pull Request.
- Communicate before changing shared contracts or moving shared files.

---

## 11. Coding-agent instructions

Every Antigravity or other coding-agent task should include these rules:

1. Read `PRD.md` and `ARCHITECTURE.md` before coding.
2. Inspect the current repository and branch; do not assume the folder structure or dependencies.
3. Work only on the assigned branch and feature scope.
4. Respect module ownership and shared contracts.
5. Do not modify another feature's files unless the task requires it and the owner agrees.
6. Do not introduce unnecessary dependencies, backend services or AI APIs.
7. Preserve existing working behaviour.
8. Make small, understandable changes.
9. Run lint/type checks/build where available and report the results honestly.
10. Summarise changed files, assumptions, tests and any remaining issues before finishing.

### Suggested task handoff format

```text
Branch:
Feature owner:
Goal:
Files/modules owned:
Shared interfaces/events used:
Out of scope:
Acceptance criteria:
Build/test commands:
```

---

## 12. Testing strategy

Test the mission in layers:

### Functional testing
- Start, pause, restart and finish the mission.
- Riddle and map are available.
- Each path can be scouted and produces the correct clue.
- Scouting time cost and timer behave correctly.
- Route proposal and shared confirmation work.
- Success and failure states are understandable.

### Accessibility testing
- Blind participant can navigate menus, understand objectives, access clues and select a path without sighted assistance.
- Deaf participant can understand all instructions and meaningful sound events without hearing.
- Both can communicate using accessible methods.
- Important announcements do not overlap or disappear too quickly.
- Controls are keyboard accessible.
- Test with actual blind and Deaf participants; automated tools alone are not enough.

### Technical testing
- Run the production build.
- Test on the target Intel-powered Windows laptop and intended browser.
- Test the deployed URL, not only localhost.
- Check audio playback, captions, keyboard controls and screen-reader behaviour.
- Confirm local demo mode still works when the backend is unavailable.

---

## 13. Definition of done

The first prototype is ready for team expansion when:
- The full mission can be completed from start to finish in local demo mode.
- The three paths, riddle, map, scouting clues, route decision and mission outcome work.
- The core modules have clear ownership and shared interfaces.
- Critical information has both non-visual and non-audio access paths.
- The production build succeeds.
- The project owner has pushed the working foundation to `dev`.
- Friends can clone the repository, check out their assigned branch and understand their task from the documentation.

The final release is ready only after integrated testing and real-user accessibility feedback.

---

## 14. Scope protection

Do not let architecture work delay the playable game. Do not add multiple missions, a large open world, combat, crafting, advanced physics, complex matchmaking, AI-generated story or mandatory cloud AI to the first prototype.

When choosing between a new feature and fixing a blocker for a blind or Deaf player, fix the accessibility blocker first.

**Final principle:** Build one complete, accessible mission in `dev`; establish clear module boundaries; then let friends improve separate feature branches and merge their tested work back into `dev`. Promote only the stable integrated version to `main`.
