"use client";

import { PointerLockControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { WorldObservation } from "./world-layout";
import { EXPLORER_START, getWorldObservation } from "./world-layout";
import { canOccupy } from "./collision";
import { GLTFCharacter } from "./GLTFCharacter";
import { LostPathWorld } from "./LostPathWorld";

interface WorldCanvasProps {
  onObservationChange: (observation: WorldObservation) => void;
}

/** First-person Explorer scene. The Navigator never mounts this canvas. */
export function WorldCanvas({ onObservationChange }: WorldCanvasProps) {
  return <div className="absolute inset-0 overflow-hidden bg-slate-950" aria-label="First-person Deaf Explorer view of the storm mountain village">
    <Canvas shadows camera={{ position: [EXPLORER_START[0], 1.62, EXPLORER_START[2]], fov: 72 }} dpr={[1, 1.35]}>
      <LostPathWorld />
      <FirstPersonController onObservationChange={onObservationChange} />
      <PointerLockControls minPolarAngle={0.72} maxPolarAngle={2.42} />
    </Canvas>
  </div>;
}

function FirstPersonController({ onObservationChange }: WorldCanvasProps) {
  const { camera } = useThree();
  const keys = useRef(new Set<string>());
  const position = useRef(new THREE.Vector3(EXPLORER_START[0], 0, EXPLORER_START[2]));
  const velocity = useRef(new THREE.Vector3());
  const actor = useRef<THREE.Group>(null);
  const lastObservationKey = useRef("");
  const [moving, setMoving] = useState(false);
  const [running, setRunning] = useState(false);
  const forward = useMemo(() => new THREE.Vector3(), []);
  const right = useMemo(() => new THREE.Vector3(), []);
  const targetVelocity = useMemo(() => new THREE.Vector3(), []);
  const step = useMemo(() => new THREE.Vector3(), []);
  const input = useMemo(() => new THREE.Vector2(), []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"].includes(key)) event.preventDefault();
      keys.current.add(key);
    };
    const onKeyUp = (event: KeyboardEvent) => keys.current.delete(event.key.toLowerCase());
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => { window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp); };
  }, []);

  useFrame((_, delta) => {
    input.set(0, 0);
    if (keys.current.has("w") || keys.current.has("arrowup")) input.y += 1;
    if (keys.current.has("s") || keys.current.has("arrowdown")) input.y -= 1;
    if (keys.current.has("a") || keys.current.has("arrowleft")) input.x -= 1;
    if (keys.current.has("d") || keys.current.has("arrowright")) input.x += 1;
    const isRunning = keys.current.has("shift") && input.lengthSq() > 0;
    const isMoving = input.lengthSq() > 0;
    setMoving((current) => current === isMoving ? current : isMoving);
    setRunning((current) => current === isRunning ? current : isRunning);
    targetVelocity.set(0, 0, 0);
    if (isMoving) {
      input.normalize();
      camera.getWorldDirection(forward);
      forward.y = 0;
      forward.normalize();
      right.crossVectors(forward, camera.up).normalize();
      const speed = isRunning ? 5.8 : 3.5;
      targetVelocity.set((forward.x * input.y + right.x * input.x) * speed, 0, (forward.z * input.y + right.z * input.x) * speed);
    }
    velocity.current.lerp(targetVelocity, 1 - Math.exp(-11 * Math.min(delta, 0.05)));
    if (velocity.current.lengthSq() > 0.0001) {
      step.copy(velocity.current).multiplyScalar(Math.min(delta, 0.05));
      const candidateX = position.current.x + step.x;
      const candidateZ = position.current.z + step.z;
      if (!canOccupy(candidateX, candidateZ, 0.42)) {
        velocity.current.set(0, 0, 0);
        setMoving(false);
        setRunning(false);
        return;
      }
      position.current.x = candidateX;
      position.current.z = candidateZ;
    }
    camera.position.set(position.current.x, 1.62, position.current.z);
    if (actor.current) actor.current.position.copy(position.current);
    const observation = getWorldObservation(position.current.x, position.current.z);
    const key = `${observation.zone}:${observation.nearbyPath ?? "none"}:${observation.hazard ?? "none"}`;
    if (key !== lastObservationKey.current) {
      lastObservationKey.current = key;
      onObservationChange(observation);
    }
  });

  return <GLTFCharacter role="deaf-explorer" position={[0, 0, 0]} active animationMode={moving ? "walk" : "idle"} animationSpeed={running ? 1.45 : 1} groupRef={actor} />;
}
