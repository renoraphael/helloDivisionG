# v484 synthetic browser checks

The fixture contains synthetic people and a public club identifier. The browser checks were run against the private connected build with all production Supabase endpoints intercepted by a local test transport. They check 17 behaviors, including all 84 poster SVG combinations. Do not inject the test script into the live website: it edits its test dataset.

The generated QA HTML contains the legacy private app and is deliberately not committed. Use a private local source copy for reproducing integration tests. Real authenticated end-to-end testing is a separate owner-assisted check.

## v487

The v487 suite adds poster control, title/subtitle, address, optional registration, fee and featured-person checks. 26/28 pass on the supplied source: the two failures document existing fee omissions in four layouts and long-contact truncation in Split editorial. All 17 cloud integration regressions pass. The app source was preserved rather than silently redesigned.

## v514

26/26 local browser checks passed with mocked Supabase transport, including 84 poster SVG combinations, shared saves, education/date parsing, meeting-order memory, and PNG alpha/JPEG import. Built-in app history migration remains in the private source. No production data was edited by tests.

## v727 private Projects

Build from the private v726 inputs. Set the two shell variables to the supplied
directories. The build checks all three input hashes before writing any output.

```sh
python3 deployment/app-patches/make_v727.py "$INPUT726" "$OUT727"
HDG_V727_BUILD_DIR="$OUT727" node --test deployment/tests/personal_workspace.cjs deployment/tests/v727_workspace.cjs
python3 deployment/tests/whatsapp_parser.py "$OUT727/HelloDivisionG_v727.html"
```

Open the URL printed by the parser runner and confirm **0 failed**.

In the synthetic project, run the existing TEST setup only if its fixtures or
`local-data/test-project.json` are missing. Run the database checks before the
browser walkthrough. These two scripts contact the synthetic Supabase project.
The setup script resets synthetic shared fixtures, so coordinate its use when
others are testing.

```sh
python3 deployment/tests/setup_test_project.py
python3 deployment/tests/personal_workspace_check.py
python3 deployment/tests/access_matrix.py
python3 deployment/tests/serve_v727.py "$OUT727/v727-community.html"
```

Open `http://127.0.0.1:8727/v727-community.html` in the preview browser. The server
rewrites the inline adapter to use the TEST publishable key from the ignored
config in memory. It serves only this HTML route on loopback. Use the usernames
and passwords under `accounts.admin` and `accounts.officer` in that file. Both
are approved leader accounts in the synthetic fixtures, and the administrator
also has the maintainer role. The Projects-specific database check additionally
tests real TEST identities `dd_g`, `ad_g1`, and `member`.

1. As the first leader, open Projects. It should start empty for an unused
   account. Create a project, a linked meeting with a note, an action item and a
   progress update using distinct synthetic text. Use **Sync now**, reload and
   check that all four records and their links are still present. Mark a
   repeating meeting done and check that exactly one next meeting appears.
2. Duplicate the tab so it has the same signed-in session. In one tab, use the
   browser's developer tools to go offline and edit a note. Open Sign out and
   choose **Sync now**. It should leave you signed in if sync cannot finish.
   Choose **Stay signed in**, go online and verify the edit syncs and survives a
   reload. Repeat offline with different text and choose **Discard and sign
   out**. The Projects view and sidebar link should clear in both tabs. Check
   the `pending` store under IndexedDB `hdg-personal-workspace-v1` for the first
   browser session's discarded edit before returning online. Try browser Back.
3. In the same browser tab, go online and sign in as the second leader. Check
   that the first leader's projects, notes, actions and updates are absent.
   Create a second sentinel and verify isolation in both directions. Test a
   revoked synthetic leader in a session with pending edits. The next private
   **Sync now**, foreground check or 30-second check should close Projects and
   clear its journal. Restore the synthetic approval when finished.
4. Save the example below as a local JSON file. In Projects choose **Import
   from offline backup**. Inspect the preview of one project, one meeting, one
   action item and one update. Cancel and confirm counts are unchanged. Choose
   the same file again, confirm, sync and reload. Verify the links and that the
   import choice disappears on success. Use an account that has yet to import.
5. Repeat navigation and editing at desktop and phone widths. Check normal
   generated reminders, dismiss and restore, and make one ordinary shared edit
   in the synthetic dashboard. In the browser network inspector check
   `hdg_save_web_state` sends an empty `database.tasks` and omits
   `database.workspaceV614`. Search the dashboard backup, presentation, print
   preview and global search for both private sentinel strings. Only the
   owner's Projects search should find their text.

```json
{
  "database": {
    "workspaceV614": {
      "version": 1,
      "projects": [{"id": "p1", "name": "Synthetic import project", "status": "Active"}],
      "meetings": [{"id": "m1", "projectId": "p1", "title": "Synthetic import meeting", "status": "scheduled"}],
      "actions": [{"id": "a1", "projectId": "p1", "meetingId": "m1", "text": "Synthetic import action", "done": false}],
      "updates": [{"id": "u1", "projectId": "p1", "date": "2026-12-11", "text": "Synthetic import progress"}]
    }
  }
}
```
