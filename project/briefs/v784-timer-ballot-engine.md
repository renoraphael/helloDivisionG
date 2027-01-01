# Brief: v784 meeting timer and ballot engine rebuild

Written by Opus, 2 Jan 2027. Owner: "ask sonnet build v784 timer and ballot rebuild". This is the last engine in the engine order (see `engine-review.md`):
- posters (v779, live in v780)
- agenda builder (v781, live)
- WhatsApp parser (v782, live)
- **timer + ballot (v784)**

Codex is building v783 (the Club posters input panel) at the same time. It touches only the poster panel, so there is no overlap.

Builder: the Sonnet coder session. Opus reviews and releases; each release needs the owner's yes.

## What the timer and ballot are today (measured on v782)

- **44 named timer and ballot functions.** **17 of them are defined more than once**, each later copy replacing or wrapping the earlier one. Examples:
  - `renderMeetingTimerLog`: main script, `v320`, `v544`
  - `updateMeetingTimerDisplay`: main script, `v320`, `v725-meeting-workspace`
  - `meetingBallotChoiceHTML`: main script, `v320`, `v334`
  - `meetingBallotOpenPublicPreview`: main script, `v320`, `v333`
- **Where the code is:**
  - the main script (38 of the functions)
  - `v320-smart-timer-ballot-script` (31 KB, 13 functions)
  - `v333-live-ballot-publishing-script` (10 KB)
  - `v334-web-ballot-share-script` (8 KB)
  - `v544-timer-clear-slide-jump` (3 KB)
  - parts of `v725-meeting-workspace` and `v681-iphone-upgrades`
  - `hdg-hosted-ballot` (website build only: the online ballot link)
  - the v766 known-good copies list `v691-bsc-ge-timer` too; check whether any of it is still loaded
- **Much of it is older than the 11 Nov 2026 repository start (ChatGPT era):**
  - the in-app ballot screens: setup, paper-vote entry, results and the demo preview
  - the yellow ballot button
  - a few browser pop-ups (`alert` / `confirm` / `prompt`) that v778 left for this rebuild
- **Saved data:** the meeting's tool data (`agendaMeetingToolData(record)`), which holds the timer log, ballot candidates, ballots, published flags and counts. It lives in the meeting record, and the website saves it online. The online save gives the Timer role only the times and the Ballot Counter role only the ballots.

## Scope

**In scope (rebuild as one module, `v784/timer-ballot.js` and `.css`):**
- **Meeting timer:**
  - presets per role, and custom ranges
  - start / pause / reset
  - green / yellow / red display and bar
  - the time log, with its entries and clear
  - the "Spoken so far" feed
  - the slide jump
  - any BSC General Evaluator timer piece still loaded
- **In-app ballot:**
  - the builder and candidate lists
  - over-time not eligible
  - paper-vote entry and the − / + counts
  - the tally and the results, behind the privacy lock
  - publish to web, the share link, QR code and short code
  - the demo (public) preview
  - the website's `hdg-hosted-ballot` wrapper, as one part of the module, in the website build only
- **Browser pop-ups:** the remaining `alert` / `confirm` / `prompt` calls in timer and ballot code become the app's own dialogs and notices (the helper v778 uses).

**Out of scope (keep exactly as they are):**
- the public voting page and its server side: `docs/ballot.html`, `docs/ballot.js`, `docs/ballot-sw.js`, and the database functions from migrations 015, 016 and 026
- the agenda engine (v781), including the timer rows it prints (`agendaTimerReportMinutes`, `agendaBtcTimer`)
- the WhatsApp parser (v782), the slides (`agendaPresentationSlides`), the posters, and the v783 poster panel
- the shape of `agendaMeetingToolData(record)`: the module reads and writes the same fields as today
- the website's meeting online-save script (`hdg-hosted-meetings`)

## Look

- The Timer & Ballot tab keeps the layout built in v773 from the approved Meetings mockup (`meetings-mockup.html`, `#timer`):
  - the timer with its green / yellow / red bar and "Recorded tonight"
  - the ballot's Build / Enter votes / Results
  - over-time not eligible
  - the privacy note
- **Old ballot screens:** where an old ChatGPT-era screen sits inside this tab (ballot setup, entry, results, the yellow button), bring it into line with that mockup and the v769 sheet style, using the same fields and no new ones.
- **Keep the colourful look:** the G/Y/R colours and the ballot's category colours stay.
- **Stop and ask:** if a screen needs a look the approved mockup doesn't show, ask Opus before building it. A mockup may be needed first.

## Measured KPIs (all must pass before Opus reviews)

| # | KPI | Target | How it is measured |
|---|---|---|---|
| 1 | Same timer | **100%** of at least **30 scripted timer runs** match v782: each role preset, custom ranges, over time, pause and resume, reset, clear, deleted entries, long names | `timer_ballot_golden.js` with a fixed test clock. Records the log data, the log HTML and the display state (time, colour, bar) at set seconds, on v782 first |
| 2 | Same ballot | **100%** of at least **30 made-up vote sets** match v782: ties, empty categories, over-time not eligible, paper + web votes together, − / + corrections, published and not published | same file. Records candidates, tally data, results HTML and the publish / share payload |
| 3 | Old code gone | **0** blocks left from the removal list. Before coding, send the list to Opus for approval | `make_v784.py` asserts each removal; lint |
| 4 | No wrapping | **0** timer or ballot functions defined more than once (today 17 of 44) | `timer_ballot_lint.py` |
| 5 | Everything else unchanged | all source outside the removal list is **byte-identical** to v782, in both builds | lint (as in Codex's `parser_engine_lint.py`) |
| 6 | Saved data unchanged | **0** field names or shapes changed. Meetings saved by v782 open in v784 the same and save back the same | round trip in `timer_ballot_checks.js` |
| 7 | All entry points work | every timer and ballot button and route, in both builds | `timer_ballot_checks.js` |
| 8 | Timer accuracy | after 7 minutes on the test clock, the display is within 1 second of v782's, including after the tab is hidden and shown again | golden runs |
| 9 | Not slower | timer tick, log redraw and tally redraw: v784 median **no slower** than v782 (20 runs each) | `performance.now()` |
| 10 | No browser pop-ups | **0** `alert` / `confirm` / `prompt` in the module | lint |
| 11 | No errors | **0** console errors **from page load on**, in both builds (read the console log; a listener added after load misses errors the app catches itself) | checks log |
| 12 | Phone | timer and ballot usable at 375 px, no sideways scroll | check at 375 × 812 |
| 13 | Privacy | made-up data in tests, golden files and screenshots; `__leak().visible` = 0 | as for every build |

**Size:** report it, no target. The owner prefers speed to a small engine.

## Rules for the builder

**Base and branch**
- Start now, on v782:
  - offline: `~/Downloads/HelloDivisionG_v782.html`
  - website: `/private/tmp/claude-501/s/137749795439/scratchpad/rel782/base/v782-community.html`
- Branch `claude/v784-timer-ballot` from `origin/main`.
- `make_v784.py` must also apply on top of v783 when Codex's v783 is done: match by content, not by version number, and set the title to v784. Opus chains v783 and v784 at review.

**Order of work**
1. The golden recorder and checks, with the golden output recorded on v782 **before** changing anything.
2. The removal list, sent to Opus for approval.
3. The new module, which deletes the old blocks in the same build. No wrapper on top of old code.

**Files you may change**
- `deployment/app-patches/make_v784.py` (with `swap()` / `remove()` that assert exactly one match)
- `deployment/app-patches/v784/` (the module)
- new tests in `deployment/tests/` (golden, checks, lint)
- `project/briefs/v784-report.md`
- your HANDOFF entry
- `deployment/known-good/meeting-timer-v766.js` and `ballot-v766.js` are replaced by the new code only at release, by Opus

**You must not**
- change other files, or any function outside the removal list
- change saved field names
- change the public voting page or the database
- release, push to `main`, touch Supabase, or use real member data
- commit generated HTML or pictures

**Stop and ask Opus if**
- a golden case differs and you can't show why
- you find an old fault (fix it only in its own commit, with before / after, after Opus says yes)
- a change is needed outside the allowed files
- a screen needs a look the approved mockup doesn't show

**Testing (owner rules)**
- Test only the timer and the ballot.
- No WhatsApp parser test, and don't recheck the other rebuilt engines.
- Use made-up data only. Release HTML embeds real member records: read it only.
- Privacy: anything the Toastmasters website already shows in public is fine. Don't go stricter than that.

**When you are done**
- Don't push. Tell Opus the branch tip.
- The report gives each KPI with its number, what was not tried, and the removal list as built.
