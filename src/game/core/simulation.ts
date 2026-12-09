export interface Commands {
  push: boolean;
  brake: boolean;
  steer: number;
  drift?: boolean;
  reverse?: boolean;
}

export interface VehicleState {
  x: number;
  z: number;
  heading: number;
  speed: number;
  distance: number;
  wheelAngle: number;
  boundaryContact: boolean;
  y: number;
  grounded: boolean;
  surface: 'dry' | 'wet';
  lateralSlip: number;
  impact: number;
}

export const FIXED_DT = 1 / 60;
export const NEUTRAL: Readonly<Commands> = { push: false, brake: false, steer: 0 };

export function initialState(): VehicleState {
  return { x: 0, y: 0, z: 3, heading: 0, speed: 0, distance: 0, wheelAngle: 0, boundaryContact: false, grounded: true, surface: 'dry', lateralSlip: 0, impact: 0 };
}

export function interpolateState(a: VehicleState, b: VehicleState, alpha: number): VehicleState {
  const blend = (x: number, y: number) => x + (y - x) * alpha;
  const headingDelta = Math.atan2(Math.sin(b.heading - a.heading), Math.cos(b.heading - a.heading));
  return { ...b, x: blend(a.x, b.x), y: blend(a.y, b.y), z: blend(a.z, b.z), heading: a.heading + headingDelta * alpha, speed: blend(a.speed, b.speed), distance: blend(a.distance, b.distance), wheelAngle: blend(a.wheelAngle, b.wheelAngle) };
}

/** A bounded accumulator prevents tab stalls creating an unbounded catch-up loop. */
export class FixedClock {
  accumulator = 0;
  advance(elapsed: number, tick: () => void): number {
    this.accumulator += Math.max(0, Math.min(elapsed, 0.1));
    while (this.accumulator + 1e-10 >= FIXED_DT) {
      tick();
      this.accumulator -= FIXED_DT;
    }
    this.accumulator = Math.max(0, this.accumulator);
    return this.accumulator / FIXED_DT;
  }
  clear(): void { this.accumulator = 0; }
}
