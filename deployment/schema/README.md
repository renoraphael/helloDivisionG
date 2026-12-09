# Database structure and the test project

- `000_baseline.sql` and `001_member_community.sql` hold the production structure as of v645 (tables, constraints, functions, views, row-level security, policies, grants, auth trigger, private bucket). Structure only: no records.
- The Free synthetic test project is `oenawxeckerazwhvlpse` (Hello Division G Synthetic Test, Singapore). It was bootstrapped with schema 000–020 and populated with invented accounts, clubs, and app fixtures.
- Apply 000 and 001 only to a fresh test project. Numbered migrations reach production through a separate owner-approved release after the access suite and a permission diff pass (project/DISTRICT_PLAN.md rules 28–31). Verify project refs before running SQL:
  - **Singapore production** `ovmdhkrkogivlvjnbqpj` (`ap-southeast-1`) is **Hello Division G**.
  - **Singapore synthetic test** `oenawxeckerazwhvlpse` (`ap-southeast-1`) is **Hello Division G Synthetic Test**.
  - **Paused Seoul fallback** `bhbgusdxqbjwsdlzhurb` (`ap-northeast-2`) is **Hello Division G (Seoul, retired)** and is never a deployment target.

## Running the access tests

```bash
export SUPABASE_CLI=/path/to/supabase     # logged-in Supabase CLI
python3 deployment/tests/setup_test_project.py   # synthetic accounts and data; safe to re-run
python3 deployment/tests/access_matrix.py        # exit code 1 if any access check fails
python3 deployment/tests/legacy_copy_check.py    # Division G copy and comparison on a synthetic record
python3 deployment/tests/retention_check.py      # clean-up of full copies; re-run setup afterwards
python3 deployment/tests/club_import_check.py    # club CSV import on synthetic rows; re-run setup afterwards
```

## Files after the baseline

| File | What it adds | Where |
|---|---|---|
| 002_foundation.sql | Per-record tables, scoped access, roles with terms, edit history | test; **production, applied 21 November 2026** |
| 003_quiet_stale_saves.sql | Late saves of the shared record are set aside quietly (fixes the hanging save) | test; **production, applied 21 November 2026** with the owner's approval |
| 004_quiet_record_edits.sql | Late per-record edits: unchanged fields saved, late values set aside | test; **production, applied 21 November 2026** |
| 005_legacy_copy.sql | Copy a division's shared record into the new tables, and compare | test; **production, applied 21 November 2026** |
| 006_error_reports.sql | Error reports for the maintainer, grouped and scrubbed | test; **production, applied 21 November 2026** |
| 007_releases.sql | Release list, current file per channel, one-step rollback | test; **production, applied 21 November 2026** |
| 008_retention.sql | Clean-up: late copies after 7 days, revision history keeps the last 10 saves | test; **production, applied 21 November 2026** with the owner's approval |
| 009_club_directory.sql | Club directory import: public club information, dashboard figures per date, private checking notes | test; production structure applied 21 November 2026 (no rows imported yet) |
| 010_temporary_access.sql | Temporary access while a division is set up: provisional people, access mode `setup`, `hdg_my_context` | test; **production, applied 21 November 2026** |
| 011_division_council.sql | Division council role with a title: read-only across its division, editing by exception (`hdg_grant_role_edit`); titles in the leadership directory | test; **production, applied 23 November 2026** |
| 012_district_team_directory.sql | District team members (with titles) in the leadership directory; still no member records | test; **production, applied 23 November 2026** |
| 013_division_releases.sql | Release slots for division apps (channel `division` + division code), download only for that division's leaders, launcher routing | synthetic tests only; **do not release** (27 November 2026 decision) |
| 014_division_community.sql | Data a division app receives at sign-in (`hdg_division_community`): clubs, DCP goals, officers, leaders, agenda names in read scope; no emails | synthetic tests only; **do not release** (27 November 2026 decision) |
| 015_meetings.sql | One record per club meeting under its meeting code (agenda, timer times, typed-in ballots, Table Topics names, first download); role takers from that meeting's agenda (Timer, Ballot Counter, TTM, Toastmaster) matched by name, unique names only, from the day before to the day after; one phone ballot per meeting; voting links work whoever published them | test; production 25 Nov 2026 (owner approved) |
| 016_meeting_rights.sql | Per-meeting rights (owner decision 25 Nov 2026): all club officers edit; the Toastmaster of the Meeting edits the whole agenda; every role taker (any role, speaker, evaluator) fixes their own line; club members see club meetings, sign up for empty roles or a new speaker line; on the day any role taker or club member saves times, Table Topics and adds ballots (results only for leaders, Ballot Counter, Toastmaster); others' agenda changes are trimmed, never merged | test; production 25 Nov 2026 (owner approved) |
| 017_club_exco.sql | Clubs manage their own Exco (owner decision 25 Nov 2026): any current officer of a club (and its leaders) gives a seat to an active member of the club, effective at once; officer list imports apply only to seats not changed by the club or a leader on or after the list date; seats missing from a newer list are vacated; hdg_roles gets source and source_at | test; production 25 Nov 2026 (owner approved) |
| 018_member_import.sql | Toastmasters member list into hdg_people and hdg_memberships: leaders of the club only, city only (other row fields refused), member ID match, hand-corrected fields kept and reported, newest list wins per club, snapshot marks missing members past, undo of a club's latest import, conflict choice | test; **production, applied 26 November 2026** (owner approved) |
| 019_district_imports.sql | Imports for clubs outside Division G (owner decisions 27 Nov 2026): hdg_import_clubs lists every club with whether the leader may import it; a division's imports open only when the maintainer opens them (hdg_set_division_import, after PDPA); the 017/018 import functions move behind that check; Division G open | test; **production, applied 28 November 2026 in Singapore** |
| 020_privacy.sql | Versioned privacy notice, self-service export and profile clearing, maintainer correction and deletion requests, retention and per-account onboarding | **production, applied 28 November 2026 in Singapore**. Notice approval pending |
| 026_ballot_codes.sql | Anonymous five-character lookup, stable publish codes and private lookup throttling | synthetic test; production, applied 30 November 2026 |
| 027_speech_records.sql | Speech records per member across clubs (owner request 6–7 Dec 2026): hdg_speeches tied to member ID, club and meeting series ('' = main meetings; each series such as Canggu keeps its own roster); saved meetings write them by trigger (placeholders skipped, education slot 0, officer-linked person and cancellation kept); erasure turns names into "Former member"; hdg_my_speeches, hdg_club_speeches (club officers and leaders; per roster), hdg_speech_history (agenda suggestions), hdg_update_speech, hdg_add_my_speech / hdg_delete_my_speech, hdg_import_club_speeches (roster sheets, never over meeting-written rows) | test; **production, applied 7 December 2026** (owner approved) |

The setup script writes the synthetic test passwords and the test project's publishable key to `local-data/test-project.json` (git-ignored). The test scripts default to the synthetic Singapore project. An optional `HDG_TEST_REF` override must name a separate synthetic project. Both production refs are rejected.

Production note (21 November 2026): 002 resets all function grants in `public` and re-grants the app's own. Supabase's helper `public.rls_auto_enable()` lost its `anon` grant and was restored by hand (`grant execute on function public.rls_auto_enable() to anon`); afterwards all 81 existing permissions matched a snapshot taken before. Repeat that check whenever 002-style grant resets are applied.


## Privacy and onboarding release

- Production rollout on 28 November 2026 verified the overnight encrypted backup from 07:12 WITA and the Docker practice restore (69 matching tables, including Auth). The migration rehearsal rolled back before application.
- Migration 020 added 30 permission entries. Existing grants, row-level policies, column grants and default privileges were unchanged. Thirteen new public RPCs granted EXECUTE to authenticated and service_role. The nine private functions, seven private tables, and retention-run sequence are owner-only. No anon or PUBLIC grant was added by migration 020.
- Cron installation added 17 managed permission entries without changing existing permissions. Supabase's nine object-level PUBLIC ACLs in the new cron schema are unreachable by anon or authenticated because neither has schema USAGE. The nightly job runs as postgres.
- Production probes under the authenticated role used the existing account identities for a leader, an active member and the sole maintainer. The exports were account-scoped, the active member's deletion request was rejected, and only the maintainer could see either queue. The probes rolled back and logged no individual data. The notice is still unpublished.


- Publish approved notice text through `hdg_publish_privacy_notice` with a new immutable version. The launcher reads the current notice at sign-in, and each acceptance gets its own timestamp.
- A tutorial reads `hdg_my_context` for `accessMode`, current `roles` with scope, and `onboardingSeen`. It calls `hdg_mark_onboarding_seen` with a stable step ID when shown.
- `deployment/privacy-cron.sql` registers one pg_cron job for 02:30 Singapore/Bali time. Install it in the synthetic project before the access matrix. Production activation was approved on 28 November 2026. The first run started and finished at 2026-11-28 07:33:43 WITA. Count erased was 0.
- Deletion is serialized against membership changes, and the 12-month calculation uses the latest membership end. Existing records without enough evidence to determine an end date are excluded until reviewed. Historical officer seats and normalized individual awards keep their history with the display name “Former member.”
- The retention log contains only timestamps, run status and the total erased count. Roster corrections are private cases available to their requester through self-export and to the maintainer through Reports. They never enter the application error report feed.
- The current per-record export does not include legacy Division G backups, private HTML or unstructured historical awards and meeting notes. A known legacy identity match flags exports and blocks completion or automatic erasure. The legacy cutover and archive remediation require separate review before describing the export or deletion as complete for those records.
- The separate Division K app is retired. Keep Division K imports closed until the owner approves and publishes the notice. Migration 020 additionally requires a current notice and an enabled retention job before a maintainer can open a new division.

## Short ballot codes (026)

- `POST /rest/v1/rpc/hdg_open_ballot_by_code` accepts `{"p_code":"K87YH"}` with the project's publishable API key. It can be called signed out. It returns `{"token":"<ballot UUID>","title":"<ballot title>","choices":{"prepared":[],"evaluation":[],"topics":[]}}` or JSON `null`. Nonempty categories contain `{"id":"<candidate ID>","name":"<display name>"}` objects. Use the token with the unchanged `hdg_cast_ballot` RPC and the existing anonymous voter ID.
- `hdg_manage_ballot` returns `code` at the top level next to `token`. Open ballots at migration receive a code. Other ballots get one when published. Updating candidates or reopening keeps that same code. Codes look up only open, unexpired ballots.
- The alphabet is `23456789ABCDEFGHJKMNPQRSTUVWXYZ`. Five characters, stored uppercase and matched case-insensitively. A reservation lasts for the life of the retained database row.
- The fixed one-minute budget permits 30 well-formed lookups per source bucket and 600 total. The Supabase edge IP identifies the bucket, using a /64 for IPv6 and a shared fallback for missing headers. Only a salted digest and counts are stored for the current window. Throttled, incorrect, closed and expired lookups return the same null.
- The web and iPhone code forms need a connection to resolve a new code. Existing local vote queues and duplicate prevention are keyed by the returned token. The ballot code is never used as a voter identifier.
- Synthetic project first. For an approved production rollout, stage the schema before publishing the ballot page and protected v671 Leader build. Keep the previous app artifacts. If rolling back code access, restore the previous clients and revoke execution of the new lookup RPC. Existing UUID links, ballot state and votes stay available.

## Daily DCP refresh (028)

The database fetches the public District 87 Club Performance report from a fixed URL and saves only Division G club numbers and aggregate figures. The reader is `public.hdg_dcp_report()`. It returns the source date, month, year and a club-number map for the existing web display. Only the private scheduler can fetch or replace the snapshot. The previous snapshot survives a failed fetch, an older report or missing clubs.

On an approved rollout apply 028, run `select hdg_dcp_private.refresh()`, verify the source date and coverage, then apply `deployment/dcp-cron.sql` for 18:00 Singapore and Makassar time. Inspect `cron.job_run_details` for the result. To stop the refresh use `select cron.unschedule('hdg-dcp-daily')`. The parser checks the 2026–27 goal structure and requires review for the next program year.

## Official CSP column (029)

The daily Division G report includes `cspSubmitted`, taken from the official club row’s CSP column. Only Y and N are accepted. An unexpected value rejects the report and the previous verified snapshot remains available. This migration replaces the existing private parser and refreshes the report in the same transaction. Reader permissions and the daily schedule are unchanged.
