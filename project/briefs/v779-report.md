# v779 Club posters · review required

**Hold release. KPI 4 fails the JavaScript size budget.** The generated engine contains 208,258 UTF-8 bytes excluding the four logo assets. A local esbuild 0.25.5 minification experiment still produced 164,061 bytes before inserting the private historical fixtures. The patch ships the readable source. No compressed loader or second drawing engine was used. Further reduction needs a separate decision about how much of the layout and panel code to rewrite.

Branch `codex/v779-poster-engine` uses the released v778 input and includes main through `8e16268`. The generated offline and website builds accepted the v780 patch locally. No releases or database changes.

## Results

| KPI | Target | Measured | Status |
| --- | --- | --- | --- |
| 1 · Output | ≥200 cases and zero differences | 307 of 307 normalized markup hashes and decoded pixel hashes matched across 14 designs | Pass |
| 2 · Retire old code | Remove list A and separate list B | 21 named script IDs and 14 named style IDs removed. IG-only lifecycle retained as described below | See note |
| 3 · Wrappers | Zero duplicate poster definitions or decorators | 22 required public names found once each. Zero duplicate poster names or captured and reassigned poster functions detected | Pass |
| 4 · Size | ≤120,000 script bytes, 2 styles | 208,258 bytes excluding logo block, 2 styles | **Fail** |
| 5 · Entry points | 12 | 12 targeted checks passed in the offline harness. Some are interface calls, detailed below | Pass in harness |
| 6 · Saved data | Same setup, history and local-only UI | v778 synthetic setup and history reopened unchanged. Website serializer excluded ui | Pass in harness |
| 7 · Shared code | 11 protected functions identical | Source checks passed on offline and website inputs | Pass |
| 8 · Redraw | Median over 20 edits ≤ v778 | 59 ms → 37 ms in WebKit at 375 px using a live sync after each edit | Pass |
| 9 · Console | No poster warnings or errors | Zero across the 307 final cases and interaction checks | Pass |
| 10 · Phone | 375 px, no overflow, 44 px targets | 375 px document, 0 undersized measured controls including associated labels, 1280 px desktop | Pass on tested view |
| 11 · Privacy | Synthetic data, no visible leaks or private artifacts | Zero visible leaks before captures. Only source, tests, hashes and notes on branch | Pass |

The old list A scripts measured 205,322 bytes excluding logo assets. The four mixed blocks shed 72,657 bytes (v346), 0 (v356), 4,467 (v360) and 11,091 (v500). Across named script blocks the net reduction was 82,542 bytes.

The list A table names 21 scripts even though the KPI says 22. All named IDs are checked. The v321 script controls IG and Community routing. Its contents are retained in place under the IG lifecycle ID to preserve other screens. This is a compatibility exception for review. The v494 logo assignments are extracted byte for byte from the private input.

## Test scope

- Disposable WebKit origin with networking blocked and in-memory storage. Ran `__prep()` and used synthetic clubs, meetings and people. Neither live authentication nor cloud writes were exercised.
- All 12 initial design lists matched v778 and each expanded gallery contained all 14 designs. Both device migration flags and the transparent logo selection were checked. The 307 cases cover the 9 club rules, two generic fixtures and one online fixture. They include 288 combinations of designs, ratios and purposes, 7 added variants and 12 Big question cases from the full gallery. The two ratio settings retain the existing PNG dimensions. The comparison hashes preview markup and decoded RGBA from actual intercepted PNG downloads. Only the generated Minimal tint filter suffix and its reference were normalized.
- Exercised entry from the sidebar route and Community, both agenda directions, workspace API, direct lazy IG and parity refresh calls, parked draft recovery, PNG/save/review/reset, meeting fields and series, picture uploads and clearing, both ratios and design selection. No signed-in member testing. The legacy draft path is through the meeting picker. The checks use the actual website shared-payload function in isolation.
- Scoped touch checks cover controls with layout boxes on the tested view. The existing 375 px and 1280 px editor shots matched the v778 PNG files byte for byte. Local captures relative to the task workspace are `work/p779/v779-375.png` and `work/p779/v779-1280.png`. Physical iPhone behavior remains unverified.
- The WebKit harness returned empty native canvas image URLs during upload testing. The importer now falls back to the existing lossless PNG encoder when that happens. Both picture types loaded and cleared.
- No parser tests or unrelated screen sweeps. The existing missing fee and long-contact issues were deliberately left for a separate change after baseline approval.

## Integration

- `deployment/app-patches/make_v779.py` reads a private input and uses checked replacements. `v779/poster-engine.js` handles the catalogue, one SVG path for preview and export, saved drafts, panels and integration. `v779/poster-engine.css` consolidates the old styles. The v775 editor and meeting workspace now supply explicit hooks.
- v346 retains its IG export/caption functions and initialization. The separate hash router is unchanged. v356 is entirely parser logic, including poster hints, so both parser wrappers remain unchanged. v360 retains shared context and the agenda selector. v500 retains the agenda and parser wrappers, series defaults and display names. Poster UI, series selection and poster copy moved into the engine.
- Reads still use the integrated club list, public profiles, agenda records and existing logo helpers. v774 overlays the club data and has no separate poster API. The old v504 seed data stays in the private build. The engine merges historical defaults into a local view and leaves the shared agenda untouched. Explicit agenda actions remain routed through the existing app. Local device preferences and photos stay under `db.ui`.
- Reproduce with `python3 deployment/app-patches/make_v779.py INPUT OUTPUT` and `python3 deployment/tests/poster_engine_lint.py INPUT OUTPUT`. Lint deliberately exits nonzero above the size cap. In a disposable browser with the project synthetic helpers installed, load `deployment/tests/poster_golden.js` and `poster_checks.js`. Run `posterGolden779()` and compare with the parsed `poster-golden-v778.json` via `comparePosters779(expected, actual)`. Run `posterChecks779(shared, saved)` with the website serializer and the synthetic v778 snapshot. Run `posterStateChecks779()` separately.

## Legacy block sizes

Original UTF-8 KB, excluding retained v494 images. These figures include IG compatibility code.

| Legacy ID | KB |
| --- | ---: |
| `v321-ig-poster-lifecycle-fix` | 2.872 |
| `v355-poster-automation-script` | 21.527 |
| `v357-live-poster-preview-script` | 4.119 |
| `v359-poster-runtime-repair-script` | 3.326 |
| `v393-transparent-poster-logo-migration` | 1.159 |
| `v393-club-poster-quick-setup-script` | 1.612 |
| `v394-capture-actual-poster-preview` | 7.142 |
| `v395-poster-vector-logo-and-compact-interaction` | 3.436 |
| `v483-poster-engine` | 98.243 |
| `v485-poster-panels-js` | 24.945 |
| `v504-poster-history` | 5.403 |
| `v513-poster-purpose` | 0.636 |
| `v504-fee-note-fix` | 0.745 |
| `v493-reg-style-js` | 2.019 |
| `v494-logo-js` | 2.057 |
| `v495-member-photos-js` | 8.440 |
| `v498-club-brand-js` | 5.044 |
| `v503-minimal-style-js` | 3.102 |
| `v512-theme-picture-js` | 6.153 |
| `v514-picture-import` | 2.163 |
| `v641-stc-online-fee` | 1.179 |
| `v346-poster-generator-style` | 6.373 |
| `v355-poster-automation-style` | 2.833 |
| `v356-poster-source-link-style` | 0.243 |
| `v357-live-poster-preview-style` | 0.673 |
| `v358-poster-preview-render-fix-style` | 0.166 |
| `v360-agenda-poster-link-style` | 1.019 |
| `v365-poster-background-style` | 1.373 |
| `v460-poster-live-designs` | 1.622 |
| `v321-ig-poster-visibility-fix` | 0.228 |
| `v362-poster-premium-preview-style` | 0.414 |
| `v393-club-poster-quick-setup` | 6.370 |
| `v395-poster-control-hub-style` | 5.115 |
| `v483-poster-styles` | 1.925 |
| `v485-poster-panels` | 3.028 |
