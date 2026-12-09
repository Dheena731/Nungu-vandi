# Nungu Vandi — production asset and animation contract

Prepared 8 December 2026. This is an implementation and handoff plan, not a claim that production art or rigging is complete. Existing procedural toys, adults, village props and motions remain prototype assets.

## First production slice

Finish one original two-wheel toy and one adult runner in one short village practice stretch before replacing every track or battle arena. The slice must work in the garage, runner camera and wheel camera, then survive one battle detachment. Keep the existing simulation, part IDs, input boundary and saves. Add four-wheel variants only after the original assembly and hand contact are sound.

The slice includes a detailed shell/wood/fibre toy, one rigged adult, idle/walk/run/brake/reverse motions, one reusable village ground-and-prop kit, restrained surface/contact effects and a small set of original or licensed footsteps/rolling/contact sounds. Full cinematic characters, the harvest story, music and the landing-page sequence follow after the same assets work in play.

## Shared coordinates and authority

| Property | Contract |
| --- | --- |
| Units | Metres; export scale applied; loaded root scale remains 1. |
| Axes | Y up; toy forward is local -Z; the runner stands behind it on local +Z. |
| Toy origin | Front axle centre projected onto the ground; current wheel pivots sit at Y = 0.155 m. |
| Wheel rotation | Each shell has a separate pivot, local X rotation. Bake mesh orientation below that pivot, not into an animated parent scale. |
| Original axle | Shell centres X = -0.255 and +0.255 m. Wide build uses the equipped half-track value from the catalogue. |
| Rear axle | Optional four-wheel pair sits 0.48 m behind the front axle on local +Z. |
| Rod connection | `joint` mount at [0, 0.155, 0]. |
| Pushing hand target | Current `GRIP` point is [0, 0.98, 1.24] in toy-local space. Final hand reach must be verified against the authored adult. |
| Placement authority | Physics owns world movement. Production locomotion clips are in-place; animation must not also advance the physics actor. |
| Collider authority | Keep intentionally authored hybrid colliders separate from render detail. Importing a new mesh must not silently change collision shape or balance. |

The numbers above are current integration dimensions, not verified measurements of a single traditional construction. Any approved silhouette or scale change must update mounts, colliders, grip reach, garage framing and camera clearances together.

## Toy deliverables

Deliver editable source plus a runtime glTF/GLB. Preserve separate rigid nodes for every applicable `PartId`: `left-shell`, `right-shell`, `axle`, `joint`, `guide-rod`, optional `grip`, and optional `left-rear-shell`, `right-rear-shell`, `secondary-axle`, `frame`. An adapter may map authored node names to these IDs, but validates uniqueness and required nodes at load time.

- Model cut shells with a readable hollow opening, cut rim, fibrous outer surface and a stable rounded rolling silhouette. The cut rim must remain readable in the wheel camera.
- Keep shell pivot centres consistent with the wheel radius in `buildStats`. Avoid baking an off-centre shell mesh that visibly hops while the collision wheel remains round.
- Author wood grain, cut ends and fibre wraps with distinct material slots. Natural and reinforced shells must remain recognisably related parts; reinforcement changes the existing component's appearance and stats.
- The guide has a non-rendered `GripSocket` at its usable hand point. Parent that socket under the guide, independent of the optional cosmetic shell grip. Hiding a mesh for the wheel camera must not disable its socket.
- Supply intact and damaged material states or masks, plus approved separation boundaries. Health and detachment remain simulation events; a texture or animation never decides whether a component has failed.
- Exploded inspection uses the existing mount/explode definitions. Detached parts must stop receiving assembly transforms, retain world position/rotation when reparented, and use their own debris body.

Initial materials should be delivered with albedo, normal and roughness/occlusion data where useful. Keep source texture resolution separate from runtime export resolution. Start with one modest texture set per asset category, then measure loading and GPU cost on agreed reference hardware before committing final resolution or polygon budgets.

## Adult rig and animation deliverables

Author an adult with believable proportions, practical clothing and readable hands, feet and elbows. The current proxy is roughly adult height; establish the final figure against the toy in metres before detailing the face or clothes. The visual-design review should approve clothing, footwear, age and appearance; this document does not invent culturally specific costume details.

The runtime manifest maps semantic joints to actual skeleton names: pelvis, spine/chest, neck/head, left/right upper arm, forearm, hand, thigh, shin, ankle and foot/toe. Do not couple the renderer to one vendor's bone-name convention. Provide a bind pose, applied export transforms, predictable skinning and a documented handedness/bone-axis conversion.

| Clip or layer | Purpose and required metadata |
| --- | --- |
| Idle with guide | Relaxed feet, natural breathing, reachable pushing hand; no perpetual running pose when stopped. |
| Walk and run | In-place cycles with authored cycle distance and left/right foot-contact intervals. Blend by actual forward speed. |
| Start and brake | Weight transfer for acceleration/deceleration; do not move the simulation root. |
| Reverse steps | Backward foot placement and body balance. A forward clip played with the same unsigned distance is insufficient for the finished motion. |
| Turn left/right | Step and torso response to measured yaw rate; include turning in place for battle. |
| Push hand layer | Dominant hand orientation around the guide; free arm can swing independently. |
| Charge and guard | Distinct readable upper-body/stance poses driven by the session's real action state and cooldown. |
| Release/broken guide | Release hand when the attached guide is gone; settle or recover without holding an invisible grip. No injury or human-health animation is implied. |

Do not use a theatrical collision reaction that moves the toy independently of its actual collision result. Match starts, victories and cinematics may use separate presentation clips only after gameplay locomotion is stable.

## Runtime pose input

Keep the existing `runner.update(distance, speed, time)` API working while adding optional motion context. The procedural proxy now accepts `{ signedSpeed?, guideAttached? }` as a fourth argument. Speed zero immediately samples neutral feet, torso bob and free arm even if elapsed time and travelled distance are frozen at a battle result.

Recommended caller integration:

1. Pass forward speed from the velocity projected onto [-sin(heading), -cos(heading)]. Total speed alone mistakes lateral slipping for forward running. A signed wheel-travel delta is also available, but do not derive gait from an input button when collisions can stop the toy.
2. In battle, mark the guide attached only while the load-bearing joint and guide are intact. Do not use render visibility: POV deliberately hides the guide mesh. The optional cosmetic grip is not a necessary structural attachment.
3. Feed grounded state, actual yaw rate, acceleration, action state and grip world transform to the eventual rig adapter. Distinguish moving, turning, braking, reverse, charge, guard and broken/released states explicitly.
4. Maintain one world-space hand target from the attached guide socket. Convert to character rig space after animation and character placement. Apply two-bone arm IK with an elbow pole and wrist orientation; clamp impossible reach rather than stretching the whole arm.
5. Use authored foot-contact intervals to keep a stance foot planted in world space, then lift/swing it. Query ground height/normals through a designated ground query; do not raycast onto the toy or loose debris. Limit pelvis correction and solve hand IK after pelvis/leg adjustment.

The proxy's optional reverse context only reverses procedural step travel; it is not the production reverse clip or a foot-lock solver. Its default three-argument callers continue to behave as before except that stopping now restores idle. Caller integration and the authored rig remain separate work.

## Camera and presentation contract

The chase camera currently follows a toy-space offset, and the near-wheel camera hides the player's guide, grip and runner to avoid intersections. Preserve both gameplay viewpoints while replacing these workarounds with authored first-person/near-camera presentation and appropriate clipping layers. A hidden mesh is a presentation choice, not a detached component.

- Review the adult/toy silhouette together at full speed and while turning; avoid sudden head or body intersections from rivals on the grid.
- If the adult gains a separate follow transform, keep its maximum distance/reach bounded and include it in framing. Do not let a lagging runner force an unreachable hand target.
- Retain immediate actor-transform synchronisation before opening the garage from a result. The camera must frame the reset toy before the next render tick.
- Use a shared lighting/material setup for the hero toy's garage and landing-page assembly. Gameplay readability takes priority over cinematic depth-of-field or motion blur.

## Audio and asset provenance

Maintain a manifest for each model, rig, texture, animation, font and sound: source/author, license, permitted modifications/distribution, editable source location, runtime file, scale/orientation notes and export version. Reference photographs are visual evidence; they are not automatically licensed runtime textures. Keep music and Tamil voice performance sourcing explicit. Preserve the approved colloquial Tamil tone and timed English subtitles in later cinematic work.

Use distance/contact events for footsteps and rolling audio, not a fresh sound each render frame. Wet-ground cues, charging and component impacts must derive from real simulation state, respect pause/mute settings and avoid stacking duplicate sounds for a single compound-body hit.

## Staged acceptance

1. **Static assembly:** original two-wheel GLB validates required nodes, units, pivots, radius and sockets. Garage orbit/explode, both cameras and materials work without clipping or missing parts.
2. **Locomotion:** adult starts, accelerates, stops, turns, brakes and reverses. At an unchanged travel distance, speed zero returns to neutral feet instead of preserving a running pose. Cycle playback follows actual movement; root motion does not double movement.
3. **Contact:** pushing hand stays on the attached guide through torso motion and turns. Stance feet remain stable on dry/wet ground; IK stays within joint limits. Pause and focus loss do not advance gameplay or footstep sounds.
4. **Battle:** charge/guard are readable, structural failure releases the hand, and detached visual parts follow debris while remaining clear of humans. Match finish has a deliberate stationary pose.
5. **Variants and performance:** integrate reinforced shells, bamboo/wide/four-wheel builds; review a four-racer grid, both full tracks, ring-outs, narrow/desktop layouts and disposal across repeated mode changes. Measure on agreed reference hardware before setting final budgets.
6. **Cinematic reuse:** only after those checks, use the same approved components for reversible landing-page assembly and the origin trailer, with separate authored narrative animation and audio timing.

Do not call the asset pass complete until authored assets, integration, source/license records and in-browser evidence exist. The procedural stop-pose regression tests establish a behaviour contract, not realistic animation quality.
