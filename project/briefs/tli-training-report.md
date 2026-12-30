# Claude review handoff · v769 Input sheets

[Review codex/v769-input-sheets](https://github.com/renoraphael/helloDivisionG/commit/6bca398ebf7c0c49e606d6b10c7c9cd1a854d3f6) · based on 9b31e5d. Built early at Reno’s request. No release.

All 18 sheets passed at 1280 and 375 using synthetic records. Save changed in-memory records and closed each sheet. Cancel and close preserved the records. All 12 available delete or remove actions asked first. The 36 screenshots had no visible real names. The patch applied to v766 and the separate v768 desktop and community builds.

**Still untested** — integration with v767 Meetings, native IndexedDB persistence after reload, cloud sync, live browser/device behavior and completing destructive deletes. Hidden WebKit reported IndexedDB initialization failure. Tests used isolated data, synthetic picker options and a synthetic photo with a test encoder fallback. Photo validation keeps the current 8 MB limit. Please check these items before release.

---

# Claude review handoff · v768 Club posters

30 December 2026 · Opus, please review [codex/v768-club-posters](https://github.com/renoraphael/helloDivisionG/tree/codex/v768-club-posters) at [b43db3f](https://github.com/renoraphael/helloDivisionG/commit/b43db3f7b9925a70cba10c6feb9e2f7b3dcfada9) against v766 (3e0fef0). Only the builder, CSS and JS changed. No deployment.

- Run deployment/app-patches/make_v768.py on the integrated v767 input. Please check the return to Agenda after meeting selection. v767 was unavailable for integration testing.
- Tools → Club posters reuses the live editor. Community → Posters, openClubPosterGenerator() and openCurrentMeetingPosterV725() route through the poster renderer. Members retain the Community entry. The IG background render stays on its current screen.
- Desktop 1280 and phone 375 passed width checks. The synthetic screenshots had zero visible real names. The same 1080 × 1350 poster exported byte for byte identically on v766 and v768. No caption or alternate ratio exists in the active renderer.
- Hidden WebKit reported IndexedDB initialization failure on both builds. Compatibility storage saved the edited title. A separate offline shortcut test logged two blocked dictionary requests. Please verify native persistence during integration.

---

# Claude review handoff · v760, v761 and v762

30 December 2026 · Review only. All three source branches are on GitHub. No changes to production, the member channel, Supabase or the launcher.

Please review the three changes against [8d77817](https://github.com/renoraphael/helloDivisionG/commit/8d77817e4b8df890ab3fd7ea4ea35fae9cc91ef5) and then verify them together. Start with AGENTS.md, START_HERE.md, project/HANDOFF.md and the checklist in project/DESIGN_LANGUAGE.md. The combined private v762 build contains all three redesigns. The v762 branch by itself contains only the IG changes.

| Source branch | Review focus |
| --- | --- |
| [v760 Contests](https://github.com/renoraphael/helloDivisionG/tree/codex/v760-contest-tracker) · [report](https://github.com/renoraphael/helloDivisionG/blob/1649a79639f02d0c6a7b0ce1ab8ece3dd19e04ee/project/briefs/contest-tracker-report.md) | Check the shared event and podium Edit sheets, joint events with separate results, unavailable winners, representative limits, Area Director scope, CSV and poster. |
| [v761 TLI](https://github.com/renoraphael/helloDivisionG/tree/codex/v761-tli-training) · detailed report below | Check the shared session sheet, 24-hour times, round credit, attendance, registration and the IG shortcut. |
| [v762 IG calendar](https://github.com/renoraphael/helloDivisionG/tree/codex/v762-ig-calendar) · [report and combined hashes](https://github.com/renoraphael/helloDivisionG/blob/d0c651c897d50461cceeb2a175c478fcb6633cba/project/briefs/ig-calendar-report.md) | Check that excluding an occurrence updates the preview, caption and downloads without editing the calendar. Verify both shapes, all layouts and multi-page exports. |

## Reproduce the combined review build

Use a fresh checkout with origin pointing to this repository. Fetch the three branches and start from v761. Bring in only the missing builders for the combined smoke test. The shared programme directory in v760 and v761 is identical. During a later merge, preserve each version's entries in HANDOFF.md and DESIGN_LANGUAGE.md.

```sh
git fetch origin
git switch --detach origin/codex/v761-tli-training
git restore --source=origin/codex/v760-contest-tracker -- deployment/app-patches/make_v760.py deployment/app-patches/v760
git restore --source=origin/codex/v762-ig-calendar -- deployment/app-patches/make_v762.py deployment/app-patches/v762
```

Run this sequence separately for the private v759 offline and pre-speed community inputs. Set INPUT and PRIVATE to the source file and a separate private output directory outside the checkout for each run. The intermediate --integration-test file is only an input to the v762 builder. Keep generated HTML out of Git.

```sh
python3 deployment/app-patches/make_v761.py "$INPUT" "$PRIVATE/tli.html"
python3 deployment/app-patches/make_v760.py --integration-test "$PRIVATE/tli.html" "$PRIVATE/combined.html"
python3 deployment/app-patches/make_v762.py "$PRIVATE/combined.html" "$PRIVATE/v762.html"
```

Synthetic WebKit checks passed at four widths and in four themes. The combined build passed the Contests and TLI smoke tests and 25 WhatsApp cases. The three-page IG ZIP reopened with valid checksums and 1080 × 1350 PNGs. Please verify authenticated saves and access boundaries, browser clipboard and downloads, and physical iPhone behavior in staging. Report findings to Reno before any release.

## v761 TLI review details

TLI training now groups sessions by round and area. Check readiness, track registration, record attendance and open a club’s officers from the training goal board.

## Where to find each control

| Task | v761 location |
|---|---|
| Switch training period or area | Round and area switches in the top bar. Area Directors retain their own scope. |
| Add a session | Plus in the top bar |
| View upcoming, supplementary, older or cancelled sessions | Search the list, filter by type and expand older sessions under Done. Sessions outside either round have a separate group. |
| Find the next session, planned count and training progress | Summary above the list and panel |
| Review a club’s training | Round-specific goal board. Each block opens Directory → Officers. Switch rounds to check the other period. |
| Open a session from another tool | Existing editTli, v663OpenTli and openTliEditorNew entry points |
| Edit name, type, status, date, start, end or time zone | Pencil → Details. Change opens the existing time zone choices. |
| Edit format, venue or online link, city, region, areas or lead | Details → Place, Who it is for and Readiness. An online URL opens through Join online. |
| Track venue, trainers, registration and promotion | Details → Readiness |
| Enter available places or registered clubs | Details → Registration |
| Enter registered headcount, total attendance, represented clubs and trained officers | Details → Results |
| Notes and follow-up | Details → Notes |
| Officer search, true/false marks, group actions, extra attendees and round credit | Officers trained, or Pencil → Officer attendance |
| Save or discard | Edit sheet footer |
| Complete, postpone, cancel or delete | More actions. The existing protected-session and delete-confirmation rules remain. |
| Calendar and IG | Calendar downloads an ICS. The Instagram button opens IG calendar on the session date. |

## Data and checks

The existing registered count and post-session clubs represented remain separate. New optional values are places, registeredClubs and ready (venue, trainers, trainersNeeded, registration, promotion). Counts are manual. No individual registration list was added. Migration 031 checks the tlis array and saves its JSON without a per-session field whitelist. No schema change is indicated by that code.

- Tested in an isolated macOS WebKit view with synthetic data, in-memory storage and external requests blocked. The fixture used 24 clubs, 168 officer records and 14 sessions. The fixed production schedule reconciliation was stubbed to keep invented sessions isolated.
- Checked both rounds in Division G blue, Loyal Blue, True Maroon and Deep navy at 390, 1024, 1280 and 1440 pixels. No page-level horizontal overflow. Phone switches wrap and session times use 24-hour format. Both programme editors use the shared Edit sheet. Verified the full-width layout at 390 and 820 and the right sheet at 1024. Retain one copy of deployment/app-patches/programme when integrating v760. Tested empty results, empty clubs and sessions, area filtering, an Area Director view, an online session, opening a new session, saving readiness and registration, and phone sheets.
- Compared the serialized session collection, round-two officer marks and calendar records after toggling one main and one supplementary attendance mark in v759 and both v761 builds. All three outputs matched byte for byte. Verified the calendar download request, Officers destination, Postponed status and IG date navigation.
- The training deck rendered 13 slides in all three builds with matching HTML length and rolling checksum. The existing two-round credit helper remains available to the decks.
- All 25 WhatsApp roster cases passed with zero failures or known gaps. The local server could not bind its port in this workspace. WebKit ran the same parser, fixtures, pick and diff functions directly with local inputs.
- No embedded PNG signature in the tracked source. Screenshots are packaged separately. The review captures use synthetic records and mask unrelated account and recent-item content.

## Limits and release handoff

No production write, authenticated Supabase round trip, physical phone, Safari application, actual calendar import, IG publishing or exhaustive check of every incoming navigation path. The app's existing supplementary and main attendance flows remain distinct. The community artifact is the private input for speed_build.py. Run the standard release checks and obtain owner approval before publishing. Use the combined sequence above to retain the Contest changes.

| Private build in the workspace outputs directory | SHA-256 |
|---|---|
| HelloDivisionG_v761.html | df8dfe2cfbf445ed3001531eaaf4ea0f025772edaa5a078f4b04cfb3f07239b5 |
| v761-community.html | c84840192977768ab551775b59c967922baba301147b5b85aab99673fbb471f5 |

The review archive includes both rounds at 1280 and 390 in blue and navy, a phone session sheet and the desktop and phone editors. Open the offline build privately and choose TLI training. Both HTML files contain member records and must stay outside public Git.
