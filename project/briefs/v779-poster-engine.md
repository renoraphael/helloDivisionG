# Brief: v779 club poster engine rebuild

From Claude Opus, 31 Dec 2026. This is the first engine rebuild from `project/briefs/engine-review.md`. The owner said "Yes, posters first".

## Read first
- AGENTS.md, START_HERE.md, project/DISTRICT_PLAN.md (the owner's binding rules), project/HANDOFF.md, project/DESIGN_LANGUAGE.md.
- `project/briefs/engine-review.md`: why the engines are being rebuilt.
- `deployment/known-good/poster-generator-v766.js`: the old engine. This release is the exception to the "never check it again" rule, because this release replaces it.

## Base and versions
- Start once v777 and v778 are live. Branch from `origin/main` after that release; the input is `~/Downloads/HelloDivisionG_v778.html`. Read it only: it embeds real member records.
- Use the patch-folder pattern: `deployment/app-patches/v779/` and `make_v779.py <input> <out>`, using `swap()` and `remove()`, each asserting exactly one match. Set the version to v779.
- Commit patch files only: no generated HTML, member data, photos, pictures or secrets. No embedded PNG pictures. Don't touch `docs/`, Supabase, releases, Downloads or production. Push the branch; Opus reviews and releases.

## What stays exactly the same
- **The screen.** Tools → Club posters (`#club-posters`) from v768 is the owner's approved layout ("just use this one for club posters"): settings on the left, preview in the middle, header icon buttons. Don't restyle it.
- **The posters.** Every poster must come out the same as today. That covers 14 designs (5 for all divisions, the rest club-specific), sizes 4:5 and 1:1, the 6 purposes (Regular Meeting, Open House, Special Event, Membership / Join Us, Networking Event, Speaker / Featured Session), club brand colours and logos, member photos, theme pictures, the meeting series line, the registration style, the minimal style, and the STC online fee line.
- **The data.** Saved poster history (`db.ui.posterHistoryV504`) and every other saved field keep the same names and shape. No new storage keys, no database changes.
- **Entry points.** These keep working with the same club and meeting chosen: the agenda's "make poster" (`openCurrentMeetingPosterV725`), the IG calendar's use of the renderer, and every caller of `showCommunityPanel('poster')`.
- **Members:** if members can make posters today, they still can; if not, they still can't.

## The job
1. **Record today's output first** (before changing anything). Write `deployment/tests/poster_golden.js`, a script for the built-in browser that, with made-up clubs, meetings and people, draws every design × size × purpose that each made-up club is offered. It saves each poster's markup, normalised (ids and timestamps stripped), and a hash of its PNG export. Run it on v778 and commit only the hash list (`deployment/tests/poster-golden-v778.json`), not pictures or markup.
2. **Write one new engine** in `deployment/app-patches/v779/poster-engine.js`, loaded as one script block (`id="v779-poster-engine"`):
   - one definition per function: no saving an old function and wrapping it;
   - the designs as one data table (id, name, description, which clubs, how to draw it), not regex lists spread across blocks;
   - a single `renderPoster(state)` that returns the poster, used by the screen, the preview, the PNG export and the IG calendar;
   - data read through the app's data layer (`db.js` from v774) where it exists, so the stage 7 switch doesn't need another change. If something is only in the shared record today, read it the way the old engine does and list it in your report.
3. **Fold in the add-on blocks** that hook into `posterRenderV483`. Their behaviour moves into the new engine and the blocks are deleted: `v493-reg-style-js`, `v495-member-photos-js`, `v498-club-brand-js`, `v500-meeting-series-js`, `v503-minimal-style-js`, `v512-theme-picture-js`, `v514-picture-import`, `v641-stc-online-fee`, and the code part of `v494-logo-js`. The logo pictures in `v494-logo-js` are assets: keep them in one assets block, unchanged.
4. **Delete the old engine blocks** in the same release, and their CSS where nothing else uses it: `v321-ig-poster-lifecycle-fix`, `v346-poster-generator-script`, `v355-poster-automation-script`, `v357-live-poster-preview-script`, `v359-poster-runtime-repair-script`, `v360-shared-agenda-poster-context-script`, `v393-transparent-poster-logo-migration`, `v393-club-poster-quick-setup-script`, `v394-capture-actual-poster-preview`, `v395-poster-vector-logo-and-compact-interaction`, `v483-poster-engine`, `v485-poster-panels-js`, `v504-poster-history`, `v513-poster-purpose`. `v356-partial-whatsapp-poster-link-script` links the WhatsApp parser to posters: keep what the parser needs, move the poster part into the new engine, and don't change the parser.
   - If an old function name is called from code outside the poster engine (for example `renderPosterGenerator`, `exportClubPosterPng`, `posterGeneratorReloadDatabase`), keep that name as a one-line call into the new engine.
5. **Prove it's the same.** Run `poster_golden.js` on v779. Every hash must match v778. If one differs, either fix it or, if the old output was a bug (say an overlapping heading), list it in the report with a before/after screenshot and leave it for Opus to decide.
6. Replace `deployment/known-good/poster-generator-v766.js` with the new engine as `poster-generator-v779.js` (made-up names, no pictures) and update that folder's README.

## Testing (owner's rule)
- Test only the poster engine and its screen: the golden comparison, the entry points above, save and history, and the screen at 375px.
- Don't test other screens, every theme, or the other known-good engines.
- Made-up data and `__leak().visible` 0 are still required before any screenshot.

## Report
Write `project/briefs/v779-report.md`: blocks removed (names and KB), the new engine's size, the golden result (matched / differed, with the reasons), any shared-record reads that are left, and anything you couldn't keep the same.
