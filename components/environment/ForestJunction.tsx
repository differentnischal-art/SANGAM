"use client";

import { Html } from "@react-three/drei";
import type { ReactNode } from "react";
import { PATHS } from "@/game/data";
import { WORLD_BLOCKERS } from "./collision";
import { EnvironmentModel } from "./EnvironmentModel";
import { ENVIRONMENT_ASSETS } from "./assets";

export function ForestJunction() {
  return (
    <group>
      <Ground />
      <Cliffs />
      <River />
      <WoodenBridge />
      <Paths />
      <Forest />
      <Rocks />
    </group>
  );
}

function Ground() {
  return <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}><planeGeometry args={[38, 30]} /><meshStandardMaterial color="#1c3a32" roughness={1} /></mesh>;
}

function Cliffs() {
  const cliffs: [number, number, number, number, number][] = [
    [-14, 1.7, -2, 2.8, 4.8], [14, 2.2, -3, 3.4, 6.2], [-2, 1.4, 10.5, 4.5, 3.8],
  ];
  return <group>{cliffs.map(([x, y, z, width, height], index) => <mesh key={index} castShadow position={[x, y, z]} rotation={[0, index % 2 ? 0.15 : -0.1, index % 2 ? -0.2 : 0.15]}>
    <coneGeometry args={[width, height, 6]} />
    <meshStandardMaterial color={index === 1 ? "#475569" : "#52635a"} roughness={1} />
  </mesh>)}</group>;
}

function Paths() {
  return <group>
    <PathSurface position={[-4.2, 0, -4.2]} rotation={-0.78} color="#8b7355" />
    <PathSurface position={[4.6, 0, -3.2]} rotation={0.52} color="#927b60" />
    <PathSurface position={[5.1, 0, 5.1]} rotation={0.82} color="#786b57" />
    <PathLabel position={[-7.2, 0.05, -7.4]} text={PATHS[0]?.name ?? "River trail"} />
    <PathLabel position={[8.5, 0.05, -5.4]} text={PATHS[1]?.name ?? "Wooden bridge"} />
    <PathLabel position={[8.6, 0.05, 8.6]} text={PATHS[2]?.name ?? "Mountain trail"} />
  </group>;
}

function PathSurface({ position, rotation, color }: { position: [number, number, number]; rotation: number; color: string }) {
  return <mesh receiveShadow position={position} rotation={[-Math.PI / 2, 0, rotation]}><planeGeometry args={[4.2, 15]} /><meshStandardMaterial color={color} roughness={1} /></mesh>;
}

function PathLabel({ position, text }: { position: [number, number, number]; text: string }) {
  return <Html position={position} center distanceFactor={18}><span className="rounded bg-slate-950/75 px-2 py-1 text-[10px] font-bold text-white">{text}</span></Html>;
}

function River() {
  return <group position={[-7.8, -0.05, 0]} rotation={[0, 0, -0.12]}>
    <mesh receiveShadow><boxGeometry args={[2.4, 0.1, 26]} /><meshStandardMaterial color="#267a9b" roughness={0.25} metalness={0.15} /></mesh>
    {[-8, -4, 0, 4, 8].map((z) => <mesh key={z} position={[0, 0.08, z]} rotation={[0, 0, 0.2]}><boxGeometry args={[1.8, 0.03, 0.08]} /><meshStandardMaterial color="#a8dadc" emissive="#164e63" /></mesh>)}
  </group>;
}

function WoodenBridge() {
  return <group position={[-6.5, 0.45, -1.5]} rotation={[0, 0.1, 0]}>
    {[-1.2, -0.6, 0, 0.6, 1.2].map((x) => <mesh key={x} castShadow position={[x, 0, 0]}><boxGeometry args={[0.48, 0.18, 3.2]} /><meshStandardMaterial color="#9c6644" roughness={0.95} /></mesh>)}
    {[-1.45, 1.45].map((x) => <mesh key={x} castShadow position={[x, 0.5, 0]}><cylinderGeometry args={[0.09, 0.12, 1.1, 6]} /><meshStandardMaterial color="#68452f" /></mesh>)}
    <PathLabel position={[0, 1.2, 0]} text="Wooden bridge" />
  </group>;
}

function Forest() {
  const trees: [number, number, number][] = [
    [-13, 0, -8], [-12, 0, 1], [-13, 0, 9], [-4, 0, 9], [0, 0, 10], [4, 0, -9], [11, 0, -9], [13, 0, 1], [13, 0, 10], [-1, 0, -8],
  ];
  return <group>{trees.map((position, index) => <EnvironmentModel key={index} url={ENVIRONMENT_ASSETS.trees[index % ENVIRONMENT_ASSETS.trees.length] ?? ENVIRONMENT_ASSETS.trees[0]} position={position} rotation={[0, index * 0.7, 0]} scale={2.4 + (index % 3) * 0.35} />)}</group>;
}

function Rocks() {
  return <group>{WORLD_BLOCKERS.map((rock, index) => <EnvironmentModel key={index} url={ENVIRONMENT_ASSETS.rocks[index % ENVIRONMENT_ASSETS.rocks.length] ?? ENVIRONMENT_ASSETS.rocks[0]} position={[rock.x, rock.radius * 0.35, rock.z]} rotation={[0, index * 0.6, 0]} scale={rock.radius * 0.9} />)}</group>;
}

export function SceneAtmosphere({ children }: { children?: ReactNode }) {
  return <>
    <color attach="background" args={["#102a43"]} />
    <fog attach="fog" args={["#102a43", 18, 42]} />
    <ambientLight intensity={1.5} color="#b8d8d8" />
    <directionalLight castShadow position={[8, 15, 5]} intensity={2.2} color="#ffe8b6" shadow-mapSize={[1024, 1024]} />
    {children}
  </>;
}
