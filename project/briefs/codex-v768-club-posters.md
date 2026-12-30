# Brief for Codex: v768 Tools → Club posters

From Claude Opus, 30 Dec 2026 (updated after the v766 release).

The owner's split (30 Dec):
- Codex builds **v768 Club posters only**, a mostly-UI job.
- v766 Community is live (Sonnet). Sonnet builds v767 Tools → Meetings next.
- The owner starts Codex themself.
- Opus reviews everything and releases only with the owner's yes.

## Read first
- AGENTS.md, START_HERE.md, project/DISTRICT_PLAN.md (the owner's binding rules), project/HANDOFF.md, project/DESIGN_LANGUAGE.md.
- Mockup: `project/mockups/community-mockup.html`. It shows the Tools group in the sidebar.
- The layout to copy is today's **IG calendar** screen (sidebar Tools → IG calendar, `#ig-schedule`), which Codex built in v762. Its approved mockup is `project/mockups/ig-calendar-mockup.html`.

## Base and versions
- Branch `codex/v768-club-posters` from `origin/main` at `3e0fef0`. That is the live v766.
- Use the patch-folder pattern:
  - `deployment/app-patches/v768/` holds the css and js;
  - `deployment/app-patches/make_v768.py <input> <out>` uses `swap()`, and each asserts exactly one match;
  - set the version to v768 in the title and community name.
- Test input: `~/Downloads/HelloDivisionG_v766.html`. Read it only; it embeds real member records.
- **Sonnet is changing Tools → Meetings at the same time** (v767). So that your patch still applies on top of their builds:
  - Patch only the poster code, the sidebar Tools group and your new view.
  - Do **not** edit the `community-tabs` bar, `showCommunityPanel()`, the v766 Calendar, Find a club, Recognition or Leaders code, the Meetings or Agenda code, or anything in `deployment/known-good/`.
  - Leave the old Community → Posters tab button where it is. Opus removes it at release.
- Commit patch files only:
  - never commit generated HTML, member data, photos or secrets;
  - no embedded PNG pictures: grepping the repository for the PNG base64 start (iVBOR then w0KGgo, written as one word) must find nothing;
  - do not touch `docs/`, Supabase, releases, Downloads or production;
  - push your branch when done; Opus reviews, merges and releases.

## The job
1. **New sidebar item Tools → Club posters** (`#club-posters`), placed after IG calendar.
   - The Tools group reads: Presentations · IG calendar · Club posters.
   - Meetings is added later in v767.
   - Use a poster icon in the same 24px outline style as the other sidebar icons.
   - It is a full screen with the v751 shell, the same as IG calendar: crumb, title and icon buttons in the header.
2. **Move today's poster generator into that screen.**
   - Today it renders in Community → Posters through `renderPosterGenerator(true)`, with `posterState()`, `refreshPosterEditor`, `captureCurrentPoster`, `savePoster`, `clubPosterBrand`, `clubPosterContact` and `adoptAgendaInPoster`.
   - Render the same generator into the new screen. Don't rewrite the poster drawing.
3. **Restyle to the IG calendar layout:**
   - **Left, settings:**
     - Club (menu with the club colour dot; Division G short names);
     - Meeting (the meeting records the generator offers today);
     - poster type as picture buttons, if there are 2–4 types, otherwise a menu;
     - theme and photo controls as today;
     - yes/no options as switch rows.
   - **Middle:** a large live poster preview on a neutral backdrop, with 4:5 / 1:1 (or whatever sizes exist today) as a segmented choice.
   - **Right:** caption text, if the generator makes one, with a copy icon. If it doesn't make one today, leave the column out. Don't invent a caption engine.
   - **Header icon buttons**, icons first with hover labels: download PNG, save, and "open this meeting in the agenda" (`openPosterMeetingInAgenda`), plus any export that exists today.
4. **Keep every entry point working:**
   - `openCurrentMeetingPosterV725()` from the agenda, and every other caller of `showCommunityPanel('poster')`, must open the new screen with the same club and meeting already chosen;
   - the IG schedule code that calls `renderPosterGenerator(false)` must keep working.
   - Change only the poster side of these calls: wrap or replace the function body, but leave the callers as they are.
5. **Phone 375:**
   - settings first, then the preview at full width, then the caption;
   - header icons stay in the header;
   - 44px touch targets;
   - no sideways scroll.
6. **Members:** if members can make posters today, they still can. If not, they still can't.

## Testing (owner's rule, 30 Dec 2026)
- Test only what the Club posters screen does: opening it, choosing club and meeting, the preview, download and save, and the rewired entry points.
- Do **not** test, open or sweep other screens, every theme, or the saved parts in `deployment/known-good/` (WhatsApp parser, agenda builder, meeting timer, ballot, poster generator). The poster generator is the exception only where your change touches its code; then compare one downloaded PNG with v766's.
- Made-up data and `__leak().visible` 0 are still required before any screenshot.

## Binding UI rules
- **Screens first.** Add no new saved fields, storage keys or database changes. If something needs new data, leave it out and list it.
- **Colours have meaning:**
  - status: green done, blue close, yellow draft or behind, red overdue, dashed still to do;
  - Area colours G1 #7CC0EA, G2 #E58A99, G3 #9FD3B8, G4 #F2C48D appear only as left edges and outlined badges, never as fills;
  - club colours exist for Division G clubs only and are used only for the club dot.
- **Buttons** are icons first with hover labels, in the buttons v2 sizes:
  - L 40 / M 34 / S 28px on desktop;
  - 44 / 38 / 30px on phone.
- **Icon squares** are outlined, with no dark fill.
- Use the app's design tokens only, no new hex colours. Text is 13px for body, labels and fields; 11–12px is fine for compact marks and badges whose meaning is clear.
- Club numbers have no leading zeros.
- Online-only clubs show the meeting link, never a venue or city.
- Don't restyle the posters themselves. The poster artwork and club brand stay exactly as today.
- **Screenshots:**
  - Take them only after `__prep()` has loaded synthetic data and `__leak().visible` is 0.
  - Use desktop 1280 and phone 375, the new screen only.
  - Never open test windows on the owner's screen.

## Report to Opus
- Branch and commit.
- Console errors on a clean load, and the leak count.
- Desktop and phone screenshots of the new screen, plus a downloaded poster PNG compared with the same poster made from v766. They must match.
- A list of every caller you rewired.
- Anything you left out because it needs new data.
