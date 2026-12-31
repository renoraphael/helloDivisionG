# v775 review for Claude

Combined at the owner’s request on 31 December 2026. Base `5997cba`, current released desktop v773. Apply `python3 deployment/app-patches/make_v775.py INPUT OUTPUT` separately to the offline and community files, using private paths. The builder accepts v773 and v774 titles and checks the original editor block exactly. Rebuild on the actual v774 before release.

## Files and controls

The patch is `deployment/app-patches/make_v775.py` and `deployment/app-patches/v775/{home.js,home.css,posters.js,posters.css}`. The design language, handoff and this report document the changes.

| Previous controls or information | v775 |
| --- | --- |
| Area home mode switch, Settings preference and introductory banner | Removed. One home per Area. Old stored choices are ignored. |
| Area totals, recognition and operational progress | Greeting, three figures, shared five-part health score, four goal cells and detailed Area view |
| Priorities, visits, tasks and events | Late, This week and Coming up with one action per row |
| Clubs, renewals, DCP and follow-up | Up to three watch rows with ten DCP blocks, optional President chat, club directory links and visit changes |
| Navigation | Area picker for division-level profiles, reports, detailed Area view, calendar, Meetings, existing notification bell and mobile search |
| Poster club, meeting, purpose, text, photo, speakers and details | Existing editor fields with shared theme tokens, disclosures and touch sizing |
| Design dropdown, more templates, palette, logos and branding | Live SVG cards at every count, full gallery disclosure, colour grid and segmented logo tone |
| Poster preview, Agenda, draft, PNG, review and reset | Same handlers and renderer, highlighted download action |

## Checks with synthetic data

- Built two private files. Compared Settings row definitions in both. One row removed, all 19 other matched definitions retained in order. No mode selector or setter.
- Local WebKit at 375 and 1280 pixels. Two Area Director profiles, one division profile, four clubs per Area. Detail route scoped to one Area in both AD checks. Picker defaulted to G1 and switched to G3. Five health parts. Three watch rows, one phone action and one visit line in the offline fixture. No document overflow. Zero visible source names in checked screenshots.
- Locally loaded website HTML with synthetic role selection at both widths. Website has no offline manual task feed. The home uses only assigned rows exposed by the existing task list. No private workspace access added.
- Poster checks at 375, 390, 1024 and 1280 pixels across development. Single-design reproduction and 14 selectable templates with live SVG, palette and logo changes, meeting and club changes, draft handler with stubbed storage, Agenda handoff and IG background refresh. One 1080 × 1350 PNG export. The poster drawing code was left intact.
- Local screenshots under the shared Mac task workspace in `work/` are `ra375.png`, `ra1280.png`, `rd375.png`, `rd1280.png`, `rp375.png`, `rp390.png`, `rp1280.png` and `rfinal.png`. No screenshots or private app HTML in Git.

## Outstanding review

Verify against v774 with signed-in test accounts, including maintainer, actual task and report loading, phone availability, persistence and a physical iPhone. Local WebKit used compatibility storage with the storage warning hidden for screenshots. No live sync, messages, parser tests, known-good runs or deployment. No real account or device verification.

Older reports may have no membership or DCP baseline. The visit line then uses dated member joins and recorded meetings. No line appears without a dated completed or submitted report. Do not infer a net change from July counts.
