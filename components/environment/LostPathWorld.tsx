"use client";

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { DOWNLOADED_ASSETS, DOWNLOADED_ASSET_SCALES, PINE_TREE_ASSET } from "./assets";
import { EnvironmentModel } from "./EnvironmentModel";
import { PINE_TREE_TRUNKS, WORLD_BLOCKERS } from "./collision";
import { HOSPITAL_POSITION } from "./world-layout";

/**
 * The playable Lost Path world. Static downloaded assets are used as landmarks;
 * terrain, vegetation, hazards and weather remain procedural so the scene stays
 * deterministic, inspectable and resilient when an optional GLB fails to load.
 */
export function LostPathWorld() {
  return (
    <group>
      <StormAtmosphere />
      <Terrain />
      <Suspense fallback={null}>
        <DownloadedLandmarks />
      </Suspense>
      <Village />
      <Hospital />
      <River />
      <Paths />
      <FloodedBridge />
      <LandslideZone />
      <Vegetation />
      <Rainfall />
      <MistBands />
    </group>
  );
}

function StormAtmosphere() {
  return (
    <>
      <color attach="background" args={["#1a2b3b"]} />
      <fog attach="fog" args={["#1a2b3b", 22, 78]} />
      <ambientLight intensity={0.72} color="#9eb4c8" />
      <hemisphereLight intensity={0.86} color="#7189a6" groundColor="#17251f" />
      <directionalLight
        castShadow
        position={[-24, 10, 24]}
        intensity={2.15}
        color="#f2a15e"
        shadow-mapSize={[1536, 1536]}
        shadow-camera-near={1}
        shadow-camera-far={90}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={40}
        shadow-camera-bottom={-54}
      />
      <directionalLight position={[18, 12, -24]} intensity={0.52} color="#8199bb" />
      <pointLight position={[-18, 6, -38]} intensity={2.2} distance={38} color="#e77b43" />
    </>
  );
}

function Terrain() {
  return (
    <group>
      <mesh receiveShadow position={[0, -0.24, -15]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[56, 78, 1, 1]} />
        <meshStandardMaterial color="#30483d" roughness={1} />
      </mesh>
      <mesh receiveShadow position={[0, -0.08, 17]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[48, 12, 1, 1]} />
        <meshStandardMaterial color="#53624b" roughness={1} />
      </mesh>
      <LowPolyCliff position={[-23, 1.8, -5]} scale={[1.4, 1.2, 1]} color="#3b4b4a" />
      <LowPolyCliff position={[23, 2.4, -7]} scale={[1.5, 1.6, 1.1]} color="#344448" />
      <LowPolyCliff position={[-23, 2.2, -27]} scale={[1.5, 1.3, 1]} color="#46554c" />
      <LowPolyCliff position={[23, 2.8, -30]} scale={[1.6, 1.7, 1.1]} color="#4a5549" />
      <LowPolyCliff position={[-22, 2, -47]} scale={[1.3, 1.1, 1]} color="#3e504b" />
      <LowPolyCliff position={[22, 2, -47]} scale={[1.25, 1.2, 1]} color="#3c4d4d" />
    </group>
  );
}

function LowPolyCliff({ position, scale, color }: { position: [number, number, number]; scale: [number, number, number]; color: string }) {
  return (
    <mesh castShadow receiveShadow position={position} scale={scale}>
      <coneGeometry args={[5.6, 5.2, 7]} />
      <meshStandardMaterial color={color} roughness={1} flatShading />
    </mesh>
  );
}

function DownloadedLandmarks() {
  return <group>
    {/* The downloaded water landmark is aligned to the same world origin as the bridge. */}
    <EnvironmentModel url={DOWNLOADED_ASSETS.waterfallRiver} position={[0, -0.72, 0]} rotation={[0, 0, 0]} scale={DOWNLOADED_ASSET_SCALES.waterfallRiver} />
    <EnvironmentModel url={DOWNLOADED_ASSETS.villageHouse} position={[-14, -0.02, 17]} rotation={[0, 0.16, 0]} scale={DOWNLOADED_ASSET_SCALES.villageHouse} />
    <EnvironmentModel url={DOWNLOADED_ASSETS.villageHouse} position={[13.5, -0.02, 16]} rotation={[0, -0.22, 0]} scale={DOWNLOADED_ASSET_SCALES.villageHouse * 0.94} />
    <EnvironmentModel url={DOWNLOADED_ASSETS.villageHouse} position={[7.2, -0.02, 18]} rotation={[0, 0.6, 0]} scale={DOWNLOADED_ASSET_SCALES.villageHouse * 0.82} />
  </group>;
}

function Village() {
  return <group>
    <VillageCourtyard position={[-14, 0, 17]} />
    <VillageCourtyard position={[13.5, 0, 16]} rotation={-0.2} />
    <VillageCourtyard position={[7.2, 0, 18]} rotation={0.6} scale={0.84} />
    <PrayerFlagLine />
    <LandmarkLabel position={[-10.4, 2.9, 17.5]} text="RAIN-SOAKED VILLAGE" />
  </group>;
}

function VillageCourtyard({ position, rotation = 0, scale = 1 }: { position: [number, number, number]; rotation?: number; scale?: number }) {
  return <group position={position} rotation={[0, rotation, 0]} scale={scale}>
    <mesh receiveShadow position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2.9, 8]} /><meshStandardMaterial color="#6d6556" roughness={1} /></mesh>
    <mesh castShadow position={[0, 0.55, 1.8]} rotation={[0, 0, 0.06]}><boxGeometry args={[1.8, 0.1, 0.1]} /><meshStandardMaterial color="#6b4d39" roughness={1} /></mesh>
    <mesh castShadow position={[-1.2, 0.42, -1]} rotation={[0, 0, 0.1]}><cylinderGeometry args={[0.08, 0.11, 1.5, 6]} /><meshStandardMaterial color="#594235" roughness={1} /></mesh>
  </group>;
}

function PrayerFlagLine() {
  return <group position={[0, 0, 17.2]}>{[-3, -1.5, 0, 1.5, 3].map((x, index) => <group key={x} position={[x, 0, 0]}>
    <mesh castShadow position={[0, 1.1, 0]}><cylinderGeometry args={[0.025, 0.035, 2.2, 5]} /><meshStandardMaterial color="#4d392e" /></mesh>
    <mesh position={[0.12, 1.7, 0]} rotation={[0, 0, -0.1]}><planeGeometry args={[0.34, 0.22]} /><meshBasicMaterial color={index % 2 ? "#d36d5b" : "#e7b45f"} side={THREE.DoubleSide} /></mesh>
  </group>)}</group>;
}

function Hospital() {
  return <group position={HOSPITAL_POSITION}>
    <mesh castShadow receiveShadow position={[0, 1.55, 0]}><boxGeometry args={[5.4, 3.1, 4.4]} /><meshStandardMaterial color="#b9c7c5" roughness={0.84} /></mesh>
    <mesh castShadow position={[0, 3.55, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[3.9, 1.35, 4]} /><meshStandardMaterial color="#536c70" roughness={0.92} /></mesh>
    <mesh position={[0, 1.85, 2.23]}><boxGeometry args={[1.22, 0.22, 0.05]} /><meshStandardMaterial color="#b62a3b" emissive="#5a1220" emissiveIntensity={0.5} /></mesh>
    <mesh position={[0, 2.4, 2.23]}><boxGeometry args={[0.22, 1.2, 0.05]} /><meshStandardMaterial color="#b62a3b" emissive="#5a1220" emissiveIntensity={0.5} /></mesh>
    <mesh receiveShadow position={[0, 0.04, 2.7]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[4, 4]} /><meshStandardMaterial color="#8b897b" roughness={1} /></mesh>
    <pointLight position={[0, 2, 2.8]} intensity={1.2} distance={8} color="#ffd79a" />
    <LandmarkLabel position={[0, 4.9, 0]} text="HOSPITAL · MEDICINE" tone="rose" />
  </group>;
}

function Paths() {
  return <group>
    <PathRibbon points={[[-1.5, 17.7], [-6, 15], [-11, 11], [-15, 7]]} width={3.1} color="#766957" />
    <PathRibbon points={[[0, 18], [0, 11], [0, 5], [0, 0], [0, -6], [4, -12], [10, -16]]} width={3.2} color="#83745f" />
    <PathRibbon points={[[1.7, 17.5], [6, 15], [10, 11], [13, 5], [13, 0]]} width={3} color="#6d6452" />
    <PathRibbon points={[[10, -16], [8, -21], [7, -27], [5, -33], [2.5, -39], [0, -46]]} width={2.7} color="#71604f" />
    <PathRibbon points={[[-13, 7], [-16, 2], [-17, -5], [-16, -12]]} width={2.2} color="#6d604f" />
    <LandmarkLabel position={[-11.2, 0.05, 10.8]} text="FOREST TRAIL" />
    <LandmarkLabel position={[0, 0.28, 3.8]} text="FLOODED BRIDGE" />
    <LandmarkLabel position={[11.5, 0.05, 7.5]} text="MOUNTAIN TRAIL" />
    <LandmarkLabel position={[7.5, 0.05, -25]} text="HIDDEN PATH" />
  </group>;
}

function PathRibbon({ points, width, color }: { points: [number, number][]; width: number; color: string }) {
  const geometry = useMemo(() => {
    const vertices: number[] = [];
    const indices: number[] = [];
    points.forEach(([x, z], index) => {
      const previous = points[Math.max(0, index - 1)]!;
      const next = points[Math.min(points.length - 1, index + 1)]!;
      const dx = next[0] - previous[0];
      const dz = next[1] - previous[1];
      const length = Math.max(Math.hypot(dx, dz), 0.001);
      const nx = -dz / length;
      const nz = dx / length;
      vertices.push(x + nx * width / 2, 0.015, z + nz * width / 2, x - nx * width / 2, 0.015, z - nz * width / 2);
      if (index > 0) {
        const base = index * 2;
        indices.push(base - 2, base - 1, base, base, base - 1, base + 1);
      }
    });
    const result = new THREE.BufferGeometry();
    result.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    result.setIndex(indices);
    result.computeVertexNormals();
    return result;
  }, [points, width]);
  return <mesh receiveShadow geometry={geometry}><meshStandardMaterial color={color} roughness={1} /></mesh>;
}

function LandmarkLabel({ position, text, tone = "slate" }: { position: [number, number, number]; text: string; tone?: "slate" | "rose" }) {
  return <Html position={position} center distanceFactor={20} zIndexRange={[1, 2]}><span className={`rounded border px-2 py-1 text-[10px] font-black tracking-wide ${tone === "rose" ? "border-rose-300/30 bg-rose-950/90 text-rose-100" : "border-white/15 bg-slate-950/80 text-white"}`}>{text}</span></Html>;
}

function River() {
  const streamRef = useRef<THREE.Group>(null);
  const streamPhases = useMemo(() => Array.from({ length: 20 }, (_, index) => ({ x: -27 + index * 2.8, z: (index % 3 - 1) * 0.52, width: 1.1 + (index % 3) * 0.35 })), []);
  useFrame((_, delta) => {
    if (!streamRef.current) return;
    streamRef.current.children.forEach((child, index) => {
      child.position.x += delta * (2.1 + (index % 3) * 0.35);
      if (child.position.x > 27) child.position.x = -27;
    });
  });
  return <group position={[0, -0.1, 0]}>
    <mesh receiveShadow><boxGeometry args={[56, 0.16, 3.6]} /><meshStandardMaterial color="#1c6178" roughness={0.18} metalness={0.22} /></mesh>
    <mesh receiveShadow position={[0, -0.03, -2.25]}><boxGeometry args={[56, 0.22, 0.85]} /><meshStandardMaterial color="#596354" roughness={1} /></mesh>
    <mesh receiveShadow position={[0, -0.03, 2.25]}><boxGeometry args={[56, 0.22, 0.85]} /><meshStandardMaterial color="#596354" roughness={1} /></mesh>
    <group ref={streamRef}>{streamPhases.map((stream, index) => <mesh key={index} position={[stream.x, 0.11, stream.z]} rotation={[0, 0, index % 2 ? 0.08 : -0.08]}><boxGeometry args={[stream.width, 0.025, 0.11]} /><meshBasicMaterial color="#bee8eb" transparent opacity={0.5} /></mesh>)}</group>
  </group>;
}

function FloodedBridge() {
  return <group position={[0, 0.52, 0]}>
    <Suspense fallback={<ProceduralBridge />}><EnvironmentModel url={DOWNLOADED_ASSETS.bridge} position={[0, -0.52, 0]} scale={DOWNLOADED_ASSET_SCALES.bridge} /></Suspense>
    <pointLight position={[0, 0.95, 0]} color="#7cd6df" intensity={0.5} distance={5} />
  </group>;
}

function ProceduralBridge() {
  return <group>
    {[-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map((z, index) => <mesh key={z} castShadow position={[0, index === 3 ? -0.08 : 0, z]} rotation={[0, index % 2 ? 0.03 : -0.02, 0]}><boxGeometry args={[3.8, 0.22, 0.62]} /><meshStandardMaterial color={index === 3 ? "#4d4038" : "#785843"} roughness={1} /></mesh>)}
    {[-1.65, 1.65].map((x) => <group key={x}><mesh castShadow position={[x, 0.56, 0]}><cylinderGeometry args={[0.1, 0.14, 1.5, 7]} /><meshStandardMaterial color="#3e3029" /></mesh><mesh castShadow position={[x, 0.95, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.08, 0.08, 3.5, 7]} /><meshStandardMaterial color="#4a3730" /></mesh></group>)}
  </group>;
}

function LandslideZone() {
  return <group>
    <mesh receiveShadow position={[10.6, 0.72, -6.4]} rotation={[0, 0, -0.24]}><boxGeometry args={[5.8, 1.35, 0.75]} /><meshStandardMaterial color="#4e4038" roughness={1} /></mesh>
    {Array.from({ length: 9 }, (_, index) => {
      const x = 8.2 + (index % 4) * 1.55;
      const z = -5.3 - Math.floor(index / 4) * 1.2 - (index % 2) * 0.2;
      return <Rock key={index} position={[x, 0.32 + (index % 3) * 0.16, z]} scale={0.55 + (index % 3) * 0.18} rotation={index * 0.4} />;
    })}
    <HazardMarker position={[7.8, 1.35, -4.2]} text="LANDSLIDE · KEEP CLEAR" />
  </group>;
}

function HazardMarker({ position, text }: { position: [number, number, number]; text: string }) {
  return <group position={position}><mesh castShadow><cylinderGeometry args={[0.06, 0.06, 2.2, 6]} /><meshStandardMaterial color="#261f1b" /></mesh><mesh position={[0, 0.62, 0]}><boxGeometry args={[1.7, 0.45, 0.08]} /><meshStandardMaterial color="#c6653d" emissive="#57291e" emissiveIntensity={0.25} /></mesh><LandmarkLabel position={[0, 1.2, 0]} text={text} tone="rose" /></group>;
}

function Vegetation() {
  return <group>
    <Suspense fallback={<ProceduralPineForest />}>
      {PINE_TREE_TRUNKS.map((tree, index) => <WindPineTree key={`${tree.x}-${tree.z}`} position={[tree.x, 0, tree.z]} scale={index % 4 === 0 ? 1.7 : 1.45} phase={index * 0.37} />)}
    </Suspense>
    <group>{WORLD_BLOCKERS.map((rock, index) => <Rock key={index} position={[rock.x, rock.radius * 0.3, rock.z]} scale={rock.radius * 0.8} rotation={index * 0.6} />)}</group>
  </group>;
}

function WindPineTree({ position, scale, phase }: { position: [number, number, number]; scale: number; phase: number }) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (group.current) group.current.rotation.z = Math.sin(clock.elapsedTime * 1.1 + phase) * 0.018;
  });
  return <group ref={group} position={position} scale={scale}><EnvironmentModel url={PINE_TREE_ASSET} /></group>;
}

function ProceduralPineForest() {
  return <group>{PINE_TREE_TRUNKS.map((tree, index) => <group key={`${tree.x}-${tree.z}`} position={[tree.x, 0, tree.z]} scale={index % 4 === 0 ? 1.7 : 1.45}><mesh castShadow receiveShadow position={[0, 1.1, 0]}><cylinderGeometry args={[0.13, 0.22, 2.2, 6]} /><meshStandardMaterial color="#554338" roughness={1} /></mesh><mesh castShadow receiveShadow position={[0, 2.35, 0]}><coneGeometry args={[1.05, 2.2, 7]} /><meshStandardMaterial color="#274d42" roughness={1} flatShading /></mesh><mesh castShadow receiveShadow position={[0, 3.2, 0]}><coneGeometry args={[0.74, 1.55, 7]} /><meshStandardMaterial color="#2d5d4a" roughness={1} flatShading /></mesh></group>)}</group>;
}

function Rock({ position, scale, rotation }: { position: [number, number, number]; scale: number; rotation: number }) {
  return <mesh castShadow receiveShadow position={position} rotation={[0.1, rotation, -0.08]} scale={scale}><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#59615c" roughness={1} flatShading /></mesh>;
}

function Rainfall() {
  const rainRef = useRef<THREE.InstancedMesh>(null);
  const drops = useMemo(() => Array.from({ length: 560 }, (_, index) => ({ x: ((index * 37) % 520) / 10 - 26, y: ((index * 71) % 190) / 10 + 1, z: ((index * 53) % 740) / 10 - 52, speed: 7 + (index % 5) * 0.8 })), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame((_, delta) => {
    if (!rainRef.current) return;
    drops.forEach((drop, index) => {
      drop.y -= drop.speed * delta;
      drop.x += delta * 0.55;
      if (drop.y < 0) drop.y = 20;
      if (drop.x > 26) drop.x = -26;
      dummy.position.set(drop.x, drop.y, drop.z);
      dummy.rotation.set(0.18, 0, -0.08);
      dummy.updateMatrix();
      rainRef.current!.setMatrixAt(index, dummy.matrix);
    });
    rainRef.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={rainRef} args={[undefined, undefined, drops.length]}><cylinderGeometry args={[0.008, 0.008, 0.92, 4]} /><meshBasicMaterial color="#b9d6dc" transparent opacity={0.3} /></instancedMesh>;
}

function MistBands() {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (group.current) group.current.position.x = Math.sin(clock.elapsedTime * 0.08) * 1.4;
  });
  return <group ref={group} position={[0, 3.2, -10]}><mesh><planeGeometry args={[38, 2.2]} /><meshBasicMaterial color="#bfd5d2" transparent opacity={0.055} depthWrite={false} /></mesh><mesh position={[-10, 2.2, -5]}><planeGeometry args={[24, 1.4]} /><meshBasicMaterial color="#aac9cd" transparent opacity={0.04} depthWrite={false} /></mesh></group>;
}

export const WORLD_COLLISION_BLOCKERS = WORLD_BLOCKERS;
