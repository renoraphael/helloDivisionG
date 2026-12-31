# v777 Presentations review

Branch `codex/v777-presentations` from main at `33c4096`. All three proposals from PR #151 are included. Ready for Claude review. No deployment.

## Changes

- `deployment/app-patches/make_v777.py` replaces the old launcher and player, reuses the original slide wrapper and adds a lossless fallback for empty canvas PNG output in WebKit.
- `deployment/app-patches/v777/engine.js` handles deck selection, previews, temporary skips, membership age, navigation, presenter windows and editable PowerPoint exports. Canva uses a PPTX for manual import.
- `deployment/app-patches/v777/player.html` and `deployment/app-patches/v777/workspace.css` provide the player and responsive workspace.
- `project/DESIGN_LANGUAGE.md`, `project/HANDOFF.md` and this report record the design and review status.

## Checks

Built offline and community variants from v776. Used synthetic data in WebKit after `__prep()` with zero visible leaks before screenshots. Compared ordered per-slide text hashes and PowerPoint slide XML text hashes in memory against v776 on both builds. Zero differences across the existing paths. The original slide builders remain in place.

| Path | v776 slides | v777 slides | v776 PPTX | v777 PPTX |
| --- | ---: | ---: | ---: | ---: |
| Situation report | 12 | 12 | 12 | 12 |
| District Officer Training | 13 | 13 | 13 | 13 |
| Area G3 update | 9 | 9 | 9 | 9 |
| Direct Area export | — | — | 6 | 6 |
| App promo | 12 of 13 | 12 of 13 | — | 1 |

Promo still opens at slide 12 in Training with the original navigation. Its new standalone download was checked offline. The separate six-slide Area download remains available.

- Checked Division access and Area-only access, buttons, arrows, thumbnail jumps, Escape, synthetic swipe, and no horizontal page overflow at 375 and 1280 px.
- Checked that skipping slide 2 advances to 3 and resets after closing or leaving. Exports use the complete source deck.
- Checked the newest membership list at 3 and 4 days. The link goes to Data for authorized users. Area Directors see guidance to contact the Division Director.
- Checked a second WebKit window with one current slide and zero controls. The laptop showed the next slide and clock. Simulated popup blocking kept the normal player active with a warning.

## Local screenshots

Paths relative to the Codex task workspace, outside the repository. These are development captures from the UI checks.

- `work/desk.777.png` and `work/mobile.777.png`
- `work/area777.png`
- `work/show7.png` and `work/phoneplayer777.png`
- `work/presenter777.png`

## Remaining checks

Verify stacking with the actual v778 build, native fullscreen, physical iPhone gestures and a second display. Fullscreen button and F dispatch were tested with a stub. Open the exports in PowerPoint and import into Canva to check visual fidelity. Automated comparisons cover text and counts, not pixel equality. No live accounts, production sync or unrelated screens were tested.
