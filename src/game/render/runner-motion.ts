export interface RunnerMotionContext {
  /** Forward velocity in toy-local metres/second; negative means reversing. */
  signedSpeed?: number;
  /** False when the guide or its grip is no longer attached to the toy. */
  guideAttached?: boolean;
  /** Presentation state from the actual battle session, never an input guess. */
  action?: 'idle' | 'charge' | 'guard';
  /** World-space hand target sampled from the attached toy socket. */
  gripWorld?: { x: number; y: number; z: number };
  grounded?: boolean;
  groundHeight?: number;
}

export interface RunnerMotion {
  phase: number;
  stride: number;
  direction: 1 | -1;
  bob: number;
  armSwing: number;
  guideAttached: boolean;
}

/** Distance advances the gait; speed controls its amplitude independently.
 * Re-sampling at zero speed returns an idle pose even when distance/time freeze.
 * This is a procedural proxy contract, not authored production locomotion. */
export function sampleRunnerMotion(distance: number, speed: number, context: RunnerMotionContext = {}): RunnerMotion {
  const phase = (Number.isFinite(distance) ? Math.max(0, distance) : 0) * 6.5;
  const motionSpeed = Number.isFinite(context.signedSpeed) ? context.signedSpeed! : Number.isFinite(speed) ? Math.max(0, speed) : 0;
  const stride = Math.min(Math.abs(motionSpeed) / 3.2, 1);
  const direction = motionSpeed < 0 ? -1 : 1;
  return {
    phase, stride, direction,
    bob: stride === 0 ? 0 : Math.abs(Math.sin(phase)) * 0.024 * stride,
    armSwing: stride === 0 ? 0 : Math.sin(phase + Math.PI) * 0.19 * stride * direction,
    guideAttached: context.guideAttached !== false,
  };
}

export function sampleRunnerStep(motion: RunnerMotion, side: -1 | 1): { forward: number; lift: number } {
  if (motion.stride === 0) return { forward: 0, lift: 0 };
  const phase = motion.phase + (side === 1 ? Math.PI : 0);
  return { forward: Math.sin(phase) * 0.34 * motion.stride * motion.direction, lift: Math.max(0, Math.cos(phase)) * 0.18 * motion.stride };
}
