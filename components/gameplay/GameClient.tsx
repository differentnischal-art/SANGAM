"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { getTimeRemainingSeconds } from "@/game/systems/timer";
import { PATHS, RADIO_RIDDLE } from "@/game/data";
import { AudioCuePlayer } from "@/lib/audio";
import { speak, stopSpeaking } from "@/lib/accessibility";
import { LocalSession } from "@/lib/session";
import { LocalRoleSwitcher } from "@/components/session";
import type { GameAction, GameState, PathId, PlayerRole } from "@/types";

const panel = "rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl shadow-slate-950/30";
const primaryButton = "inline-flex min-h-11 items-center justify-center rounded-xl bg-amber-400 px-4 py-2.5 font-bold text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButton = "inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-600 bg-slate-950 px-4 py-2.5 font-semibold text-slate-100 transition hover:border-amber-300 hover:text-amber-200 disabled:cursor-not-allowed disabled:opacity-50";
const mutedButton = "inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-700 px-3 py-2 text-sm font-semibold text-slate-300 transition hover:border-amber-300 hover:text-amber-200 disabled:cursor-not-allowed disabled:opacity-50";

export function GameClient() {
  const session = useMemo(() => new LocalSession(), []);
  const audio = useMemo(() => new AudioCuePlayer(), []);
  const [role, setRole] = useState<PlayerRole>("blind-pathfinder");
  const [state, setState] = useState<GameState>(() => session.getState());
  const [now, setNow] = useState(() => Date.now());
  const [announcement, setAnnouncement] = useState("Mission interface ready.");
  const [selectedPath, setSelectedPath] = useState<PathId>("wooden-bridge");
  const [message, setMessage] = useState("");

  const announce = useCallback((text: string, speakIt = true) => {
    setAnnouncement(text);
    if (speakIt) speak(text);
  }, []);

  useEffect(() => {
    const unsubscribeState = session.subscribe(setState);
    const unsubscribeClue = session.events.subscribe("AUDIO_CLUE_TRIGGERED", (event) => {
      const visible = session.getState(role);
      const clue = visible.clues.find((item) => item.id === event.payload.clueId);
      if (clue) {
        audio.playClue(clue);
        announce(`${clue.caption} ${clue.spokenDescription}`);
      }
    });
    const unsubscribeRiddle = session.events.subscribe("RIDDLE_PRESENTED", () => announce("Radio riddle available. Read it or hear it now."));
    const unsubscribeScout = session.events.subscribe("PATH_SCOUTED", (event) => announce(`${pathName(event.payload.pathId)} scouted. New evidence is available.`));
    const unsubscribeRoute = session.events.subscribe("ROUTE_CONFIRMED", () => announce("Both players confirmed the route. Prepare to navigate the obstacle."));
    const unsubscribeSuccess = session.events.subscribe("MISSION_COMPLETED", () => announce("Mission success. Medicine reached the village."));
    const unsubscribeFailure = session.events.subscribe("MISSION_FAILED", (event) => announce(`Mission failure. ${event.payload.reason}`));
    return () => {
      unsubscribeState();
      unsubscribeClue();
      unsubscribeRiddle();
      unsubscribeScout();
      unsubscribeRoute();
      unsubscribeSuccess();
      unsubscribeFailure();
      stopSpeaking();
      audio.stop();
    };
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
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [role, session]);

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
    announce(`${roleLabel(nextRole)} perspective selected.`, false);
  };

  const submitMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!message.trim()) return;
    session.sendMessage(role, message.trim());
    announce(`Message sent: ${message.trim()}`, false);
    setMessage("");
  };

  const remaining = state.timer.missionStartedAt === null ? null : getTimeRemainingSeconds(state.timer, now);
  const activePlayer = state.players[role];

  return (
    <main id="main-content" className="mx-auto min-h-screen max-w-7xl px-4 py-6 sm:px-8 lg:py-10">
      <div className="sr-only" aria-live="assertive" aria-atomic="true">{announcement}</div>
      <header className="mb-6 flex flex-col gap-4 border-b border-slate-800 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Link href="/" className="text-sm font-semibold text-amber-300 hover:text-amber-200">← Main menu</Link>
          <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-amber-400">Local mission · The Lost Path</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-white sm:text-4xl">Two perspectives. One route.</h1>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <LocalRoleSwitcher activeRole={role} onSwitch={switchRole} />
          <div className="min-w-36 rounded-2xl border border-slate-700 bg-slate-900 p-3" aria-label="Mission timer">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Time remaining</p>
            <p className="mt-1 text-2xl font-black tabular-nums text-amber-300" role="status">{remaining === null ? "—" : formatTime(remaining)}</p>
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <section className={panel} aria-labelledby="perspective-heading">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-300">Active interface</p>
                <h2 id="perspective-heading" className="mt-1 text-2xl font-black text-white">{roleLabel(role)}</h2>
              </div>
              <ConnectionBadge connected={activePlayer.connected} />
            </div>
            <RoleBrief role={role} phase={state.phase} />
          </section>

          {renderPhase({ state, role, dispatch, announce, selectedPath, setSelectedPath })}
        </div>

        <aside className="space-y-6">
          <PlayerStatus state={state} activeRole={role} />
          <CommunicationPanel state={state} message={message} setMessage={setMessage} submitMessage={submitMessage} dispatch={dispatch} />
          <section className={`${panel} border-cyan-900/70`} aria-labelledby="accessibility-heading">
            <h2 id="accessibility-heading" className="text-lg font-bold text-white">Accessible controls</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li>All actions are keyboard-focusable buttons and form controls.</li>
              <li>Important changes are announced in a live region and through optional speech.</li>
              <li>Environmental clues have both a caption and a spoken description.</li>
            </ul>
            <button type="button" className={`${mutedButton} mt-4 w-full`} onClick={() => announce("SANGAM mission status ready.")}>Repeat status</button>
          </section>
        </aside>
      </div>
    </main>
  );
}

interface PhaseProps { state: GameState; role: PlayerRole; dispatch: (type: GameAction["type"], extra?: Record<string, unknown>) => ReturnType<LocalSession["dispatch"]>; announce: (text: string, speakIt?: boolean) => void; selectedPath: PathId; setSelectedPath: (path: PathId) => void; }

function renderPhase({ state, role, dispatch, announce, selectedPath, setSelectedPath }: PhaseProps) {
  switch (state.phase) {
    case "ROLE_ASSIGNMENT": return <RoleAssignment state={state} role={role} dispatch={dispatch} />;
    case "MISSION_BRIEFING": return <Briefing dispatch={dispatch} />;
    case "RADIO_RIDDLE": return <RadioRiddle role={role} dispatch={dispatch} />;
    case "JUNCTION":
    case "BOTH_PLAYERS_CONFIRM": return <Junction state={state} role={role} dispatch={dispatch} announce={announce} selectedPath={selectedPath} setSelectedPath={setSelectedPath} />;
    case "NAVIGATE_OBSTACLE": return <Obstacle state={state} dispatch={dispatch} />;
    case "DELIVER_MEDICINE": return <Delivery dispatch={dispatch} />;
    case "MISSION_SUCCESS": return <Outcome state={state} dispatch={dispatch} success />;
    case "MISSION_FAILURE": return <Outcome state={state} dispatch={dispatch} success={false} />;
    default: return <Briefing dispatch={dispatch} />;
  }
}

function RoleAssignment({ state, role, dispatch }: { state: GameState; role: PlayerRole; dispatch: PhaseProps["dispatch"] }) {
  const bothReady = Object.values(state.players).every((player) => player.connected && player.ready);
  return <section className={panel} aria-labelledby="assignment-heading">
    <p className="text-sm font-bold uppercase tracking-widest text-amber-300">Mission screen 1 of 5</p>
    <h2 id="assignment-heading" className="mt-2 text-2xl font-black text-white">Choose your perspective and get ready</h2>
    <p className="mt-3 max-w-2xl text-slate-300">This local prototype gives one browser two temporary player identities. Switch perspective above to prepare both players.</p>
    <div className="mt-6 grid gap-3 sm:grid-cols-2">
      {(["blind-pathfinder", "deaf-explorer"] as PlayerRole[]).map((playerRole) => <div key={playerRole} className="rounded-xl border border-slate-700 bg-slate-950 p-4">
        <p className="font-bold text-white">{roleLabel(playerRole)}</p>
        <p className="mt-1 text-sm text-slate-400">{state.players[playerRole].ready ? "Ready for the mission" : "Waiting for readiness"}</p>
        {playerRole === role && <button type="button" className={`${state.players[playerRole].ready ? secondaryButton : primaryButton} mt-4 w-full`} onClick={() => dispatch("SET_PLAYER_READY", { ready: !state.players[playerRole].ready })}>{state.players[playerRole].ready ? "Undo ready" : "I am ready"}</button>}
      </div>)}
    </div>
    <button type="button" className={`${primaryButton} mt-6`} disabled={!bothReady} onClick={() => dispatch("START_MISSION")}>{bothReady ? "Start mission" : "Both players must be ready"}</button>
  </section>;
}

function Briefing({ dispatch }: { dispatch: PhaseProps["dispatch"] }) {
  return <section className={panel} aria-labelledby="briefing-heading">
    <p className="text-sm font-bold uppercase tracking-widest text-amber-300">Mission briefing</p>
    <h2 id="briefing-heading" className="mt-2 text-2xl font-black text-white">A landslide has cut off a Himalayan village.</h2>
    <p className="mt-4 max-w-2xl text-slate-300">A person in the village urgently needs medicine. You will interpret a radio riddle, compare evidence from three paths, agree on one route, cross its obstacle, and deliver the medicine before time runs out.</p>
    <button type="button" className={`${primaryButton} mt-6`} onClick={() => dispatch("ADVANCE_TO_RIDDLE")}>Continue to radio riddle</button>
  </section>;
}

function RadioRiddle({ role, dispatch }: { role: PlayerRole; dispatch: PhaseProps["dispatch"] }) {
  return <section className={panel} aria-labelledby="riddle-heading">
    <p className="text-sm font-bold uppercase tracking-widest text-amber-300">Radio riddle</p>
    <h2 id="riddle-heading" className="mt-2 text-2xl font-black text-white">The old transmission</h2>
    <blockquote className="mt-5 border-l-4 border-amber-400 bg-slate-950 p-5 text-lg leading-8 text-slate-100">“{RADIO_RIDDLE.text}”</blockquote>
    <p className="mt-4 text-sm text-slate-400">Hint: {RADIO_RIDDLE.answerHint}</p>
    <div className="mt-6 flex flex-wrap gap-3">
      <button type="button" className={secondaryButton} onClick={() => speak(RADIO_RIDDLE.spokenText)}>Hear transmission</button>
      <button type="button" className={primaryButton} onClick={() => dispatch("SOLVE_RIDDLE")}>Solve and enter junction</button>
      <button type="button" className={secondaryButton} onClick={() => dispatch("ENTER_JUNCTION")}>Enter junction without solving</button>
    </div>
    <p className="mt-4 text-sm text-slate-400">{role === "blind-pathfinder" ? "Audio-first: use Hear transmission or your screen reader to review the full text." : "Visual transcript: the full radio message is available above without sound."}</p>
  </section>;
}

function Junction({ state, role, dispatch, announce, selectedPath, setSelectedPath }: PhaseProps) {
  const clues = state.clues;
  const proposed = state.routeDecision?.pathId;
  const player = state.players[role];
  return <div className="space-y-6">
    <section className={panel} aria-labelledby="junction-heading">
      <p className="text-sm font-bold uppercase tracking-widest text-amber-300">{state.phase === "JUNCTION" ? "Junction" : "Shared confirmation"}</p>
      <h2 id="junction-heading" className="mt-2 text-2xl font-black text-white">{state.phase === "JUNCTION" ? "Scout, compare, and communicate" : `Proposed route: ${pathName(proposed ?? selectedPath)}`}</h2>
      <p className="mt-3 text-slate-300">{state.phase === "JUNCTION" ? "Each path costs time to scout. Your role receives its own evidence; share a clue deliberately when your partner needs it." : "Both players must confirm the same route. A new proposal clears prior confirmations."}</p>
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {PATHS.map((path) => <PathCard key={path.id} path={path} state={state} dispatch={dispatch} />)}
      </div>
    </section>

    <RoleWorkspace role={role} state={state} dispatch={dispatch} />

    {clues.length > 0 && <section className={panel} aria-labelledby="clues-heading">
      <div className="flex items-center justify-between gap-3"><h2 id="clues-heading" className="text-xl font-black text-white">Your accessible evidence</h2><button type="button" className={mutedButton} onClick={() => { const clue = clues.at(-1); if (clue) dispatch("REVIEW_CLUE", { clueId: clue.id }); }}>Replay latest clue</button></div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {clues.map((clue) => <article key={clue.id} className="rounded-xl border border-slate-700 bg-slate-950 p-4">
          <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-cyan-950 px-2 py-1 text-xs font-bold text-cyan-200">{clue.pathId}</span>{state.sharedClueIds.includes(clue.id) && <span className="rounded-full bg-emerald-950 px-2 py-1 text-xs font-bold text-emerald-200">Shared</span>}</div>
          <p className="mt-3 text-slate-100">{clue.caption}</p>
          <p className="mt-2 text-sm text-slate-400">{clue.spokenDescription}</p>
          <p className="mt-3 text-xs text-slate-500">Interpretation prompt: {clue.discoveryHint}</p>
          <div className="mt-4 flex flex-wrap gap-2"><button type="button" className={mutedButton} onClick={() => dispatch("REVIEW_CLUE", { clueId: clue.id })}>Review clue</button>{clue.targetRole === role && !state.sharedClueIds.includes(clue.id) && player.discoveredClueIds.includes(clue.id) && <button type="button" className={mutedButton} onClick={() => { dispatch("SHARE_CLUE", { clueId: clue.id }); announce("Clue shared with your partner."); }}>Share with partner</button>}</div>
        </article>)}
      </div>
    </section>}

    {state.phase === "JUNCTION" ? <section className={panel} aria-labelledby="route-heading">
      <h2 id="route-heading" className="text-xl font-black text-white">Propose a route</h2>
      <label htmlFor="route-choice" className="mt-4 block text-sm font-semibold text-slate-300">Your route choice</label>
      <select id="route-choice" value={selectedPath} onChange={(event) => setSelectedPath(event.target.value as PathId)} className="mt-2 min-h-11 w-full rounded-xl border border-slate-600 bg-slate-950 px-3 text-slate-100 focus:border-amber-300 md:max-w-md"><option value="river-trail">River trail</option><option value="wooden-bridge">Wooden bridge</option><option value="mountain-trail">Mountain trail</option></select>
      <button type="button" className={`${primaryButton} mt-4`} onClick={() => dispatch("PROPOSE_ROUTE", { pathId: selectedPath })}>Propose {pathName(selectedPath)}</button>
    </section> : <section className={panel} aria-labelledby="confirm-heading">
      <h2 id="confirm-heading" className="text-xl font-black text-white">Confirm together</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2"><ConfirmationStatus state={state} role="blind-pathfinder" /><ConfirmationStatus state={state} role="deaf-explorer" /></div>
      <div className="mt-5 flex flex-wrap gap-3"><button type="button" className={primaryButton} disabled={player.confirmedRoute === proposed} onClick={() => dispatch("CONFIRM_ROUTE", { pathId: proposed })}>Confirm {pathName(proposed ?? selectedPath)}</button><button type="button" className={secondaryButton} onClick={() => dispatch("CANCEL_ROUTE")}>Cancel proposal</button></div>
    </section>}
  </div>;
}

function RoleWorkspace({ role, state, dispatch }: { role: PlayerRole; state: GameState; dispatch: PhaseProps["dispatch"] }) {
  if (role === "blind-pathfinder") {
    const latestClue = state.clues.at(-1);
    return <section className={`${panel} border-cyan-900/70`} aria-labelledby="audio-workspace-heading">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-300">Audio-first workspace</p>
      <h2 id="audio-workspace-heading" className="mt-1 text-xl font-black text-white">Listen for evidence</h2>
      <p className="mt-2 text-slate-300">Each sound has a spoken description and caption. Use the replay control whenever you need to compare an observation.</p>
      <button type="button" className={`${secondaryButton} mt-4`} disabled={!latestClue} onClick={() => { if (latestClue) dispatch("REVIEW_CLUE", { clueId: latestClue.id }); }}>Replay latest environmental clue</button>
    </section>;
  }
  return <section className={`${panel} border-violet-900/70`} aria-labelledby="map-workspace-heading">
    <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-300">Visual and caption workspace</p>
    <h2 id="map-workspace-heading" className="mt-1 text-xl font-black text-white">Historical landmark map</h2>
    <p className="mt-2 text-slate-300">The map is outdated. Compare its labels with each current landmark and the captioned environmental evidence.</p>
    <dl className="mt-4 grid gap-2 sm:grid-cols-3">{PATHS.map((path) => <div key={path.id} className="rounded-lg bg-slate-950 p-3"><dt className="font-semibold text-violet-100">{path.name}</dt><dd className="mt-1 text-xs text-slate-400">{path.landmark}</dd></div>)}</dl>
  </section>;
}

function PathCard({ path, state, dispatch }: { path: typeof PATHS[number]; state: GameState; dispatch: PhaseProps["dispatch"] }) {
  const scouted = state.scoutedPaths[path.id];
  return <article className={`rounded-xl border p-4 ${scouted ? "border-emerald-800 bg-emerald-950/30" : "border-slate-700 bg-slate-950"}`}>
    <h3 className="font-bold text-white">{path.name}</h3><p className="mt-1 text-sm text-slate-400">Landmark: {path.landmark}</p><p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Scouting cost: {path.scoutingPenaltySeconds}s</p>
    {scouted ? <p className="mt-4 font-semibold text-emerald-200">Scouted · evidence unlocked</p> : <button type="button" className={`${mutedButton} mt-4 w-full`} onClick={() => dispatch("SCOUT_PATH", { pathId: path.id })}>Scout {path.name}</button>}
  </article>;
}

function Obstacle({ state, dispatch }: { state: GameState; dispatch: PhaseProps["dispatch"] }) {
  return <section className={panel} aria-labelledby="obstacle-heading"><p className="text-sm font-bold uppercase tracking-widest text-amber-300">Obstacle</p><h2 id="obstacle-heading" className="mt-2 text-2xl font-black text-white">Navigate the {pathName(state.routeDecision?.pathId ?? "wooden-bridge")}</h2><p className="mt-4 text-slate-300">Both players confirmed the route. Complete the obstacle explicitly before the medicine can move onward.</p><button type="button" className={`${primaryButton} mt-6`} onClick={() => dispatch("COMPLETE_OBSTACLE")}>Complete obstacle</button></section>;
}

function Delivery({ dispatch }: { dispatch: PhaseProps["dispatch"] }) { return <section className={panel} aria-labelledby="delivery-heading"><p className="text-sm font-bold uppercase tracking-widest text-amber-300">Final step</p><h2 id="delivery-heading" className="mt-2 text-2xl font-black text-white">Deliver the medicine</h2><p className="mt-4 text-slate-300">The obstacle is complete. Confirm delivery to finish the mission.</p><button type="button" className={`${primaryButton} mt-6`} onClick={() => dispatch("DELIVER_MEDICINE")}>Deliver medicine</button></section>; }

function Outcome({ state, dispatch, success }: { state: GameState; dispatch: PhaseProps["dispatch"]; success: boolean }) { return <section className={`${panel} ${success ? "border-emerald-700" : "border-rose-800"}`} aria-labelledby="outcome-heading"><p className={`text-sm font-bold uppercase tracking-widest ${success ? "text-emerald-300" : "text-rose-300"}`}>{success ? "Mission success" : "Mission failure"}</p><h2 id="outcome-heading" className="mt-2 text-3xl font-black text-white">{success ? "The village receives its medicine." : "The route could not be completed."}</h2><p className="mt-4 text-slate-300">{state.outcomeReason}</p><button type="button" className={`${primaryButton} mt-6`} onClick={() => dispatch("RESTART_MISSION")}>Restart mission</button></section>; }

function PlayerStatus({ state, activeRole }: { state: GameState; activeRole: PlayerRole }) { return <section className={panel} aria-labelledby="players-heading"><h2 id="players-heading" className="text-lg font-bold text-white">Player status</h2><div className="mt-3 space-y-3">{(["blind-pathfinder", "deaf-explorer"] as PlayerRole[]).map((role) => <div key={role} className="flex items-center justify-between gap-3 rounded-xl bg-slate-950 p-3"><div><p className="font-semibold text-slate-100">{roleLabel(role)}{role === activeRole && <span className="ml-2 text-xs text-amber-300">(you)</span>}</p><p className="text-xs text-slate-400">{state.players[role].ready ? "Ready" : "Not ready"}</p></div><ConnectionBadge connected={state.players[role].connected} /></div>)}</div></section>; }

function CommunicationPanel({ state, message, setMessage, submitMessage, dispatch }: { state: GameState; message: string; setMessage: (value: string) => void; submitMessage: (event: FormEvent<HTMLFormElement>) => void; dispatch: PhaseProps["dispatch"] }) { return <section className={panel} aria-labelledby="communication-heading"><h2 id="communication-heading" className="text-lg font-bold text-white">Team communication</h2><div className="mt-3 max-h-64 space-y-2 overflow-y-auto" aria-live="polite">{state.messages.length === 0 ? <p className="text-sm text-slate-500">No messages yet.</p> : state.messages.map((item) => <p key={item.id} className="rounded-lg bg-slate-950 p-2 text-sm"><span className="font-bold text-cyan-200">{roleLabel(item.senderRole)}:</span> {item.text}</p>)}</div><form className="mt-4 space-y-2" onSubmit={submitMessage}><label htmlFor="team-message" className="sr-only">Message your partner</label><textarea id="team-message" rows={2} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Share an observation…" className="w-full rounded-xl border border-slate-600 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-500" /><button type="submit" className={`${secondaryButton} w-full`}>Send message</button></form><div className="mt-3 flex flex-wrap gap-2"><button type="button" className={mutedButton} onClick={() => { dispatch("SEND_MESSAGE", { text: "Scout this path." }); }}>Scout this path</button><button type="button" className={mutedButton} onClick={() => { dispatch("SEND_MESSAGE", { text: "Let's decide." }); }}>Let’s decide</button></div><p className="mt-3 text-xs text-slate-500">Text is available to both perspectives and to screen readers.</p></section>; }

function ConfirmationStatus({ state, role }: { state: GameState; role: PlayerRole }) { return <div className="rounded-xl border border-slate-700 bg-slate-950 p-3"><p className="font-semibold text-white">{roleLabel(role)}</p><p className="mt-1 text-sm text-slate-400">{state.players[role].confirmedRoute ? `Confirmed ${pathName(state.players[role].confirmedRoute)}` : "Waiting for confirmation"}</p></div>; }
function RoleBrief({ role, phase }: { role: PlayerRole; phase: GameState["phase"] }) { return <p className="mt-3 max-w-3xl text-slate-300">{role === "blind-pathfinder" ? <>Audio-first Pathfinder view. Use the spoken descriptions, replayable clues, and keyboard controls to interpret environmental evidence. Current phase: <strong className="text-white">{phaseLabel(phase)}</strong>.</> : <>Visual and caption-first Explorer view. Compare the historical landmarks, read every sound equivalent, and communicate your findings. Current phase: <strong className="text-white">{phaseLabel(phase)}</strong>.</>}</p>; }
function ConnectionBadge({ connected }: { connected: boolean }) { return <span className={`rounded-full px-2 py-1 text-xs font-bold ${connected ? "bg-emerald-950 text-emerald-200" : "bg-rose-950 text-rose-200"}`}>{connected ? "Connected" : "Paused"}</span>; }
function roleLabel(role: PlayerRole): string { return role === "blind-pathfinder" ? "Blind Pathfinder" : "Deaf Explorer"; }
function pathName(path: PathId): string { return PATHS.find((item) => item.id === path)?.name ?? path; }
function phaseLabel(phase: GameState["phase"]): string { return phase.toLowerCase().replaceAll("_", " "); }
function formatTime(seconds: number): string { return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`; }
