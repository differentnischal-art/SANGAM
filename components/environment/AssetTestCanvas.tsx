"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect } from "react";
import { GLTFCharacter, type CharacterAnimationMode } from "./GLTFCharacter";
import { CHARACTER_ASSETS } from "./assets";
import { SceneAtmosphere } from "./ForestJunction";
import { useGLTF } from "@react-three/drei";
import type { PlayerRole } from "@/types";

interface AssetTestCanvasProps { mode: CharacterAnimationMode; onVerified: (role: PlayerRole) => void; }

export function AssetTestCanvas({ mode, onVerified }: AssetTestCanvasProps) {
  return <div className="h-[26rem] overflow-hidden rounded-2xl border border-slate-700 bg-slate-950">
    <Canvas shadows camera={{ position: [5, 3.2, 7], fov: 42 }}>
      <SceneAtmosphere>
        <Suspense fallback={null}>
          <AssetProbe role="blind-pathfinder" position={[-1.3, 0, 0]} mode={mode} onVerified={onVerified} />
          <AssetProbe role="deaf-explorer" position={[1.3, 0, 0]} mode={mode} onVerified={onVerified} />
        </Suspense>
      </SceneAtmosphere>
    </Canvas>
  </div>;
}

function AssetProbe({ role, position, mode, onVerified }: { role: PlayerRole; position: [number, number, number]; mode: CharacterAnimationMode; onVerified: (role: PlayerRole) => void }) {
  const modelUrl = role === "blind-pathfinder" ? CHARACTER_ASSETS.pathfinder : CHARACTER_ASSETS.explorer;
  const model = useGLTF(modelUrl);
  const animation = useGLTF(CHARACTER_ASSETS.animations);
  useEffect(() => {
    if (model.scene && model.scene.getObjectByProperty("type", "SkinnedMesh") && animation.animations.length > 0) onVerified(role);
  }, [animation.animations.length, model.scene, onVerified, role]);
  return <GLTFCharacter role={role} position={position} active animationMode={mode} />;
}
