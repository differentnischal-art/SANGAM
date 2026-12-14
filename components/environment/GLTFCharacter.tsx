"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type Ref } from "react";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import * as THREE from "three";
import type { Group } from "three";
import type { PlayerRole } from "@/types";
import { CHARACTER_ASSETS } from "./assets";

export type CharacterAnimationMode = "idle" | "walk" | "tpose";
interface GLTFCharacterProps { role: PlayerRole; position: [number, number, number]; active: boolean; animationMode?: CharacterAnimationMode; animationSpeed?: number; groupRef?: Ref<Group>; }

export function GLTFCharacter({ role, position, active, animationMode = "idle", animationSpeed = 1, groupRef }: GLTFCharacterProps) {
  const modelUrl = role === "blind-pathfinder" ? CHARACTER_ASSETS.pathfinder : CHARACTER_ASSETS.explorer;
  const { scene } = useGLTF(modelUrl);
  const { animations } = useGLTF(CHARACTER_ASSETS.animations);
  const group = useRef<Group>(null);
  const clone = useMemo(() => SkeletonUtils.clone(scene), [scene]);
  const mixer = useMemo(() => new THREE.AnimationMixer(clone), [clone]);
  const scale = useMemo(() => {
    const bounds = new THREE.Box3().setFromObject(clone);
    const height = Math.max(bounds.max.y - bounds.min.y, 0.001);
    // The reference character is approximately 1.8 m tall; keep all downloaded landmarks in this scale.
    return 1.8 / height;
  }, [clone]);

  useEffect(() => {
    clone.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
  }, [clone]);

  useEffect(() => {
    const clipName = animationMode === "tpose" ? "A_TPose" : animationMode === "walk" ? "Walk_Carry_Loop" : "Idle_No_Loop";
    const clip = animations.find((candidate) => candidate.name === clipName) ?? animations[0];
    if (!clip) return;
    mixer.stopAllAction();
    const action = mixer.clipAction(clip, clone);
    action.reset().setEffectiveTimeScale(animationSpeed).fadeIn(0.15).play();
    return () => { action.fadeOut(0.1); mixer.stopAllAction(); };
  }, [animationMode, animationSpeed, animations, clone, mixer]);

  useFrame((_, delta) => mixer.update(delta));

  return <group ref={(node) => { group.current = node; if (typeof groupRef === "function") groupRef(node); else if (groupRef) groupRef.current = node; }} position={position} scale={scale}>
    <primitive object={clone} />
    <pointLight color={role === "blind-pathfinder" ? "#39c6c8" : "#f4a261"} intensity={active ? 0.45 : 0.15} distance={2.5} position={[0, 1.2, 0]} />
  </group>;
}

useGLTF.preload(CHARACTER_ASSETS.pathfinder);
useGLTF.preload(CHARACTER_ASSETS.explorer);
useGLTF.preload(CHARACTER_ASSETS.animations);
