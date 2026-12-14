"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { PATHS, RADIO_RIDDLE } from "@/game/data";
import { getTimeRemainingSeconds } from "@/game/systems/timer";
import { speak } from "@/lib/accessibility";
import { AudioCuePlayer } from "@/lib/audio";
import { LocalSession } from "@/lib/session";
import type { GameAction, GameState, PathId, PlayerRole } from "@/types";
import type { WorldObservation } from "./world-layout";
import { EXPLORER_START, getWorldObservation } from "./world-layout";

const WorldCanvas = dynamic(() => import("./WorldCanvas").then((module) => module.WorldCanvas), {
  ssr: false,
  loading: () => <div className="absolute inset-0 bg-[#152a35]" aria-label="Loading the storm mountain village" />,
});

const panel = "rounded-2xl border border-white/15 bg-slate-950/85 p-4 shadow-xl backdrop-blur-md";
const primaryButton = "inline-flex min-h-10 items-center justify-center rounded-lg bg-amber-400 px-3 py-2 text-sm font-bold text-slate-950 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-45";
const secondaryButton = "inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-500 bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:border-amber-300 disabled:cursor-not-allowed disabled:opacity-45";
const mutedButton = "inline-flex min-h-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-300 disabled:cursor-not-allowed disabled:opacity-45";

const INITIAL_OBSERVATION = getWorldObservation(EXPLORER_START[0], EXPLORER_START[2]);

export function WorldGameClient() {
  const session = useMemo(() => new LocalSession(), []);
  const audio = useMemo(() => new AudioCuePlayer(), []);
  const [role, setRole] = useState<PlayerRole>("deaf-explorer");
  const [state, setState] = useState<GameState>(() => session.getState("deaf-explorer"));
  const [now, setNow] = useState(() => Date.now());
  const [observation, setObservation] = useState<WorldObservation>(INITIAL_OBSERVATION);
  const [selectedPath, setSelectedPath] = useState<PathId>("wooden-bridge");
  const [message, setMessage] = useState("");
  const [announcement, setAnnouncement] = useState("The storm village is ready. The Deaf Explorer can use W A S D to move.");

  const announce = useCallback((text: string, speakIt = role === "blind-pathfinder") => {
    setAnnouncement(text);
    if (speakIt) speak(text);
  }, [role]);

  useEffect(() => session.subscribe(setState), [session]);

  useEffect(() => {
    const unsubscribeClue = session.events.subscribe("AUDIO_CLUE_TRIGGERED", (event) => {
      if (role !== "blind-pathfinder" || event.payload.role !== "blind-pathfinder") return;
      const clue = session.getState("blind-pathfinder").clues.find((item) => item.id === event.payload.clueId);
      if (!clue) return;
      const pan = clue.pathId === "river-trail" ? -0.8 : clue.pathId === "mountain-trail" ? 0.8 : 0;
      audio.playClue(clue, pan);
      if (role === "blind-pathfinder") announce(`${clue.spokenDescription} ${clue.discoveryHint}`);
    });
    const unsubscribeScout = session.events.subscribe("PATH_SCOUTED", (event) => announce(`${pathName(event.payload.pathId)} scouted. Evidence is ready for both players.`));
    const unsubscribeRoute = session.events.subscribe("ROUTE_CONFIRMED", () => announce("Both players confirmed the same route. Navigate to the hospital."));
    const unsubscribeSuccess = session.events.subscribe("MISSION_COMPLETED", () => announce("Mission success. Emergency medicine reached the hospital and village."));
    const unsubscribeFailure = session.events.subscribe("MISSION_FAILED", (event) => announce(`Mission failure. ${event.payload.reason}`));
    return () => { unsubscribeClue(); unsubscribeScout(); unsubscribeRoute(); unsubscribeSuccess(); unsubscribeFailure(); };
  }, [announce, audio, role, session]);

  useEffect(() => {
    const timerId = window.setInterval(() => {
      const timestamp = Date.now();
      setNow(timestamp);
      const current = session.getState(role);
      if (current.timer.missionStartedAt !== null && !["MISSION_SUCCESS", "MISSION_FAILURE"].includes(current.phase)) {
        const player = current.players[role];
        session.dispatch({ type: "TICK_TIMER", playerId: player.playerId, role, timestamp } satisfies GameAction);
      }
    }, 700);
    return () => window.clearInterval(timerId);
  }, [role, session]);

  useEffect(() => {
    const latest = state.messages.at(-1);
    if (role === "blind-pathfinder" && latest && latest.senderRole !== role) speak(`Message from the Explorer: ${latest.text}`);
  }, [role, state.messages]);

  const dispatch = useCallback((type: GameAction["type"], extra: Record<string, unknown> = {}) => {
    const current = session.getState(role);
    const player = current.players[role];
    const result = session.dispatch({ type, playerId: player.playerId, role, timestamp: Date.now(), ...extra } as GameAction);
    if (!result.valid) announce(result.reason ?? "That action is not available.");
    return result;
  }, [announce, role, session]);

  const switchRole = (nextRole: PlayerRole) => {
    setRole(nextRole);
    setState(session.switchRole(nextRole));
    const label = roleLabel(nextRole);
    setAnnouncement(`${label} interface selected.`);
    if (nextRole === "blind-pathfinder") speak(`${label} selected. Audio-only navigation interface.`);
  };

  const handleObservation = useCallback((next: WorldObservation) => {
    setObservation(next);
    if (next.hazard) {
      const warning = hazardText(next.hazard);
      setAnnouncement(`${warning}. ${next.landmark}. Hospital is ${next.directionToHospital}.`);
    } else {
      setAnnouncement(`${next.landmark}. Hospital is ${next.distanceToHospital.toFixed(0)} metres ${next.directionToHospital}.`);
    }
  }, []);

  const repeatGuidance = () => {
    const text = `${observation.landmark}. The hospital is ${observation.distanceToHospital.toFixed(0)} metres ${observation.directionToHospital}.`;
    announce(text, true);
    const pan = observation.directionToHospital.includes("west") ? -0.75 : observation.directionToHospital.includes("east") ? 0.75 : 0;
    audio.playDirectionalGuidance(pan, Boolean(observation.hazard));
  };

  const submitMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!message.trim()) return;
    dispatch("SEND_MESSAGE", { text: message.trim() });
    setMessage("");
  };

  const remaining = state.timer.missionStartedAt === null ? null : getTimeRemainingSeconds(state.timer, now);
  const atHospital = observation.zone === "hospital";

  return <main id="main-content" className={`relative min-h-screen overflow-hidden text-white ${role === "blind-pathfinder" ? "bg-[#080f14]" : "bg-[#152a35]"}`}>
    {role === "deaf-explorer" && <WorldCanvas onObservationChange={handleObservation} />}
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 sm:p-5">
      <header className="pointer-events-auto flex flex-wrap items-start justify-between gap-3">
        <div className={panel + " max-w-md"}>
          <Link href="/" className="text-sm font-semibold text-amber-300 hover:text-amber-200">← Main menu</Link>
          <p className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">SANGAM · The Lost Path</p>
          <h1 className="mt-1 text-2xl font-black">Medicine through the storm</h1>
          <p className="mt-2 text-sm text-slate-300">One Explorer moves through the shared village. One Navigator listens, guides and communicates.</p>
        </div>
        <div className={panel + " pointer-events-auto flex flex-wrap items-end gap-3"}>
          <RoleSwitcher role={role} onSwitch={switchRole} />
          <div aria-label="Mission timer" className="min-w-28"><p className="text-xs font-bold uppercase tracking-widest text-slate-400">Time</p><p className="text-2xl font-black tabular-nums text-amber-300" role="status">{remaining === null ? "—" : formatTime(remaining)}</p></div>
        </div>
      </header>

      <div className="pointer-events-auto mx-auto flex w-full max-w-7xl flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 flex-1 space-y-3">
          {role === "deaf-explorer" ? <ExplorerControlsHint observation={observation} /> : <NavigatorWorkspace observation={observation} onRepeat={repeatGuidance} onScout={(pathId) => dispatch("SCOUT_PATH", { pathId })} />}
          <MissionOverlay state={state} role={role} dispatch={dispatch} selectedPath={selectedPath} setSelectedPath={setSelectedPath} announce={announce} atHospital={atHospital} />
        </div>
        <CommunicationPanel state={state} role={role} message={message} setMessage={setMessage} submitMessage={submitMessage} dispatch={dispatch} />
      </div>
      <div className="sr-only" aria-live="assertive" aria-atomic="true">{announcement}</div>
    </div>
  </main>;
}

function RoleSwitcher({ role, onSwitch }: { role: PlayerRole; onSwitch: (role: PlayerRole) => void }) {
  return <fieldset><legend className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-400">Local player interface</legend><div className="flex gap-2">
    <button type="button" aria-pressed={role === "deaf-explorer"} className={role === "deaf-explorer" ? primaryButton : secondaryButton} onClick={() => onSwitch("deaf-explorer")}>Deaf Explorer</button>
    <button type="button" aria-pressed={role === "blind-pathfinder"} className={role === "blind-pathfinder" ? primaryButton : secondaryButton} onClick={() => onSwitch("blind-pathfinder")}>Blind Navigator</button>
  </div></fieldset>;
}

function ExplorerControlsHint({ observation }: { observation: WorldObservation }) {
  return <section className={panel + " max-w-md"} aria-labelledby="explorer-controls-heading">
    <p className="text-xs font-bold uppercase tracking-widest text-cyan-300">First-person Explorer</p>
    <h2 id="explorer-controls-heading" className="mt-1 text-sm font-black">Click the world to look around</h2>
    <p className="mt-2 text-xs text-slate-300">W A S D moves relative to the camera · Shift runs · Esc releases the mouse. Current landmark: {observation.landmark}.</p>
    {observation.hazard && <p className="mt-2 rounded-lg border border-rose-700/70 bg-rose-950/70 px-3 py-2 text-xs font-bold text-rose-100">Visual warning: {hazardText(observation.hazard)}.</p>}
  </section>;
}

function NavigatorWorkspace({ observation, onRepeat, onScout }: { observation: WorldObservation; onRepeat: () => void; onScout: (pathId: PathId) => void }) {
  return <section className={panel + " border-cyan-900/80"} aria-labelledby="navigator-heading">
    <p className="text-xs font-bold uppercase tracking-widest text-cyan-300">Audio-only Navigator interface</p>
    <h2 id="navigator-heading" className="mt-1 text-xl font-black">Listen and guide the Explorer</h2>
    <p className="mt-2 text-sm text-slate-300">No map or character view is used here. Location, hazards and direction are spoken and repeated through spatial cues.</p>
    <div className="mt-3 rounded-xl border border-slate-700 bg-black/30 p-3" aria-live="polite"><p className="font-semibold text-white">Current landmark: {observation.landmark}</p><p className="mt-1 text-sm text-cyan-200">Hospital: {observation.distanceToHospital.toFixed(0)} metres {observation.directionToHospital}</p>{observation.hazard && <p className="mt-2 text-sm font-bold text-rose-200">Warning: {hazardText(observation.hazard)}.</p>}</div>
    <div className="mt-3 flex flex-wrap gap-2"><button type="button" className={primaryButton} onClick={onRepeat}>Repeat spatial guidance</button>{observation.nearbyPath && <button type="button" className={secondaryButton} onClick={() => onScout(observation.nearbyPath!)}>Scout nearby {pathName(observation.nearbyPath)}</button>}</div>
  </section>;
}

function MissionOverlay({ state, role, dispatch, selectedPath, setSelectedPath, announce, atHospital }: { state: GameState; role: PlayerRole; dispatch: (type: GameAction["type"], extra?: Record<string, unknown>) => ReturnType<LocalSession["dispatch"]>; selectedPath: PathId; setSelectedPath: (path: PathId) => void; announce: (text: string, speakIt?: boolean) => void; atHospital: boolean }) {
  switch (state.phase) {
    case "ROLE_ASSIGNMENT": return <RoleAssignment state={state} role={role} dispatch={dispatch} />;
    case "MISSION_BRIEFING": return <Briefing dispatch={dispatch} />;
    case "RADIO_RIDDLE": return <Riddle dispatch={dispatch} />;
    case "JUNCTION":
    case "BOTH_PLAYERS_CONFIRM": return <Junction state={state} role={role} dispatch={dispatch} selectedPath={selectedPath} setSelectedPath={setSelectedPath} announce={announce} />;
    case "NAVIGATE_OBSTACLE": return <Obstacle state={state} dispatch={dispatch} />;
    case "DELIVER_MEDICINE": return <Delivery dispatch={dispatch} atHospital={atHospital} />;
    case "MISSION_SUCCESS": return <Outcome state={state} dispatch={dispatch} success />;
    case "MISSION_FAILURE": return <Outcome state={state} dispatch={dispatch} success={false} />;
    default: return null;
  }
}

function RoleAssignment({ state, role, dispatch }: { state: GameState; role: PlayerRole; dispatch: MissionOverlayProps["dispatch"] }) {
  const bothReady = Object.values(state.players).every((player) => player.connected && player.ready);
  return <section className={panel} aria-labelledby="assignment-heading"><p className="text-xs font-bold uppercase tracking-widest text-amber-300">Prepare together</p><h2 id="assignment-heading" className="mt-1 text-xl font-black">A village needs emergency medicine</h2><p className="mt-2 text-sm text-slate-300">The Explorer moves and reads the terrain. The Navigator listens for hazards and guides the route. In local demo mode, switch interfaces to ready both temporary players.</p><div className="mt-3 flex flex-wrap gap-2">{(["deaf-explorer", "blind-pathfinder"] as PlayerRole[]).map((playerRole) => <span key={playerRole} className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs">{roleLabel(playerRole)}: {state.players[playerRole].ready ? "ready" : "waiting"}</span>)}</div><button type="button" className={primaryButton + " mt-3"} onClick={() => dispatch("SET_PLAYER_READY", { ready: !state.players[role].ready })}>{state.players[role].ready ? "Undo ready" : `Ready as ${roleLabel(role)}`}</button><button type="button" className={primaryButton + " ml-2 mt-3"} disabled={!bothReady} onClick={() => dispatch("START_MISSION")}>{bothReady ? "Start mission" : "Both players must be ready"}</button></section>;
}

type MissionOverlayProps = { dispatch: (type: GameAction["type"], extra?: Record<string, unknown>) => ReturnType<LocalSession["dispatch"]> };

function Briefing({ dispatch }: MissionOverlayProps) { return <section className={panel} aria-labelledby="briefing-heading"><p className="text-xs font-bold uppercase tracking-widest text-amber-300">Mission briefing</p><h2 id="briefing-heading" className="mt-1 text-xl font-black">Extreme rain has isolated the Himalayan village.</h2><p className="mt-2 text-sm text-slate-300">Reach the mountain hospital, collect emergency medicine, and return it to the village. Floodwater, an unstable slope and a hidden path make the old route unreliable.</p><button type="button" className={primaryButton + " mt-3"} onClick={() => dispatch("ADVANCE_TO_RIDDLE")}>Open the radio riddle</button></section>; }

function Riddle({ dispatch }: MissionOverlayProps) { return <section className={panel} aria-labelledby="riddle-heading"><p className="text-xs font-bold uppercase tracking-widest text-amber-300">Radio transmission · captioned</p><h2 id="riddle-heading" className="mt-1 text-xl font-black">The old warning</h2><blockquote className="mt-3 border-l-4 border-amber-400 bg-black/30 p-3 text-sm leading-6 text-slate-100">“{RADIO_RIDDLE.text}”</blockquote><div className="mt-3 flex flex-wrap gap-2"><button type="button" className={secondaryButton} onClick={() => speak(RADIO_RIDDLE.spokenText)}>Hear transmission</button><button type="button" className={primaryButton} onClick={() => dispatch("SOLVE_RIDDLE")}>Use the riddle and enter</button><button type="button" className={secondaryButton} onClick={() => dispatch("ENTER_JUNCTION")}>Enter without solving</button></div></section>; }

function Junction({ state, role, dispatch, selectedPath, setSelectedPath, announce }: { state: GameState; role: PlayerRole; dispatch: MissionOverlayProps["dispatch"]; selectedPath: PathId; setSelectedPath: (path: PathId) => void; announce: (text: string, speakIt?: boolean) => void }) {
  const proposed = state.routeDecision?.pathId;
  const player = state.players[role];
  return <section className={panel} aria-labelledby="junction-heading"><p className="text-xs font-bold uppercase tracking-widest text-amber-300">{state.phase === "JUNCTION" ? "Explore and scout" : "Shared route confirmation"}</p><h2 id="junction-heading" className="mt-1 text-xl font-black">{state.phase === "JUNCTION" ? "Compare the river, bridge and mountain path" : `Both players must confirm ${pathName(proposed ?? selectedPath)}`}</h2><p className="mt-2 text-sm text-slate-300">Evidence is intentionally incomplete until both roles communicate. Scouting costs time.</p><div className="mt-3 grid gap-2 md:grid-cols-3">{PATHS.map((path) => <PathAction key={path.id} path={path} state={state} dispatch={dispatch} />)}</div><ClueList state={state} role={role} dispatch={dispatch} announce={announce} />{state.phase === "JUNCTION" ? <div className="mt-3 flex flex-wrap items-end gap-2"><label className="text-xs font-semibold text-slate-300">Route proposal<select aria-label="Route proposal" value={selectedPath} onChange={(event) => setSelectedPath(event.target.value as PathId)} className="ml-2 min-h-10 rounded-lg border border-slate-600 bg-slate-900 px-2 text-white">{PATHS.map((path) => <option key={path.id} value={path.id}>{path.name}</option>)}</select></label><button type="button" className={primaryButton} onClick={() => dispatch("PROPOSE_ROUTE", { pathId: selectedPath })}>Propose route</button></div> : <div className="mt-3 flex flex-wrap gap-2"><span className="rounded-lg bg-slate-900 px-3 py-2 text-xs">Navigator: {state.players["blind-pathfinder"].confirmedRoute ? "confirmed" : "waiting"}</span><span className="rounded-lg bg-slate-900 px-3 py-2 text-xs">Explorer: {state.players["deaf-explorer"].confirmedRoute ? "confirmed" : "waiting"}</span><button type="button" className={primaryButton} disabled={player.confirmedRoute === proposed} onClick={() => proposed && dispatch("CONFIRM_ROUTE", { pathId: proposed })}>Confirm {pathName(proposed ?? selectedPath)}</button><button type="button" className={secondaryButton} onClick={() => dispatch("CANCEL_ROUTE")}>Change proposal</button></div>}</section>;
}

function PathAction({ path, state, dispatch }: { path: typeof PATHS[number]; state: GameState; dispatch: MissionOverlayProps["dispatch"] }) { const scouted = state.scoutedPaths[path.id]; return <div className={`rounded-lg border p-3 ${scouted ? "border-emerald-700 bg-emerald-950/35" : "border-slate-700 bg-slate-900/70"}`}><p className="font-bold">{path.name}</p><p className="mt-1 text-xs text-slate-400">{path.landmark}</p><p className="mt-2 text-[11px] text-slate-500">Scout cost: {path.scoutingPenaltySeconds}s</p>{state.phase === "JUNCTION" && <button type="button" className={mutedButton + " mt-2 w-full"} disabled={scouted} onClick={() => dispatch("SCOUT_PATH", { pathId: path.id })}>{scouted ? "Evidence unlocked" : `Scout ${path.name}`}</button>}</div>; }

function ClueList({ state, role, dispatch, announce }: { state: GameState; role: PlayerRole; dispatch: MissionOverlayProps["dispatch"]; announce: (text: string, speakIt?: boolean) => void }) { if (state.clues.length === 0) return null; return <div className="mt-3 border-t border-white/10 pt-3"><div className="flex items-center justify-between gap-2"><h3 className="text-sm font-black">Accessible evidence</h3><button type="button" className={mutedButton} onClick={() => { const clue = state.clues.at(-1); if (clue) dispatch("REVIEW_CLUE", { clueId: clue.id }); }}>Replay latest</button></div><div className="mt-2 grid gap-2 sm:grid-cols-2">{state.clues.map((clue) => <article key={clue.id} className="rounded-lg border border-slate-700 bg-black/25 p-3 text-xs"><p className="font-bold text-cyan-200">{pathName(clue.pathId)}{state.sharedClueIds.includes(clue.id) ? " · shared" : ""}</p><p className="mt-1 text-slate-200">{clue.caption}</p><p className="mt-1 text-slate-400">{clue.spokenDescription}</p><div className="mt-2 flex gap-2"><button type="button" className={mutedButton} onClick={() => dispatch("REVIEW_CLUE", { clueId: clue.id })}>Review</button>{clue.targetRole === role && !state.sharedClueIds.includes(clue.id) && <button type="button" className={mutedButton} onClick={() => { dispatch("SHARE_CLUE", { clueId: clue.id }); announce("Evidence shared with the other player."); }}>Share</button>}</div></article>)}</div></div>; }

function Obstacle({ state, dispatch }: { state: GameState; dispatch: MissionOverlayProps["dispatch"] }) { return <section className={panel} aria-labelledby="obstacle-heading"><p className="text-xs font-bold uppercase tracking-widest text-amber-300">Obstacle navigation</p><h2 id="obstacle-heading" className="mt-1 text-xl font-black">Cross the {pathName(state.routeDecision?.pathId ?? "wooden-bridge")} together</h2><p className="mt-2 text-sm text-slate-300">The route is chosen. Complete the crossing, then travel to the hospital shown on the Explorer map.</p><button type="button" className={primaryButton + " mt-3"} onClick={() => dispatch("COMPLETE_OBSTACLE")}>Complete obstacle</button></section>; }

function Delivery({ dispatch, atHospital }: { dispatch: MissionOverlayProps["dispatch"]; atHospital: boolean }) { return <section className={panel} aria-labelledby="delivery-heading"><p className="text-xs font-bold uppercase tracking-widest text-amber-300">Hospital destination</p><h2 id="delivery-heading" className="mt-1 text-xl font-black">Collect and deliver emergency medicine</h2><p className="mt-2 text-sm text-slate-300">{atHospital ? "The Explorer is at the hospital. The medicine is ready." : "The Explorer must reach the hospital before delivery can be confirmed."}</p><button type="button" className={primaryButton + " mt-3"} disabled={!atHospital} onClick={() => dispatch("DELIVER_MEDICINE")}>{atHospital ? "Deliver medicine" : "Navigate to hospital"}</button></section>; }

function Outcome({ state, dispatch, success }: { state: GameState; dispatch: MissionOverlayProps["dispatch"]; success: boolean }) { return <section className={`${panel} ${success ? "border-emerald-700" : "border-rose-800"}`}><p className={`text-xs font-bold uppercase tracking-widest ${success ? "text-emerald-300" : "text-rose-300"}`}>{success ? "Mission success" : "Mission failure"}</p><h2 className="mt-1 text-2xl font-black">{success ? "The village receives its medicine." : "The storm route failed."}</h2><p className="mt-2 text-sm text-slate-300">{state.outcomeReason}</p><button type="button" className={primaryButton + " mt-3"} onClick={() => dispatch("RESTART_MISSION")}>Restart mission</button></section>; }

function CommunicationPanel({ state, role, message, setMessage, submitMessage, dispatch }: { state: GameState; role: PlayerRole; message: string; setMessage: (value: string) => void; submitMessage: (event: FormEvent<HTMLFormElement>) => void; dispatch: MissionOverlayProps["dispatch"] }) { return <section className={panel + " w-full lg:max-w-xs"} aria-labelledby="communication-heading"><h2 id="communication-heading" className="text-sm font-black">Shared communication</h2><div className="mt-2 max-h-32 space-y-1 overflow-y-auto" aria-live="polite">{state.messages.length === 0 ? <p className="text-xs text-slate-500">No messages yet.</p> : state.messages.map((item) => <p key={item.id} className="rounded bg-black/25 p-2 text-xs"><span className="font-bold text-cyan-200">{roleLabel(item.senderRole)}:</span> {item.text}</p>)}</div><form className="mt-2 space-y-2" onSubmit={submitMessage}><label htmlFor="world-message" className="sr-only">Message the other player</label><textarea id="world-message" value={message} onChange={(event) => setMessage(event.target.value)} rows={2} placeholder="Share an observation…" className="w-full rounded-lg border border-slate-600 bg-slate-900 p-2 text-xs text-white" /><button type="submit" className={secondaryButton + " w-full"}>Send message</button></form><div className="mt-2 flex flex-wrap gap-1"><button type="button" className={mutedButton} onClick={() => dispatch("SEND_MESSAGE", { text: "Scout the nearby path." })}>Scout this path</button><button type="button" className={mutedButton} onClick={() => dispatch("SEND_MESSAGE", { text: "Repeat your guidance." })}>Repeat guidance</button></div><p className="mt-2 text-[11px] text-slate-500">{role === "blind-pathfinder" ? "Messages are spoken when received." : "Messages are captioned for the Explorer."}</p></section>; }

function roleLabel(role: PlayerRole): string { return role === "blind-pathfinder" ? "Blind Navigator" : "Deaf Explorer"; }
function pathName(path: PathId): string { return PATHS.find((item) => item.id === path)?.name ?? path; }
function hazardText(hazard: NonNullable<WorldObservation["hazard"]>): string { return hazard === "fast-water" ? "Fast water ahead" : hazard === "flooded-bridge" ? "Flooded bridge" : "Landslide debris ahead"; }
function formatTime(seconds: number): string { return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`; }
