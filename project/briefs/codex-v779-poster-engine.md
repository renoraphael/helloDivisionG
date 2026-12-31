# Brief for Codex: v779 club poster engine rebuild

From Claude Opus, 31 Dec 2026. The owner chose Codex for this build and asked for a thorough brief with clear KPIs. The owner starts Codex themself. Opus reviews the build against the KPIs below and releases only with the owner's yes.

This is the first engine rebuild from `project/briefs/engine-review.md`. Order: posters (this one), then the agenda builder, then the WhatsApp parser, then the timer and ballot.

## In one paragraph
Today's club poster code is 24 script blocks, mostly from v321–v514 (the ChatGPT era), each one saving the previous function and wrapping it. Calling the preview runs 8 layers. Replace it with **one clean engine** that draws **exactly the same posters**, keeps **every saved setting** and **every entry point**, and deletes the old blocks in the same release. The screen (Tools → Club posters, built by you in v768) stays as it is. You prove "the same" by recording every poster before the change and comparing it after.

## KPIs: the build is done only when all of these hold

| # | KPI | Target | How it's measured |
|---|---|---|---|
| 1 | Same posters | **100%** of recorded cases match, with **at least 200 cases** | `poster_golden.js` on v778 and v779: normalised markup identical, PNG pixel difference 0 (see "Proving the same") |
| 2 | Old poster blocks gone | **0** of the 22 blocks in list A left; list B blocks keep no poster code | `make_v779.py` asserts each removal; a grep for each id finds nothing in the output |
| 3 | No wrapping | **0** poster functions defined more than once; **0** places that save a poster function and redefine it | a script (commit it as `deployment/tests/poster_engine_lint.py`) scanning the output |
| 4 | Smaller code | poster script code (not counting logo pictures) **from about 290 KB to 120 KB or less**; poster style blocks **from 15 to 2** (the v768 screen CSS + one engine CSS) | sizes measured in the report |
| 5 | Entry points | **all 12** in list D work, with the same club and meeting chosen | one check each in `poster_checks.js` |
| 6 | Saved data unchanged | **0** saved field names or shapes changed; a poster setup and history saved by v778 open in v779 the same; `db.ui` still never reaches the shared save | checks in `poster_checks.js` |
| 7 | Nothing else broken | the IG calendar exports, agenda, WhatsApp parsing and routing functions in list C still exist with **identical source text** | the lint script compares their source between v778 and v779 |
| 8 | Not slower | preview redraw after a field change: v779 median **no slower than v778** (20 changes each) | `performance.now()` in `poster_checks.js` |
| 9 | Clean console | **0** errors and **0** warnings from poster code while running all checks | console read during the checks |
| 10 | Phone | at 375px: no sideways scroll, touch targets 44px, as in v768 | one check in `poster_checks.js` and one screenshot |
| 11 | Privacy | made-up data only; `__leak().visible` = 0 before every screenshot; nothing committed but patch, test and report files | Opus checks the branch |

If one KPI can't be met, stop and write why in the report instead of working around it.

## Read first
- AGENTS.md, START_HERE.md, project/DISTRICT_PLAN.md (the owner's binding rules), project/HANDOFF.md, project/DESIGN_LANGUAGE.md.
- `project/briefs/engine-review.md`.
- `deployment/known-good/poster-generator-v766.js`: a readable copy of the old engine. This release is the one exception to "never check it again", because it replaces it.
- `project/briefs/codex-v768-club-posters.md` and `deployment/app-patches/v768/`: your screen.
- `deployment/tests/v487_browser_checks.js` and `v514_browser_checks.js`: old poster checks. Reuse their ideas. `deployment/tests/README.md` notes two old faults they found (a missing fee in four layouts, long contacts cut off in Split editorial); see "Old faults" below.

## Base, branch and files
- Start only once v777 and v778 are live (Opus tells the owner). Branch `codex/v779-poster-engine` from `origin/main` at that point.
- Build input: `~/Downloads/HelloDivisionG_v778.html`. Read it only: it embeds real member records.
- Patch-folder pattern:
  - `deployment/app-patches/v779/poster-engine.js` and `poster-engine.css`, plus the kept pieces (see list B and C);
  - `deployment/app-patches/make_v779.py <input> <out>` with `swap()` and `remove()`, each asserting exactly one match;
  - title `v778` → `v779`, release `v778-community` → `v779-community`.
- Tests: `deployment/tests/poster_golden.js`, `poster_checks.js`, `poster_engine_lint.py`, and the recorded list `deployment/tests/poster-golden-v778.json` (hashes and case names only).
- Report: `project/briefs/v779-report.md`.
- Never commit generated HTML, member data, photos, poster pictures, markup dumps or secrets. Grepping the repository for the PNG base64 start (iVBOR then w0KGgo, as one word) must find nothing. Don't touch `docs/`, Supabase, releases, Downloads or production. Push the branch when done.

## What the old code is (measured in v776)

**List A: delete entirely** (their behaviour moves into the new engine):

| Block | KB | What it does today |
|---|---|---|
| `v321-ig-poster-lifecycle-fix` | 2 | health check that re-shows the IG preview |
| `v355-poster-automation-script` | 21 | fills the poster from a saved meeting; meeting picker; reload from database |
| `v357-live-poster-preview-script` | 4 | live redraw on every field change |
| `v359-poster-runtime-repair-script` | 3 | repairs logo and preset state the earlier layers broke |
| `v393-transparent-poster-logo-migration` | 1 | one-off: switches saved logos to the transparent version |
| `v393-club-poster-quick-setup-script` | 1 | quick style buttons |
| `v394-capture-actual-poster-preview` | 6 | PNG export by capturing the preview |
| `v395-poster-vector-logo-and-compact-interaction` | 3 | vector logo, compact controls |
| `v483-poster-engine` | 95 | the real drawing: 14 designs (`LAYOUTS`), club-to-design rules (`CLUB_LAYOUTS`, `GENERIC_LAYOUTS`), SVG, picker, palette, person upload |
| `v485-poster-panels-js` | 24 | the settings panels; `posterTidyV485` |
| `v504-poster-history` | 5 | saved poster history |
| `v513-poster-purpose` | 0.4 | the 6 purposes |
| `v504-fee-note-fix` | 0.7 | a picked meeting's fee note replaces the previous one |
| `v493-reg-style-js` | 1 | registration link style |
| `v494-logo-js` (code only) | 2 | Toastmasters logo choice. **Its 4 pictures (`TM_LOGOS_V494`) are assets: keep them byte for byte in one `v779-poster-assets` block.** |
| `v495-member-photos-js` | 8 | member photos |
| `v498-club-brand-js` | 4 | club brand colours |
| `v503-minimal-style-js` | 3 | the minimal style |
| `v512-theme-picture-js` | 6 | theme picture and tint |
| `v514-picture-import` | 2 | picture import |
| `v641-stc-online-fee` | 1 | STC online fee line |
| style blocks `v346-poster-generator-style`, `v355-poster-automation-style`, `v356-poster-source-link-style`, `v357-live-poster-preview-style`, `v358-poster-preview-render-fix-style`, `v360-agenda-poster-link-style`, `v365-poster-background-style`, `v460-poster-live-designs`, `v321-ig-poster-visibility-fix`, `v362-poster-premium-preview-style`, `v393-club-poster-quick-setup`, `v395-poster-control-hub-style`, `v483-poster-styles`, `v485-poster-panels` | about 23 | the rules still needed go into `poster-engine.css`; rules for other screens (check: IG calendar) stay |

**List B: blocks that mix poster code with other code. Keep the block where it is; cut out only the poster code.** The parser, agenda and IG code inside them wraps earlier functions, so their position in the file matters until those engines are rebuilt.

| Block | Keep in place, unchanged | Move into the new engine |
|---|---|---|
| `v346-poster-generator-script` (72 KB) | `_activateDashboardFromHash` (routing; used by 7 other blocks), `copyIgScheduleCaption`, `exportIgSchedulePng`, `exportAllIgSchedulePng` (IG calendar) | all poster functions |
| `v356-partial-whatsapp-poster-link-script` | its wrap of `agendaLooksLikeWhatsApp` and `agendaMeetingFromWhatsApp` | the poster link part |
| `v360-shared-agenda-poster-context-script` | its wrap of `selectCommunityAgendaMeeting` | `openCurrentMeetingPosterV725`, `openPosterMeetingInAgenda`, `resumeMemberPosterDraft`, the poster side of the shared meeting |
| `v500-meeting-series-js` | its wraps of `renderCommunityAgendaRecord` and `agendaMeetingFromWhatsApp`, `meetingSeriesOfClubV500`, `seriesDisplayNameV502`, `v489Tidy` (used by agenda and speech records) | `posterSeriesNameV500`, `posterSeriesActiveV501`, `posterCopyV501`, the poster series line |

If cutting a list B block cleanly isn't possible, leave it whole and say so in the report (KPI 2 then fails for that block; Opus decides).

**List C: names other code calls, which must keep existing** (one-line forwards to the new engine are fine; for the non-poster ones, keep the source text identical):
- poster: `renderPosterGenerator`, `posterRenderV483`, `exportClubPosterPng`, `posterGeneratorReloadDatabase`, `resetPosterGenerator`, `posterLiveSyncV357`, `posterMeetingV725`, `openCurrentMeetingPosterV725`, `openPosterMeetingInAgenda`, `posterSplitPersonV505` (used by `v491-education-parser`), `posterTidyV485`;
- inline handlers in the screen's HTML: `clearPosterBackgroundV365`, `exportClubPosterPng`, `generateClubPoster`, `openPosterMeetingInAgenda`, `posterBackgroundImageChangedV365`, `posterBackgroundTintChangedV365`, `posterGeneratorClubChanged`, `posterGeneratorFamilyChanged`, `posterGeneratorFieldChanged`, `posterGeneratorMeetingChanged`, `posterGeneratorReloadDatabase`, `posterSelectStyleV393`, `resetPosterGenerator`, `resumeMemberPosterDraft`, `setPosterGeneratorRatio`. You may rename these if you update the HTML in the same release;
- not poster, keep identical: `_activateDashboardFromHash`, `copyIgScheduleCaption`, `exportIgSchedulePng`, `exportAllIgSchedulePng`, `agendaLooksLikeWhatsApp`, `agendaMeetingFromWhatsApp`, `selectCommunityAgendaMeeting`, `renderCommunityAgendaRecord`, `meetingSeriesOfClubV500`, `seriesDisplayNameV502`, `v489Tidy`.

**List D: the 12 entry points**
1. Sidebar Tools → Club posters (`#club-posters`).
2. The old `showCommunityPanel('poster')` callers (they now route to `#club-posters`).
3. Agenda → make poster (`openCurrentMeetingPosterV725`), with that meeting chosen.
4. Poster → open this meeting in the agenda (`openPosterMeetingInAgenda`).
5. Meeting workspace (`v725-meeting-workspace`): its use of `posterMeetingV725` and `posterRenderV483`.
6. The IG calendar's use of `renderPosterGenerator(false)` (`v515-lazy-agenda-tools`, `v580-panel-refresh`, the main app block).
7. `hdg-leader-community-parity` calling `renderPosterGenerator`.
8. A member resuming a poster draft (`resumeMemberPosterDraft`), if members can today.
9. The header buttons: download PNG, save, reload from database, reset.
10. Picking a saved meeting fills theme, date, roles, fee and series line.
11. Uploading a background picture and a person photo, then clearing them.
12. Switching 4:5 / 1:1 and switching design.

**Saved data the engine reads and writes** (all device data in `db.ui` unless marked; keep every name and shape):
`ui.clubPosterGenerator` (the current setup), `ui.memberPosterDraft`, `ui.posterMeetingDraftsV725`, `ui.sharedMeetingContext`, `ui.posterHistoryV504`, `ui.clubBrandV498`, `ui.posterClubContactV485`, `ui.posterFeeMemoryV488`, `ui.memberPhotosV495`, `ui.posterSeriesV500`, `ui.posterStyleV503`, the migration flags `ui.posterGeneratorV354BlankMigrated` and `ui.posterAutomationV355Migrated`; and from shared data, read only: `db.clubs`, `database.meetingAgendaRecords`, `database.assets` (logos).
- Migrations: the old code runs one-off fixes guarded by those flags (and the v393 logo switch). Keep one `loadOldPosterSetup()` that does the same to a setup that hasn't had them, and sets the same flags. Don't drop them: a device that last opened posters long ago still needs them.
- Read data through the app's data layer from v774 (`db.js`) where it covers the field. If a field is only reachable the old way, use the old way and list it in the report (it moves at the stage 7 database switch).

## The new engine
- One script block `v779-poster-engine` and one style block `v779-poster-engine-css`, plus `v779-poster-assets` for the logo pictures.
- Inside, plain sections in this order: state (load, migrate, save), designs, drawing, screen wiring, export, history, entry points.
- **Designs as one data table:** for each of the 14 designs: id, name, description, which clubs get it (the `CLUB_LAYOUTS` rules and the `GENERIC_LAYOUTS` pick, which uses the club number as a seed: keep that formula exactly), and its draw function.
- **One draw function** `renderPoster(setup, {size})` that returns the poster SVG/markup and is used for the preview, the PNG export and the IG calendar. No hidden second drawing path for export.
- No `setTimeout` used to wait for other layers (the old code has 33). Use direct calls, or `await` where an image must load.
- No new saved fields, storage keys or database changes. No new colours: use the existing design tokens and the club brand colours.
- The screen keeps its v768 look. Don't restyle.

## Proving the same (do this first, before any change)
1. Write `poster_golden.js` for the built-in browser. With made-up data (`__prep()`), make these made-up clubs: one for each `CLUB_LAYOUTS` rule (9, with names that match each rule, such as "Fixture Magical Speakers" or "Fixture Surabaya Club"), two that fall to the generic designs, and one online-only club.
2. For each club, every design it is offered × 4:5 and 1:1 × the 6 purposes. Add these extras on top: with and without a background picture, a featured person, a registration link, the series line, a long contact, a fee and the STC online fee. That is well over 200 cases; list every case by name.
3. For each case, save (in memory, not to the repo) the normalised markup (strip generated ids and timestamps) and the PNG export's pixels. Commit only `poster-golden-v778.json`: case name, markup hash and pixel hash.
4. After the rebuild, run it on v779: every markup hash and pixel hash must match. Wait for fonts (`document.fonts.ready`) and images before capture, so the comparison is stable. If a case differs only by font smoothing, show that and report the number of differing pixels; Opus decides.

## Old faults
The v487 checks found two old faults: the fee is missing in four layouts, and long contacts are cut off in Split editorial. Don't fix them silently, because that breaks KPI 1. Build it the same first. Then, in a separate commit, fix them if the fix is small. List the changed cases by name in the report with before/after screenshots, so Opus can show the owner.

## Testing (owner's rule)
- Test only the poster engine and its screen: the golden comparison, the 12 entry points, saved data, speed, the phone check.
- Don't test other screens, every theme, or the other known-good engines. Don't run the WhatsApp parser tests (the parser isn't changed; KPI 7 checks its source text is identical).
- Made-up data only; `__leak().visible` = 0 before every screenshot.

## Binding UI rules (unchanged from v768)
Icons-first buttons with hover labels in the buttons v2 sizes; outlined icon squares; design tokens only; 13px body text (11–12px for compact marks); club numbers without leading zeros; online-only clubs show the meeting link, never a venue or city; Area colours only as edges and outlined badges.

## Report (`project/briefs/v779-report.md`)
- The KPI table filled in: each target, the measured result, pass or fail.
- Blocks removed (name and KB), what was cut from each list B block, the new engine's size.
- Golden result: cases recorded, matched, differed (each with the reason).
- Shared-record reads left, and anything you couldn't keep the same.
- Screenshots' paths (desktop and 375px), taken after `__prep()` with leak 0.
- Counts only, no member data.
