export interface CollisionCircle { x: number; z: number; radius: number; }

export const WORLD_BOUNDS = { minX: -16, maxX: 16, minZ: -12, maxZ: 12 } as const;

/** Shared low-poly world blockers used by movement and scene placement. */
export const WORLD_BLOCKERS: readonly CollisionCircle[] = [
  { x: -6, z: -1, radius: 1.1 },
  { x: -8, z: 3, radius: 1.4 },
  { x: 4, z: 4, radius: 1.2 },
  { x: 8, z: 7, radius: 1.3 },
  { x: 10, z: -5, radius: 1.2 },
  { x: -10, z: -6, radius: 1.3 },
];

export const canOccupy = (x: number, z: number, radius = 0.45): boolean => {
  if (x - radius < WORLD_BOUNDS.minX || x + radius > WORLD_BOUNDS.maxX || z - radius < WORLD_BOUNDS.minZ || z + radius > WORLD_BOUNDS.maxZ) return false;
  return WORLD_BLOCKERS.every((blocker) => Math.hypot(x - blocker.x, z - blocker.z) >= radius + blocker.radius);
};
