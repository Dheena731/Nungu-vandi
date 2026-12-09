export const YARD_BOUNDS = { halfWidth: 12, minZ: -32.7, maxZ: 8.7 };
export const WET_PATCH = { x: 0, z: -7.5, radiusX: 3, radiusZ: 3.8 };
export const OBSTACLES = [
  { id: 'timber', x: 0, z: -22, halfX: 1.2, halfZ: 0.35, height: 0.55, color: '#78634b' },
  { id: 'stone-left', x: -4.3, z: -14, halfX: 0.65, halfZ: 0.8, height: 0.4, color: '#777762' },
  { id: 'stone-right', x: 4.4, z: -17, halfX: 0.55, halfZ: 0.65, height: 0.45, color: '#89826c' },
] as const;
export function surfaceAt(x: number, z: number): 'dry' | 'wet' {
  const p = WET_PATCH;
  return ((x - p.x) / p.radiusX) ** 2 + ((z - p.z) / p.radiusZ) ** 2 <= 1 ? 'wet' : 'dry';
}
