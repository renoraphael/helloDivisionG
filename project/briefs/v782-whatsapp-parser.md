# Brief: v782 WhatsApp roster parser rebuild

Written by Opus, 31 Dec 2026. Owner: "Brief it now". Engine order (see `engine-review.md`):
1. posters (v779, Codex)
2. small fixes (v780, Opus)
3. agenda builder (v781, Sonnet)
4. **WhatsApp parser (v782)**
5. timer + ballot

Builder: not chosen yet. It is Codex once posters are done, or Sonnet once the agenda is done; the owner decides. Opus reviews and releases.

## What the parser is today (measured on v778)

- **Size:** about 85 KB in all. Two thirds of it is from before v500.
- **Main block:** 12 functions, about 28 KB:
  - `agendaMeetingFromWhatsApp`
  - `agendaLooksLikeWhatsApp`
  - `agendaDetectWhatsAppClubName`
  - `agendaParseWhatsAppProject`, `agendaParseWhatsAppLevelProject`, `agendaParseWhatsAppMeetingStart`
  - `agendaStripWhatsAppFormatting`
  - and others
- **12 later blocks wrap `agendaMeetingFromWhatsApp`, each adding one format:**
  - `v356-partial-whatsapp-poster-link-script` (also wraps `agendaLooksLikeWhatsApp`)
  - `v491-education-parser`
  - `v500-meeting-series-js` (the parser part only)
  - `v531-pathway-from-project`
  - `v532-project-from-code`
  - `v578-roster-theme-description`
  - `v582-education-tracking`
  - `v584-series-durations`
  - `v593-stc-parser-and-timing-autosave` (the parser part only)
  - `v634-elective-level-parse`
  - `v670-whatsapp-parser-fixes` (also wraps `agendaLooksLikeWhatsApp`)

  A change for one format can break another. That is why it is being rebuilt.
- **Callers:**
  - `parseAndSaveAgendaRoster` (`v594-separate-speaker-details`): paste a roster in the agenda
  - the poster link from a roster (`v356`)
  - `loadAgendaWhatsAppExample`
  - the meeting tools roster input (`rosterText` in `v767-js`)

  Check this list again on v781.
- **Saved tests:**
  - 25 rosters of the owner's real formats, with names replaced, in `deployment/tests/whatsapp/rosters`.
  - The expected fields are in `cases.json`.
  - The test runner is `deployment/tests/whatsapp_parser.py`.
  - The known-good copy is `deployment/known-good/whatsapp-parser-v766.js`.

## Scope

- **In scope:**
  - the parser (`agendaMeetingFromWhatsApp`, `agendaLooksLikeWhatsApp` and their helpers), rebuilt as one module;
  - the parser parts of `v500`, `v593` and `v356`;
  - the other blocks listed above, removed.
- **Out of scope:**
  - the agenda builder (v781), the posters (v779), the slides, timer and ballot;
  - what the agenda does with the parser's result.

  The parser's result must be exactly what the old parser gave, so the agenda needs no change.

## Measured KPIs (all must pass before Opus reviews)

| # | KPI | Target | How it is measured |
|---|---|---|---|
| 1 | The 25 saved rosters | **25 / 25** pass `cases.json` | `whatsapp_parser.py` on v782 |
| 2 | Same full result | **100%** of at least **150 cases** give a byte-identical result object (JSON, keys sorted) on v781 and v782. The cases are the 25 rosters plus made-up variants of each: Windows line endings, Android and iPhone copy formats with time-stamp prefixes, bold/italic marks, emoji, extra blank lines, a missing role, and a missing date | `parser_golden.js`: record on v781 before any change, compare after |
| 3 | Not a roster | `agendaLooksLikeWhatsApp` gives the **same yes/no** as v781 on all cases, plus at least 30 non-roster texts (a chat, an email, a poster caption, empty) | `parser_golden.js` |
| 4 | Old blocks gone | **0** of the listed wrapper blocks left; the parser parts of `v356`, `v500` and `v593` removed, and the rest of those blocks unchanged | `make_v782.py` asserts each removal; lint grep |
| 5 | No wrapping | parser functions defined **once**, never wrapped | `parser_engine_lint.py` |
| 6 | Smaller | parser code about 85 KB → **≤ 35 KB** | lint |
| 7 | All callers work | paste a roster in the agenda; roster to poster; the example; the meeting tools roster input. Each fills the same fields as v781 | `parser_checks.js` |
| 8 | Nothing else changed | agenda, poster, slides, timer and ballot functions keep **identical source text** | source hash compare v781 vs v782 |
| 9 | Not slower | parse time for the 25 rosters: v782 median **no slower** than v781 | `performance.now()` |
| 10 | No errors | **0** console errors in all checks | checks log |
| 11 | Privacy | made-up names only, in every case and variant; no real roster text in the repo; `__leak().visible` = 0 | as for every build |

## Rules for the builder

- Start only after v781 (agenda) is live. Base: the v781 builds.
- Branch: `<builder>/v782-whatsapp-parser` from `origin/main`.
- Files:
  - `deployment/app-patches/v782/whatsapp-parser.js`
  - `deployment/app-patches/make_v782.py`, with `swap()` / `remove()` that assert exactly one match
  - tests in `deployment/tests/`
  - report in `project/briefs/v782-report.md`
- Record the golden results on v781 **before** changing anything. Delete the old blocks in the same release. No wrapper on top of old code.
- Write the parser as clear steps:
  1. clean the text;
  2. find the club and date;
  3. read the role lines;
  4. read the speakers and projects;
  5. read the education session.

  Each format rule gets a short comment naming the roster file in `deployment/tests/whatsapp/rosters` that needs it.
- An old fault found on the way goes in its own commit, with a new made-up roster and the expected result added to `cases.json`. It is never mixed into the rebuild.
- This rebuild is the parser, so testing the parser is allowed and expected (the owner's rule: test only what is being rebuilt). Do not recheck the other known-good engines.
- Release HTML files embed real member records: read them only, and never commit generated HTML.
