"use client";

import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import type { ThreeElements } from "@react-three/fiber";
import * as THREE from "three";

interface EnvironmentModelProps extends Omit<ThreeElements["group"], "scale"> { url: string; scale?: number | [number, number, number]; }

export function EnvironmentModel({ url, scale = 1, ...props }: EnvironmentModelProps) {
  const { scene } = useGLTF(url);
  const instance = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);
  return <group {...props} scale={scale}><primitive object={instance} /></group>;
}
