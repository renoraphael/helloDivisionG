# Engine review (31 Dec 2026)

The owner asked for a review of the five known-good engines (`deployment/known-good/`), because some date from the ChatGPT era (before about v500) and need to be torn down and rebuilt. All 30 of their named script blocks are still loaded in the live v776 app. Measured on the v766 copies.

| Engine | Size | From before v500 | Script blocks | Deepest patch chain | Verdict |
|---|---|---|---|---|---|
| Club poster generator | 253 KB | 243 KB (96%) | 14 | `renderPosterGenerator` defined 8 times, each wrapping the last (v346 → v483); two blocks are named "runtime repair" and "lifecycle fix" | **Rebuild first** |
| WhatsApp roster parser | 85 KB | 56 KB (66%) | 0 (inside the agenda tools) | `agendaMeetingFromWhatsApp` wrapped 10 times (v356 → v593) | **Rebuild** third, after the agenda builder; 25 saved rosters prove the output stays the same |
| Agenda builder | 221 KB | 130 KB (59%) | 10 | `renderCommunityAgendaRecord` wrapped 4 times; club A4 designs redefined twice | **Rebuild** second, after the posters; it keeps taking the old parser's output unchanged |
| Meeting timer | 47 KB | 31 KB (66%) | 3 | `renderMeetingTimerLog` defined 3 times; one club-specific layer (v691) | **Rebuild with the ballot** (they share the v320 block) |
| Ballot | 39 KB | 18 KB (46%) | 3 | the public voting page defined 4 times (v333 → hosted ballot) | **Rebuild with the timer**; the database side (015, 016, 026) is already new and stays |

## What is wrong with them

- **Patch on patch.** Each fix was added as a new script block that saves the previous function and wraps it, instead of changing the function. Calling the poster preview today runs 8 layers. A change in an early layer can break a later one in ways nobody can see, which is the "lingering bugs" risk the rebuild is meant to remove.
- **Fixes for their own bugs.** Blocks named "runtime repair", "lifecycle fix" and "badge reset fix" repair state that the earlier layers got wrong.
- **They read the shared record directly** (meeting tool settings, agenda template choices, name aliases, education catalogue). After the stage 7 switch these come from the new tables, so each engine would need changing again.
- **Dead code.** Where a later layer replaces a function without calling the old one, the old one is still downloaded and never runs.

## Plan

1. Each engine becomes one module: one script block, one set of functions, no wrapping. Its screen calls it; it reads and saves data through the app's data layer (v774 `db.js`), so the stage 7 switch doesn't touch it again.
2. **Same output, proven.** Before a rebuild, record what the old engine produces for made-up inputs. Afterwards the new one must produce the same:
   - parser: the 25 saved rosters, field by field;
   - agenda: the agenda HTML for a set of made-up meetings, one per club design;
   - posters: the poster picture for each design and size;
   - timer: the time log of a scripted meeting;
   - ballot: the counts for a made-up set of votes.
3. The old blocks are deleted in the same release, and the new code replaces the file in `deployment/known-good/`.
4. One engine per release. Only that engine is tested (owner rule), but each test is thorough because it compares against the old output.

Owner chose posters first (31 Dec 2026); brief: `project/briefs/codex-v779-poster-engine.md`. Order (owner, 31 Dec 2026: posters first, then "swap the order of agenda builder and parser"): posters, then the agenda builder, then the parser, then the timer and ballot together (with the ballot screen and its database extras). Starting after v777 and v778 are released keeps the builds from overlapping. Engines that read settings are easiest after the stage 7 switch; the posters read the least and go first. The new agenda builder must accept the parser's output exactly as it is today, so the later parser rebuild only has to keep that output the same.

Briefs: posters `codex-v779-poster-engine.md` (Codex, live in v780); v780 small fixes by Opus (`make_v780.py`); agenda builder `v781-agenda-engine.md` (Sonnet); WhatsApp parser `codex-v782-whatsapp-parser.md` (Codex, live in v782); timer + ballot `v784-timer-ballot-engine.md` (Sonnet).
