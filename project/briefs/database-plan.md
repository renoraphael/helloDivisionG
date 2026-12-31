# Database plan: moving Division G off the one big record

Written by Opus, 31 December 2026, for the owner's approval. Nothing in here has been built or run on production yet. The project rules (project/DISTRICT_PLAN.md) still apply, especially rules 28–33: try every change on the test project first, run access tests before every release, keep the old record untouched until the new one is proven equal, switch over only with the owner's yes, and keep a one-step way back.

## Where we are today

- **Leader data** for all of Division G is one shared record (`hdg_sync_state`, division G), revision 141 on 30 Dec 2026. Every leader downloads all of it when they sign in, and saves the whole thing back.
- About 2.8 MB of the record is the data itself, and the table takes 14 MB with its history. The biggest parts:

  | Part | Size | What it is |
  |---|---|---|
  | `database.assets` | 1.6 MB | embedded pictures (team photos, logos, poster images) |
  | `database.reports` | 390 KB | 16 AD visit reports |
  | `database.agendaTemplateLibrary` | 362 KB | 10 agenda templates |
  | `database.memberships` | 138 KB | 277 memberships |
  | `database.district87Profiles` | 51 KB | the District 87 club profiles |
  | `database.exco` | 49 KB | 111 officer seats |
  | `database.meetingAgendaRecords` | 42 KB | 24 saved meetings |
  | `database.clubs` | 27 KB | 16 Division G clubs |

- **Per-record tables already exist** and the member app already uses them: clubs (130, all of District 87), people, memberships, roles, meetings, speeches, alignment per year, areas, divisions, import freshness, TLI attendance. Access rules per role are in the database (002 onward).
- **Test project:** a separate synthetic test project and access tests (`deployment/tests/access_matrix.py`) exist. The last run was 440/450, with 10 failures in other areas that still need a look.

## Why change it

1. **Speed:** every sign-in downloads the whole 2.8 MB record, and over half of that is pictures.
2. **Safety:** two leaders saving at the same time save the whole record. The quiet late-save rule (003) keeps the newer copy, but it works on the whole record, not per club or per person.
3. **Growth:** one record per division doesn't scale to Division K and District 87, and an Area Director's access can't be limited inside one shared record.

## The stages

Each stage is its own release, tried on the test project first, with access tests and a way back. The app keeps working throughout.

1. **Fix the access tests first.** Get `access_matrix.py` to 450/450 on the test project (or decide which of the 10 are out of date), so every later stage has a working safety net.
2. **Pictures out of the record.** Move `database.assets` (1.6 MB) to private storage files, one per picture, loaded only when a screen shows them. This cuts the sign-in download by more than half. It's low risk, because pictures don't change often and nothing else depends on how they're stored.
3. **Visit reports and agenda templates into their own tables.** These take about 750 KB together. Visit reports become one record each, visible to the Division Director and the Area Director of that Area. Agenda templates become one record each, with club-owned templates kept to their club (rule 22).
4. **Leader screens read and write the per-record tables.** Clubs, memberships, officer seats and the District 87 profiles move from the shared record to the tables the member app already uses. Each save changes only the record it touches and records who and when (rule 12). The late-save rule works per field (rule 33), so two leaders editing different clubs never touch each other's work. This is the biggest stage, so it's done one screen group at a time: Directory first, then Overview and Area Directors, then the rest.
5. **Meetings, ballots and the waiting list.**
   - Saved meetings, timer logs and ballots go to one record per meeting (`hdg_meetings` already exists).
   - The in-app ballot screens are rebuilt at this stage.
   - Also here: migration 033 (website "Remind me later" and dashboard task notes), the "Unsynced edits" pill for every role, role sign-up for members, club contest Held / Not yet / Not holding, and TLI registrations.
6. **Sign-in speed stage 3.** With data in tables, the app downloads only what changed since its last visit. The app file is also cached in pieces, so a new release downloads only the changed parts. Built 31 Dec 2026 on branch claude/db-stage6-chunks (see HANDOFF); not live yet.
7. **The switch.** Once the tables match the shared record and you approve, the leader app stops writing to the shared record. The record stays untouched as a read-only backup, and switching back is one step (rule 31).
   Owner's choices, 31 Dec 2026: (a) the 7 May–June 2026 meetings of the G3 club with no 2025–26 Area are deleted, not copied (the read-only record keeps them); (b) add Area Secretary and Immediate Past Division Director as roles with no extra access and copy those two entries; the owner names the G2 Area Director; (c) move all ~30 small sections (sources, import history, name aliases, education catalogue, meeting tool settings, app settings) into tables, so nothing still depends on the shared record. Before the switch, copy the shared record into the tables again, since leaders keep editing it until then. Database side built 31 Dec 2026 (040, test project only; see HANDOFF).

## Who does what (proposal)

- **Opus:** designs each stage, writes and applies the database changes (test project first, then production with your yes), runs the access tests, reviews every build and releases.
- **Sonnet:** the app-side changes that read and write the new tables. It already builds the screens that touch saved data.
- **Codex:** a read-only second-opinion review of each database change before it goes to production.

## Not in this plan

- Division K data. That still waits for your call with the Division K Director and for the PDPA work (rule 4).
- Moving members from v746. That happens after stage 4, when the member and leader apps read the same tables.
- The iPhone app. It's adapted after the switch (it still reads the shared record).
