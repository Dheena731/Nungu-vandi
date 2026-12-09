export type Slot = 'wheels' | 'rod' | 'axle' | 'frame';
export interface Build { wheels: string; rod: string; axle: string; frame: string }
export interface Component {
  id: string; slot: Slot; name: string; description: string; cost: number;
  mass: number; grip?: number; radius?: number; rodRadius?: number; halfTrack?: number;
}

export const CATALOG: readonly Component[] = [
  { id: 'shell-natural', slot: 'wheels', name: 'Natural shells', description: 'The light, familiar pair. Quick to get moving, with less grip in a slide.', cost: 0, mass: 0.16, grip: 4.5, radius: 0.155 },
  { id: 'shell-wrapped', slot: 'wheels', name: 'Bound shells', description: 'Cross-bound with fibre. More grip, weight, and impact durability.', cost: 250, mass: 0.25, grip: 6.8, radius: 0.155 },
  { id: 'rod-wood', slot: 'rod', name: 'Wooden guide', description: 'The original wooden rod: sturdy, familiar, and a little heavier.', cost: 0, mass: 0.2, rodRadius: 0.015 },
  { id: 'rod-bamboo', slot: 'rod', name: 'Light bamboo', description: 'A lighter, slimmer guide. Saves weight for quicker acceleration.', cost: 400, mass: 0.085, rodRadius: 0.011 },
  { id: 'axle-narrow', slot: 'axle', name: 'Narrow axle', description: 'A compact span for the nimble two-wheel build.', cost: 0, mass: 0.11, halfTrack: 0.255 },
  { id: 'axle-wide', slot: 'axle', name: 'Wide axle', description: 'Extra span and weight. Required to mount the four-wheel frame.', cost: 250, mass: 0.28, halfTrack: 0.35 },
  { id: 'frame-two', slot: 'frame', name: 'Traditional pair', description: 'Two wheels and a single axle. The original silhouette and the lightest setup.', cost: 0, mass: 0 },
  { id: 'frame-four', slot: 'frame', name: 'Four-wheel frame', description: 'A second axle and braced supports. More planted, heavier, and slower to turn. Needs the wide axle.', cost: 450, mass: 0.4 },
];
export const SLOTS: readonly Slot[] = ['wheels', 'rod', 'axle', 'frame'];
export const DEFAULT_BUILD: Readonly<Build> = { wheels: 'shell-natural', rod: 'rod-wood', axle: 'axle-narrow', frame: 'frame-two' };
export const PRESETS: readonly { name: string; build: Build }[] = [
  { name: 'Original', build: { ...DEFAULT_BUILD } },
  { name: 'Light runner', build: { ...DEFAULT_BUILD, rod: 'rod-bamboo' } },
  { name: 'Four-wheel', build: { wheels: 'shell-wrapped', rod: 'rod-wood', axle: 'axle-wide', frame: 'frame-four' } },
];

export function component(id: string): Component {
  const part = CATALOG.find(part => part.id === id);
  if (!part) throw new Error('Unknown component.');
  return part;
}
export function validateBuild(candidate: unknown): candidate is Build {
  if (!candidate || typeof candidate !== 'object') return false;
  const build = candidate as Build;
  return SLOTS.every(slot => CATALOG.some(part => part.id === build[slot] && part.slot === slot))
    && (build.frame !== 'frame-four' || build.axle === 'axle-wide');
}
export function buildProblem(build: Build): string | null {
  if (build.frame === 'frame-four' && build.axle !== 'axle-wide') return 'The four-wheel frame needs a wide axle. Choose one before equipping.';
  return validateBuild(build) ? null : 'Choose a valid part in every category.';
}
export interface BuildStats {
  mass: number; wheelCount: number; wheelRadius: number; halfTrack: number;
  maxSpeed: number; acceleration: number; steering: number; grip: number;
  speedRating: number; handlingRating: number; gripRating: number; strengthRating: number;
}
export function buildStats(build: Build): BuildStats {
  if (!SLOTS.every(slot => CATALOG.some(part => part.id === build[slot] && part.slot === slot))) throw new Error('Unknown build parts.');
  const wheels = component(build.wheels), rod = component(build.rod), axle = component(build.axle), frame = component(build.frame);
  const four = frame.id === 'frame-four';
  const wheelCount = four ? 4 : 2;
  const mass = wheels.mass * wheelCount + rod.mass + axle.mass * (four ? 2 : 1) + frame.mass + 0.1;
  const maxSpeed = Math.max(2.7, Math.min(4.9, 5.2 - mass * 0.65));
  const acceleration = 7.2 / (mass + 2);
  const steering = 1.7 * (four ? 0.76 : 1) * (axle.id === 'axle-wide' ? 0.88 : 1);
  const grip = wheels.grip! + (four ? 0.8 : 0) + (axle.id === 'axle-wide' ? 0.35 : 0);
  return { mass, wheelCount, wheelRadius: wheels.radius!, halfTrack: axle.halfTrack!, maxSpeed, acceleration, steering, grip,
    speedRating: Math.round(maxSpeed / 5.2 * 100), handlingRating: Math.round(steering / 1.8 * 100),
    gripRating: Math.round(grip / 8 * 100), strengthRating: Math.min(95, Math.round(25 + mass * 22 + (build.wheels === 'shell-wrapped' ? 10 : 0))),
  };
}
export function missingParts(build: Build, unlocked: readonly string[]): Component[] {
  return SLOTS.map(slot => component(build[slot])).filter(part => !unlocked.includes(part.id));
}
