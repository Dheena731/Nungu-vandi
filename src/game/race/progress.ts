import { crossedGate, projectTrack, sampleTrack } from './tracks.ts';
import type { Point, Track } from './tracks.ts';

export class RaceProgress {
  nextGate = 0;
  completedLaps = 0;
  gatePasses = 0;
  finishTime: number | null = null;
  recoverySeconds = 0;
  recoveries = 0;
  private previous: Point;
  readonly track: Track;
  constructor(track: Track, start: Point) { this.track = track; this.previous = { ...start }; }
  update(position: Point, elapsed: number): boolean {
    if (this.finishTime !== null) return false;
    const gate = this.track.gates[this.nextGate];
    const crossed = crossedGate(this.previous, position, gate);
    this.previous = { ...position };
    if (!crossed) return false;
    if (this.nextGate === 0 && this.gatePasses > 0) this.completedLaps++;
    this.gatePasses++;
    this.nextGate = (this.nextGate + 1) % this.track.gates.length;
    if (this.completedLaps === this.track.laps) this.finishTime = elapsed;
    return true;
  }
  recover(): Point & { heading: number } {
    const lastGate = this.gatePasses === 0 ? this.track.length - 4 : this.track.gates[(this.nextGate + this.track.gates.length - 1) % this.track.gates.length].distance + 0.8;
    const position = sampleTrack(this.track, lastGate);
    this.previous = { ...position }; this.recoverySeconds = 3; this.recoveries++;
    return position;
  }
  score(position: Point): number {
    if (this.finishTime !== null) return 10000 - this.finishTime;
    const projection = projectTrack(this.track, position);
    const segment = this.track.length / this.track.gates.length;
    if (this.gatePasses === 0) return -(this.track.length - projection.along) / segment;
    const previousGateDistance = this.track.gates[(this.nextGate + this.track.gates.length - 1) % this.track.gates.length].distance;
    let delta = projection.along - previousGateDistance;
    if (delta < -this.track.length / 2) delta += this.track.length;
    if (delta > this.track.length / 2) delta -= this.track.length;
    const progress = delta / segment;
    return this.gatePasses + Math.max(0, Math.min(0.99, progress));
  }
}
export function raceReward(placement: number): number {
  if (!Number.isInteger(placement) || placement < 1 || placement > 4) throw new Error('Invalid race placement.');
  return [180, 130, 100, 75][placement - 1];
}
