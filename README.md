# 0XCON NEXUS // V1.3 ASCENSION

Private engineering mission control for the 0XCON ecosystem. Colorful cyber-glass interface, animated agent constellation, local telemetry, delivery intelligence, security visibility and work-order management. This release is a fully packaged **local-first application**, not a hosted SaaS deployment or a remote agent orchestrator.

## Quick start — Windows

1. Extract the entire ZIP to a permanent folder, e.g. `C:\Users\mattb\projects\0xcon-nexus-complete`. Do not run the scripts from inside the ZIP.
2. Double-click **START-NEXUS.cmd**. It opens the dashboard at **http://127.0.0.1:8787**. If the browser does not open, paste that URL into Edge or Chrome. Keep the terminal open. Press Ctrl+C to stop.
3. Optional: double-click **PREVIEW-DEMO.cmd** to see the populated animated interface at **http://127.0.0.1:8788**. All demo data is fictional, labeled, temporary and isolated from your actual records. No live API calls are made in demo mode.
4. Optional: double-click **CHECK-NEXUS.cmd** to verify release files, prerequisites and run the automated tests.

Requires Node.js 22 or newer. If missing, install Node.js LTS from https://nodejs.org/. No npm install, Python, Docker, database server, npm dependencies or additional paid infrastructure is necessary to run the app. Optional browser developer tests have separate prerequisites. The app is designed for Windows, with Node launch commands also available on Linux/macOS.

### Command-line equivalents

From the extracted directory in PowerShell:

```powershell
npm.cmd start
npm.cmd run demo
npm.cmd run doctor
npm.cmd run verify
npm.cmd test
```

Run one server per live data directory. Demo can run alongside live mode. If a port is busy, use `$env:NEXUS_PORT='8790'` before `node server.mjs --open`, and use that exact loopback address. NEXUS deliberately accepts `127.0.0.1`, not `localhost` or LAN IPs.

## Connect live services

### GitHub

Default repository is `Kushmanmb/0xcon-`. Open **Connections → Settings** to change it. NEXUS uses the existing GitHub CLI authentication and only GET requests. If the CLI is missing, see https://cli.github.com/. Check:

```powershell
gh auth status
```

If necessary, use `gh auth login` and complete the official login flow. Return to NEXUS and click **Sync**. Do not paste a token into the dashboard. The app fetches repository metadata, recent PRs, default-branch workflow runs, commits and open Dependabot alerts. Dependabot may require additional permissions; an inaccessible endpoint is explicitly unavailable, not zero alerts. The latest successful snapshot and source health appear in the dashboard. PR and CI numbers are recent samples, not totals; an Actions startup failure is displayed as such.

### GitLab

If you use GitLab.com, install its optional `glab` CLI from https://docs.gitlab.com/cli/. In PowerShell run `glab auth status`; if needed use `glab auth login --hostname gitlab.com` and authorize the account. Open NEXUS **Settings** and enter the exact project ID or `namespace/project` (including subgroups). Save and sync. GitLab pipelines and merge requests are read-only. NEXUS never changes mirrors, starts pipelines, writes repositories or merges PRs. Self-managed GitLab servers are outside this release scope.

### Claude Code

Double-click **CONNECT-CLAUDE.cmd**, or run:

```powershell
npm.cmd run setup:claude
```

Copy the printed `claude --settings "..."` command into a separate terminal inside your actual project. This is a session-only configuration. NEXUS does not change global or repository Claude settings. If a Claude session is already running, start a new session with the generated settings when convenient; do not interrupt another agent's changes. `/hooks` can show loaded hooks. When enabled, Claude sends only sanitized lifecycle metadata into a local disk inbox, which NEXUS reads every 1.5 seconds. No API calls are made by the hook. Existing Claude permission prompts remain in effect. Start Claude normally (without the generated settings) to disconnect. If moving the extracted folder, regenerate settings because the hook path is absolute. See [Claude settings](https://code.claude.com/docs/en/settings) and [hooks](https://code.claude.com/docs/en/hooks).

### Muse, ChatGPT, Copilot, Grok and Gemini

Assign and track them manually in the work-order manager. An opt-in adapter is included for tools with supported lifecycle events, but no native live integration with these specific assistants is claimed. See `docs/ADAPTER.md` for a controlled local JSON interface. Do not mistake manual entries or decorative particles for verified telemetry. Active sessions become stale after two minutes without a new event; this is not proof an agent has stopped.

## ASCENSION mission theatre

- Choose a fleet channel or an orbital node to inspect observed sessions, tool calls, failures and assigned missions. Colored links indicate recent observed activity, while the star field and orbital rings are decorative.
- Use **Immersive** to hide the other panels and focus on the network. Press Escape to return. **Motion on/off** disables decorative CSS and SVG motion; system reduced-motion preference is also respected.
- Select any of the 40 most recent retained events in the signal history, move backwards/forwards, or return to Latest. This is an event navigator, not a replay of an assistant's private reasoning or a reconstruction of historical system state.
- Press **Ctrl+K** for the searchable command palette. Actions are local application controls, not shell commands. Select an agent and click **Assign mission** to create a preassigned work order, or **View agent events** to filter its telemetry.
- Preview screenshots in `docs/preview.png` and `docs/immersive.png` were rendered using the actual browser UI with clearly labeled demo data.

## Daily workflow

- Create work orders with an agent, priority and scope. Edit, search, track status, copy the brief to the assistant, mark review/done, and archive. Permanent deletion is available only for archived orders and requires an explicit local confirmation. A bounded history records edits and status changes.
- Watch the constellation, tool chart, recent sessions and event terminal. Filter by agent or text; pause/resume the terminal view without stopping collection.
- Review GitHub and GitLab delivery status, click source links, and review available dependency alerts. No remote actions are performed by NEXUS.
- Manually record measured tokens and costs from actual provider reports in the usage ledger. Totals are manual, not live provider billing. The CI ring measures the success fraction of recent completed GitHub runs, not launch readiness.
- Use Export to save a JSON snapshot of the local state. Export contains work-order notes and metadata; treat it as private. It is an explicit action, not an automatic backup.

## Security and storage

See `docs/SECURITY.md` for the trust boundary. NEXUS listens only on IPv4 loopback, validates Host and Origin, requires a random per-process token for mutations, uses strict response headers, caps event and request volumes, avoids arbitrary shell execution, and does not collect prompts, raw tool arguments, transcripts, file contents, terminal outputs or credentials. CLI commands use GET and fixed service hosts. The app is not intended to be exposed to your network or the public internet. It is **not** a security-certified application. Work-order notes and manual usage notes are stored as entered, so never enter secrets.

Live state resides in `$HOME\.0xcon-nexus` (override with `NEXUS_DATA_DIR` before both server and hook). It contains JSON state, sanitized event inbox and optional Claude settings; nothing is pushed to a remote service. State updates are atomically replaced. Version 1 state is upgraded in memory and written on the next mutation or successful sync. Storage is capped at 3,000 retained events, 2,000 inbox entries, 500 work orders, and 500 manual usage entries; 250 recent events appear in the UI. Sessions and history are reconstructed from retained events. No cloud backups or automatic downloads are created.

## Troubleshooting

- Blank/blocked page: ensure the terminal is running and open the exact `http://127.0.0.1:8787` address. The app does not work by opening `public/index.html` directly.
- Port in use: stop the prior instance or change `NEXUS_PORT`. Do not open the server to a network.
- Locked data directory: stop the previous NEXUS process. After an abnormal termination, verify no NEXUS server is still running, then remove only `$HOME\.0xcon-nexus\server.lock`. Do not delete the state or inbox unless you actually intend to discard it.
- Missing/failed feed: check official CLI authentication and repository/project access. Sync again after credentials are restored. A stale snapshot is labeled and is not evidence of current service health.
- No Claude events: use the printed launch command, check `/hooks`, and verify both processes use the same data directory. Do not copy secrets into the settings file.
- Invalid/corrupt state: NEXUS stops rather than overwriting the original. Inspect the file at `$HOME\.0xcon-nexus\state.json` yourself; if you deliberately want a fresh start, stop the server and move the file out of the data directory. The inbox may contain pending events. Exports can be inspected or restored manually by copying their `state` object into `state.json` while the server is stopped; only restore an export you trust and never a demo export into live mode.

## Release evidence and next steps

- `docs/RELEASE-CHECKLIST.md`: complete local-release checklist, exact pending external checks.
- `docs/VERIFICATION.md`: tests actually run and known constraints.
- `docs/ARCHITECTURE.md`: components and data flow.
- `docs/SECURITY.md`: threat model and deployment boundaries.
- `docs/ADAPTER.md`: opt-in adapter schema.
- `docs/preview.png`: actual Chromium rendering from simulated fixture data.
- `manifest.sha256`: source/file integrity list, checked by `npm.cmd run verify`.

No new GitHub repository, 0XCON production changes, Cloudflare domain, paid service or automatic agent executions have been created. Remote orchestration, real provider billing, hosted multi-user authentication and native telemetry from assistants without supported event interfaces are future work. See the checklist for live acceptance on your actual Windows computer.

## Fleet progress (V1.3)

The seven fleet cards distinguish observed session signals from owner-reported mission completion. Select **+ Assign** for any bot, add the work order, paste its progress report into notes, optionally enter a reported percentage, and set its status in the work-order card. Select **View orders** for an exact agent filter. Completion is the count of done orders divided by all non-archived orders, not estimated effort or API usage. A blank percentage means unknown. Claude Code supports the session-only local hook; Muse, ChatGPT, Copilot, Grok, Gemini and Other have manual tracking and the opt-in metadata adapter, not automatic access to their chats. The identity marks are custom symbolic badges, not official provider logo assets.

## Create the private NEXUS repository

Create a separate empty private repository named `0xcon-nexus` in GitHub (do not initialize it with a README). From the extracted folder in PowerShell, run `git init -b main`, `git add .`, `git commit -m "Initial NEXUS Ascension release"`, then `git remote add origin https://github.com/YOUR-OWNER/0xcon-nexus.git` (replace YOUR-OWNER) and `git push -u origin main`. Do not add your `.0xcon-nexus` data directory, credentials, or exported reports. The local app monitors the separately configured 0XCON engineering repo, not necessarily its own source repo. See `docs/FLEET-OPERATIONS.md`.

## Public source repository

The public-source packaging revision adds a defensive `.gitignore`, LF checkout rules for the release checksums, and a read-only CI workflow for Node 22 on Linux and Windows. The workflow uses no project secrets and has not yet been executed remotely. The package contains no license grant; do not publish third-party proprietary assets or private records. Always inspect staged paths and contents before the first push. Live data belongs outside the repository; `.gitignore` is not a substitute for access controls and does not remove already tracked data. Do not upload live screenshots, exports, logs or work orders. The included previews contain fictional demonstration data. Future source edits require regenerating `manifest.sha256` for a new release.
