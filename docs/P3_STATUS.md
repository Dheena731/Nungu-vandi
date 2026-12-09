# P3: functional racing prototype

6 December 2026. Version 0.3.0. P3 extends the approved mechanics prototype. It is not the finished visual design or a claim of production-quality characters, environments, UI, animation or cinematic assets.

## Implemented scope

- Two data-driven closed circuits: Panai village loop (approximately 115 metres per lap) and a fictional tarmac circuit (approximately 150 metres per lap). Each prototype race has two laps and three AI opponents.
- One Rapier world per race, shared by all four dynamic compound vehicles. The existing upright, runner-assisted controller supplies acceleration, braking, steering and lateral traction for humans and AI. Course barriers are physical and use the same layout as the visible rails.
- Eight forward-facing checkpoint gates, ordered lap progression, a start grid and three-second countdown, current position, elapsed time, next-gate feedback and live minimap/standings. Re-crossing the finish line or skipping gates cannot create a completed lap.
- Checkpoint-safe recovery, a three-second driving delay, off-road recovery, AI stuck recovery, pause/resume, race restart and explicit exit confirmation. Loadouts remain locked during races.
- AI looks ahead along the racing line, moderates speed for corners/wetness, varies its lane to avoid other racers, and uses the same command boundary and build constraints as the player.
- Village water hazard: a provisional adult NPC pours from a bowl; after one second of pouring the visible patch becomes slippery. The 22-second schedule dries it after phase 18. Rendering and actual traction use the same schedule. Tarmac remains dry and has stronger lateral traction.
- Per-race results, local best times and placement rewards of 180/130/100/75 coins. Reward receipts and the complete next profile are saved atomically before updating the active wallet. Retries/reloads cannot pay the same recorded result again. Save failures expose a retry on the result screen.
- Save schema 2 reads P2 schema 1 while preserving inventory, loadout and balance. Existing invalid/newer saves remain protected. The upgraded schema is written only on a real purchase/equip or race reward.
- Optional AI trials demonstrate the selected build with no coins or personal bests. A trial runs until all four finish. A normal race shows the player's result immediately; unfinished runners are labelled accordingly.
- Shared procedural toy/runner/environment assets, instanced course rails, component resource cleanup and a near-camera rival visibility rule to prevent a runner behind the player blocking the chase view.

## Automated validation

27 tests pass. Existing P2 contact, handling, inventory and persistence checks remain covered. P3 adds directed in-width gate crossings; rejection of backwards/out-of-order/start-line shortcuts; correct initial grid ordering; exact lap count; timed village wetness; countdown input suppression; checkpoint-safe recovery and delay; complete shared-world AI races on both tracks; legacy-save migration; idempotent reward retries/reloads; and failed-write recovery.

The complete race tests let every opponent finish before ending. They verify each AI completes both laps, the actors share one physics world, the player's placement determines the reward, and the finished session cannot pay its result twice when integrated with the saved profile. Both race tests complete within the simulated 180-second guard.

Type checking and the production build pass. The renderer/UI chunk is approximately 646 kB minified (167 kB gzip); Rapier remains a separately loaded compatibility chunk of approximately 4.34 MB (1.67 MB gzip), with a small race-session chunk. Vite reports its chunk-size advisory. No hardware FPS, asset-loading budget or cross-browser certification is claimed.

## Browser review

- Completed the village AI trial end to end. The result screen showed all four finish times; the garage balance remained at 150 coins, confirming the trial did not award coins.
- Started a normal tarmac race, drove across the start line, exercised physical barrier contact, recovered to the last checkpoint with the displayed three-second delay, paused, kept racing from exit confirmation, then explicitly left for track selection.
- Verified the garage/inspection controls lock during races and become available again in the yard. Reviewed the prototype at the default narrow preview pane and a temporary 1440 × 900 desktop breakpoint; the override was reset.
- Fixed the starting-grid chase-camera obstruction and an initial ranking seam found while reviewing. Also corrected pause-label restoration after cancelling an exit.
- Completed the tarmac AI trial end to end: all four finish times appeared, including 1:05.38 for the selected player build and 1:22.97 for the final runner. The result returned cleanly to track selection. Both circuits' trial runs completed without a production-art claim.
- Browser diagnostics reported no runtime errors or warnings in the final reviewed flow. Track selection remains open with both race and no-reward AI-trial options available.

Normal-race reward persistence was verified through complete simulated races plus the actual profile storage adapter tests. The manual browser finish review used AI-trial mode, which deliberately awards no coins.

## Prototype limitations and next step

Track layouts, lap count, opponent count, AI tuning, prices and payouts are prototype assumptions. The two circuits establish two playable handling experiences; they are not final authored village streets or a licensed Formula One circuit.

Visible people, house/road detail, wetness edges, pour animation, gait/foot planting, camera fades, VFX, audio, menus and gate art remain provisional. The near-camera proxy is temporarily hidden rather than smoothly faded. Final character rigs, IK, believable traditional fastening, cultural/detail refinement and production materials belong to the later visual-design/asset pass.

The collision model still uses round approximate shell contacts on an upright compound body. There are no articulated wheel joints, damage, deforming shells/rods, battle rules, final trailer or online multiplayer. Local save validation and receipt deduplication are convenience protections, not server anti-cheat or a secure economy. Receipt history is bounded by the validated local save format.

Next mechanical milestone: P4 battle prototype, with a village playground, locked builds, Break It / Push Out card reveal, AI, component-specific health/failure and match results. Final visual design and production assets follow validation of the core gameplay prototypes.
