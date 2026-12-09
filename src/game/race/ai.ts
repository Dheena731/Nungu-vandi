import type { Commands, VehicleState } from '../core/simulation.ts';
import type { BuildStats } from '../vehicle/catalog.ts';
import { projectTrack, sampleTrack, wrapAngle } from './tracks.ts';
import type { Track } from './tracks.ts';

export function raceAI(track: Track, state: VehicleState, stats: BuildStats, lane: number, others: readonly VehicleState[] = []): Commands {
  const projected = projectTrack(track, state);
  let targetLane = lane;
  for (const other of others) {
    const dx = other.x - state.x, dz = other.z - state.z;
    const forward = -Math.sin(state.heading) * dx - Math.cos(state.heading) * dz;
    const side = Math.cos(state.heading) * dx - Math.sin(state.heading) * dz;
    if (forward > 0.3 && forward < 3 && Math.abs(side) < 0.8) targetLane += side >= 0 ? 0.5 : -0.5;
  }
  targetLane = Math.max(-1.2, Math.min(1.2, targetLane));
  const lookahead = 2.2 + state.speed * 0.5;
  const target = sampleTrack(track, projected.along + lookahead, targetLane);
  const desiredHeading = Math.atan2(-(target.x - state.x), -(target.z - state.z));
  const error = wrapAngle(desiredHeading - state.heading);
  const now = sampleTrack(track, projected.along), ahead = sampleTrack(track, projected.along + 7);
  const curvature = Math.abs(wrapAngle(ahead.heading - now.heading)) / 7;
  const cornerSpeed = Math.sqrt((state.surface === 'wet' ? 1.8 : 2.6) / Math.max(curvature, 0.015));
  const speedLimit = Math.min(stats.maxSpeed * 0.96, cornerSpeed) * (Math.abs(error) > 0.85 ? 0.65 : 1);
  return { push: state.speed < speedLimit + 0.05, brake: state.speed > speedLimit + 0.25, steer: Math.max(-1, Math.min(1, -error * 2.4)) };
}
