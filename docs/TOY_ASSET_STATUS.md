# Original toy asset candidate

8 December 2026. Production queue item 1 is implemented as a review candidate. This does not approve final proportions, surface fidelity or traditional fastening.

The original two-wheel build now uses `public/assets/toy/original-v1.glb` in the material study, garage, practice, race and battle renderers. Other equipped variants retain their existing source geometry. The loader checks the asset contract before installing the shared factory; a missing or invalid asset keeps the playable source fallback and does not alter saves.

## Source and export

Run `npm run assets:toy` with Node 24 or later, then `npm test` and `npm run build`. The exporter reuses `src/game/vehicle/model.ts` and bakes original shell, wood and fibre PNG textures into the binary. No downloaded photographs are redistributed. The editable source is parametric TypeScript and JavaScript; no Blender file is claimed.

The adjacent manifest records source paths, provenance, byte count, SHA-256, units and axes. The candidate is 499,952 bytes. Each instance owns its mutable geometry, materials and texture objects, so disposing one vehicle does not affect another.

## Contract and checks

- Metres, Y up, forward -Z, root scale 1; named original components retain their mount transforms and wheel pivots.
- `GripSocket` stays under the guide at the shared hand point through assembly and explosion.
- Embedded PNG images and binary bounds are checked before decoding; missing/duplicate components and incompatible transforms are rejected.
- TypeScript, all 52 automated tests and the two-entry production build passed. Four asset tests cover contract failures, source hash, independent resources and socket transforms.
- Browser checks passed for study assembly/explosion/reassembly, garage explosion/reassembly, returning to practice and switching to the wheel camera. Inspected browser logs contained no errors or warnings. Gameplay balance remained 380; these checks did not issue rewards.

The existing browser view remains a material and silhouette review. Authored adult locomotion, hand/foot contact, battle pose layers, final environment art, sound and narrative animation are subsequent queue items. The engine bundle advisory remains unresolved pending measured performance work.
