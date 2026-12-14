export interface CollisionCircle { x: number; z: number; radius: number; }
export interface CollisionBox { x: number; z: number; halfWidth: number; halfDepth: number; id: string; }

export const WORLD_BOUNDS = { minX: -26, maxX: 26, minZ: -52, maxZ: 22 } as const;

/** Shared low-poly world blockers used by movement and scene placement. */
export const WORLD_BLOCKERS: readonly CollisionCircle[] = [
  { x: -22, z: 8, radius: 1.5 },
  { x: -22, z: -8, radius: 1.2 },
  { x: 22, z: 4, radius: 1.5 },
  { x: 22, z: 14, radius: 1.2 },
  { x: -20, z: -23, radius: 1.4 },
  { x: 21, z: -31, radius: 1.6 },
  { x: 6, z: -12, radius: 1.2 },
];

/** Independent pine-trunk colliders. They intentionally sit beside paths, not on them. */
export const PINE_TREE_TRUNKS: readonly CollisionCircle[] = [
  { x: -20, z: 17, radius: 0.62 }, { x: -22, z: 11, radius: 0.62 }, { x: -20, z: 5, radius: 0.62 }, { x: -21, z: -4, radius: 0.62 }, { x: -22, z: -14, radius: 0.62 }, { x: -21, z: -24, radius: 0.62 }, { x: -22, z: -35, radius: 0.62 }, { x: -20, z: -45, radius: 0.62 },
  { x: 20, z: 18, radius: 0.62 }, { x: 22, z: 12, radius: 0.62 }, { x: 21, z: 6, radius: 0.62 }, { x: 22, z: -4, radius: 0.62 }, { x: 21, z: -14, radius: 0.62 }, { x: 22, z: -24, radius: 0.62 }, { x: 20, z: -35, radius: 0.62 }, { x: 21, z: -45, radius: 0.62 },
  { x: -14, z: 14, radius: 0.58 }, { x: 14, z: 14, radius: 0.58 }, { x: -12, z: 7, radius: 0.58 }, { x: 12, z: 8, radius: 0.58 }, { x: -12, z: -8, radius: 0.58 }, { x: 14, z: -9, radius: 0.58 }, { x: 16, z: -20, radius: 0.58 }, { x: 7, z: -27, radius: 0.58 }, { x: 14, z: -36, radius: 0.58 }, { x: 7, z: -42, radius: 0.58 }, { x: -12, z: -34, radius: 0.58 },
];

/** Independent hazard/building colliders. Render meshes are never used as physics geometry. */
export const WORLD_HAZARD_COLLIDERS: readonly CollisionBox[] = [
  { id: "river-water-west", x: -10.6, z: 0, halfWidth: 8.6, halfDepth: 1.75 },
  { id: "river-water-east", x: 10.6, z: 0, halfWidth: 8.6, halfDepth: 1.75 },
  { id: "village-house-west", x: -14, z: 17, halfWidth: 2.1, halfDepth: 1.7 },
  { id: "village-house-east", x: 14, z: 16, halfWidth: 2.1, halfDepth: 1.7 },
  { id: "village-house-east-hill", x: 7.2, z: 18, halfWidth: 1.8, halfDepth: 1.6 },
  { id: "landslide-debris", x: 12, z: -16, halfWidth: 2.7, halfDepth: 0.65 },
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
  if (PINE_TREE_TRUNKS.some((trunk) => circleBlocksPosition(x, z, radius, trunk))) return false;
  return !WORLD_HAZARD_COLLIDERS.some((blocker) => boxBlocksPosition(x, z, radius, blocker));
};
