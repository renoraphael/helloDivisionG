# Brief for Sonnet: v773 Tools → Meetings tabs and the Community top bar

From Claude Opus, 31 Dec 2026. The owner said "Yes, v773 now". Two approved designs were never built, and v773 builds both. Opus reviews and releases. Nothing goes live without the owner's yes.

## Read first
- AGENTS.md, START_HERE.md, project/DISTRICT_PLAN.md (the owner's binding rules), project/HANDOFF.md, DESIGN_LANGUAGE.md.
- Mockups (both approved by the owner on 30 Dec 2026, proposals included):
  - `project/mockups/meetings-mockup.html`, views `#overview #agenda #topics #slides #timer`. v767 built only the Overview. v773 builds the other four.
  - `project/mockups/community-mockup.html`, the top of `#calendar` (header row and summary line).

## Base and branch
- Branch `claude/v773-meetings-tabs` from `origin/main`, which holds v772.
- Patch-folder pattern: `deployment/app-patches/v773/` plus `make_v773.py <input> <out>`. Each `swap()` asserts exactly one match. Change the title from `v772` to `v773`, and `v772-community` to `v773-community` when `__HDG_APP_RELEASE__=` is present (see make_v772.py).
- Build inputs, both read only:
  - offline: `/private/tmp/claude-501/s/137749795439/scratchpad/rel772/HelloDivisionG_v772.html`. It embeds real member records.
  - website: `/private/tmp/claude-501/s/137749795439/scratchpad/rel772/base/v772-community.html`.
  - make_v773.py must work on both.
- Test only after `__prep()` with made-up data, with `__leak().visible` = 0.
- Commit patch files only. Never commit generated HTML, member data, photos or secrets. The PNG check from the other briefs must find nothing. Don't touch `docs/`, Supabase, releases or production.

## Part 1: Tools → Meetings top bar and four tabs
- Top bar, per the mockup:
  - the breadcrumb "Division G / Tools / Meetings";
  - centred tabs: Overview · Agenda · Table Topics · Slides · Timer & Ballot;
  - on the right, a meeting picker ("● Club · Thu 2 Jan ⌄").
- The Overview tab is today's v767 screen. Keep it, and point its Agenda / Table Topics / Slides / Timer & Ballot cards and sub-buttons at the matching tabs.
- The v772 "Open agenda" / "Make agenda" button opens the Agenda tab.
- **Engines stay as they are.** The WhatsApp parser, agenda generator and PDF, Table Topics deck, slides, meeting timer and ballot keep their known-good code (`deployment/known-good/`). Re-house their controls in the new layout and restyle them; don't rewrite their logic. Because you don't change that code, don't run the parser tests or recheck the known-good files.
- **Agenda tab** (left / centre / right):
  - Left column:
    - Design: the 11 A4 layouts as a thumbnail grid, an "Auto · club" chip, and the line "11 A4 layouts · the club's own is picked first";
    - Structure: the meeting format menu;
    - Meeting order: a 3-option segmented control;
    - switches for TM / DTM before names, the Word of the Day box and the Club logo.
  - Centre: the live A4 preview.
  - Right column:
    - Export: PNG first, then PDF, Print and WhatsApp as icons;
    - "Before you print · N": the existing validation items, each with an assign / fix link that jumps to the field.
  - Proposal, "Move a block": drag a section on the preview, and the times after it shift. Build it only if it can work by changing the meeting order or section order the generator already reads. Otherwise leave it out and say so.
  - Today's roster paste and review steps stay on Overview. The Agenda tab is for designing, checking and exporting.
- **Table Topics tab:**
  - Picture board "N of 10 filled", with an 8 / 9 / 10 count switch and import, numbering and clear icons;
  - numbered picture tiles with labels, and dashed "+ picture N" tiles;
  - a right panel for the selected picture: preview, prompt, replace / move / delete icons, "Slide N";
  - "Spoken so far", fed by the timer.
  - Proposal, "Suggest prompts from the theme": only from a built-in prompt list, with no outside calls. If nothing like that exists in the app, leave it out and say so.
- **Slides tab:**
  - the slide list on the left;
  - a large preview with prev / next and "N / total";
  - the line "Text comes from the meeting; change it in Overview";
  - on the right: Present, export, a Beta pill, the Template menu, and "In this deck" switches (Agenda & roles, Speakers & evaluators, Table Topics, Timer cards).
  - Proposal, "Presenter view": build it only if the existing presenter can open a second window without engine changes. Otherwise leave it out and say so.
- **Timer & Ballot tab:**
  - Timer:
    - Prepared / Evaluations / Table Topics / Other;
    - speaker chips, plus "+ name";
    - a big clock card in the signal colour with a G / Y / R bar;
    - Pause, reset, Finish & save and the type-a-time icon;
    - "Recorded tonight" with in time / over pills and edit;
    - proposal: a full-screen colour card.
  - Ballot:
    - eye and add-person icons;
    - steps Build / Enter votes / Results;
    - categories with − / + counts;
    - an over-time Table Topics speaker struck through as "not eligible";
    - the privacy lock note.
  - The ballot keeps storing votes where it does today. Database stage 5 moves the storage later, under this screen.

## Part 2: Community top bar
- One header row:
  - the breadcrumb "Division G / Community";
  - centred tabs: Calendar · Map · Find a club · Recognition · Leaders. Map becomes its own tab; today it is the "Division Map" view button.
  - on the right: All areas / G1–G4, then WIB / WITA.
- Under it, the approved summary line: "N club meetings this week · N special meetings · ● TLI Round N <date> · ● Area contests from <date> · N meetings with open roles". It uses existing data only (open roles come from pasted rosters).
- The area filter filters the Calendar, Map and Find a club lists by Area. Leave the inner Month / Week / List switch in the calendar card. Online clubs never show a venue.

## Testing (owner's rules, binding)
- Test only what you built:
  - the four tabs and the top bar on desktop 1280 and phone 375;
  - each tab's controls reach the existing function: Agenda generate and PDF, a Table Topics picture, Slides Present, timer start / finish, ballot vote entry;
  - the Community header and summary line, and the area filter on Calendar.
- No sweeps of other screens or themes. Use the built-in browser pane only, never windows on the owner's screen. Leak must be 0.
- Keep the report short. List what you didn't test and any proposal you left out.

## Hand back
- Push `claude/v773-meetings-tabs`. Report the commits, what passed and what you didn't test. Don't release.
