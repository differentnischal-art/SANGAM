"use client";

import type { PlayerRole } from "@/types";

interface LocalRoleSwitcherProps { activeRole: PlayerRole; onSwitch: (role: PlayerRole) => void; }

export function LocalRoleSwitcher({ activeRole, onSwitch }: LocalRoleSwitcherProps) {
  return (
    <fieldset className="rounded-2xl border border-slate-700 bg-slate-900/80 p-3">
      <legend className="px-2 text-xs font-bold uppercase tracking-[0.18em] text-slate-400">Local perspective</legend>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={activeRole === "blind-pathfinder"} onClick={() => onSwitch("blind-pathfinder")} className={roleButton(activeRole === "blind-pathfinder")}>
          Blind Pathfinder
        </button>
        <button type="button" aria-pressed={activeRole === "deaf-explorer"} onClick={() => onSwitch("deaf-explorer")} className={roleButton(activeRole === "deaf-explorer")}>
          Deaf Explorer
        </button>
      </div>
    </fieldset>
  );
}

const roleButton = (selected: boolean): string => `rounded-lg px-3 py-2 text-sm font-semibold transition ${selected ? "bg-amber-400 text-slate-950" : "border border-slate-600 bg-slate-950 text-slate-200 hover:border-amber-300"}`;
