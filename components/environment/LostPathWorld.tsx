"use client";

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { DOWNLOADED_ASSETS, DOWNLOADED_ASSET_SCALES, ENVIRONMENT_ASSETS } from "./assets";
import { EnvironmentModel } from "./EnvironmentModel";
import { WORLD_BLOCKERS } from "./collision";
import { HOSPITAL_POSITION } from "./world-layout";

export function LostPathWorld() {
  return <group>
    <StormAtmosphere />
    <Terrain />
    <MountainBackdrops />
    <Suspense fallback={null}><DownloadedLandmarks /></Suspense>
    <Village />
    <Hospital />
    <River />
    <Paths />
    <FloodedBridge />
    <LandslideZone />
    <Forest />
    <Rainfall />
  </group>;
}

function DownloadedLandmarks() {
  return <group>
    <EnvironmentModel url={DOWNLOADED_ASSETS.mountainRange} position={[0, -0.5, -18]} scale={DOWNLOADED_ASSET_SCALES.mountainRange} />
    <EnvironmentModel url={DOWNLOADED_ASSETS.waterfallRiver} position={[-4, 4.5, -11]} scale={DOWNLOADED_ASSET_SCALES.waterfallRiver} />
    <EnvironmentModel url={DOWNLOADED_ASSETS.villageHouse} position={[-14, 0, 9]} scale={DOWNLOADED_ASSET_SCALES.villageHouse} />
  </group>;
}

function StormAtmosphere() {
  return <>
    <color attach="background" args={["#152a35"]} />
    <fog attach="fog" args={["#152a35", 15, 48]} />
    <ambientLight intensity={0.8} color="#9fb9bf" />
    <directionalLight castShadow position={[-8, 16, 8]} intensity={1.35} color="#bfd7dc" shadow-mapSize={[1024, 1024]} />
    <hemisphereLight intensity={0.45} color="#9bb8c4" groundColor="#17251f" />
  </>;
}

function Terrain() {
  return <group>
    <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.18, -3]}>
      <planeGeometry args={[48, 40, 8, 8]} />
      <meshStandardMaterial color="#334a3e" roughness={1} />
    </mesh>
    <mesh receiveShadow position={[0, -0.08, 5]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[42, 12]} />
      <meshStandardMaterial color="#465946" roughness={1} />
    </mesh>
  </group>;
}

function MountainBackdrops() {
  const backdrops: [number, number, number, number, number][] = [
    [-17, 3, -5, 7, 10], [17, 4, -7, 8, 13], [-10, 2, -15, 9, 9], [11, 2, -17, 10, 11],
  ];
  return <group>
    {backdrops.map(([x, y, z, radius, height], index) => <mesh key={index} castShadow position={[x, y, z]} rotation={[0, index % 2 ? 0.12 : -0.12, index % 2 ? -0.1 : 0.1]}>
      <coneGeometry args={[radius, height, 7]} />
      <meshStandardMaterial color={index % 2 ? "#33454a" : "#3f514a"} roughness={1} />
    </mesh>)}
  </group>;
}

function Village() {
  return <group>
    <House position={[-14, 0, 9]} scale={1.2} />
    <House position={[-10, 0, 11]} scale={0.9} />
    <House position={[14, 0, 10]} scale={1.1} />
    <House position={[17, 0, 6]} scale={0.8} />
    <Html position={[-13, 2.6, 9]} center distanceFactor={20}><span className="rounded bg-slate-950/75 px-2 py-1 text-[10px] font-bold text-white">Rain-soaked village</span></Html>
  </group>;
}

function House({ position, scale }: { position: [number, number, number]; scale: number }) {
  return <group position={position} scale={scale}>
    <mesh castShadow receiveShadow position={[0, 1, 0]}><boxGeometry args={[3, 2, 2.4]} /><meshStandardMaterial color="#696258" roughness={0.95} /></mesh>
    <mesh castShadow position={[0, 2.35, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[2.25, 1.1, 4]} /><meshStandardMaterial color="#3d4142" roughness={1} /></mesh>
    <mesh position={[0, 0.85, 1.23]}><boxGeometry args={[0.45, 0.8, 0.03]} /><meshStandardMaterial color="#e89b43" emissive="#6b3d13" emissiveIntensity={0.8} /></mesh>
  </group>;
}

function Hospital() {
  return <group position={HOSPITAL_POSITION}>
    <mesh castShadow receiveShadow position={[0, 1.6, 0]}><boxGeometry args={[5, 3.2, 4]} /><meshStandardMaterial color="#b7c3c0" roughness={0.85} /></mesh>
    <mesh castShadow position={[0, 3.6, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[3.7, 1.5, 4]} /><meshStandardMaterial color="#566a6c" roughness={0.95} /></mesh>
    <mesh position={[0, 1.9, 2.03]}><boxGeometry args={[1.1, 0.22, 0.04]} /><meshStandardMaterial color="#b4232e" emissive="#4b1118" emissiveIntensity={0.55} /></mesh>
    <mesh position={[0, 2.45, 2.03]}><boxGeometry args={[0.22, 1.1, 0.04]} /><meshStandardMaterial color="#b4232e" emissive="#4b1118" emissiveIntensity={0.55} /></mesh>
    <pointLight position={[0, 2, 2.5]} intensity={1.2} distance={7} color="#ffd89a" />
    <Html position={[0, 4.8, 0]} center distanceFactor={18}><span className="rounded bg-rose-950/85 px-2 py-1 text-xs font-black text-rose-100">HOSPITAL · MEDICINE</span></Html>
  </group>;
}

function Paths() {
  return <group>
    <PathSurface position={[-10, 0.01, 5]} rotation={0.08} width={3.2} length={16} color="#706553" />
    <PathSurface position={[0, 0.01, -8]} rotation={0} width={3.1} length={22} color="#746a58" />
    <PathSurface position={[10, 0.02, 4]} rotation={-0.35} width={3} length={16} color="#665e50" />
    <PathSurface position={[8, 0.03, -10]} rotation={-0.7} width={2} length={9} color="#7b6c57" />
    <LandmarkLabel position={[-10, 0.08, 10]} text="River trail" />
    <LandmarkLabel position={[0, 0.08, 5]} text="Flooded bridge" />
    <LandmarkLabel position={[10, 0.08, 10]} text="Mountain trail" />
    <LandmarkLabel position={[8, 0.08, -14]} text="Hidden path" />
  </group>;
}

function PathSurface({ position, rotation, width, length, color }: { position: [number, number, number]; rotation: number; width: number; length: number; color: string }) {
  return <mesh receiveShadow position={position} rotation={[-Math.PI / 2, 0, rotation]}><planeGeometry args={[width, length]} /><meshStandardMaterial color={color} roughness={1} /></mesh>;
}

function LandmarkLabel({ position, text }: { position: [number, number, number]; text: string }) {
  return <Html position={position} center distanceFactor={19}><span className="rounded bg-slate-950/80 px-2 py-1 text-[10px] font-bold text-white">{text}</span></Html>;
}

function River() {
  const waterRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (waterRef.current) waterRef.current.position.x = Math.sin(state.clock.elapsedTime * 1.5) * 0.08;
  });
  return <group position={[0, -0.06, 0]}>
    <mesh receiveShadow><boxGeometry args={[46, 0.12, 3.5]} /><meshStandardMaterial color="#285f75" roughness={0.22} metalness={0.18} /></mesh>
    <group ref={waterRef}>{[-18, -13, -8, -3, 2, 7, 12, 17].map((x) => <mesh key={x} position={[x, 0.09, Math.sin(x) * 0.6]} rotation={[0, 0, 0.18]}><boxGeometry args={[3.2, 0.035, 0.12]} /><meshStandardMaterial color="#b7e0e1" emissive="#164e63" emissiveIntensity={0.5} /></mesh>)}</group>
  </group>;
}

function FloodedBridge() {
  return <group position={[0, 0.52, 0]}>
    <Suspense fallback={<ProceduralBridge />}><EnvironmentModel url={DOWNLOADED_ASSETS.bridge} position={[0, -0.52, 0]} scale={DOWNLOADED_ASSET_SCALES.bridge} /></Suspense>
    <pointLight position={[0, 0.9, 0]} color="#7cd6df" intensity={0.55} distance={4} />
  </group>;
}

function ProceduralBridge() {
  return <group>
    {[-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map((z, index) => <mesh key={z} castShadow position={[0, index === 3 ? -0.08 : 0, z]} rotation={[0, index % 2 ? 0.03 : -0.02, 0]}><boxGeometry args={[3.8, 0.22, 0.62]} /><meshStandardMaterial color={index === 3 ? "#4d4038" : "#785843"} roughness={1} /></mesh>)}
    {[-1.65, 1.65].map((x) => <group key={x}><mesh castShadow position={[x, 0.56, 0]}><cylinderGeometry args={[0.1, 0.14, 1.5, 7]} /><meshStandardMaterial color="#3e3029" /></mesh><mesh castShadow position={[x, 0.95, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.08, 0.08, 3.5, 7]} /><meshStandardMaterial color="#4a3730" /></mesh></group>)}
  </group>;
}

function LandslideZone() {
  const debris: [number, number, number, number][] = [
    [8.7, 0.55, -5.2, 1.2], [10.2, 0.75, -6.1, 1.5], [11.9, 0.5, -5, 1], [9.7, 0.45, -7.5, 0.9], [12.5, 0.65, -7.2, 1.3],
  ];
  return <group>
    {debris.map(([x, y, z, scale], index) => <EnvironmentModel key={index} url={ENVIRONMENT_ASSETS.rocks[index % ENVIRONMENT_ASSETS.rocks.length] ?? ENVIRONMENT_ASSETS.rocks[0]} position={[x, y, z]} rotation={[0.1, index * 0.7, -0.08]} scale={scale} />)}
    <mesh position={[10.6, 0.8, -6.4]} rotation={[0, 0, -0.25]}><boxGeometry args={[5.4, 1.5, 0.6]} /><meshStandardMaterial color="#53443b" roughness={1} /></mesh>
    <HazardMarker position={[8, 1.4, -4.2]} text="LANDSLIDE · KEEP CLEAR" />
  </group>;
}

function HazardMarker({ position, text }: { position: [number, number, number]; text: string }) {
  return <group position={position}>
    <mesh castShadow><cylinderGeometry args={[0.06, 0.06, 2.2, 6]} /><meshStandardMaterial color="#261f1b" /></mesh>
    <mesh position={[0, 0.62, 0]}><boxGeometry args={[1.7, 0.45, 0.08]} /><meshStandardMaterial color="#c6653d" emissive="#57291e" emissiveIntensity={0.25} /></mesh>
    <Html position={[0, 1.2, 0]} center distanceFactor={16}><span className="rounded bg-rose-950/90 px-2 py-1 text-[10px] font-black text-rose-100">{text}</span></Html>
  </group>;
}

function Forest() {
  const trees: [number, number, number][] = [
    [-18, 0, 3], [-18, 0, -5], [-16, 0, -14], [-11, 0, -16], [-5, 0, -17], [5, 0, -18], [15, 0, -17], [18, 0, -10], [18, 0, 1], [18, 0, 12], [-18, 0, 12], [-8, 0, 12], [7, 0, 12],
  ];
  return <group>{trees.map((position, index) => <EnvironmentModel key={index} url={ENVIRONMENT_ASSETS.trees[index % ENVIRONMENT_ASSETS.trees.length] ?? ENVIRONMENT_ASSETS.trees[0]} position={position} rotation={[0, index * 0.55, 0]} scale={2.4 + (index % 3) * 0.4} />)}</group>;
}

function Rainfall() {
  const rainRef = useRef<THREE.InstancedMesh>(null);
  const drops = useMemo(() => Array.from({ length: 280 }, (_, index) => ({ x: ((index * 37) % 400) / 10 - 20, y: ((index * 71) % 150) / 10 + 2, z: ((index * 53) % 340) / 10 - 20, speed: 4 + (index % 5) })), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame((_, delta) => {
    if (!rainRef.current) return;
    drops.forEach((drop, index) => {
      drop.y -= drop.speed * delta;
      if (drop.y < 0) drop.y = 17;
      dummy.position.set(drop.x, drop.y, drop.z);
      dummy.rotation.set(0.2, 0, -0.12);
      dummy.updateMatrix();
      rainRef.current!.setMatrixAt(index, dummy.matrix);
    });
    rainRef.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={rainRef} args={[undefined, undefined, drops.length]}>
    <cylinderGeometry args={[0.008, 0.008, 0.8, 4]} />
    <meshBasicMaterial color="#b9d6dc" transparent opacity={0.32} />
  </instancedMesh>;
}

export const WORLD_COLLISION_BLOCKERS = WORLD_BLOCKERS;
