# P2: physics and garage

6 December 2026. P1 was accepted by the user; the approved visual direction and basic control scheme are retained. This milestone extends the practice yard with physical contact and build experiments.

## Implemented

- Rapier 3D 0.21.0, fixed 60 Hz simulation, dynamic compound vehicle, gravity and ground contact, CCD, solid bamboo yard boundaries and three visible solid test obstacles. Physics and rendering share yard layout data.
- Force-driven longitudinal acceleration/braking and lateral traction. The visible elliptical wet patch changes both contact friction and lateral traction; Space reduces lateral traction for controlled sliding. A live surface/slip indicator reports the current state.
- Two- and four-wheel kits, narrow/wide axles, natural/bound shells and wood/bamboo guide rods. Independent meshes retain stable mount IDs, orbit inspection and reversible exploded assembly. Preview meshes are disposed when replaced.
- Derived physical mass, running cap, acceleration, steering and traction. The four-wheel setup has extra ground contacts and grip but slower acceleration and turning. No durability/damage capability is claimed in this milestone.
- Garage with presets, category selection, live mesh and stat previews, compatibility messages, owned/locked parts and unlock/equip transactions. All current parts can be previewed without a purchase.
- A prototype grant of 1,500 coins covers the current catalog (1,350 total unlock cost). There are no paid upgrades. Race and battle payouts remain future work.
- Versioned localStorage inventory/equipped loadout. A transaction writes the complete next profile before changing active in-memory state. Duplicate purchases cost nothing. Invalid, unowned, corrupt or future-version saves cannot silently overwrite existing data. Storage failures leave the prior build and balance unchanged.

## Automated validation

Sixteen tests pass, covering:

1. Stable physical rest and actual ground contact over ten simulated seconds.
2. Solid obstacle contact stops a charge, with an impact event.
3. Solid yard boundaries prevent tunnelling at running speed.
4. Identical turning inputs produce greater lateral slip on wet earth.
5. The heavier four-wheel build accelerates measurably more slowly.
6. Equal physical motion at 30, 60 and 144 render frames per second through the fixed clock.
7. Straight-line wheel roll agrees with actual travel; braking stops movement.
8. Unlock/equip charges once without mutating the prior profile.
9. Insufficient funds, unknown parts and incompatible builds are rejected.
10. Save/load restores purchases and equipped builds.
11. Failed writes leave balance and build unchanged.
12. Malformed, negative-balance, unowned and future saves are preserved.
13. Four-wheel mount count, IDs and derived handling trade-offs.
14. Bounded catch-up after frame stalls.
15. Interpolation follows the short path across the yaw seam.
16. Base mount alignment and guide-rod reach.

Type checking and the production build pass. The Rapier compatibility bundle adds a separately loaded chunk of approximately 4.34 MB minified (1.67 MB gzip); the renderer/UI chunk is approximately 612 kB minified. Vite reports its chunk-size advisory. Asset loading and bundle optimization remain release work; no reference-hardware FPS claim is made.

## Browser review

- Opened the garage, previewed the four-wheel build and checked visible extra wheels/supports and stat changes.
- Chose an incompatible narrow axle with the four-wheel frame: a clear compatibility message appeared and equip was disabled.
- Unlocked/equipped the valid four-wheel preset: exactly 950 coins were deducted, it appeared in the test yard and the save survived a page reload.
- Drove into the wet patch, observed the wet-ground HUD transition and braking, and switched to the near-wheel camera with the four-wheel build.
- Browser diagnostics reported no JavaScript errors or warnings during the reviewed P2 flow.
- Reviewed the default narrow preview pane and the 1440 × 900 desktop breakpoint, including all four part categories, assembly/exploded preview, and cancellation restoring the active build. Garage controls scroll within their panel. The temporary viewport override was reset.
- Unlocked the bamboo rod for 400 coins; its two-wheel build showed a lower mass and higher acceleration. Returned to the original two-wheel build without further charges. All current parts are now owned in the local test browser, with 150 coins remaining from the original allowance.
- In the running browser game, a straight charge stopped at the visible timber obstacle and reported solid contact; reset, pause/resume and the G garage shortcut also worked.

## Remaining scope and trade-offs

This is an upright, runner-assisted hybrid controller. Shell contact uses round approximate colliders on one compound dynamic body, with independent rendered wheel rotation. Pitch and roll are constrained to keep early handling stable. It is not a completed articulated wheel/axle simulation, soft-body shell model or battle damage system.

The wet patch is a static handling test. NPC sprinkling, timed puddles, splashes, effects/audio, proper drifting balance and race surfaces remain P3/polish work. The low wheel camera omits the nearby guide rod/grip to prevent obstruction. The character/environment remain procedural proxies, and foot planting/hand animation still need the planned rig/IK pass.

Local saves are development convenience, not tamper-proof online progression. No networking, server economy, races, AI, lap results, battle objectives or final trailer is implemented yet. No external models, sounds or reference photos were imported into production assets.

Next milestone: build a village race loop with ordered checkpoints, laps/countdown/finish, AI using the same input boundary, and single-award result rewards; then add the tarmac circuit. Keep contact/traction and garage tests passing during that work.
