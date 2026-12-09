export interface Point { x: number; z: number }
export interface Gate extends Point { tx: number; tz: number; distance: number; halfWidth: number }
export interface Track {
  id: 'village' | 'tarmac'; name: string; description: string; width: number; laps: number;
  points: Point[]; lengths: number[]; length: number; gates: Gate[]; gripScale: number;
}
export const wrapAngle = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
export const wrapDistance = (distance: number, length: number) => ((distance % length) + length) % length;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
function makeTrack(id: Track['id']): Track {
  const points: Point[] = [];
  for (let i = 0; i < 128; i++) {
    const t = i / 128 * Math.PI * 2;
    points.push(id === 'village'
      ? { x: 14 * Math.sin(t) + 1.6 * Math.sin(2 * t), z: -10 + 22 * Math.cos(t) + 1.2 * Math.sin(3 * t) }
      : { x: 23 * Math.sin(t) + 2.5 * Math.sin(3 * t), z: -9 + 24 * Math.cos(t) });
  }
  const lengths = [0];
  for (let i = 0; i < points.length; i++) lengths.push(lengths[i] + distance(points[i], points[(i + 1) % points.length]));
  const track: Track = { id, name: id === 'village' ? 'Panai village loop' : 'The tar circuit', description: id === 'village' ? 'Village soil, broad bends, and a courtyard water hazard.' : 'Clean asphalt, long straights, painted kerbs, and sweeping turns.', width: id === 'village' ? 6.4 : 7, laps: 2, points, lengths, length: lengths.at(-1)!, gates: [], gripScale: id === 'village' ? 1 : 1.3 };
  for (let i = 0; i < 8; i++) {
    const s = sampleTrack(track, track.length * i / 8);
    track.gates.push({ ...s, distance: track.length * i / 8, halfWidth: track.width / 2 + 0.45 });
  }
  return track;
}

export function sampleTrack(track: Track, along: number, lane = 0): Point & { tx: number; tz: number; heading: number } {
  const d = wrapDistance(along, track.length);
  let index = 0;
  while (index < track.points.length - 1 && track.lengths[index + 1] <= d) index++;
  const a = track.points[index], b = track.points[(index + 1) % track.points.length];
  const segment = track.lengths[index + 1] - track.lengths[index];
  const t = (d - track.lengths[index]) / segment, tx = (b.x - a.x) / segment, tz = (b.z - a.z) / segment;
  return { x: a.x + (b.x - a.x) * t - tz * lane, z: a.z + (b.z - a.z) * t + tx * lane, tx, tz, heading: Math.atan2(-tx, -tz) };
}
export function projectTrack(track: Track, point: Point): { distance: number; along: number; signedLateral: number } {
  let best = { distance: Infinity, along: 0, signedLateral: 0 };
  for (let i = 0; i < track.points.length; i++) {
    const a = track.points[i], b = track.points[(i + 1) % track.points.length];
    const dx = b.x - a.x, dz = b.z - a.z, length2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.z - a.z) * dz) / length2));
    const x = a.x + dx * t, z = a.z + dz * t;
    const off = Math.hypot(point.x - x, point.z - z);
    if (off < best.distance) best = { distance: off, along: track.lengths[i] + Math.sqrt(length2) * t, signedLateral: ((point.x - x) * -dz + (point.z - z) * dx) / Math.sqrt(length2) };
  }
  return best;
}
export function crossedGate(from: Point, to: Point, gate: Gate): boolean {
  const before = (from.x - gate.x) * gate.tx + (from.z - gate.z) * gate.tz;
  const after = (to.x - gate.x) * gate.tx + (to.z - gate.z) * gate.tz;
  if (before >= 0 || after < 0 || after - before < 1e-8) return false;
  const t = -before / (after - before);
  const x = from.x + (to.x - from.x) * t - gate.x, z = from.z + (to.z - from.z) * t - gate.z;
  return Math.abs(-gate.tz * x + gate.tx * z) <= gate.halfWidth;
}
export function sprinklerPhase(elapsed: number) { return wrapDistance(elapsed, 22); }
export function wetZone(track: Track) {
  const p = sampleTrack(track, track.length * 0.21);
  return { ...p, radius: 2.7 };
}
export function raceSurface(track: Track, point: Point, elapsed: number): 'dry' | 'wet' {
  if (track.id !== 'village') return 'dry';
  const phase = sprinklerPhase(elapsed), wet = wetZone(track);
  return phase >= 1 && phase < 18 && distance(point, wet) < wet.radius ? 'wet' : 'dry';
}
export const TRACKS: readonly Track[] = [makeTrack('village'), makeTrack('tarmac')];
