# Nungu Vandi — first visual design study

8 December 2026. This brief is based on the local master handoff v0.2, the current prototype plan, the component mounts and procedural toy/runner/environment sources. It proposes the first P5 presentation slice. It does not approve a final art style or claim finished production assets.

## Direction

Build cinematic stylized realism around an adult rediscovering a familiar handmade toy. Preserve the original two-shell-wheel silhouette, a long wooden guide, visible lashings, natural wear and believable human scale. The emotional reference is an everyday Tamil village memory, expressed through materials, light and movement.

The current gameplay is the mechanical baseline. Keep the playable prototype available while reviewing presentation separately. Do not import an unrelated project's interface or voxel/diorama look. The existing restrained cream-and-dark interface is a useful starting point; the review should develop it through readable hierarchy and material detail.

The master document treats the supplied photos as internal design evidence. They establish silhouette and possible construction, not a licence to redistribute photographs or copied assets. Exact traditional fastenings, Tamil part names and physical measurements remain unverified.

## First review route

Use a separate `/design/` route with a clear label: **Visual study — not a finished production asset**. Include a direct return to the playable prototype. This route is for comparing the hero toy, lighting, material response and composition; it must not change inventory, coins, equipped builds or game state.

Use the original two-wheel build and existing stable component IDs/mounts. Reuse the toy asset contract rather than authoring a second incompatible vehicle. Preserve the current dimensions in this study; show an optional adult-scale reference before making any production claim about measured authenticity.

Three authored views are sufficient:

1. **The complete toy:** a low three-quarter view that shows both hollow shell forms, their pale cut edges, the axle connection and the full guide. Keep the grip end readable rather than losing it behind copy.
2. **Material details:** inspect shell, exposed cut surface, wood grain and fibre lashing under the same light. Use camera movement and part emphasis on the same asset; avoid unrelated decorative product renders.
3. **How it comes together:** reversible assembled/exploded poses from the shared mount transforms. Identify each part with its game-facing name and function. Provide explicit buttons/slider and a static reduced-motion view.

Manual orbit and reset can supplement these views. Do not let an automated camera compete with user orbit. Stop idle motion when offscreen. No autoplay audio is needed for the first review.

## Palette proposal

These are art-review swatches, not fixed production colour grades.

| Role | Colour | Use |
| --- | --- | --- |
| Rice paper | `#F0E8D8` | Main text and quiet interface surfaces |
| Charcoal green | `#222820` | Menus, panels and deep neutral contrast |
| Red earth | `#A85E42` | Soil family; vary value and saturation locally |
| Dark shell | `#282D1F` | Brown/black-green fibrous exterior |
| Exposed cut | `#C5A97A` | Pale shell interior and cut-edge accents |
| Weathered wood | `#8F6A43` | Guide and axle, with darker end grain/wear |
| Palmyra green | `#536346` | Restrained foliage and shaded accents |
| Aged bronze | `#B39566` | Selected controls, fine rules and active state |
| Cool rival accent | `#7DA3A5` | Sparse opponent/game-state distinction |

Avoid applying one yellow/sepia wash to everything. Neutral plaster, red/brown soil, dark shells and cooler shaded foliage need to remain distinguishable. Nostalgia should come from the setting and material character rather than a heavy screen tint.

## Material study

| Surface | Visible evidence to develop | Avoid |
| --- | --- | --- |
| Outer shell | Uneven dark fibrous patches, directional surface fibres, subtle roughness variation and restrained shape asymmetry | Car tyres, metallic highlights, uniform painted stripes, identical perfect spheres |
| Cut edge/interior | Exposed pale fibrous cut, imperfect thickness and small roughness/colour changes | A perfectly clean manufactured ring or glowing edge |
| Wooden guide/axle | Grain following the stick, differentiated end grain, handling wear, small knots and a dry finish | Glossy plastic rods and repeating large-scale grain |
| Fibre binding | Separate readable turns, crossing direction, compression at contact, small irregular ends | A smooth decorative torus that reads as metal wire |
| Soil | Broad colour variation plus fine grit, contact darkening and sparse pebbles near believable edges | One oversized repeating texture or uniformly orange ground |
| Wet ground | Darker earth, local sheen and soft irregular transition linked to the actual wet zone | A bright blue puddle marker as final art or wetness unrelated to physics |

Damage should remain legible from the gameplay camera. Develop a restrained crack/loose-binding/detachment language on the toy. A warning tint may assist feedback, but should not be the entire final damage treatment. No person-injury effects are needed.

## Village setting and lighting

Build one compact playground edge opening toward a village lane. A soil court, one plaster-and-tiled-roof frontage, a courtyard threshold, palmyra silhouettes, a bucket/water cue and a small amount of worn everyday clutter are enough for this slice. Keep the playable chalk boundary clear. Background detail must not hide the toy or suggest collision where none exists.

Use warm late-afternoon light as the first review setting, with a neutral/cooler sky fill. Preserve readable shell shadows and contact beneath the wheels; do not crush dark material into black. A broad warm directional key, restrained fill, a soft distance gradient and subtle atmospheric depth are sufficient. Avoid a large empty horizon with identical houses repeated across it.

This is a proposed review time of day, not a decision on the game's era. The trailer's dawn harvest can use the same assets under a separate lighting rig. Do not freeze the setting into a specific historical decade through signage, vehicles or costume until the era is chosen.

## Camera and interface composition

- Hero view: use a moderate perspective similar to the current 40–48-degree presentation range. Start near axle height, looking diagonally across the front shell and along the guide. Frame in real world space, with enough ground/contact information to establish scale.
- Keep a stable silhouette behind interface copy. On a wide screen, reserve a quieter text column and a larger unobstructed model area. On a narrow preview, stack or collapse supporting detail so the toy and primary controls remain visible.
- The low wheel POV must retain readable rolling shells without the guide crossing the near clip plane. The runner view must show the hand–guide relationship and the whole toy; account for other runners occluding the camera.
- Use serif display type sparingly for editorial headings and clear sans-serif type for controls, numbers and labels. Preserve Tamil-capable system fallbacks in the study; select and verify a licensed production font with appropriate Tamil glyph coverage later.
- Avoid making functional information depend on 8–9-pixel captions, colour alone or hover. Keep objective, timer, selected part, controls and back actions readable at the compact desktop preview size.
- Keep visible focus states, keyboard access to view controls, strong text contrast, pause/reduced-motion behaviour and a clear distinction between a free preview and equipping a build.

## Production asset handoff

| Deliverable | Required contract |
| --- | --- |
| Hero original toy | Editable source plus optimised GLB; independent named shell, axle, joint, guide and optional grip meshes; SI units; stable pivots and existing mount IDs; assembled pose and damage-state references |
| Upgrade compatibility | Four-wheel frame/rear mounts and bound shells extend the same contract; base silhouette and current gameplay remain available |
| Texture/material set | Colour, normal and roughness maps with coherent texel density; baked detail where appropriate; inspect under neutral and warm lighting before integration |
| Adult scale and motion | A mature proportion reference followed by a rigged adult and proper idle/start/walk/run/turn/stop/reverse/guard/recovery clips; hand target at the guide/grip; foot contact and stride driven by actual movement |
| Environment slice | Reusable soil/ground, frontage, roof, palmyra and everyday prop kit; clear contact/collision intent; uncluttered playable boundary |
| Interface study | Desktop and compact compositions, type hierarchy, palette tokens, interaction/focus/disabled/error states and reduced-motion behaviour |
| Provenance | Source, author, licence and modification notes for every imported model, image, font, animation, texture and sound |

Start with the hero original toy and the compact setting. Do not finish the full trailer, all tracks and all character/NPC assets before this slice establishes the look. Asset budgets should be set from measurements on the agreed reference machine; this brief makes no FPS or memory claim.

## Acceptance before expanding the art pass

1. The complete two-wheel toy reads as a handmade shell toy from the hero, runner and wheel views. It retains a visible long guide and hollow shell structure.
2. The same asset and mount IDs support assembled, details and exploded views without loose parts snapping to a different construction. Reverse assembly returns exactly to the authored pose.
3. Shell, cut fibre, wood, bindings and ground can be distinguished under neutral and warm light. Highlights and normal detail do not turn dry materials into plastic or metal.
4. An adult-scale comparison is available. Proportions are checked against the supplied construction references before replacing simulation dimensions or accepting a production model.
5. The toy is visible and appropriately framed on entry, after resizing, after orbit reset and after returning from another view/mode. Text and controls do not obscure essential parts at desktop and compact sizes.
6. Keyboard view controls, visible focus, reduced motion and a direct route back to the playable prototype work. The review route writes no gameplay progression.
7. Runtime/browser errors, loading behaviour and actual rendering cost are recorded. Any triangle, texture or frame-time targets are labelled proposals until measured.
8. The first study is reviewed as an art direction. Approval does not imply completed character animation, final licensed assets, cinematic production or a finished game.

## Decisions that genuinely remain open

The master already settles adult-focused nostalgia, mature motion, Tamil village context, two modes, original two-wheel priority, AI-first V1 and colloquial Tamil trailer voice. Do not ask these again.

The next useful user review is the actual visual slice. After it exists, resolve only decisions that affect production: final title/subtitle, exact village era, protagonist appearance/clothing, nephew or niece for the legacy scene, and budget/licence/source approach for rigged assets and audio. Keep the current wordmark and working names while these are open. The first study can proceed without blocking on them.

For recorded Tamil dialogue, retain the everyday spoken tone in the current master script and have the actual performance/timing reviewed with a native-speaking voice artist. Do not silently replace it with formal literary Tamil or lock English subtitle timing before the voice recording.
