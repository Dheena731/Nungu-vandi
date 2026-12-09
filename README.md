# Nungu Vandi

Desktop browser game prototype, based on the master design DOCX in this directory.

Version 0.7.0 connects the home page, practice, racing, battle, garage and story into one navigation flow. Direct mode links wait for the game to load, unfinished matches have a safe return-home confirmation, and existing saved builds remain on the same origin. See [the flow checkpoint](docs/V1_FLOW_STATUS.md) for browser verification. The previous [presentation pass](docs/AUTONOMOUS_PASS.md) records scene batching, graphics controls, original rigs and the opt-in instrumental score. Recorded Tamil narration remains pending.

Read [the production queue](docs/PRODUCTION_CHECKLIST.md) and [production candidate status](docs/PRODUCTION_STATUS.md) for current work. [P4](docs/P4_STATUS.md), [P3](docs/P3_STATUS.md), [P2](docs/P2_STATUS.md), [P1](docs/VALIDATION.md) and [the first visual study](docs/P5_STATUS.md) remain milestone records. The current presentation slice adds an original toy GLB, a weighted adult candidate with contact animation, a village frontage and original synthesized sound. These are review candidates; final art and recordings are still pending.

## Run locally

Node.js 22.12+ or a compatible newer LTS release is required by the selected build tooling. This project was developed with Node 24.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Use `npm test` for simulation checks and `npm run build` for type checking and a production build. `npm run preview` serves the built application.

- `/` opens the home page with the interactive handmade toy, mode choices and story links.
- `/play/` opens the playground. Add `?mode=practice`, `?mode=race`, `?mode=battle` or `?mode=garage` to enter that mode directly. Unknown or repeated mode parameters show the normal introduction.
- `/design/` opens the interactive material/atmosphere study, also linked from the gameplay introduction. It uses the shared original toy geometry and does not read or change your saved profile.
- `/cinematic/` opens the origin-story preview with scrubbing, character staging, Tamil/English cues and an optional original instrumental score. Playback starts paused and sound is off until enabled. Recorded narration is not included.
- `/play/?review=1` adds local frame/draw/resource measurements for integration review. It sends no telemetry and does not establish a hardware performance budget.

All four pages are included in the production build. The separate `landing/` project is an earlier independent study and is not modified or bundled by this pass. `npm run assets:toy`, `npm run assets:character` and `npm run assets:score` reproduce the original GLB/WAV candidates with Node 24+; source paths and hashes are recorded in adjacent manifests.

## Controls

W/Up pushes; S/Down brakes; A/D or Left/Right steers. Space reduces lateral grip for a slide, C changes camera, G opens the garage, Esc pauses, R returns to the start. In inspection/garage, drag to orbit and use the wheel to zoom. The on-screen buttons expose the garage, inspection, part separation, camera, reset and pause. Returning from inspection or a hidden/unfocused tab requires Resume.

Settings offers sound, volume, reduced motion and graphics quality. Sound starts muted and can only start after a user gesture. Preferences have separate versioned storage and do not change coins or inventory. Contact, step, rolling, water and charge effects are original WebAudio synthesis. The story has its own opt-in original instrumental score; recorded Tamil voice performance remains separate work.

Use the Nungu Vandi brand to return home. During an unfinished race or battle, confirm leaving or stay in the paused match. Return home is also available in the pause panel. Leaving an unfinished match earns no coins. Free practice and completed matches can return directly.

Garage previews are free. The prototype supplies 1,500 workshop coins to try the current catalog. Purchases and equipped builds persist on the same browser and origin using versioned localStorage; no real-money purchases exist. Both cost and compatibility are validated before a build can be equipped. A four-wheel frame requires the wide axle. Test the wet patch and solid obstacles ahead of the starting line to compare handling.

## Racing prototype

Choose **Race** from the toolbar or **Choose a race** from the introduction. The village loop and fictional tar circuit each run two laps against three AI opponents. Loadouts lock at the start. Cross the start line and numbered checkpoints in the forward direction; gold flags and the minimap identify the next gate. R recovers to the last valid checkpoint with a three-second delay, and Esc pauses the simulation. The pause panel supports restarting or leaving the race.

The village NPC's pouring cycle activates and dries a real low-grip patch. Tarmac has more consistent lateral traction. Physics is shared by all four racers, including vehicle contact; AI uses the same input and controller constraints. Both racers and road geometry are procedural prototype assets.

Finishing a normal race awards 180/130/100/75 coins for places 1-4 and records the track's best time. Result IDs prevent duplicate credit on retries/reloads; failed saves remain pending on the result screen. Save schema 3 reads and migrates schemas 1/2 without discarding coins, parts, race receipts or best times. Equipping rereads the latest persisted profile so a stale garage tab preserves newer purchases and rewards; storage is not a cross-tab transactional database or a secure online economy.

**Watch AI trial** lets the AI drive your build for a demonstration. Trials wait for all runners to finish and award no coins or personal bests. Normal races show your result as soon as you finish; runners still on course are marked not finished.

## Battle prototype

Choose **Battle** or **Enter the playground**. Your equipped build and Kavin's reinforced four-wheel build lock before one shared objective is drawn. A reveal and countdown precede combat.

- **Break It:** toy-to-toy contact damages struck components. A failed axle, joint, guide, or too few attached wheels ends the match. Runners cannot take damage.
- **Push Out:** parts stay intact. An axle outside the chalk ring plus its small tolerance for 0.45 seconds loses. Both cards have a 75-second limit and explicit tie rules; see [the rules and checks](docs/P4_STATUS.md).

In battle, W/Up pushes, S/Down reverses, A/D steers, Space charges and Shift guards. Charge requires a fresh press and has a 2.8-second cooldown. Guard slows movement and reduces received damage. C changes camera; Esc opens pause/restart/leave. There is no mid-match repair or recovery. Win/loss/draw rewards are provisional 160/50/90 coins; abandoned matches and AI trials award nothing. Saved garage parts are intact for the next match.

## Visual development

The `/design/` page compares assembled, close-up and exploded views under morning or late-afternoon light. Material buttons frame the shell, wood and binding; the assembly slider is reversible, manual orbit/reset is available, and slow rotation is optional. Reduced-motion preference makes view/assembly changes immediate and no motion starts automatically.

This is an art-direction study using procedural materials and the existing component dimensions, not a completed or historically measured production asset. See [the visual brief](docs/VISUAL_DESIGN_BRIEF.md) and [asset/animation contracts](docs/ASSET_PIPELINE.md).

## Structure

`src/game/core` owns commands, the Rapier controller and saved profile; `src/game/vehicle` owns catalog, mounts and the shared kit. `src/game/race` and `src/game/battle` own their shared-world sessions and rules. `src/game/render` owns views and the running proxy; `src/app` owns mode screens. `src/main.ts` connects gameplay; `src/design` owns the isolated visual review. Tests include pure rules, save regressions and actual Rapier simulation.

Rapier handles compound-body contact, gravity and collision resolution. Force-based traction and constrained pitch/roll keep the toy controllable. Shell rotation follows travel; component failures disable attached colliders and release approximate debris. The original adult rig uses distance-driven gait, bounded hand/leg solves and flat-ground stance contact. Physical wheel joints, deforming rods, final human art and performance, uneven-ground animation, finished environment/art integration, recorded cinematic narration and multiplayer remain later work.
