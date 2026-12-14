"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import type { CharacterAnimationMode } from "./GLTFCharacter";
import type { PlayerRole } from "@/types";

const AssetTestCanvas = dynamic(() => import("./AssetTestCanvas").then((module) => module.AssetTestCanvas), { ssr: false, loading: () => <div className="h-[26rem] rounded-2xl bg-slate-950" /> });

export function AssetTestClient() {
  const [mode, setMode] = useState<CharacterAnimationMode>("idle");
  const [verified, setVerified] = useState<Record<PlayerRole, boolean>>({ "blind-pathfinder": false, "deaf-explorer": false });
  const markVerified = useCallback((role: PlayerRole) => setVerified((current) => ({ ...current, [role]: true })), []);
  return <main className="mx-auto min-h-screen max-w-5xl bg-slate-950 px-6 py-8 text-slate-100">
    <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">Isolated GLTF asset test</p>
    <h1 className="mt-2 text-3xl font-black">Character and animation verification</h1>
    <p className="mt-3 max-w-3xl text-slate-300">Both full-body GLTF characters use the same loaded UAL2 animation clips. Switch between idle, walk and T-pose to inspect the shared skeleton before using the assets in gameplay.</p>
    <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Animation test mode">
      {(["idle", "walk", "tpose"] as CharacterAnimationMode[]).map((value) => <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)} className={`rounded-lg px-4 py-2 font-bold ${mode === value ? "bg-amber-400 text-slate-950" : "border border-slate-600 bg-slate-900 text-white"}`}>{value === "tpose" ? "T-pose" : capitalize(value)}</button>)}
    </div>
    <div className="mt-5 grid gap-3 sm:grid-cols-2">
      <VerificationStatus role="blind-pathfinder" verified={verified["blind-pathfinder"]} />
      <VerificationStatus role="deaf-explorer" verified={verified["deaf-explorer"]} />
    </div>
    <div className="mt-6"><AssetTestCanvas mode={mode} onVerified={markVerified} /></div>
    <p className="mt-4 text-sm text-slate-400">If a character distorts while changing modes, stop here and retarget the animation rather than assuming the skeleton is compatible.</p>
  </main>;
}

function capitalize(value: string) {
  return `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

function VerificationStatus({ role, verified }: { role: PlayerRole; verified: boolean }) { return <div className="rounded-xl border border-slate-700 bg-slate-900 p-3 text-sm"><span className="font-bold">{role === "blind-pathfinder" ? "Blind Pathfinder" : "Deaf Explorer"}</span><span className={`ml-2 ${verified ? "text-emerald-300" : "text-amber-300"}`}>{verified ? "GLTF + skin + clips loaded" : "Loading…"}</span></div>; }
