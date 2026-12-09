# P1 implementation and validation

Date: 6 December 2026. Baseline: master design v0.2. Scope: movement prototype and development plan.

## Implemented

- Local Vite + TypeScript application with a Three.js scene. Exact dependency versions are pinned in the package manifest and lockfile.
- Bounded earth practice yard, simple village surroundings and an orientation loop. The loop is decorative; it is not a completed race track.
- Procedural hollow shell wheels, wooden axle, lashed joint, guide rod and optional shell grip. Stable component IDs and local mount transforms.
- Fixed-step acceleration, coast, braking and steering. Wheel angle derives from actual distance. Render interpolation and bounded catch-up.
- Third-person camera and low wheel camera. The low camera hides the nearby guide rod/grip to avoid a view obstruction; this is a rendering choice only.
- Adult-scale procedural running proxy with a pushing hand fixed at the grip. No production skeletal animation or actual IK solver yet.
- Start, pause/resume, reset, input clearing on loss of focus, inspection/orbit/zoom, selectable components and assembled/exploded inspection.
- Keyboard controls and on-screen legend, English labels and Tamil title, keyboard-operable assembly slider, modal focus cycling and reduced-motion camera/assembly behavior.

## Automated checks

`npm test`: six simulation/contract tests passed.

1. Equal simulated motion for four real-time seconds at 30, 60 and 144 render frames per second.
2. Running speed cap, coasting and braking to a stop.
3. Wheel angle agrees with actual travel, including yard bounds.
4. Left/right steering direction and stationary behavior.
5. Frame stalls produce bounded catch-up work.
6. Unique component IDs, aligned wheel mounts and plausible rod reach.

`npm run build`: TypeScript check and Vite production build passed. The production JavaScript bundle triggers Vite's size advisory (approximately 591 kB minified, 150 kB gzip in the initial build). Loading/quality tiers and bundle optimization remain release work.

`npm install`: dependencies installed successfully; package audit reported zero known vulnerabilities at installation time. This is not a general security assurance.

## Browser review

Reviewed the running local app in the in-app desktop browser, including a 1440 × 900 desktop layout and the default narrow preview pane (approximately 656 × 678).

- WebGL scene renders, with visible shell shape, rod, adult-scale proxy and village surroundings.
- Starting the run enables keyboard movement; the HUD records speed and distance.
- Exercised push, steering, brake, camera switch, pause/resume and reset.
- Inspection freezes movement, exposes the component descriptions and supports the assembly slider. Leaving inspection during a run requires deliberate resume.
- Exercised orbit/zoom inputs and selected individual components through the panel.
- Fixed a rod obstruction in wheel view, inspection framing, overlapping inspection labels and poor label contrast found during review.
- Browser diagnostics returned no JavaScript errors. Replaced a deprecated shadow-map mode reported during early review.

The temporary desktop viewport override was reset after review. No screenshots or embedded reference photos were added as production assets.

## Limits and next milestone

P1 establishes a recognizable toy and a testable movement/control structure. The meshes, environment and motion proxy are early procedural stand-ins. Shell finish, precise fastening, foot contact, gait quality and final character design still need refinement against the references.

Ground-plane locomotion and yard bounds are not Rapier contact physics. There are no physical environmental obstacles, surface slip, races, AI, battle damage, garage purchases, saves, trailer, audio or multiplayer yet. Those remain scheduled stages of the prototype plan.

No reference hardware benchmark, sustained 60 fps claim, Firefox/Edge compatibility certification or final asset-license audit is asserted. Automatic focus-loss and reduced-motion branches are implemented but were not individually exercised in every browser/OS setting.

Next: review the toy proportions and running/camera feel, then implement P2 rigid-body contact and configurable parts. Start with the two-wheel base, stable rest/contact, obstacle contact, measured build trade-offs and wet/dry traction before integrating full race logic.

## Commands and changes

- Original directory contained only the master DOCX. It was preserved.
- Added `package.json`, package lock, TypeScript configuration, entry HTML, ignore rules, README, `src/`, `tests/` and the prototype plan/validation log under `docs/`.
- Queried package versions, installed dependencies, ran the simulation checks, type check and production build; started Vite on localhost.
- The system npm wrapper could not use its default cache path. Development commands used the installed npm CLI with a task-specific writable temporary cache. No system configuration was changed.
- No Git repository was initialized and nothing was published externally.
