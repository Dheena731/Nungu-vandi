# Production candidate checkpoint

9 December 2026 - current project version 0.7.0

The shared-toy home page now connects practice, race, battle, garage, material study and story routes. Gameplay lives at `/play/`; direct mode links wait for boot and preserve the existing same-origin save. Unfinished matches require a deliberate return-home confirmation, available from the brand and pause panel. Story links enter the new playground route, and pending score playback is cancelled when the story loses focus.

TypeScript, all 126 automated tests and the four-entry production build pass. Built-browser checks cover all mode entries, race/battle home exits, story-to-practice navigation, purchased-build persistence and the narrow home layout. See `V1_FLOW_STATUS.md` for precise evidence and remaining production work. No save schema, economy or master design document was changed.

## Earlier 0.6.0 checkpoint

9 December 2026 · current project version 0.6.0

The autonomous 0.6.0 pass adds scene batching, graphics controls, polished adult/worker/child rigs, component fracture details and an original instrumental story score. TypeScript, 120 tests and the production build pass. See `AUTONOMOUS_PASS.md` for current measurements, browser checks and limitations. The adult export is now 982,728 bytes; the optional original WAV is 3,175,244 bytes. Recorded Tamil narration is not included.

## Earlier 0.5.0 checkpoint

This pass advances the approved mechanical prototype into a shared presentation slice. It supplies editable original candidates and runtime integration. It does not approve final art, historical details, human animation quality or a finished recorded trailer.

## Implemented candidates

| Queue item | Delivered | Remaining acceptance |
| --- | --- | --- |
| 1. Original toy | Reproducible 499,952-byte GLB, embedded shell/wood/fibre textures, named parts, stable pivots and guide grip socket. Used by the original build across study, garage and game views. | Final physical proportions, authentic fastening and material detail. Upgraded builds retain source-generated geometry. |
| 2. Adult | Original weighted mesh, 21 semantic bones, metre-scale adult proportions, editable source and reproducible 688,724-byte GLB export. Gameplay uses the matching source-generated rig. | Final anatomy, clothing, face/fingers and visual approval. No external character pack or authored animation library was imported. |
| 3. Contact motion | In-place distance-driven gait, reverse steps, bounded two-bone hand/leg solves, actual guide-socket target, flat-ground stance locking and reset handling. | Full camera/turn/reverse visual review and future ground-normal adaptation. Current playable ground is level. |
| 4. Battle presentation | Session-driven charge/guard/release poses, structural guide release, imported material-array tinting, independent debris and skeleton cleanup. | Art-directed damaged materials/crack masks and live browser review of the new skeletal presentation. Existing battle rules remain validated separately. |
| 5. Village slice | One original plaster/terracotta/wood frontage outside the yard collider; reusable instanced tiles and props; bounded wheel dust/wet-surface feedback. | Visual composition and finish. Other village/world geometry remains provisional. No new gameplay collider is inferred from decorative meshes. |
| 6. Audio/settings | Original synthesized footsteps, rolling, contact, wet entry and charge; bounded voices; mute/volume/reduced-motion preferences stored separately from progression. | Listening and browser/accessibility review. These sounds are a synthesis candidate, not recorded final foley or music. |
| 7. Integration/performance | Automated race/battle/save/asset/contact/audio checks, production build and optional local frame/draw/resource report at `/?review=1`. | Measured browser costs, repeated mode changes and viewport/GPU review on agreed hardware. No FPS target is claimed from Node tests. |
| 8. Story | Silent interactive blocking animatic with shared candidates, provisional English subtitle cues and preserved colloquial Tamil recording script. | Actual approved Tamil performance, music, narrative character art, realistic harvest/discovery/build/handover animation and final recording-based subtitle timing. |
| 9. Landing routes | Material-study hero retains reversible assembly; clear routes into play and the silent story study. | Visual approval and eventual reuse of approved final art. The older independent `landing/` project is untouched. |

## Verification record

The final integrated source passed TypeScript, all **99 automated tests with zero failures**, and the production build for all three entry pages. This includes complete village/tarmac AI races, physical battle/ring-out/debris checks, reward/save integrity, exported GLB contracts and hashes, skin deformation, grip/foot contact, whole-skeleton pause invariance, bounded sound scheduling and deterministic timeline/scrubbing/cue checks. It does not substitute for WebGL visual or listening review.

HTTP checks against the built preview returned 200 for `/`, `/design/`, `/cinematic/`, both GLB files and the English WebVTT. GLB response lengths matched their manifests (499,952 and 688,724 bytes) and the files used `model/gltf-binary`. The working development server at port 5173 also returned 200. These are serving checks, not rendered-browser evidence.

The browser connection recovered on 9 December. Direct checks now cover the adult/frontage render, actual forward movement, native settings open/Escape/close/focus return, pause through settings, sound enable/mute controls, a complete Break It AI trial, return to the garage, story playback/pause, Tamil/English cues, end-to-start scrubbing, shot navigation, material-study links and Back navigation. The animatic also fit a 656 × 678 review viewport without horizontal overflow; the temporary viewport was reset. Inspected game and animatic logs contained no errors or warnings. Sound was restored to muted. Audible quality and final visual/art approval remain pending.

The Break It trial resolved in 16.5 seconds after seven impacts without rewards; the garage balance remained 380. Renderer resources returned from 2,418 geometries / 12 textures in battle to the prior 1,549 geometries / 8 textures in the garage. This is one observed mode-return check, not proof of unlimited leak-free switching.

The physics bundle remains about 4.34 MB minified / 1.67 MB gzip and emits Vite's large-chunk advisory. The opt-in report shows real frame cadence, p95 interval, JavaScript frame work, draw calls, triangles and renderer geometry/texture counts. JavaScript work excludes GPU time. It sends no telemetry.

One local yard sample at 1195 × 678, DPR 1.25, reported 59.7 FPS and p95 16.8 ms over 180 frames, with 13.79 ms JavaScript frame work, 2,125 draws and 53,376 triangles. This is a short idle/practice observation in the current browser; reference-hardware budgets and sustained four-racer performance still need review.

Coordinated review corrected paused turn-pose changes, stance-foot drift, material-array damage/selection tinting and settings-dialog focus/stacking. Native settings pauses safely, restores focus and catches audio-start failures. The animatic avoids disposing a cached canvas during persisted page navigation. Browser review additionally found that a short notice could intercept a mode-button click; notices now use `pointer-events:none`. The immediate Start-to-Battle path was retested while the notice was visible and opened correctly. TypeScript and the production build passed after this CSS fix; the existing 99-test pass applies to unchanged program logic.

## Source/provenance

The toy and character manifests record editable sources, deterministic exports, hashes, units and limitations. The frontage and sound are original project code. Reference photographs remain in the master design document and are not redistributed as runtime textures. The attempted external character download was not obtained or used. No paid purchase, new account or license acceptance was performed.

Run `npm run dev`, `npm test`, `npm run build`, `npm run assets:toy` and `npm run assets:character` from the project root. Exports require Node 24+. Routes are `/`, `/design/` and `/cinematic/`; all share one Vite project. Save schema and reward logic stay separate from preference storage.
