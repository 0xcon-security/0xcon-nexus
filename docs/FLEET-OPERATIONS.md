# Fleet operations: owner playbook

1. Start NEXUS, open Fleet mission progress, select + Assign for the bot.
2. Enter a unique work-order title (e.g. MUSE-001 — AEGIS account cleanup), a clear brief, and priority. Copy brief into the assistant's own interface. NEXUS does not send prompts or execute tasks.
3. Set the order status to in progress when the assistant starts. When it returns a report, use Edit to record verified evidence, PR links/numbers, tests, blockers, next action and an optional reported percentage. Never paste credentials, access tokens, private prompts or customer data.
4. Mark review when a change is ready for owner review; mark done only when your acceptance conditions are met. Blocked means a real dependency is preventing completion. Archive only when the order no longer needs to count in the current fleet completion ratio.
5. Select View orders in any fleet card to filter to that agent. Export regularly to your own secure local storage.

## Copyable status report request

Ask each assistant to return:

- Work order ID and agent name
- Current status: queued / in progress / review / blocked / done
- Reported percentage (optional; unknown is acceptable)
- Completed work and exact evidence (branch, commit, PR, test output summary)
- Local and remote verification results separately
- Remaining work, blockers and approvals required
- Next concrete action

## Connectivity and provenance

Claude Code: optional local lifecycle hook; real activity only after launch with generated settings. Other assistants: manual reports or an explicitly installed compatible adapter (see ADAPTER.md). A tool event means activity, not task completion. A session can go stale after two minutes without a signal. GitHub/GitLab data is repository-level, not proof that a named bot performed a specific change. GitHub Actions suspension cannot be fixed by this dashboard. Demo data is fictional and isolated from live data.

Start with MUSE-001, then create separate orders for the AEGIS automation deletion fix, #639 test fallout and KEV join reproduction; only enter the latest status you have actually received. This is a suggested workflow, not a claim that any PR has been opened.
