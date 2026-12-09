export interface GameAudioFrame {
  active: boolean; distance: number; speed: number; surface: 'dry' | 'wet';
  impact: number; charging: boolean; modeKey: string;
}
export type AudioCueKind = 'step' | 'impact' | 'wet' | 'charge';
export interface AudioCue { kind: AudioCueKind; intensity: number; surface: 'dry' | 'wet'; foot?: -1 | 1 }
export const STEP_DISTANCE = 0.75;
export const MAX_AUDIO_GAP = 0.3;
export function validAudioFrame(frame: GameAudioFrame): boolean {
  return !!frame && typeof frame.active === 'boolean' && typeof frame.charging === 'boolean'
    && typeof frame.modeKey === 'string' && frame.modeKey.length > 0 && frame.modeKey.length <= 200
    && (frame.surface === 'dry' || frame.surface === 'wet')
    && [frame.distance, frame.speed, frame.impact].every(value => typeof value === 'number' && Number.isFinite(value) && value >= 0);
}

/** A pure, time-injected scheduler. It emits cues now, never queues missed steps for later. */
export class AudioEventScheduler {
  private previous: GameAudioFrame | null = null;
  private previousTime = 0;
  private distanceSinceStep = 0;
  private lastStep = -Infinity;
  private lastImpact = -Infinity;
  private foot: -1 | 1 = -1;
  reset(): void {
    this.previous = null; this.previousTime = 0; this.distanceSinceStep = 0;
    this.lastStep = this.lastImpact = -Infinity; this.foot = -1;
  }
  private prime(frame: GameAudioFrame, time: number): void {
    this.previous = { ...frame }; this.previousTime = time; this.distanceSinceStep = 0;
    this.lastStep = this.lastImpact = time; this.foot = -1;
  }
  update(frame: GameAudioFrame, time: number): AudioCue[] {
    if (!validAudioFrame(frame) || !Number.isFinite(time) || time < 0) { this.reset(); return []; }
    const previous = this.previous;
    if (!previous || !frame.active || !previous.active || frame.modeKey !== previous.modeKey) { this.prime(frame, time); return []; }
    const dt = time - this.previousTime, travel = frame.distance - previous.distance;
    if (dt <= 0 || dt > MAX_AUDIO_GAP || travel < 0 || travel > Math.max(0.9, frame.speed * dt * 2.2 + 0.2)) { this.prime(frame, time); return []; }
    this.previous = { ...frame }; this.previousTime = time;
    const cues: AudioCue[] = [], intensity = Math.min(1, frame.speed / 5);
    if (frame.speed > 0.2) {
      this.distanceSinceStep += travel;
      if (this.distanceSinceStep >= STEP_DISTANCE) {
        // Dropped crossings stay dropped instead of becoming a backlog on a later frame.
        this.distanceSinceStep %= STEP_DISTANCE;
        if (travel > 0 && time - this.lastStep >= 0.14) {
          this.lastStep = time; this.foot = this.foot === -1 ? 1 : -1;
          cues.push({ kind: 'step', intensity: 0.25 + intensity * 0.75, surface: frame.surface, foot: this.foot });
        }
      }
    } else this.distanceSinceStep = 0;
    const impactOnset = frame.impact >= 0.7 && (previous.impact < 0.35 || frame.impact - previous.impact > 0.7);
    if (impactOnset && time - this.lastImpact >= 0.32) {
      this.lastImpact = time; cues.push({ kind: 'impact', intensity: Math.min(1, frame.impact / 5), surface: frame.surface });
    }
    if (frame.surface === 'wet' && previous.surface !== 'wet') cues.push({ kind: 'wet', intensity: 0.3 + intensity * 0.7, surface: 'wet' });
    if (frame.charging && !previous.charging) cues.push({ kind: 'charge', intensity: 0.7, surface: frame.surface });
    return cues;
  }
}
