# TLI training · v761 review

Built 30 December 2026 on the v759 leader files. Unreleased. The working branch is codex/v761-tli-training at the merged brief's source tip 8dd719b. v760 is reserved for Contest Tracker. Neither the member build nor production changed.

## Claude review update · 30 December 2026

Please use the revised private review packages for v760 Contests and v761 TLI. This GitHub update changes the note only. The initial TLI implementation and hashes below describe the earlier branch build. The corrected builds remain local. Do not deploy either standalone file over the other.

- Both versions start from v759. Both now use the shared hdSheet for their event or session editor. Keep one copy of deployment/app-patches/programme when combining the patches. Apply make_v760.py with --integration-test to each revised v761 input for a private smoke test only.
- v760 uses the shared sheet for Club, Area and Division placings. Availability previews substitutions. Save commits the draft. Existing limits, separate Area results at joint events and District backup rules remain intact.
- v761 uses 24-hour times and local zones. Both screens wrap mobile controls, use the 820px breakpoint and keep actions accessible. Synthetic WebKit checks covered four themes, phone and desktop layouts, dirty forms, discard protection, scoped views and saves. The TLI attendance comparison matched v759 and all 25 WhatsApp fixtures passed.
- The owner has requested the IG calendar rebuild next. Reserve v762 for review. Preserve all three changes during integration. Verify authenticated saves, access boundaries, downloads and physical phones before any approved release. No production, database or member-channel changes.

## Original v761 review record

## Changelog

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
- Checked both rounds in Division G blue, Loyal Blue, True Maroon and Deep navy at 390, 1024, 1280 and 1440 pixels. No page-level horizontal overflow. The phone switch row intentionally scrolls. Tested empty results, empty clubs and sessions, area filtering, an Area Director view, an online session, opening a new session, saving readiness and registration, and phone sheets.
- Compared the serialized session collection, round-two officer marks and calendar records after toggling one main and one supplementary attendance mark in v759 and both v761 builds. All three outputs matched byte for byte. Verified the calendar download request, Officers destination, Postponed status and IG date navigation.
- The training deck rendered 13 slides in all three builds with matching HTML length and rolling checksum. The existing two-round credit helper remains available to the decks.
- All 25 WhatsApp roster cases passed with zero failures or known gaps. The local server could not bind its port in this workspace. WebKit ran the same parser, fixtures, pick and diff functions directly with local inputs.
- No embedded PNG signature in the tracked source. Screenshots are packaged separately. The review captures use synthetic records and mask unrelated account and recent-item content.

## Limits and release handoff

No production write, authenticated Supabase round trip, physical phone, Safari application, actual calendar import, IG publishing or exhaustive check of every incoming navigation path. The app's existing supplementary and main attendance flows remain distinct. The community artifact is the private input for speed_build.py. Run the standard release checks and obtain owner approval before publishing. If v760 ships before integration, rebase the build on that approved source to retain its changes.

| Private build in the workspace outputs directory | SHA-256 |
|---|---|
| HelloDivisionG_v761.html | e00f5967b374f94e8cf4d07bf7f29e200fc3e8e37f206ebc8881d2ee5384144e |
| v761-community.html | a4f24cfaf2032166618ccda97bd8b3fe69dfa3051ad24716c0b2325234b53f53 |

The review archive includes both rounds at 1280 and 390 in blue and navy, a phone session sheet and the desktop and phone editors. Open the offline build privately and choose TLI training. Both HTML files contain member records and must stay outside public Git.
