"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { PlayerRole } from "@/types";
import { canOccupy } from "./collision";
import { ForestJunction, SceneAtmosphere } from "./ForestJunction";
import { GLTFCharacter } from "./GLTFCharacter";

export type WorldPosition = [number, number, number];
export type WorldPositions = Record<PlayerRole, WorldPosition>;

interface WorldCanvasProps { activeRole: PlayerRole; positions: WorldPositions; onPositionsChange: (positions: WorldPositions) => void; onMovement: (role: PlayerRole, position: WorldPosition) => void; onStopped?: (role: PlayerRole) => void; }

export function WorldCanvas({ activeRole, positions, onPositionsChange, onMovement }: WorldCanvasProps) {
  const [moving, setMoving] = useState<Record<PlayerRole, boolean>>({ "blind-pathfinder": false, "deaf-explorer": false });
  return <div className="absolute inset-0 overflow-hidden bg-slate-950" aria-label="The Lost Path 3D forest junction">
    <Canvas shadows camera={{ position: [8, 8, 12], fov: 45 }} dpr={[1, 1.5]}>
      <SceneAtmosphere>
        <ForestJunction />
        <GLTFCharacter role="blind-pathfinder" position={positions["blind-pathfinder"]} active={activeRole === "blind-pathfinder"} animationMode={moving["blind-pathfinder"] ? "walk" : "idle"} />
        <GLTFCharacter role="deaf-explorer" position={positions["deaf-explorer"]} active={activeRole === "deaf-explorer"} animationMode={moving["deaf-explorer"] ? "walk" : "idle"} />
        <MovementController activeRole={activeRole} positions={positions} onPositionsChange={onPositionsChange} onMovement={(role, position) => { onMovement(role, position); setMoving((current) => ({ ...current, [role]: true })); }} onStopped={(role) => setMoving((current) => ({ ...current, [role]: false }))} />
        <CameraFollow position={positions[activeRole]} />
      </SceneAtmosphere>
    </Canvas>
  </div>;
}

function MovementController({ activeRole, positions, onPositionsChange, onMovement, onStopped }: WorldCanvasProps) {
  const keys = useRef(new Set<string>());
  const lastPosition = useRef<WorldPosition>(positions[activeRole]);
  const speed = 4.2;
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (["w", "a", "s", "d", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) event.preventDefault();
      keys.current.add(event.key.toLowerCase());
    };
    const onKeyUp = (event: KeyboardEvent) => keys.current.delete(event.key.toLowerCase());
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => { window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp); };
  }, []);
  useEffect(() => { lastPosition.current = positions[activeRole]; }, [activeRole, positions]);
  useFrame((_, delta) => {
    const direction = new THREE.Vector2(0, 0);
    if (keys.current.has("w") || keys.current.has("arrowup")) direction.y -= 1;
    if (keys.current.has("s") || keys.current.has("arrowdown")) direction.y += 1;
    if (keys.current.has("a") || keys.current.has("arrowleft")) direction.x -= 1;
    if (keys.current.has("d") || keys.current.has("arrowright")) direction.x += 1;
    if (direction.lengthSq() === 0) { onStopped?.(activeRole); return; }
    direction.normalize().multiplyScalar(speed * Math.min(delta, 0.05));
    const current = lastPosition.current;
    const next: WorldPosition = [current[0] + direction.x, current[1], current[2] + direction.y];
    if (!canOccupy(next[0], next[2])) { onStopped?.(activeRole); return; }
    lastPosition.current = next;
    onPositionsChange({ ...positions, [activeRole]: next });
    onMovement(activeRole, next);
  });
  return null;
}

function CameraFollow({ position }: { position: WorldPosition }) {
  const { camera } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, delta) => {
    const desired = new THREE.Vector3(position[0] + 7, 7.5, position[2] + 8);
    camera.position.lerp(desired, 1 - Math.pow(0.001, Math.min(delta, 0.05)));
    target.set(position[0], 0.8, position[2]);
    camera.lookAt(target);
  });
  return null;
}
