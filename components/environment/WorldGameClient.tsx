"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { speak } from "@/lib/accessibility";
import { LocalSession } from "@/lib/session";
import type { GameState, PlayerRole } from "@/types";
import type { WorldPositions } from "./WorldCanvas";

const WorldCanvas = dynamic(() => import("./WorldCanvas").then((module) => module.WorldCanvas), {
  ssr: false,
  loading: () => <div className="absolute inset-0 bg-slate-950" aria-label="Loading the 3D forest junction" />,
});

const INITIAL_POSITIONS: WorldPositions = {
  "blind-pathfinder": [-1.2, 0, 1.2],
  "deaf-explorer": [1.2, 0, 1.2],
};

export function WorldGameClient() {
  const session = useMemo(() => new LocalSession(), []);
  const [activeRole, setActiveRole] = useState<PlayerRole>("blind-pathfinder");
  const [state, setState] = useState<GameState>(() => session.getState());
  const [positions, setPositions] = useState<WorldPositions>(INITIAL_POSITIONS);
  const [announcement, setAnnouncement] = useState("The forest junction is ready. Use W A S D to move.");

  useEffect(() => session.subscribe(setState), [session]);

  const switchRole = (role: PlayerRole) => {
    setActiveRole(role);
    setState(session.switchRole(role));
    const label = role === "blind-pathfinder" ? "Blind Pathfinder" : "Deaf Explorer";
    setAnnouncement(`${label} is now under local control.`);
    speak(`${label} selected.`);
  };

  const describeWorld = () => {
    const roleText = activeRole === "blind-pathfinder"
      ? "You are at a forest junction. The river trail is to the west, the wooden bridge is ahead-left, and the mountain trail rises to the east.":
        "You are at a forest junction. A blue river runs along the west side. The wooden bridge is ahead-left, and the mountain trail rises through the trees to the east.";
    setAnnouncement(roleText);
    speak(roleText);
  };

  return (
    <main id="main-content" className="relative h-screen min-h-[620px] overflow-hidden bg-slate-950 text-white">
      <WorldCanvas activeRole={activeRole} positions={positions} onPositionsChange={setPositions} onMovement={() => undefined} />
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 sm:p-6">
        <header className="pointer-events-auto flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-sm rounded-2xl border border-white/15 bg-slate-950/80 p-4 shadow-xl backdrop-blur">
            <Link href="/" className="text-sm font-semibold text-amber-300 hover:text-amber-200">← Main menu</Link>
            <p className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-amber-300">The Lost Path · local 3D slice</p>
            <h1 className="mt-1 text-2xl font-black">Forest junction</h1>
            <p className="mt-2 text-sm text-slate-300">Both characters share this world. Explore the paths and switch perspective to test each role.</p>
          </div>
          <div className="pointer-events-auto rounded-2xl border border-white/15 bg-slate-950/80 p-3 shadow-xl backdrop-blur" aria-label="Local role switching">
            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-400">Control character</p>
            <div className="flex gap-2">
              <RoleButton role="blind-pathfinder" activeRole={activeRole} onClick={switchRole} />
              <RoleButton role="deaf-explorer" activeRole={activeRole} onClick={switchRole} />
            </div>
          </div>
        </header>

        <div className="pointer-events-auto flex flex-wrap items-end justify-between gap-3">
          <div className="max-w-lg rounded-2xl border border-white/15 bg-slate-950/85 p-4 shadow-xl backdrop-blur" aria-live="polite">
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-300">{roleLabel(activeRole)} · {phaseLabel(state.phase)}</p>
            <p className="mt-2 text-sm text-slate-200">{activeRole === "blind-pathfinder" ? "WASD movement with spoken spatial descriptions. The teal character is active." : "WASD movement with visual landmarks and captions. The amber character is active."}</p>
            <p className="sr-only" aria-live="assertive">{announcement}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="min-h-10 rounded-lg bg-amber-400 px-3 py-2 text-sm font-bold text-slate-950 hover:bg-amber-300" onClick={describeWorld}>Describe this area</button>
              <button type="button" className="min-h-10 rounded-lg border border-slate-500 bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:border-amber-300" onClick={() => speak("Use W A S D or the arrow keys to move. Switch the controlled character from the control character panel.")}>Hear controls</button>
            </div>
          </div>
          <div className="rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-xs text-slate-300 backdrop-blur">
            Pathfinder: teal · Explorer: amber
          </div>
        </div>
      </div>
    </main>
  );
}

function RoleButton({ role, activeRole, onClick }: { role: PlayerRole; activeRole: PlayerRole; onClick: (role: PlayerRole) => void }) {
  const active = role === activeRole;
  return <button type="button" aria-pressed={active} onClick={() => onClick(role)} className={`min-h-10 rounded-lg px-3 py-2 text-xs font-bold ${active ? "bg-amber-400 text-slate-950" : "border border-slate-600 bg-slate-900 text-white hover:border-amber-300"}`}>{role === "blind-pathfinder" ? "Pathfinder" : "Explorer"}</button>;
}

function roleLabel(role: PlayerRole): string { return role === "blind-pathfinder" ? "Blind Pathfinder" : "Deaf Explorer"; }
function phaseLabel(phase: GameState["phase"]): string { return phase.toLowerCase().replaceAll("_", " "); }
