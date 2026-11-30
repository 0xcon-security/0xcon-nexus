# Architecture

```text
Claude Code hooks ── sanitized local JSON inbox ─┐
Opt-in local adapter ── sanitized local JSON ────┤
GitHub CLI GET ── normalized snapshot ──────────┤
GitLab CLI GET ── normalized snapshot ───────────┤
Owner-managed work orders / usage ──────────────┤
                                                ▼
                                Node HTTP loopback server
                              bounded, atomic local JSON state
                                                ▼
                                 Local browser (1.5s polling)
```

- `core.mjs`: event allowlists, SHA-256 session identifiers, local storage, migration, lifecycle state, work-order and manual usage models, metrics.
- `integrations.mjs`: fixed-host read-only CLI invocations; partial results explicitly labeled. No shell command concatenation.
- `server.mjs`: static allowlist, health/state API, validated local mutations, sync scheduling, lock, cleanup. No server-side internet listener.
- `public/`: no external fonts, frameworks, analytics or CDN; native SVG, CSS, semantic HTML and JS.
- `demo.mjs`: synthetic isolated data; no provider calls or writes to live data directory.
- `scripts/`: startup/diagnostic support, opt-in hooks, adapter, release verification.
- `test/`: deterministic Node tests using temporary state and provider fixtures, optional offline Chromium UI verification.

A single Node process is the authoritative writer. Hook producers write atomically renamed files into a bounded inbox; only the server drains them. Browser polling is intentionally simpler and more reliable locally than remote WebSockets. A future hosted release must use proper authentication, RBAC, session expiry, tenant isolation, storage access control, authenticated event ingress and a reviewed deployment model. Do not expose this local server publicly.
