# Brief for Codex: v782 WhatsApp roster parser rebuild

Written by Opus, 31 Dec 2026. Owner: "Brief it now". Engine order (see `engine-review.md`):
1. posters (v779, Codex)
2. small fixes (v780, Opus)
3. agenda builder (v781, Sonnet)
4. **WhatsApp parser (v782)**
5. timer + ballot

Builder: not chosen yet. It is Codex once posters are done, or Sonnet once the agenda is done; the owner decides. Opus reviews and releases.

## What the parser is today (measured on v778; v779 and v780 did not change it)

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
  - `v582-education-tracking` (the parser part only; it also holds `agendaBtcEducationRows` and `agendaPresentationSlides`)
  - `v584-series-durations` (the parser part only; it also holds `educationSessionDefaultsV584`)
  - `v593-stc-parser-and-timing-autosave` (the parser part only)
  - `v634-elective-level-parse` (the parser part only; it also holds `standardizeAgendaProjectFields`)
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
  - the parser parts of the mixed blocks `v356`, `v500`, `v582`, `v584`, `v593` and `v634`;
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
| 4 | Old blocks gone | **0** of the pure parser blocks left (`v491`, `v531`, `v532`, `v578`, `v670`); in the six mixed blocks (`v356`, `v500`, `v582`, `v584`, `v593`, `v634`) only the parser portion removed, and every non-parser function in them kept byte-identical (lint compares their source with the base). A mixed block left with no code at all may be removed whole | `make_v782.py` asserts each removal; lint grep |
| 5 | No wrapping | parser functions defined **once**, never wrapped | `parser_engine_lint.py` |
| 6 | Smaller (soft goal) | parser code about 85 KB → about 35 KB. Owner: "i'm fine with slightly larger engine size" / "performance is what matters": report the real figure; never hold the build or risk identical results for bytes | lint |
| 7 | All callers work | paste a roster in the agenda; roster to poster; the example; the meeting tools roster input. Each fills the same fields as v781 | `parser_checks.js` |
| 8 | Nothing else changed | agenda, poster, slides, timer and ballot functions keep **identical source text** | source hash compare v781 vs v782 |
| 9 | Faster (hard) | parse time over all golden cases (20 runs): v782 median **no slower** than v781, faster where possible; also the redraw after pasting a roster into the agenda | `performance.now()`, reported per case group |
| 10 | No errors | **0** console errors in all checks | checks log |
| 11 | Privacy | made-up names only, in every case and variant; no real roster text in the repo; `__leak().visible` = 0 | as for every build |

## Boundaries (read before you start)

**When to start and on what**
- You may start now on the live v780 builds:
  - offline: `~/Downloads/HelloDivisionG_v780.html`, read only (it embeds real member records);
  - website input: ask Opus for the path.
- The v781 agenda rebuild keeps every parser function byte-identical. So your golden results recorded on v780 must equal v781's.
- Branch `codex/v782-whatsapp-parser` from `origin/main`.
- When Opus says v781 is live:
  - merge `origin/main`;
  - point `make_v782.py` at the v781 inputs;
  - run the golden cases on v781 (they must equal v780);
  - only then finish the removals in `v500`, `v582`, `v593` and `v634`, which v781 also edits. `v584` is not touched by v781, so you may finish it on v780.

**You may change**
- `deployment/app-patches/v782/` (new: `whatsapp-parser.js`)
- `deployment/app-patches/make_v782.py` (new)
- new test files in `deployment/tests/` (`parser_golden.js`, `parser_checks.js`, `parser_engine_lint.py`, `parser-golden-v780.json`, made-up roster variants)
- `deployment/tests/whatsapp/cases.json` and `rosters/`: add only. Never edit or delete an existing case or roster.
- `project/briefs/v782-report.md` (new)
- a short entry at the top of `project/HANDOFF.md`

**You must not change**
- Any other file in the repository: no `docs/`, no other `make_v*.py`, no `deployment/known-good/`, no SQL or migrations.
- Any function outside the parser. In particular:
  - the agenda engine (v781, Sonnet's `v781/agenda-engine.js`);
  - the poster engine (v779);
  - slides, timer and ballot;
  - the newer screens (`v690`, `v755`, `v765`, `v767`, `v773`).
- The shape of the parser's result. No new, renamed or removed fields, and no change to a value's type or format, even where it looks better. The agenda, posters and meeting tools read it.
- The roster screen's look and wording. This is an engine rebuild, not a UI change.

**You must not do**
- Release, upload, push to `main`, merge a PR, or touch Supabase (production or TEST). Opus does all of that, only after the owner's yes.
- Put real names, phone numbers, emails, meeting links, member records or real roster text in any committed file, test or commit message. Rosters and variants use made-up names only (project/DISTRICT_PLAN.md rule 8).
- Commit generated HTML or any file built from a release input.
- Add a wrapper, a compressed loader or a second parser beside the old one.
- Test or recheck other engines or screens. The owner's rule is to test only what is being rebuilt. Here that is the parser and its four callers.

**Stop and ask Opus (do not decide alone) when**
- A golden case can't stay identical. Never re-record a case to make it pass.
- You find an old fault. Write it down with a made-up roster that shows it, and fix it only after Opus says yes, in its own commit.
- Anything outside the "may change" list seems to need a change.
- You want to keep a block or a function that this brief says to remove (as with `v321` in v779). Ask first instead of reporting it afterwards.

## Rules for the builder

- Record the golden results on v780 **before** changing anything.
- Delete the old blocks in the same release.
- Use `swap()` / `remove()` in `make_v782.py`, each asserting exactly one match. Change the title to `v782`, and the release name to `v782-community` on the website input.
- Write the parser as clear steps:
  1. clean the text;
  2. find the club and date;
  3. read the role lines;
  4. read the speakers and projects;
  5. read the education session.

  Each format rule gets a short comment naming the roster file in `deployment/tests/whatsapp/rosters` that needs it.
- Speed comes first after identical results; size is a soft goal.
- Report in `project/briefs/v782-report.md`:
  - the KPI table with measured figures;
  - the removed and kept blocks;
  - the parse-time medians;
  - the faults found (not fixed unless Opus said yes);
  - what was not tested;
  - how to re-run.
