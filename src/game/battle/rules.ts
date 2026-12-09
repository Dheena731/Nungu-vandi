import type { Build } from '../vehicle/catalog.ts';
import type { PartId } from '../vehicle/parts.ts';
import { mountsForBuild } from '../vehicle/parts.ts';

export type Objective = 'break-it' | 'push-out';
export type BattleOutcome = 'win' | 'loss' | 'draw';
export const ARENA_RADIUS = 7.2;
export const BATTLE_SECONDS = 75;
export const OBJECTIVES: readonly Objective[] = ['break-it', 'push-out'];
export const objectiveName = (id: Objective) => id === 'break-it' ? 'Break It' : 'Push Out';
export function drawObjective(random: () => number = Math.random): Objective {
  const roll = random();
  if (!Number.isFinite(roll) || roll < 0 || roll >= 1) throw new Error('Invalid objective draw.');
  return OBJECTIVES[Math.floor(roll * OBJECTIVES.length)];
}
export function battleReward(outcome: BattleOutcome): number {
  if (!['win', 'loss', 'draw'].includes(outcome)) throw new Error('Invalid battle result.');
  return outcome === 'win' ? 160 : outcome === 'draw' ? 90 : 50;
}
export interface Health { current: number; max: number }
export type Components = Partial<Record<PartId, Health>>;
export function componentHealth(build: Build): Components {
  const values: Components = {};
  for (const part of mountsForBuild(build)) {
    if (part.id === 'grip') continue; // Cosmetic hand grip, not a separate failure condition.
    const max = part.id.endsWith('shell') ? build.wheels === 'shell-wrapped' ? 80 : 48
      : part.id.includes('axle') ? build.axle === 'axle-wide' ? 112 : 72
      : part.id === 'guide-rod' ? build.rod === 'rod-bamboo' ? 45 : 70 : part.id === 'frame' ? 100 : 75;
    values[part.id] = { current: max, max };
  }
  return values;
}
export function durability(parts: Components): number {
  const health = Object.values(parts);
  return health.reduce((sum, p) => sum + p.current, 0) / health.reduce((sum, p) => sum + p.max, 0);
}
export function functional(parts: Components): boolean {
  return ['axle', 'joint', 'guide-rod'].every(id => (parts[id as PartId]?.current ?? 0) > 0)
    && Object.entries(parts).filter(([id, p]) => id.endsWith('shell') && p.current > 0).length >= 2;
}
/** Only a physical toy contact calls this. Returns every newly detached component. */
export function damagePart(parts: Components, id: PartId, amount: number): PartId[] {
  if (!Number.isFinite(amount) || amount <= 0 || !parts[id] || parts[id]!.current <= 0) return [];
  parts[id]!.current = Math.max(0, parts[id]!.current - amount);
  const detached: PartId[] = [];
  const detach = (part: PartId) => { if (!parts[part] || parts[part]!.current <= 0 || detached.includes(part)) return; parts[part]!.current = 0; detached.push(part); };
  if (parts[id]!.current === 0) {
    detached.push(id);
    if (id === 'axle') { detach('left-shell'); detach('right-shell'); detach('joint'); detach('guide-rod'); }
    if (id === 'joint') detach('guide-rod');
    if (id === 'frame' || id === 'secondary-axle') { detach('secondary-axle'); detach('left-rear-shell'); detach('right-rear-shell'); }
  }
  return detached;
}
export function ringOutTime(previous: number, x: number, z: number, dt: number): number {
  return Math.hypot(x, z) > ARENA_RADIUS + 0.35 ? previous + dt : 0;
}
export function resolveBattle(objective: Objective, a: { parts: Components; outside: number; x: number; z: number }, b: { parts: Components; outside: number; x: number; z: number }, timeout: boolean): { winner: 0 | 1 | null; reason: string } | null {
  const failed = objective === 'break-it' ? [!functional(a.parts), !functional(b.parts)] : [a.outside >= 0.45, b.outside >= 0.45];
  if (failed[0] || failed[1]) return { winner: failed[0] && failed[1] ? null : failed[0] ? 1 : 0, reason: objective === 'break-it' ? 'Toy unable to run' : 'Axle outside the ring for 0.45 seconds' };
  if (!timeout) return null;
  const difference = objective === 'break-it' ? durability(a.parts) - durability(b.parts) : Math.hypot(b.x, b.z) - Math.hypot(a.x, a.z);
  return { winner: Math.abs(difference) <= (objective === 'break-it' ? 0.02 : 0.25) ? null : difference > 0 ? 0 : 1,
    reason: objective === 'break-it' ? 'Time limit: remaining component durability' : 'Time limit: axle closest to the centre' };
}
