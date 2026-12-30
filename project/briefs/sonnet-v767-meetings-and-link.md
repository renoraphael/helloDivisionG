# Brief for Sonnet: v767 Tools → Meetings, finish v766, then link v766–v769

From Claude Opus, 31 Dec 2026. The owner asked Sonnet to finish v766's open items and build v767 together, then link all four builds into one tested chain. Opus reviews and releases. Nothing goes live without the owner's yes.

## Read first
- AGENTS.md, START_HERE.md, project/DISTRICT_PLAN.md (the owner's binding rules), project/HANDOFF.md, DESIGN_LANGUAGE.md.
- Mockups:
  - `project/mockups/community-mockup.html`, tab `#meetings`: the approved Tools → Meetings screen.
  - `project/mockups/meeting-sheet/index.html`: the approved meeting details sheet (club meeting, special meeting, delete confirm, online club on phone). The owner approved it with its proposals.

## Base and branches
- Start from `claude/v769-review` (42944fc). It holds v768 (Codex, reviewed) and v769 (Codex, reviewed, plus Opus's Projects pill fix).
- Your branch: `claude/v767-meetings`. Patch-folder pattern: `deployment/app-patches/v767/` plus `make_v767.py <input> <out>`. Each `swap()` asserts exactly one match. Title `v766` → `v767`, and `v766-community` → `v767-community` when `__HDG_APP_RELEASE__=` is present (see make_v768.py).
- Build input: `~/Downloads/HelloDivisionG_v766.html`. Read it only; it embeds real member records. Test only after `__prep()` with made-up data, `__leak().visible` = 0.
- Commit patch files only. Never commit generated HTML, member data, photos or secrets. The PNG check from the other briefs must find nothing. Don't touch `docs/`, Supabase, releases or production.

## Part 1: v767 Tools → Meetings
- The Meetings tab leaves Community and becomes **Tools → Meetings**. Sidebar Tools order: Presentations · Meetings · IG calendar · Club posters. No separate Timer item.
- The screen, per `#meetings`: roster paste or new from the schedule; a meeting records list; a meeting header with 3 steps; Agenda / Table Topics / Slides / Timer & Ballot cards; the roles list, meeting order and prepared speakers.
- **Reuse, don't rewrite** the WhatsApp parser, agenda builder, meeting timer and ballot. Their known-good copies are in `deployment/known-good/`. Wrap them in the new screen; don't change their code. Because you don't change them, don't run the WhatsApp parser tests.
- Expose one function to open a meeting by club and date. Community calendar club meetings and the next-meeting card call it.
- Roles: members can't sign up yet. Show filled and open roles from the pasted roster, plus "Copy roster back to WhatsApp", which marks the open roles. No sign-up that saves data.

## Part 2: finish v766 (goes into v767)
1. **Meeting details sheet.** Replace the old Community calendar event pop-up with the approved sheet. Keep v766's red delete bin and its rules (special meetings only; Area Director only for their own area; members refused). Club meetings get an "Open in Meetings" action that uses the Part 1 function. Online-only clubs never show a venue, city or map; show the meeting link instead.
2. **.ics time zone.** When a club listing gives no time zone, Find a club's .ics must use the club's own zone (WIB or WITA, from its Area/city), so it doesn't import an hour off.
3. **Phone 375 check** of the v766 Community tabs (Calendar month/week/list/map, Find a club, Recognition, Leaders) on the final build. Fix only what's broken.
- Leave the IG calendar and slides on the old time reader, as now.

## Part 3: link all
- Chain v766 → `make_v767.py` → `make_v768.py` → `make_v769.py`. The v768 and v769 builders accept a v767 title already.
- **Watch for this:** make_v768.py swaps the line `if(record&&selectCommunityAgendaMeeting(record.id))showCommunityPanel('agenda');` so the poster screen returns to the Agenda. If v767 moves or changes that line, update make_v768.py on your branch so it returns to **Tools → Meetings** instead, and say so in your report.
- Test only the links between the builds:
  - Club posters → "Open meeting in Agenda" lands on the right meeting in Tools → Meetings;
  - a Community calendar club meeting → meeting sheet → Open in Meetings;
  - the v769 input sheets that Meetings uses open, save and close;
  - the old Community → Posters and Meetings entry points still land somewhere sensible.
- The chained offline file should come out titled v769.

## Testing (owner's rules, binding)
- Test only what you built or linked. No sweeps of other screens, every theme or untouched exports.
- Don't check anything in `deployment/known-good/` unless your change touches its code.
- Desktop 1280 and phone 375 for the Meetings screen and the meeting sheet. Leak must be 0. Use the built-in browser pane, never Chrome or windows on the owner's screen.
- Keep the report short. List what you didn't test.

## Hand back
- Push `claude/v767-meetings`. Report the commits, the chain command, what passed and what you didn't test. Don't release.
