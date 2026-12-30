# Claude review note — Contest Tracker v760

Reno requested the full Contests mockup, including its proposals, with the existing advancement rules intact. Please review branch `codex/v760-contest-tracker` against 8d77817. Read START_HERE.md and project/HANDOFF.md first. This is a review build only. Nothing has been deployed.

## Where the controls went

| Previous workflow | v760 |
| --- | --- |
| Category pills and progress | Top bar with International Speech, Table Topics, Evaluation and Pidato. Summary shows next event, eligible clubs with results, events needing judges and Area results. |
| Schedule, add and edit | Plus opens the shared Edit sheet. Keep a single copy of deployment/app-patches/programme when integrating v761. Select an event for details, dates, location, coverage, team and record actions. Select readiness icons for the team tab. Venue, judges, contestants and promotion use existing fields. |
| Joint events | One schedule card per event. Each Area retains its own result key and podium. District conference scheduling stays with District. |
| Club placings | Select a club for first through third or its eligibility reason. |
| Area and Division results | Drag contestants onto places or tap a name to pick a place. Select a place to change or clear it. The eraser clears the draft after confirmation. Direct board drops and tap placements still save immediately. |
| Availability and District selection | Toggle Available in the shared Edit sheet. The preview updates immediately. Save applies the edits. Cancel asks before discarding changes. Advancement skips unavailable people while keeping podium order. The District card shows representative and backup. |
| Downloads | Top bar exports a role-scoped CSV across categories and schedule. Winners poster previews and downloads the selected Division podium as a 1080 × 1350 PNG. It records the winners even if someone cannot travel. |

## Review and integration

- Apply deployment/app-patches/make_v760.py to each private v759 input separately with source and output paths. Use the original offline file and the community file **before** speed_build.py. Keep outputs outside the repository. Inputs are SHA-256 checked.
- v761 TLI was also built on v759. Replacing v760 with that standalone v761 file would lose Contests. Use the following smoke test for both corrected v761 inputs identified by SHA-256 in the builder, then incorporate both patches into the approved release builder, update its hashes and version, and keep both handoff and design log entries. The test output carries an integration label and is unsuitable for deployment.

```sh
python3 deployment/app-patches/make_v760.py --integration-test "$TLI_INPUT" "$PRIVATE_TEST_OUTPUT"
```

- Before any release, test authenticated leader and Area Director saves, reload and conflict recovery in staging, existing navigation links, mobile downloads and access tests. Follow project/DEPLOYMENT.md including speed_build.py for community. Wait for Reno's release approval. No changes to database, policy, sync, launcher or member channel.

## Verification on synthetic data

WebKit passed 41 checks per width at 390, 1024, 1280 and 1440 across four themes and four categories. Cases included draft isolation, cancel, discard protection, clear, empty data, below-minimum clubs, four versus five eligible clubs and Areas, joint results, cross-Area drop rejection, tap and drag entry, substitutions at all levels, scoped Area Director views and CSV. The editor saved an event title in memory. The combined offline build passed the board checks and a separate TLI smoke test. Both combined files built. The WhatsApp fixture harness passed 25/25.

The v759 eligibility, limit, pool, placement and advancement code blocks were checked byte for byte in both outputs. Good standing uses the configured minimum. Up to four eligible clubs allow two per club, above four allow one. Up to four Areas allow two per Area, above four allow one. Division sends one with a backup.

Embedded WebKit returned null from canvas.toBlob. The local fallback produced a PNG with verified chunk checksums, dimensions and decoded pixels. Native browser download handling, live signed-in sync, every external navigation route and a physical iPhone were not verified. No private builds or screenshots belong in Git.
