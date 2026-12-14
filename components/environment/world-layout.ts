import type { PathId } from "@/types";

export type WorldZone = "village" | "junction" | "river-trail" | "wooden-bridge" | "mountain-trail" | "landslide-zone" | "hospital";
export type HazardKind = "fast-water" | "flooded-bridge" | "landslide" | null;

export interface WorldObservation {
  zone: WorldZone;
  nearbyPath: PathId | null;
  hazard: HazardKind;
  landmark: string;
  directionToHospital: string;
  distanceToHospital: number;
}

export const EXPLORER_START: [number, number, number] = [0, 0, 18];
export const HOSPITAL_POSITION: [number, number, number] = [0, 0, -46];

const pathCenters: Record<PathId, [number, number]> = {
  "river-trail": [-11, 8],
  "wooden-bridge": [0, 0],
  "mountain-trail": [10, -11],
};

export const getWorldObservation = (x: number, z: number): WorldObservation => {
  const distanceToHospital = Math.hypot(x - HOSPITAL_POSITION[0], z - HOSPITAL_POSITION[2]);
  const zone = getZone(x, z);
  const nearbyPath = getNearbyPath(x, z);
  const hazard: HazardKind = zone === "landslide-zone" ? "landslide" : zone === "wooden-bridge" ? "flooded-bridge" : zone === "river-trail" ? "fast-water" : null;
  const landmark = zone === "hospital"
    ? "Mountain hospital"
    : zone === "landslide-zone"
      ? "Fresh landslide debris and a blocked mountain cut"
      : zone === "wooden-bridge"
        ? "Flooded wooden bridge over the river"
        : zone === "river-trail"
          ? "Fast river trail"
          : zone === "mountain-trail"
            ? "Hidden mountain path below the unstable slope"
            : zone === "village"
              ? "Rain-soaked Himalayan village"
              : "Three-way mountain junction";
  return { zone, nearbyPath, hazard, landmark, directionToHospital: directionTo(x, z, HOSPITAL_POSITION[0], HOSPITAL_POSITION[2]), distanceToHospital, };
};

export const getZone = (x: number, z: number): WorldZone => {
  if (Math.hypot(x - HOSPITAL_POSITION[0], z - HOSPITAL_POSITION[2]) < 3.2) return "hospital";
  if (x > 8 && z < -10) return "landslide-zone";
  if (Math.abs(x) < 2.6 && z > -3.8 && z < 3.4) return "wooden-bridge";
  if (x < -6.5 && z > -3 && z < 10) return "river-trail";
  if (x > 6.5 && z > -10 && z < 13) return "mountain-trail";
  if (z > 13) return "village";
  return "junction";
};

export const getNearbyPath = (x: number, z: number): PathId | null => {
  let closest: PathId | null = null;
  let distance = Number.POSITIVE_INFINITY;
  for (const [pathId, [centerX, centerZ]] of Object.entries(pathCenters) as [PathId, [number, number]][]) {
    const candidateDistance = Math.hypot(x - centerX, z - centerZ);
    if (candidateDistance < distance) {
      distance = candidateDistance;
      closest = pathId;
    }
  }
  return distance < 5.2 ? closest : null;
};

export const directionTo = (fromX: number, fromZ: number, toX: number, toZ: number): string => {
  const dx = toX - fromX;
  const dz = toZ - fromZ;
  if (Math.abs(dx) > Math.abs(dz) * 1.7) return dx < 0 ? "west" : "east";
  if (Math.abs(dz) > Math.abs(dx) * 1.7) return dz < 0 ? "north" : "south";
  if (dx < 0 && dz < 0) return "northwest";
  if (dx > 0 && dz < 0) return "northeast";
  if (dx < 0) return "southwest";
  return "southeast";
};
