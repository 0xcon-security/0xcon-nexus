# NEXUS V1.3 — start-to-finish release checklist

Scope: complete local-first Windows-ready release. PASS means verified in the build environment by a test, inspection, or artifact check; BUILT means included but external acceptance is not demonstrated. No simulated result counts as live evidence.

| Area | Requirement | Status / evidence |
|---|---|---|
| Design | Colorful cyber-glass visual system, brand mark, accessible text and clear status colors | PASS: Chromium fixture rendering |
| Design | Animated agent network and actual subagent markers; decorative nodes labeled | PASS: fixture render + event lifecycle test |
| Design | Desktop/tablet/mobile layouts, reduced-motion stylesheet | PASS: 390/768/1024/1600px overflow checks; motion rule inspected |
| Design | ASCENSION theatre, interactive node inspector, immersive mode, keyboard palette, event navigator | PASS: Chromium fixture interaction tests |
| Design | Empty live state without simulated events | PASS: Chromium fixture |
| Interface | Agent roster, recent sessions, tool metrics, event filtering/pause | PASS: fixture + core tests |
| Interface | Work order create/edit, priorities, search, status and history | PASS: fixture + API tests |
| Interface | Archive-before-delete, copy brief, export | PASS: archive/API tests; copy control implemented, OS clipboard needs acceptance |
| Analytics | Tool distribution and recent execution/failure chart | PASS: core count and fixture render |
| Analytics | Sampled CI success ring and manual usage ledger | PASS: fixture + core tests |
| Analytics | No fabricated live totals or billing estimates | PASS: design review + error test |
| Integration | GitHub read-only metadata, PRs, commits, CI, alerts | PASS: deterministic adapters; live authentication pending |
| Integration | GitLab read-only project pipelines and MRs | PASS: deterministic adapter; exact project/auth pending |
| Integration | Claude hook config, metadata minimization, session events | PASS: executable + local API ingestion tests; actual Claude session pending |
| Integration | Generic local metadata adapter | PASS: input and executable tests; specific third-party native integration not claimed |
| Integration | Manual agent assignment and review queue | PASS: local work order tests |
| Persistence | JSON atomic write, state migration, restart, corrupt-state protection | PASS: tests |
| Persistence | Bounded event inbox, history, task and usage limits | PASS: code review + validation tests |
| Persistence | Single-writer lock, graceful shutdown | PASS: local API and restart tests |
| Security | Loopback binding, Host and Origin checks, mutation token | PASS: direct HTTP integration tests |
| Security | CSP, no framing, bounded JSON requests, no arbitrary command endpoint | PASS: HTTP tests + fixed CLI argument review |
| Security | No prompt/tool input/output/transcript capture | PASS: sanitization and executable tests |
| Security | Isolated demo, no service calls | PASS: tests |
| Packaging | One complete ZIP with scripts, source, docs, preview, tests and checksums | PASS: final artifact validation |
| Packaging | Node 22+ prerequisite detection, no npm dependencies | PASS: source inspection + diagnostics |
| Packaging | Windows startup, demo, check and Claude setup launchers | BUILT: actual Windows execution pending |
| QA | Syntax validation and 23 automated tests | PASS: see VERIFICATION.md |
| QA | Chromium fixture interaction and responsive checks | PASS: see VERIFICATION.md |
| QA | Direct browser-to-localhost navigation | BLOCKED: browser environment policy; direct HTTP tests pass |
| QA | Final ZIP extracted and tests/manifest rechecked | PASS: packaging verification performed |

## First-run acceptance (owner machine)

- [ ] Extract ZIP, double-click START-NEXUS.cmd, see LOCAL ONLINE.
- [ ] Optional: inspect demo, confirm DEMO banner and no live data.
- [ ] Click Sync with existing `gh` credentials; verify recent PRs and CI against GitHub.
- [ ] Configure exact GitLab project in Settings, authorize glab if desired, verify pipeline results.
- [ ] Generate Claude settings and run a new Claude session; verify real SessionStart and tool events.
- [ ] Create and edit a work order; copy its brief; confirm state persists after stopping and restarting.
- [ ] Check manual ledger, Export and responsive display on your Windows browser.
- [ ] Run CHECK-NEXUS.cmd to verify the shipped files and automated tests locally.

## Outside this local-release scope

- Native live Muse/ChatGPT/Copilot/Grok/Gemini instrumentation requires supported provider events and user authorization. Adapter/manual tracking is available, not an invented connection.
- Hosted `nexus.0xcon.org`, Cloudflare Access, shared storage, remote approval execution, webhook ingress, live provider billing and autonomous multi-agent orchestration need a separate security architecture and owner authorization. No purchases, repository changes or production deployments made.
- Independent penetration test and accessibility certification have not been performed. No assertion of production readiness or security certification.
