# Autonomous presentation pass

9 December 2026 · version 0.6.0

The user's instruction to handle implementation and design decisions autonomously is applied to this pass. Original project source supplies the artwork, rigs, effects and instrumental score. No paid asset, new account, external model or sampled song was required.

## Changes

- Static scene batching combines compatible owned geometry while preserving root-local placement, normals, materials, render/shadow flags and collider independence. Dynamic actors, vehicle parts, markers, transparent water and instanced roof tiles stay separate. A palm's 140 original meshes become three drawables. Hidden yard animation work stops while a race or battle owns the visible actors.
- Graphics controls offer Low, Balanced and High. Low reduces resolution and disables shadows. Existing preferences remain compatible without being rewritten on load; progression is untouched. The study and story use the same saved presentation preferences.
- The original adult gains rounded footwear, garment hems/pocket, curved palms and simple fingers. Bone lengths, semantic rig names and gameplay contact assumptions stay stable. The story gains original worker and child variants; the child's proportions are authored separately rather than uniformly shrinking an adult.
- Shell fractures and restrained surface wear follow actual component health. Their render children rotate with the wheels and remain attached to detached shell debris. They do not create collision bodies or decide damage.
- The 72-second instrumental score is an original 96-note composition with plucked, airy, low and restrained percussion timbres. Its editable synthesis source and deterministic mono WAV are included. Playback is opt-in, pause/seek safe and bounded to two transient sources. It contains no voice, imported recording or traditional tune.
- Story staging, character poses, camera framing and review controls are refined. Tamil dialogue and English translations retain their exact master-document text. Normal playback remains separate from optional production notes.

## Measured rendering comparison

| Local yard observation | Previous pass | Optimized pass |
| --- | ---: | ---: |
| Viewport | 1195 × 678 | 1195 × 678 |
| Reported pixel ratio | 1.25 | 1.25 |
| Draw calls | 2,125 | 148 |
| Renderer geometries | 1,534 | 84 |
| Renderer textures | 8 | 8 |
| Rendered triangles | 53,376 | 59,768 |
| Mean JavaScript frame work | 13.79 ms | 2.15 ms |
| Reported frame rate | 59.7 FPS | 60.0 FPS |
| p95 frame interval | 16.8 ms | 16.8 ms |

These are short 180-frame observations in the current browser, with different character detail after polish. They demonstrate the draw-call reduction and preserve a local comparison; they do not establish a universal frame-rate or GPU budget. JavaScript frame work excludes GPU time.

## Verification and limits

TypeScript, all **120 automated tests** and the three-entry production build passed on the combined source. Nineteen targeted tests, TypeScript and another build passed after the final menu/framing adjustments.

Both full production-preview AI trials finished all four runners without coins or best-time writes:

| Track | You | Malar | Arun | Kavin |
| --- | ---: | ---: | ---: | ---: |
| Village | 50.95 s | 52.33 s | 53.85 s | 65.23 s |
| Tarmac | 65.38 s | 67.32 s | 68.03 s | 82.97 s |

During the four-runner village trial, a sample reported 60 FPS and 3.22 ms JavaScript work. Tarmac reported 60 FPS and 3.12 ms while waiting for its last runner. The Break It trial then resolved after 16.5 seconds and seven impacts. Returning through race menus and the garage restored the narrow-view yard baseline of 79 geometries and 8 textures; the fresh preview allowance remained 1,500 coins. The production preview used port 5174, keeping the user's port-5173 progress separate.

Browser review also verified Graphics Low/High switching, pause return, authored worker/child scenes, score opt-in/play/pause/off, seeking, Tamil/English cues and optional production-note controls. Logs inspected on game and story pages contained no errors or warnings. Listening quality was not assessed by the visual tools. The story was left paused with score off.

The narrow intro card originally overlapped the toolbar. It now has a bounded scroll area; the observed card top was 148 px and toolbar bottom 126.6 px at width 651, with no horizontal overflow. The actual toolbar Battle action was retested successfully. Assembly hands now work near the axle rather than following the guide's intentionally exploded overhead socket. Both narrow and desktop story compositions were visually reviewed. The temporary viewport override was cleared, the extra production-preview server stopped, and the working development server remains at port 5173.

The master design DOCX remains unchanged. Human Tamil narration is not included: available local speech voices are English only, and no external speech service is connected. The story presents Tamil captions and the original instrumental score without claiming a recorded performance or finished photorealistic animation.
