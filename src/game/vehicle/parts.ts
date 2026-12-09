import { buildStats } from './catalog.ts';
import type { Build } from './catalog.ts';

export type PartId = 'left-shell' | 'right-shell' | 'left-rear-shell' | 'right-rear-shell' | 'axle' | 'secondary-axle' | 'frame' | 'joint' | 'guide-rod' | 'grip';
export interface PartMount {
  id: PartId;
  label: string;
  position: readonly [number, number, number];
  explode: readonly [number, number, number];
  description: string;
}

export const AXLE_HEIGHT = 0.155;
export const GRIP: readonly [number, number, number] = [0, 0.98, 1.24];
export const JOINT: readonly [number, number, number] = [0, AXLE_HEIGHT, 0];

// Stable IDs and local mount positions are shared by inspection and play.
export const PARTS: readonly PartMount[] = [
  { id: 'left-shell', label: 'Left shell wheel', position: [-0.255, AXLE_HEIGHT, 0], explode: [-0.42, 0, 0], description: 'A cut palm-fruit shell. Its rounded, fibrous surface forms the rolling wheel.' },
  { id: 'right-shell', label: 'Right shell wheel', position: [0.255, AXLE_HEIGHT, 0], explode: [0.42, 0, 0], description: 'Independent wheel pivot. Rotation follows the distance travelled by the toy.' },
  { id: 'axle', label: 'Wooden axle', position: [0, AXLE_HEIGHT, 0], explode: [0, 0, 0], description: 'The transverse wooden connector keeps the two shell wheels aligned.' },
  { id: 'joint', label: 'Rod connection', position: JOINT, explode: [0, 0.17, 0.12], description: 'Prototype lashing at the axle. Exact traditional fastening remains to be verified.' },
  { id: 'guide-rod', label: 'Guide rod', position: JOINT, explode: [0, 0.38, 0.3], description: 'A long wooden guide reaches from the axle to the runner’s hand. This is how the toy is pushed.' },
  { id: 'grip', label: 'Optional shell grip', position: GRIP, explode: [0, 0.63, 0.5], description: 'The handheld shell grip comes from reference B. A plain stick end is also a traditional option.' },
];

export function mountsForBuild(build: Build): readonly PartMount[] {
  const stats = buildStats(build);
  const mounts = PARTS.map(part => ({ ...part, position: [...part.position] as [number, number, number] }));
  mounts.find(p => p.id === 'left-shell')!.position[0] = -stats.halfTrack;
  mounts.find(p => p.id === 'right-shell')!.position[0] = stats.halfTrack;
  if (stats.wheelCount === 4) mounts.push(
    { id: 'left-rear-shell', label: 'Left rear shell', position: [-stats.halfTrack, AXLE_HEIGHT, 0.48], explode: [-0.42, 0, 0.5], description: 'The second wheel pair adds mass and contact points to the braced frame.' },
    { id: 'right-rear-shell', label: 'Right rear shell', position: [stats.halfTrack, AXLE_HEIGHT, 0.48], explode: [0.42, 0, 0.5], description: 'A second independently rotating shell on the rear axle.' },
    { id: 'secondary-axle', label: 'Rear axle', position: [0, AXLE_HEIGHT, 0.48], explode: [0, 0, 0.5], description: 'An extra wide axle supports the second shell pair.' },
    { id: 'frame', label: 'Braced supports', position: [0, AXLE_HEIGHT, 0], explode: [0, 0.22, 0.2], description: 'Light supports connect both axles. This is a proposed game configuration inspired by reference C.' },
  );
  return mounts;
}
