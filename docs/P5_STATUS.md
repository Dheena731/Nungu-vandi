# First visual design study

8 December 2026 · project version 0.4.0

The P4 mechanics checks are now confirmed by direct command execution. The project has begun its presentation phase with an isolated, interactive material study at **http://127.0.0.1:5173/design/**. The playable prototype remains at `/`, with a link to the study in its introduction.

This is the first visual review slice, not finished production art. It uses the original shared two-wheel geometry and component mounts. No authored character model, production rig, licensed environment pack, finished cinematic or online multiplayer is claimed.

## Delivered

- An editorial cream/charcoal interface, red-earth courtyard, neutral plaster and directional morning/late-afternoon lighting.
- Assembled, shell-detail and reversible exploded views of the same toy. Material controls frame shell, wood and fibre binding. The assembly slider, orbit, zoom, reset and optional slow rotation provide direct control.
- An isolated presentation material pass: shell/cut-edge response, procedural wood grain, subtle binding fibres and shadows. The source dimensions remain prototype proportions pending reference measurement.
- A multi-page production build for `/` and `/design/`, using the same component contract. The study does not import profile storage or modify coins/loadouts. The separate earlier `landing/` project is preserved.
- A written art brief and production asset/animation contract in `VISUAL_DESIGN_BRIEF.md` and `ASSET_PIPELINE.md`.

## Coordinated fixes

| Area | Change | Verification |
| --- | --- | --- |
| Initial loading | Moved Rapier debris construction from the eagerly imported battle renderer into `BattleSession`; the renderer uses a type-only Rapier import. Physics stays in its own lazy chunk. | Production output confirms the split; actual-physics debris regression passes. |
| Save integrity | Equipping rereads the latest saved profile before calculating the purchase. A stale tab preserves newer rewards, purchases, receipts and best times. Failed writes do not update the active snapshot. | Four added profile regressions pass. This is stale-snapshot protection, not cross-tab transactional locking. |
| Running proxy | Removed the distance-only early return that left stopped actors in a stride pose. Pose sampling accepts signed forward speed and guide attachment; callers now supply those values. | Four pose tests pass; gameplay battle regression ran in the browser. Authored foot locking, reverse clips and hand IK remain future work. |
| Shell surface | Moved the pale cut ring 1 mm away from the coplanar shell annulus to remove close-up surface flicker. | Close-up browser inspection shows a continuous pale rim. Physics and mount dimensions are unchanged. |
| Review controls | Assembly slider synchronises selected view/material states. Persisted page navigation retains the live scene; normal unload disposes its geometry/material/texture resources. | Slider-to-zero state and Back navigation checked in the browser. The browser did not expose whether Back used its cache, so no cache-hit claim is made. |

## Checks performed

- TypeScript `--noEmit` passed.
- **48 automated tests passed, zero failures.** These include complete village/tarmac AI races, both battle objectives, real ring-out, damage cascades, reward idempotency/storage failures, migration, stale-tab purchases, debris/floor isolation and runner pose regressions.
- Production build passed with both entry pages. The physics chunk remains large (about 4.34 MB minified / 1.67 MB gzip), and the shared Three.js/environment chunk is about 608 kB. Vite's large-chunk advisory remains; this is not a performance-budget pass.
- Browser review covered assembled/detail/exploded states, lighting selection, material framing, assembly keyboard input, reset, Back navigation, normal and 656 × 678 layouts. The temporary viewport override was reset afterward.
- A post-integration Break It AI trial completed at 16.5 seconds after seven impacts, without issuing rewards. Return to the garage still framed the original toy correctly; the observed balance stayed at 380.
- No errors or warnings were present in inspected browser console logs. Screenshots were used for internal visual inspection, not saved as deliverables.

## Next production slice

Review the toy silhouette, material palette and scene atmosphere in the new study. Then author one original two-wheel toy and one rigged adult for a short village stretch, preserving metre/Y-up/-Z-forward conventions, stable part IDs, wheel pivots and the grip socket. Add in-place locomotion and contact metadata, hand IK, foot locking and matched turn/reverse/charge/guard transitions before expanding to the full world or cinematic.

Keep the colloquial Tamil emotional direction from the master document. Exact fastening, physical measurements, era and protagonist styling remain design/reference decisions. The first study makes those choices reviewable without replacing the validated gameplay.
