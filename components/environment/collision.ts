export interface CollisionCircle { x: number; z: number; radius: number; }
export interface CollisionBox { x: number; z: number; halfWidth: number; halfDepth: number; id: string; }

export const WORLD_BOUNDS = { minX: -20, maxX: 20, minZ: -20, maxZ: 14 } as const;

/** Shared low-poly world blockers used by movement and scene placement. */
export const WORLD_BLOCKERS: readonly CollisionCircle[] = [
  { x: -17, z: 4, radius: 1.5 },
  { x: -17, z: -8, radius: 1.2 },
  { x: 17, z: 2, radius: 1.5 },
  { x: 17, z: 12, radius: 1.2 },
  { x: -15, z: -8, radius: 1.4 },
  { x: 15, z: -12, radius: 1.6 },
  { x: 6, z: -8, radius: 1.2 },
];

/** Independent hazard/building colliders. Render meshes are never used as physics geometry. */
export const WORLD_HAZARD_COLLIDERS: readonly CollisionBox[] = [
  { id: "river-water-west", x: -10.6, z: 0, halfWidth: 8.6, halfDepth: 1.75 },
  { id: "river-water-east", x: 10.6, z: 0, halfWidth: 8.6, halfDepth: 1.75 },
  { id: "village-house-west", x: -14, z: 9, halfWidth: 2.1, halfDepth: 1.7 },
  { id: "village-house-east", x: 14, z: 10, halfWidth: 2.1, halfDepth: 1.7 },
  { id: "landslide-debris", x: 10.6, z: -6.4, halfWidth: 2.7, halfDepth: 0.65 },
];

const circleBlocksPosition = (x: number, z: number, radius: number, blocker: CollisionCircle): boolean =>
  Math.hypot(x - blocker.x, z - blocker.z) < radius + blocker.radius;

const boxBlocksPosition = (x: number, z: number, radius: number, blocker: CollisionBox): boolean => {
  const closestX = Math.max(blocker.x - blocker.halfWidth, Math.min(x, blocker.x + blocker.halfWidth));
  const closestZ = Math.max(blocker.z - blocker.halfDepth, Math.min(z, blocker.z + blocker.halfDepth));
  return Math.hypot(x - closestX, z - closestZ) < radius;
};

export const canOccupy = (x: number, z: number, radius = 0.45): boolean => {
  if (x - radius < WORLD_BOUNDS.minX || x + radius > WORLD_BOUNDS.maxX || z - radius < WORLD_BOUNDS.minZ || z + radius > WORLD_BOUNDS.maxZ) return false;
  if (WORLD_BLOCKERS.some((blocker) => circleBlocksPosition(x, z, radius, blocker))) return false;
  return !WORLD_HAZARD_COLLIDERS.some((blocker) => boxBlocksPosition(x, z, radius, blocker));
};
