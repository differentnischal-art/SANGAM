"use client";

import { Html } from "@react-three/drei";
import type { PlayerRole } from "@/types";

interface PlayerAvatarProps { role: PlayerRole; position: [number, number, number]; active: boolean; }

export function PlayerAvatar({ role, position, active }: PlayerAvatarProps) {
  const pathfinder = role === "blind-pathfinder";
  const color = pathfinder ? "#39c6c8" : "#f4a261";
  return (
    <group position={position}>
      <mesh castShadow position={[0, 1.05, 0]}>
        <capsuleGeometry args={[0.28, 0.7, 4, 8]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      <mesh castShadow position={[0, 1.8, 0]}>
        <icosahedronGeometry args={[0.3, 1]} />
        <meshStandardMaterial color={pathfinder ? "#b8f2e6" : "#ffe0b2"} roughness={0.65} />
      </mesh>
      {pathfinder ? (
        <mesh rotation={[0, 0, -0.28]} position={[0.38, 1.1, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.035, 1.2, 6]} />
          <meshStandardMaterial color="#e9c46a" />
        </mesh>
      ) : (
        <mesh position={[0, 1.85, 0]}>
          <torusGeometry args={[0.34, 0.045, 6, 16]} />
          <meshStandardMaterial color="#6d597a" />
        </mesh>
      )}
      <Html center distanceFactor={12} position={[0, 2.35, 0]}>
        <span className={`whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-bold shadow-lg ${active ? "bg-amber-300 text-slate-950" : "bg-slate-900/85 text-white"}`}>
          {pathfinder ? "Pathfinder" : "Explorer"}{active ? " · active" : ""}
        </span>
      </Html>
    </group>
  );
}
