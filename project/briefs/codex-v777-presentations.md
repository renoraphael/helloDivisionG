# Brief for Codex: v777 Presentations (UI and engine, not the slide content)

From Claude Opus, 31 Dec 2026. The owner said: "777 codex, just update the UI and engine, not the presentation content itself". Opus reviews and releases. Nothing goes live without the owner's yes.

## Read first
- AGENTS.md, START_HERE.md, project/DISTRICT_PLAN.md (the owner's binding rules), project/HANDOFF.md, project/DESIGN_LANGUAGE.md.
- **Design target: `project/mockups/presentations-mockup.html`** (views `#division`, `#area`, `#player`, `#phone`). Approved by the owner on 31 Dec 2026, "approve with proposal", so build all three proposals (dashed yellow outline) too:
  1. **Data age warning:** when the newest membership list is more than 3 days old, show the yellow note in the right panel with a link to Data. It's information only and never blocks Present.
  2. **Skip a slide for this showing:** switches in "In this showing", all on by default. Skipped slides are left out of Present and dimmed in the strip. Nothing is saved: the deck resets on the next visit, and exports always contain the whole deck. The slides themselves don't change.
  3. **Presenter view:** a button that opens a second browser window for the projector, showing only the slide. The laptop shows the current slide, the next one and a clock, and the two stay in step. If the browser blocks the second window, say so and present normally.
- It shares its family with the approved Meetings mockup, `project/mockups/meetings-mockup.html`, view `#slides`.

## What it covers
The Presentations screen (sidebar Tools → Presentations, `#presentation-tab`) and everything it opens:
- **The deck launcher.** Today this is v749 (`deployment/app-patches/v749/launcher.js` and `launcher.css`): one card per deck. Decks: Situation report, or "Area Gx update" for an Area Director; District Officer Training; App promo. The toolbar deck menu shows the same decks.
- **The full-screen player.** `#presentation` overlay, `#slides`, `#presentationCounter`, plus `openPresentation()`, `buildSlides()`, `showSlide()`, `nextSlide()` / `prevSlide()`, `closePresentation()`, keyboard and fullscreen handling, and the error banner. Most of this is ChatGPT-era code, older than v500.
- **The export buttons for these decks.** PowerPoint: `exportAreaDirectorPptx`, `exportCanvaPptx`, `pptxPages`, `pptxExecSummaryV477`. Also the App promo opener (`hdgOpenPromo`) and `hdgStartDeck`.

## What "UI and engine, not content" means
- **Rebuild the screen and the player, to the mockup.**
  - Launcher: the Slides-view layout. That's a deck list or cards on the left, a big preview of the chosen deck on the right, then Present and Export. Add a slide list (thumbnails) for the chosen deck.
  - Player: new controls (prev / next, slide counter, slide list, fullscreen, close) in the v751+ design language: icons first with hover labels, pill buttons. Delete the old markup, CSS and JS you replace. Don't add another layer on top.
- **Clean up the engine.** Rewrite how decks are put together, shown, moved through and exported, as clean code. That means: one list of decks (as v749 already does), one way to build a deck's slides, one player, and the error handling.
- **Don't change the content.** Every deck keeps the same slides in the same order, with the same words, numbers, charts and colours. The slide builders (the `presentation*`, `*Slide`, `*Deck`, `slide*` functions that draw a slide's inside) are called, not rewritten. Only move or wrap them if the new engine needs that, and the output must be identical.
- **Out of scope:**
  - The club meeting slides (`openClubPresentationMode`, `renderClubPresentationSlide`, `exportClubMeetingPresentationPptx`) belong to Tools → Meetings, rebuilt in v773. Leave them alone, unless they share the player code; in that case they must keep working exactly as now.
  - The Community calendar PPTX (`exportCommunityCalendarPptx`).
  - Anything in `deployment/known-good/`.

## Who sees what
Keep today's rules. An Area Director gets only their Area's deck (no Training, no promo). The Division Director and maintainer get all three.

## Base and versions
- Branch `codex/v777-presentations` from `origin/main`, which holds v776 (live).
- Sonnet builds v778 (the final sweep) at the same time. Touch only Presentations, so both patches apply on top of each other. Sonnet has been told to leave the Presentations code alone.
- Patch-folder pattern:
  - `deployment/app-patches/v777/` holds the css and js;
  - `deployment/app-patches/make_v777.py <input> <out>` uses `swap()`, and each asserts exactly one match;
  - the title goes from `v776` to `v777`, and `v776-community` to `v777-community` when `__HDG_APP_RELEASE__=` is present. Accept v776 or v778 as input titles.
- Build inputs, both read only (they embed real member records):
  - offline: `/private/tmp/claude-501/s/137749795439/scratchpad/rel776/HelloDivisionG_v776.html`
  - website: `/private/tmp/claude-501/s/137749795439/scratchpad/rel776/base/v776-community.html`
- Commit patch files only:
  - never commit generated HTML, member data, photos or secrets;
  - the PNG base64 check must find nothing;
  - don't touch `docs/`, Supabase, releases, Downloads or production;
  - push your branch when done.

## Test (only this screen)
- Use made-up data only. Run `__prep()` first and check `__leak().visible` = 0 before any screenshot.
- **Content unchanged:** for each deck, count the slides and take each slide's text before your change (v776) and after. They must match exactly, for the Division Director and for one Area Director. Report the counts only.
- **Player:** open each deck, go forward and back with the buttons and the arrow keys, jump from the slide list, use fullscreen, close with Escape.
- **Export:** each PowerPoint export makes a file with the same number of slides as before.
- 375 and 1280 wide, no sideways scroll. Phone: the player is usable with swipe or the buttons.
- No WhatsApp parser tests, and don't recheck `deployment/known-good/`.

## Report
List the files changed, the checks you ran (counts only, no member data), the screenshots' paths, and anything left out or left for a decision. Write it to `project/briefs/v777-report.md` on your branch.
