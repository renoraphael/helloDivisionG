# Member and leader websites

[Owner decision and progress tracker #173](https://github.com/renoraphael/helloDivisionG/issues/173) · [Stage 7 checks #172](https://github.com/renoraphael/helloDivisionG/issues/172)

**After v784, refresh the member website. From now on, release shared tool changes to both websites together.** The baseline at this decision was member v746 and leader v782. Check the release catalogue for current versions before building. The following design guidance describes the target experience. It grants no new permissions.

## What should feel the same

A member and a leader preparing the same meeting with the same permissions, inputs and templates should get the same agenda, poster, timings and ballot behaviour. Maintain one implementation of each shared tool and package it for each audience. Carry fixes, mobile layouts, keyboard controls, accessible labels, colours, icons and error recovery across both. Use the [design language](DESIGN_LANGUAGE.md) and approved Meetings mockup. Review new screens before building them.

| Area | Member experience | Additional leader experience |
|---|---|---|
| Home and navigation | Lead with the next meeting, club switcher, recent personal work and meeting tools. Keep profile and Your data easy to find. | Start with the relevant area or division overview, progress and work needing attention. Keep the same route to meeting tools. |
| Meeting preparation | Use the same WhatsApp parser, editable project picker, agenda, posters, slides and exports. Allow personal drafts. Respect club template ownership and photo consent. | Use the same editors. Publish or change club defaults only where the role permits. |
| During a meeting | Same timer, short code, link, QR and anonymous ballot. Keep offline retry and duplicate protection. Guest access stays limited to that meeting. | Counter controls and results follow meeting permissions. A leader title alone must never reveal individual votes. |
| Clubs and people | Show public club details and the permitted meeting summary. Let members edit their own manual fields, request corrections and use privacy controls. | Show records and actions only for authorized clubs, areas, divisions and terms. Keep council access read-only by default. |
| Administration | Keep personal tasks private. Omit unauthorized imports, reports, role management and bulk exports. | Include only actions granted by the server. Maintainer queues remain maintainer-only. Personal tasks stay private here too. |

A club officer can be using the member site. Honour all current assignments within their scopes, including multiple clubs. Changing the selected club or previewing a role cannot grant rights. Enforce access in the database and private file policies. Never send the leader file or a full directory to the member browser and rely on hidden controls. See the [district plan](DISTRICT_PLAN.md).

## Release review

1. Classify the change in the PR. A shared engine, its inputs or outputs, a common screen, or a fix affecting both audiences requires a paired release. A leader-only import or a member-only home change may ship alone. Record why the other audience is unaffected.
2. Build separate protected member and leader files from the same shared source revision. Include the embedded adapter where applicable. Check the deployed launcher separately. Record both version labels and hashes, plus each rollback file and its dependencies.
3. Use synthetic data first. Compare the same meeting on desktop and mobile in both builds. Paste a roster, correct a project, save and reopen, export the agenda and poster, run the timer offline and retry an anonymous vote. Verify that one vote counts once. Check multi-club switching, denied actions, restricted templates, revoked roles and direct file access. Run the full access suite.
4. If either build fails, hold the shared release. After owner approval, publish both in one release window. Verify both downloads and sign-ins, including the previous-version upgrade path. If one fails, restore the compatible pair and preserve pending edits. Record both outcomes in the handoff.
5. After v784, check all five rebuilt engines against the member baseline, including fixes between releases. After both the rebuild and database switch, recheck the known-good copies. Update them only with verified replacements.

## Cleanup after the database switch

The website refresh and database switch are separate decisions. Follow #172 for parity, permission tests, preservation of new edits during rollback and owner approval. A member refresh alone retires no database.

- **First remove unused code.** Inventory old engine wrappers, duplicate renderers, embedded seed data and snapshot fallbacks. Check both live builds, both rollback builds, cached clients, iPhone downloads and support scripts. Keep build inputs until the replacement can be reproduced without them. Retain regression tests and migration history.
- **Then retire old access paths.** Drain or safely replay queued writes. Verify no active reader, writer, subscription or scheduled job depends on the old path. Test old clients against a read-only snapshot. Disable obsolete access before dropping functions in a separate, reversible migration. Keep current member API contracts used by clients.
- **Check privacy before freezing data.** Migration 020 consults the shared snapshot for active membership and checks historical copies for identifiers. Test that an outdated active flag cannot block an eligible request, that an active member stays protected, and that exports, erasure and retention cover legacy copies. Read-only for the app does not exempt historical data from privacy handling.
- **Keep recovery intact.** Preserve the shared record and revision history as the agreed protected fallback. Prove a restore and rollback with edits made after the switch. Never drop old tables as part of a UI release. Deleting the paused Seoul project requires its own verified final backup and explicit owner approval. Keep synthetic testing separate.
