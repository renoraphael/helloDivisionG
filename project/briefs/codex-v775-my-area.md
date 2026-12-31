# Brief for Codex: v775 My Area (Area Director home)

From Claude Opus, 31 Dec 2026. The owner approved the mockup with both proposals and said: "Approve, give it to codex to do this part". Opus reviews and releases. Nothing goes live without the owner's yes.

## Read first
- AGENTS.md, START_HERE.md, project/DISTRICT_PLAN.md (the owner's binding rules), project/HANDOFF.md, project/DESIGN_LANGUAGE.md.
- Mockup: `project/mockups/my-area-mockup.html` (desktop and phone; made-up names). Open it in a browser.

## What it replaces
- `#ad-home`, the screen an Area Director sees first (sidebar "My Area", `renderAreaDirectorHome()`). It is still the old ChatGPT-era screen. Replace it, and don't patch the old one.
- Remove the "Simplified / Full" choice everywhere. There is now one My Area screen.
  - The top bar toggle: `#emyViewToggle`, `setAdViewMode()`, from `deployment/app-patches/v751/topbar.html`.
  - The Settings row "Area Director home": `deployment/app-patches/v754/settings.js`, line 137.
  - Ignore a saved `adViewMode` value quietly.
- The Area Directors page (`#area-overview`, v765) stays the detail view. My Area links to it.

## Base and versions
- Branch `codex/v775-my-area` from `origin/main`, which holds v773.
- Sonnet is building v774 (the database app side) at the same time. Touch only My Area, the toggle and the one Settings row, so your patch also applies on top of v774. Don't change the data loading or saving code.
- Patch-folder pattern:
  - `deployment/app-patches/v775/` holds the css and js;
  - `deployment/app-patches/make_v775.py <input> <out>` uses `swap()`, and each asserts exactly one match;
  - the title goes from `v773` to `v775`, and `v773-community` to `v775-community` when `__HDG_APP_RELEASE__=` is present. Opus renumbers the base at release.
- Build inputs, both read only (they embed real member records):
  - offline: `/private/tmp/claude-501/s/137749795439/scratchpad/rel773/HelloDivisionG_v773.html`
  - website: `/private/tmp/claude-501/s/137749795439/scratchpad/rel773/base/v773-community.html`
- Commit patch files only:
  - never commit generated HTML, member data, photos or secrets;
  - the PNG base64 check must find nothing;
  - don't touch `docs/`, Supabase, releases, Downloads or production;
  - push your branch when done.

## Build to the mockup
- **Look:** the Overview look (v752 `overview.css`, v764), with the Area Directors data (v765 `area.js`) for the signed-in AD's own Area only.
  - Keep the colourful look: coloured status tiles and per-type icon colours.
  - Use the Area colour for the Area badge and the club edges.
- **Banner:**
  - the greeting, an outlined Area badge with the time zone, and a one-sentence summary;
  - 3 headline numbers;
  - the Area health dial, using the same five parts and weights as Division health in `v752/health.js`, counted for this Area. Tapping it shows the five parts. Reuse that code; don't copy the formula.
- **4 goal cells:** Dues, Success Plans, Round 1 and Round 2. Each has per-club blocks (green done, blue close, hollow still needed) and one pill.
- **This week:** Late / This week / Coming up, with one action each. It lists visits due, tasks assigned to the AD, club meetings, TLI and contests, all from data the app already has.
- **Clubs to watch:** at most 3, each with a reason line and 10 DCP squares.
  - Proposal 1: a WhatsApp icon to the club President, shown only when the phone is known.
- **Your clubs:** members, next meeting and a renewals bar.
  - Proposal 2: a "Since your visit" line per club, from existing visit-report data. Leave the line out when the club has no report.
- **Top icons:** visit report, full Area view (`#area-overview`), calendar, Meetings and notifications. Use icons first, with hover labels (DESIGN_LANGUAGE.md button rules).
- **Phone:** one column, goal cells 2×2, bottom bar as in the mockup.
- **Who sees it:** the maintainer and Division Director don't have an Area. Show them an Area picker (G1–G4) at the top, defaulting to G1. An Area Director always sees only their own Area.
- Text floor is 13px, but smaller is fine when the reason is clear. No sideways scroll at 375 or 1280.

## Test (only this screen)
- Use made-up data only. Run `__prep()` first and check `__leak().visible` = 0 before any screenshot.
- Check:
  - an Area Director of G1 and of G3;
  - the Division Director with the picker;
  - a club with no visit report;
  - a club with no President phone;
  - 375 and 1280 wide.
- Check that the Simplified / Full toggle and its Settings row are gone, and that nothing else in Settings moved.
- No WhatsApp parser tests, and don't recheck `deployment/known-good/`.

## Report
List the files changed, the checks you ran (counts only, no member data), the screenshots' paths, and anything left out or left for a decision.
