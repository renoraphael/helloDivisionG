# Brief: v781 agenda builder engine rebuild

Written by Opus, 31 Dec 2026. Owner: "And also agenda builder engine revamp". Engine order (see `engine-review.md`): posters (v779, Codex) → small fixes (v780, Opus) → **agenda builder (v781)** → WhatsApp parser → timer + ballot.

Builder: the Sonnet coder session (owner, 31 Dec 2026: "Sonnet builds it"). Opus reviews and releases.

## What the agenda builder is today (measured on v778)

- **One big piece in the main script block:** 176 agenda functions, about 358 KB. Some were written during the ChatGPT era and have been patched again and again since.
- **34 more script blocks** define or wrap agenda functions. The biggest are:
  - `v524-stc-agenda` (23 KB)
  - `v500-meeting-series-js` (16 KB)
  - `v415-offline-a4-pdf-export-montserrat-logo` (15 KB)
  - the pathway picture block (14 KB)
  - `v371-agenda-template-library` (13 KB)
  - `v725-meeting-workspace` (11 KB)
  - `v344-agenda-slides-topics-script` (9 KB)
  - `v536-project-parts-js` (7 KB)
  - `v360-shared-agenda-poster-context-script` (6 KB)
- **Patch chains (one function defined and wrapped again in several blocks):**
  - `renderCommunityAgendaRecord`: 9 blocks
  - `renderAgendaRecordEditor`: 8
  - `agendaSpeakerEditorHTML`: 3
  - `generateCommunityAgenda`: 3
  - `standardizeAgendaProjectFields`: 2
  - `agendaStcA4HTML` and `agendaStcFlippedA4HTML`: 2 each
  - `setAgendaVisualStyle`: 2
- **33 agenda style blocks:** 141 KB of CSS (pictures left out), with 1158 `!important`.
- **10 agenda designs:** `stc`, `stcFlipped`, `bsc`, `btc`, `baliTnc`, `bintulu`, `btcClassic`, `mbtc2026`, `mbtc2025`, `makassarGrid`. There is also `auto`, which picks a design by club. `ubudClassic` is an old name that opens as `stcFlipped`.
- **Saved data:**
  - `db.database.meetingAgendaRecords`
  - `db.database.agendaTemplateLibrary`
  - `db.database.agendaTemplatePrefs`
  - `db.ui.agendaClubFlowV490`
  - the design choice
- **Outputs:**
  - the A4 agenda on screen
  - print / PDF (`printCommunityAgendaA4`, `agendaStandalonePrintHtmlV375`, `agendaA4ExportStageV453`)
  - Word (`agendaV370Word`)
  - the meeting-tools and poster hand-offs

## Scope

**In scope (rebuild as one module):**
- the agenda record editor: roles, speakers, pathways and projects, evaluators, education rows, acting roles, word of the day and its lookup, table topics pictures, meeting flow and order
- the A4 render for all 10 designs
- the template library and the per-club design choice
- print and PDF export (the app has no Word export)

**Out of scope (keep exactly as they are; they are rebuilt later as their own engines):**
- `agendaMeetingFromWhatsApp` and the other WhatsApp parser functions, including the parser wraps in `v356` and `v500`
- `agendaPresentationSlides`: 22 blocks wrap it (slides, timer)
- `agendaMeetingToolData`: 9 blocks (timer, ballot)
- the poster engine from v779

The new agenda module must still call these and accept what they give back, unchanged.

## Measured KPIs (all must pass before Opus reviews)

| # | KPI | Target | How it is measured |
|---|---|---|---|
| 1 | Same agendas | **100%** of at least **200 recorded cases** match: 10 designs × at least 20 made-up meetings (full, empty, long names, many speakers, online club, acting roles, missing evaluator, Word of the Day missing) | `agenda_golden.js` records v778 first: A4 markup, screen HTML, computed layout, print page and PDF bytes (timestamps and ids inside the PDF normalised). Then the same on v781. The app has no Word export. |
| 2 | Old blocks gone | **0** agenda blocks left from the removal list (made on v780 by the builder, approved by Opus before coding) | `make_v781.py` asserts each removal; a grep in `agenda_engine_lint.py` |
| 3 | No wrapping | **0** agenda functions defined or wrapped more than once | `agenda_engine_lint.py` |
| 4 | Smaller | builder code **320 KB → ≤ 160 KB**; the 84 builder-only style blocks → **1** `agenda-engine.css` (2 at most); `!important` in it **≤ 300**, none added to mixed blocks. Looks come first: a number that needs a pixel change is not forced, the best figure is reported | lint |
| 5 | All entry points work | every agenda button and route works: new / open / save an agenda, design choice, Word of the Day lookup, table topics pictures, meeting flow, print, PDF, open in meeting tools, open in posters | `agenda_checks.js` |
| 6 | Saved data unchanged | **0** saved field names or shapes changed; agendas saved by v780 open in v781 the same, and save back the same | round trip in `agenda_checks.js` |
| 7 | Parser, slides, timer, ballot, posters untouched | the out-of-scope functions keep **identical source text** | source hash compare v780 vs v781 |
| 8 | Not slower | redraw after a field change: v781 median **no slower** than v780 (20 changes each) | `performance.now()` |
| 9 | No errors | **0** console errors across all checks | checks log |
| 10 | Phone | editor and preview usable at 375 px, no sideways scroll | check at 375 × 812 |
| 11 | Privacy | made-up data only in tests, golden files and screenshots; `__leak().visible` = 0; no real names in commits | as for every build |

Targets in rows 1, 4 and 5 were set by the Opus session on 31 Dec 2026 after the removal list was measured
([removal list](v781-removal-list.md)).

## Rules for the builder

- You can start now, on the v778 builds (`~/Downloads/HelloDivisionG_v778.html`, website input from Opus). Neither v779 (posters) nor v780 (small fixes) may change any agenda function, so the golden cases recorded on v778 must match v780 too.
- Branch `claude/v781-agenda-engine` from `origin/main`. Order of work:
  1. golden recorder and checks;
  2. the removal list (send it to Opus for approval before coding);
  3. the new module.
- Leave `v360-shared-agenda-poster-context-script` and `v500-meeting-series-js` until last. Codex's v779 changes both.
- Once Opus says v779 and v780 are live:
  - point `make_v781.py` at the v780 builds;
  - re-measure the numbers above;
  - run the golden cases on v780 (they must equal v778);
  - then finish those two blocks.
- Files:
  - `deployment/app-patches/v781/agenda-engine.js` and `agenda-engine.css`
  - `deployment/app-patches/make_v781.py`, with `swap()` / `remove()` that assert exactly one match
  - tests in `deployment/tests/`
  - report in `project/briefs/v781-report.md`
- Record the golden output on v780 **before** changing anything. Delete the old blocks in the same release. No wrapper on top of old code.
- Keep each design's look exactly: same colours, fonts, logos and layout (the owner's rule: rebuilds keep the colourful look). Fixing an old fault, if one is found, goes in its own commit with before/after pictures. It is never mixed into the rebuild.
- Test only the agenda builder. No WhatsApp parser test, and no rechecking the known-good engines (owner rule).
- Release HTML files embed real member records: read them only, and never commit generated HTML.
