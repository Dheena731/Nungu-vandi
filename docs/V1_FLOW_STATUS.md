# V1 navigation checkpoint

9 December 2026 - version 0.7.0

The approved material-study presentation now serves as the game home. Its original toy, material controls and reversible assembly remain shared with `/design/`. The playable game has a dedicated entry at `/play/`; the former standalone `landing/` experiment remains separate.

## Routes

| Route | Behaviour |
| --- | --- |
| `/` | Home, interactive handmade toy, mode cards and story links |
| `/play/` | Normal playground introduction |
| `/play/?mode=practice` | Loaded practice yard with keyboard focus; no automatic audio start |
| `/play/?mode=race` | Road selection before starting a race |
| `/play/?mode=battle` | Build and objective explanation before entering battle |
| `/play/?mode=garage` | Workshop with the first available choice focused |
| `/design/` | Separate material and atmosphere study |
| `/cinematic/` | Paused origin-story preview, captions and optional instrumental score |
| `/play/?review=1` | Local rendering report for integration review |

Only one exact supported `mode` value is accepted. Missing, unknown, case-changed or repeated mode values retain the ordinary introduction. Other query data is ignored. All four HTML entries are included in Vite's production build.

## Match and save behaviour

The gameplay brand returns home directly from free practice or a completed session. An unfinished race or battle opens a native confirmation dialog, pauses the simulation, clears held input and silences audio. Stay in the match restores the prior pause state. Return home is also available from the pause panel. Leaving an unfinished match earns no coins.

No progression schema, part price or reward rule changed. Moving gameplay from `/` to `/play/` retains existing localStorage because it stays on the same origin and uses the same storage keys. This does not transfer progress between different hosts, ports, browsers or profiles. The preview checks used port 5174, separate from the user's development origin at port 5173.

Direct practice entry deliberately avoids starting audio. A movement gesture or sound control can enable a saved unmuted preference. Story navigation points into `/play/`; leaving the story while an asynchronous score start is pending cancels that playback request.

## Verification

- TypeScript passes; all 126 automated tests pass with zero failures. New checks cover mode parsing and every unfinished/finished session phase used by home confirmation.
- Production build passes for home, playground, design and cinematic pages. The existing physics chunk advisory remains about 4.34 MB minified / 1.67 MB gzip.
- In the built preview, all four home mode cards opened the expected screen. Practice focused the game canvas; race and battle opened their selection screens; the workshop focused its first available choice.
- A village race was started, home was cancelled, and the countdown resumed. Pause-panel Return home then confirmed leaving and returned to the home page. A battle was started and its home confirmation also worked.
- A Bound shells purchase changed the fresh preview balance from 1,500 to 1,250. Returning home and reopening the workshop retained the 1,250 balance, ownership and equipped build. No match rewards were claimed during these route checks.
- The story's Skip to play link entered practice at `/play/?mode=practice`.
- The home was inspected at desktop size and a temporary 390 x 844 viewport. The narrow layout stacked the mode cards, kept their bounds within the page and had no horizontal overflow (375 px content width and scroll width). The viewport override was reset afterward.
- Inspected gameplay logs contained no warnings or errors. These checks concern navigation and persistence; prior complete AI race/battle and rendering measurements remain recorded in `AUTONOMOUS_PASS.md`.

## Remaining production work

This is a connected development preview. Final visual approval, finished human/environment art, wider hardware/browser review, recorded Tamil narration and recording-based subtitle timing remain open. The story contains the preserved Tamil/English cues and original instrumental score; no recorded Tamil performance or completed photorealistic trailer is included. Online multiplayer stays in V2.
