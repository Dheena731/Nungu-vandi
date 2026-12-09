# P4 battle prototype — browser review

Reviewed 7 December 2026. The user reported the project working. The browser checks below were then performed directly against the running project at http://127.0.0.1:5173/.

**Status update, 8 December 2026:** command execution recovered. Type checking, all 48 automated tests and the multi-page production build passed after the coordinated fixes and first visual-study integration. The browser review below passed on 7 December, with its garage camera regression fixed and retested. Earlier command-runner failures are historical. See `P5_STATUS.md` for the latest scope and verification.

## Observed battle checks

| Check | Observed result |
| --- | --- |
| Selection and objective reveal | Equipped player loadout and fixed rival loadout shown; builds locked; shared card revealed before countdown/combat. Both actual-match cards appeared during this review. |
| Break It AI trial | Completed by component failure at 16.5 seconds after 7 toy impacts. Player right shell reached zero health and the toy could no longer run. Rival retained a functional build. Trial result explicitly issued no rewards. A repeat completed for the garage regression retest. |
| Push Out AI trial | Completed at the 75-second limit after 27 toy impacts. Both toys stayed intact; the axle closest to the centre won under the documented timeout rule. No trial reward. |
| Actual ring-out | A player-controlled Push Out match ended at 21.8 seconds with the axle outside the ring for 0.45 seconds. Reverse input moved the player out; no invisible wall stopped the exit. |
| Reward and reload | The ring-out result saved 50 prototype coins, increasing the observed balance from 330 to 380. Garage showed 380 before and after a full reload. Equipped original two-wheel build and owned parts remained available. |
| Pause and resume | Timer remained at 1:06 across separate observations while paused. Cancelling the leave confirmation resumed the same battle. |
| Charge and guard | Space produced the CHARGING state and movement; holding Shift produced the GUARDING state. These are input/HUD checks, not a measured balance comparison of damage multipliers. |
| Restart and abandon | Restart returned both toys to their spawn points and started a fresh card/countdown. Leaving an unfinished match through confirmation did not change the 380-coin balance. |
| Cameras and layout | Runner and near-wheel views rendered in battle. Checked the normal 1280 × 720 browser area and a temporary 656 × 678 viewport. The viewport override was reset afterward. |
| Mode navigation | Battle results to garage, garage back to yard, yard to races, and races back to garage worked. Original and four-wheel previews remained selectable without equipping or charging coins. |

No humanoid collision damage was introduced. Character meshes, hand contact, materials, arena props and damage tint remain provisional. Upright compound-body toys and approximate detached-part colliders are hybrid prototype physics, not a finished articulated destruction system.

## Racing and practice regression checks

Both race AI trials completed two laps with all four racers after the battle integration. They awarded no coins or personal bests.

| Circuit | Player build | Malar | Arun | Kavin |
| --- | --- | --- | --- | --- |
| Village | 0:50.95 | 0:52.33 | 0:53.85 | 1:05.23 |
| Tarmac | 1:05.38 | 1:07.32 | 1:08.03 | 1:22.97 |

The village wet-ground warning triggered. After the garage fix, cancelling a four-wheel preview restored the equipped original build; practice input reached about 11 km/h and Escape paused it. The existing tarmac personal best remained visible. No browser errors or warnings were captured in the inspected console logs, including the final reload.

## Fix made during review

Opening the garage directly from a result could frame the actor's old race/battle location. The simulation had reset to the practice yard, but the visible actor transform was not updated until the next animation frame. The immediate inspection callback therefore placed its camera at the old location, leaving the toy off-screen.

`leaveRace()` now synchronises the actor position, heading and world matrix immediately after resetting the practice build. Battle exit uses this same yard-restoration path. A completed Break It trial was used to retest the direct result-to-garage callback: the original toy and subsequent four-wheel preview were visibly framed correctly. Both full race trials above completed before this small camera fix; they were not repeated after it.

The page title now describes the whole gameplay prototype, canvas/map accessibility labels match their role, and the reinforced-shell description reflects its existing battle durability benefit.

## Remaining verification

- TypeScript, all 48 tests and the production build subsequently passed on 8 December. Tests cover component cascades, simultaneous outcomes, ring grace/re-entry, timeouts, immutable builds, countdown safety, actual Rapier AI trials, charge/guard, migration, reward idempotency, stale garage snapshots, debris and proxy stopping.
- The user's brief report was followed by direct agent-run command checks when execution recovered; no inferred terminal result is used as evidence.
- Failed-storage retry behaviour and duplicate reward receipts passed automated tests. Browser storage-failure injection was not part of this review.
- Continue tuning battle balance, damage strength, AI tactics and camera/animation contact through playtesting. No frame-rate, performance-budget or broad compatibility claim is made.

## Next project stage

Continue with the final visual design and production-asset plan after the remaining mechanical checks are confirmed: the hero toy's shell/wood/fibre treatment, adult character proportions and rigging, village/arena art, interface typography and colour, audio, and the cinematic origin/landing presentation. Preserve the colloquial Tamil emotional direction in the master document. The present procedural assets do not lock the finished appearance.

The original browser review left battle selection open. Current work is recorded in `P5_STATUS.md`; the initial validation warnings and individual overlay links in `P4_WORK_IN_PROGRESS.md` are historical. A newer complete source package records the coordinated fixes and first visual study.
