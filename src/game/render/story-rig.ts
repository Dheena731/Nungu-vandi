import { createAdultRig } from './adult-rig.ts';
import type { AdultRig } from './adult-rig.ts';

export type StoryKind = 'worker' | 'child';
export interface StoryRig extends AdultRig { storyKind: StoryKind; nominalHeight: number }

/** Original story-character candidates, not approved production identities.
 * Child vertices and bind joints use anatomical piecewise proportions inside
 * adult-rig.ts; the returned root remains scale 1, not a shrunken adult. */
export function createStoryRig(kind: StoryKind): StoryRig {
  const child = kind === 'child';
  const rig = createAdultRig(child ? '#a98061' : '#898d6b', {
    proportions: child ? 'child' : 'adult',
    trouserColor: child ? '#536554' : '#5c5848', footwearColor: '#483b2c',
  });
  const nominalHeight = child ? 1.05 : 1.72;
  rig.root.name = `story-${kind}-rig-candidate`;
  rig.root.userData = { ...rig.root.userData, assetStatus: 'original-story-rig-candidate', storyKind: kind,
    nominalHeight, proportions: child ? 'child-specific-piecewise' : 'adult', authoredAnimationClips: 0, productionApproved: false };
  return { ...rig, storyKind: kind, nominalHeight };
}
