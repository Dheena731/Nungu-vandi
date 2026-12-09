# P4 battle prototype — work in progress

**8 December update:** direct TypeScript, all 48 automated tests and production build checks now pass. The P4 warnings below describe the earlier interrupted checkpoint. Current code and the first `/design/` presentation slice are documented in `P5_STATUS.md` and the newer complete source package. The individual source links below remain a historical P4 overlay; use the latest complete package for current recovery.

**Later review, 7 December:** functional browser checks have now passed, and a result-to-garage camera regression was fixed and retested. Read [P4_STATUS.md](https://chatgpt.com/library?file_id=libfile_fde3_f-f1e036f2953481918b07b411c76a4afd_961e11352e048191a47fec136ddaeb2d&account_id=personal) for the observed results and remaining automated checks. The source links below include the later fix. The initial implementation notes that follow are retained as history.

## Source checkpoint

The saved sources below are an unverified P4 overlay on the previously saved [P3 baseline](https://chatgpt.com/library?file_id=libfile_fde3_f-48e3809bb71c8191bee4c60857ada3dd_961e11352e048191a47fec136ddaeb2d&account_id=personal). Restore each file to the project-relative path shown, retaining the rest of the P3 project. The active project files have already been edited in place; this mapping is for recovery only.

| Project-relative path | Saved source |
| --- | --- |
| src/main.ts | [main.ts](https://chatgpt.com/library?file_id=libfile_fde3_f-a5869f8e00c8819192b8f7a0de83be5a_961e11352e048191a47fec136ddaeb2d&account_id=personal) |
| src/game/core/physics.ts | [physics.ts](https://chatgpt.com/library?file_id=libfile_fde3_f-1c8217ff8358819184e90bb4b5cb0fa4_961e11352e048191a47fec136ddaeb2d&account_id=personal) |
| src/game/core/simulation.ts | [simulation.ts](https://chatgpt.com/library?file_id=libfile_fde3_f-73eb2c8cc8208191b5116b93872be5da_961e11352e048191a47fec136ddaeb2d&account_id=personal) |
| src/game/core/profile.ts | [profile.ts](https://chatgpt.com/library?file_id=libfile_fde3_f-ecdd6339a4bc819182e07d8f449ce3c9_961e11352e048191a47fec136ddaeb2d&account_id=personal) |
| src/game/battle/rules.ts | [rules.ts](https://chatgpt.com/library?file_id=libfile_fde3_f-d73c8d1469d48191998507471e064d5a_961e11352e048191a47fec136ddaeb2d&account_id=personal) |
| src/game/battle/ai.ts | [ai.ts](https://chatgpt.com/library?file_id=libfile_fde3_f-6f5ac84c8ad081918cc131ac83d18b16_961e11352e048191a47fec136ddaeb2d&account_id=personal) |
| src/game/battle/session.ts | [session.ts](https://chatgpt.com/library?file_id=libfile_fde3_f-b1b79d260d8081919dfae22324a1c64d_961e11352e048191a47fec136ddaeb2d&account_id=personal) |
| src/game/render/battle-view.ts | [battle-view.ts](https://chatgpt.com/library?file_id=libfile_fde3_f-3d4c0471564c8191a9513b25e7ce4005_961e11352e048191a47fec136ddaeb2d&account_id=personal) |
| src/game/vehicle/model.ts | [model.ts](https://chatgpt.com/library?file_id=libfile_fde3_f-986e7ffa25608191b45688e8c861bb37_961e11352e048191a47fec136ddaeb2d&account_id=personal) |
| src/game/vehicle/catalog.ts | [catalog.ts](https://chatgpt.com/library?file_id=libfile_fde3_f-419a53bd941c8191a4cde21549ee02c3_961e11352e048191a47fec136ddaeb2d&account_id=personal) |
| src/app/battle-ui.ts | [battle-ui.ts](https://chatgpt.com/library?file_id=libfile_fde3_f-44c5e72aa46c8191af329c432ad20888_961e11352e048191a47fec136ddaeb2d&account_id=personal) |
| src/battle.css | [battle.css](https://chatgpt.com/library?file_id=libfile_fde3_f-cd549157621c8191acdc034de8ec552b_961e11352e048191a47fec136ddaeb2d&account_id=personal) |
| tests/profile.test.ts | [profile.test.ts](https://chatgpt.com/library?file_id=libfile_fde3_f-e028b4fc6e4881918374edc941d854de_961e11352e048191a47fec136ddaeb2d&account_id=personal) |
| tests/battle.test.ts | [battle.test.ts](https://chatgpt.com/library?file_id=libfile_fde3_f-4db8deb36f6081919f3e846f33f10093_961e11352e048191a47fec136ddaeb2d&account_id=personal) |

The source uploads succeeded. Local Library identity/version metadata could not be applied or verified because local execution is unavailable. Before a future replacement, use the explicit IDs in these links and verify the current version; do not create duplicate saved copies to repair metadata.


At the initial checkpoint, battle rules, shared physics extensions, AI logic and versioned rewards had been started before the workspace disconnected, followed by arena rendering, UI and mode integration through the file editor. Browser validation was unavailable then. The later browser review is recorded in the linked status report; compiler, automated test and production-build results remain unconfirmed by the agent.

## Written implementation

- Separate Battle entry in the yard and toolbar, arena lifecycle, locked loadouts, shared objective reveal and countdown, HUD/minimap, pause/restart/leave, results and garage return.
- A 7.2-metre chalk ring on continuous ground. No invisible wall at the ring edge.
- Break It: actual Rapier toy-to-toy contact-force events damage the struck component; wheel impact also sends some shock to its axle. One collision is one impact, with a 0.45-second impact cooldown. Resting ground contacts and runner proxies cannot damage a toy.
- Component health depends on selected shell, axle and rod. Failure propagates through load-bearing connections. A functioning toy needs its front axle, joint, guide rod and at least two wheels. Overall damage reduces drive, steering and grip.
- Detached meshes become provisional physical debris. Debris collides with the ground and other debris, but cannot cause extra fighter damage. The parent toy remains upright; this is hybrid arcade physics, not a fully articulated breakable assembly. Damage tint is provisional.
- Push Out: components stay intact; an axle centre more than 7.55 metres from the centre for 0.45 seconds loses. Re-entry resets the grace timer. This card tests pushing and ring control independently of destruction.
- Both cards have a 75-second limit. Break It compares remaining health divided by maximum health (difference of 2 percentage points or less draws). Push Out compares distance from the centre (within 0.25 metres draws). Simultaneous failure/ring-out draws.
- W/Up pushes, S/Down reverses, A/D steers. Space charges for 0.5 seconds with a 2.8-second cooldown; hold Shift to guard, which slows movement and reduces received damage to 55%. Repeated charge needs a release. C changes camera; Esc pauses. No mid-match reset/repair.
- Kavin uses a fixed reinforced four-wheel build. Player and AI use the same controller, charge cooldown and guard rules. AI trials explicitly select a card and control both toys without rewards. Actual matches draw one shared card after both loadouts are copied and frozen.
- Save schema 3 adds battle receipts and migrates schema 1/2 without dropping purchases, coins, race receipts or best times. Win/loss/draw awards are provisional 160/50/90 coins, committed before the in-memory balance changes and deduplicated across retries/reloads. Abandoned matches and AI trials receive no reward.

## Pending verification

1. Run TypeScript and fix any diagnostics.
2. Run the existing practice, garage and racing tests plus the new battle tests. New tests cover objective draws, failure propagation, reinforced parts, ring-out grace/re-entry, simultaneous outcomes, timeouts, migration, atomic rewards, locked builds, countdown safety, charge/guard and actual Rapier AI trials. These tests are written, not claimed to pass.
3. Build production assets.
4. Run both cards in a real browser, inspect debris/damage, and tune AI/impact strength from observed behaviour. Check charge, guard, reverse, cameras, restart, pause/focus loss, leave confirmation, reward persistence and retry saving.
5. Recheck both race tracks and the garage after switching modes. Review narrow and desktop layouts and browser errors.

Preserve the existing garage, practice yard and races. Final visual design remains after core prototype validation. No performance, balance, browser compatibility or finished-art claim is made for this unverified checkpoint.

7 December 2026: command execution was blocked by sandbox provisioning (`sandbox_users.json` could not be written). Elevated execution was rejected because the environment disables sandbox approval requests. The alternate managed JavaScript runner reported that `CODEX_CLI_PATH` was unavailable; browser automation could not write its kernel assets. The file editor remained available. No P4 validation was completed in this session.
