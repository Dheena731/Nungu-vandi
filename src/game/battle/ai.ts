import type { VehicleState } from '../core/simulation.ts';
import { ARENA_RADIUS } from './rules.ts';
import type { Commands } from '../core/simulation.ts';
export interface BattleCommands extends Commands { charge?: boolean; guard?: boolean }
export interface Tactics { retreat: number; stuck: number }
export function battleAI(state: VehicleState, enemy: VehicleState, tactics: Tactics, index: number): BattleCommands {
  const radius = Math.hypot(state.x, state.z), distance = Math.hypot(enemy.x - state.x, enemy.z - state.z);
  const edge = radius > ARENA_RADIUS - 1.6;
  const target = edge ? { x: 0, z: 0 } : enemy;
  const desired = Math.atan2(-(target.x - state.x), -(target.z - state.z));
  const error = Math.atan2(Math.sin(desired - state.heading), Math.cos(desired - state.heading));
  // A short retreat after impact allows another run-up. There is no teleport/recovery.
  const reverse = !edge && tactics.retreat > 0;
  return {
    push: !reverse && Math.abs(error) < (edge ? 0.65 : 1.05), reverse, brake: !reverse && Math.abs(error) > 1.7,
    steer: Math.max(-1, Math.min(1, -error * 1.8 + (reverse ? (index ? -0.4 : 0.4) : 0))),
    charge: !edge && !reverse && Math.abs(error) < 0.26 && distance > 1.3 && distance < 3.8,
    guard: !reverse && distance < 1 && enemy.speed > 2.5,
  };
}
