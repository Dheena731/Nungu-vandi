# Nungu Vandi: prototype plan

Baseline: `Nungu_Vandi_Master_Design_and_Handoff.docx`, version 0.2. Prepared 6 December 2026. The source document stays unchanged.

Current checkpoint, 9 December 2026: version 0.7.0 connects a shared-toy home page, four direct mode entries at `/play/`, the material study and the story preview. It protects unfinished matches when returning home and retains same-origin saves. TypeScript, 126 tests and the four-entry production build pass. See `V1_FLOW_STATUS.md` for browser checks and `AUTONOMOUS_PASS.md` for the previous rig, batching, graphics and original-score pass. Recorded Tamil voice performance and final cinematic art remain unfinished.

## What we are building

A desktop 3D browser game about an adult running with a traditional palm-fruit-shell toy, with meaningful modular builds, AI racing and AI playground battles. The emotional direction is Tamil village nostalgia, grounded materials and mature proportions. The player pushes and guides the toy through a long rod; the handmade two-wheel silhouette is the starting point.

V1 includes the village and fictional tarmac circuits, a battle arena, a garage, local progression, two cameras, an origin trailer and an animated landing page. V2 adds online rooms and matchmaking. The prototype establishes the mechanics and reusable asset structure needed for that scope.

## Milestones and evidence

| Stage | Build | Acceptance before expanding |
| --- | --- | --- |
| P1: toy and movement | Independent shell wheels, axle, joint and rod; a bounded practice yard; acceleration, braking, steering, wheel roll; chase and near-wheel cameras; pause/reset; orbit inspection | Recognizable reference silhouette; plausible adult-relative scale; wheels rotate with distance; stable mount transforms; no motion while paused or unfocused; camera switching and reset work; movement stays consistent across frame rates |
| P2: physics and garage | Rapier collisions, ground contact and traction; interchangeable wheels/rods/axles; 2/4-wheel configurations; live calculated stats; assembly/exploded previews; local inventory/save schema | No falling apart at rest; useful build trade-offs in measured handling; valid mounts and compatibility; reliable save/reload and unlock transactions; stable wall and wet-surface contact |
| P3: racing | Village circuit, then tarmac circuit; AI using the same movement commands; ordered checkpoints/laps; countdown, results/rewards; water-sprinkling hazard and drift | Both tracks finish end to end; shortcuts rejected; AI finishes; wetness changes actual grip; camera and runner scale remain believable; rewards paid once |
| P4: battles | Playground arena; locked builds; shuffled shared objective; AI; component damage/detachment; Break It and Push Out first | Objective shown before combat; component failure affects function; ring-out and destruction resolve once; defined timeout/tie rules; rewards paid once; no damage to people |
| P5: animation and presentation | Rigged adult and hand IK; final materials, environment, effects, audio/settings; cinematic animatic then trailer; shared-asset scroll landing | Hands stay at the rod; feet and toy speed agree; natural colloquial Tamil VO and timed English subtitles; reversible assembly; accessible reduced motion; full V1 flow and desktop-browser QA |

Each stage ends with a working browser review and recorded checks. The stages are a dependency order, not promised calendar estimates. Re-estimate after P1 and after the first physics/asset integration.

## Prototype work and finished visual design

P1 through P4 validate how the game plays using provisional meshes, characters, environments and interfaces. Current artwork is a scale and interaction aid; it does not lock the finished appearance. The user clarified this distinction while the racing prototype was in progress.

Once the core mechanics are validated together, begin the final visual design and production asset pass: culturally grounded environment concepts, detailed shell/wood/fibre materials, finished characters and rigs, animation and hand/foot contact, polished UI, audio and the cinematic origin trailer. The reusable component contracts, simulation and state logic can carry forward while the visible assets are refined or replaced. P5 is where that production presentation is integrated and verified.

## P1 implementation decisions

- TypeScript and Vite with pure Three.js scene ownership. Start with a small DOM overlay. React can own later menus without owning the simulation or duplicating the scene.
- Fixed 60 Hz movement simulation, with interpolated rendering and capped catch-up after a stalled tab. This is an initial arcade locomotion model, not the completed hybrid physics system.
- Simulation owns position, speed and wheel distance. Input supplies commands; the renderer reads snapshots. AI and future networking will use the same command boundary.
- World axes: Y up, X axle direction, forward is local -Z; SI metres. Author component IDs, local mount transforms and separate rotating wheel pivots now.
- Procedural prototype meshes and materials, including round cut shell forms and a simple adult-scale running proxy. These will be replaced/refined with licensed, rigged production assets; P1 is not final art or final animation.
- Keep the environment compact: earth, a few village cues, a marked practice route and yard bounds. This is not either finished race circuit.
- P1 movement uses W/Up to push, S/Down to brake, A/D or arrows to steer. C changes camera; Esc pauses; R resets. Mouse drag orbits the inspection view.
- Start from a user gesture. Pause on blur/hidden tab and clear held inputs. Inspection freezes movement and permits part separation to check assembly alignment.
- No external models, photos, fonts or music are imported into gameplay. Embedded reference photos remain design evidence only.

## Checks

Automated checks cover motion over equal simulated time, wheel roll vs travel, finite/bounded state, stopping and mount alignment. Type checking and production build must pass. In-browser checks cover actual WebGL rendering, both cameras, input, pause, reset, inspection, resizing, and browser errors. Record which checks really ran; a build is not evidence of visual correctness.

## Decisions still open

Exact traditional fastening and Tamil part names; final title/era/characters; final art sourcing and licenses; track layouts/lap count; reference hardware; physics constants; economy values; battle action keys, timeouts and tie-breaks. Use explicitly labelled prototype assumptions when required. Keep extra victory cards and six-wheel configurations as proposals until validated.

## Work log

- Existing directory inspected: one master DOCX, no source repository or separate production assets.
- Read all sections/tables, the colloquial Tamil lines, and all six embedded reference images.
- First implementation target: P1. Later milestones are planned, not claimed complete.
- P1 reviewed in the browser and accepted by the user on 6 December 2026. Proceeded to P2 while retaining the approved visual baseline and input style.
- P2 now adds Rapier ground/obstacle/boundary contacts, wet-ground traction, four-wheel builds, a configurable garage and versioned local purchases/saves. See `P2_STATUS.md` for validation and limits. The 1,500-coin workshop allowance and current part prices are prototype values.
- Next planned stage: P3 racing, beginning with village checkpoints/laps and AI, then the tarmac circuit. P2 is a handling test yard, not a finished race or battle mode.
- P3 functional racing prototype implemented: village and tarmac circuits, two laps, three AI opponents sharing the race physics world, directed checkpoints, timed village wetness, countdown, recovery, pause/restart/exit, result rewards and best times. Save schema 2 migrates the P2 inventory. See `P3_STATUS.md` for verified checks and limitations.
- Next mechanical milestone is P4 battle prototyping: a playground arena, locked loadouts, Break It/Push Out objective reveal, AI and component failure. Final visual design remains after core prototype validation; no production-art completion is claimed for P3.
- P4 implementation is in progress as of 7 December 2026: battle rules, shared-world collision damage, component detachment, AI, arena/UI, mode navigation and schema-3 rewards are written. Compilation, automated tests and browser review are pending because the local execution environment cannot initialise. See `P4_WORK_IN_PROGRESS.md`. P4 is not yet accepted or validated.
- P4 browser review subsequently passed on 7 December: Break It component failure, Push Out timeout and actual ring-out, charge/guard input, pause/restart/exit, reward reload, garage navigation and both complete race AI trials. Fixed an immediate result-to-garage camera regression and retested the direct battle-result path. See `P4_STATUS.md` for observed results and limits. Automated command checks on the final source remain pending because the local runner cannot start; no automated pass count is claimed. Final visual design remains the next presentation stage after mechanical verification.
- 8 December: execution recovered. Type checking, all 48 tests and the production build passed. Coordinated reviews fixed stale-tab equip overwrites, restored lazy physics loading, and corrected the procedural runner's stopped pose. The first P5 visual study is available at `/design/`, with a separate review scene, material/detail/assembly controls and multi-page build. See `P5_STATUS.md`, `VISUAL_DESIGN_BRIEF.md` and `ASSET_PIPELINE.md`. Final authored assets and animation production remain subsequent work; the earlier pending-command notes are historical.
