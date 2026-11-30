# Opt-in local event adapter

Use only where an assistant offers a legitimate event source or you explicitly want to record manual observations. No native integration with Muse, ChatGPT, Copilot, Grok or Gemini is provided. The adapter is not remote execution and does not prove an agent's identity. It accepts one JSON object over stdin and retains only normalized fields. No secrets, prompts or commands.

Example (manual observation from PowerShell, in NEXUS directory):

```powershell
@{agent='Muse'; type='SessionStart'; session='local-muse-session-1'} | ConvertTo-Json -Compress | node scripts/agent-event.mjs
@{agent='Muse'; type='PostToolUse'; session='local-muse-session-1'; tool='Read'} | ConvertTo-Json -Compress | node scripts/agent-event.mjs
@{agent='Muse'; type='SessionEnd'; session='local-muse-session-1'} | ConvertTo-Json -Compress | node scripts/agent-event.mjs
```

Allowed agent names: Claude Code, Muse, ChatGPT, Copilot, Grok, Gemini, Other. Allowed event types: SessionStart, PreToolUse, PostToolUse, PostToolUseFailure, Stop, SessionEnd. Session is a nonempty caller-chosen ID (max 256 characters); only its hash is retained. Tool names are allowlisted in core.mjs; unknown names become Other tool. Unknown input fields are discarded. Input limit 4 KiB. A successful adapter returns exit 0; invalid input or full inbox returns nonzero. Set the same NEXUS_DATA_DIR for server and adapter if overriding the default. The UI explicitly labels source `local-adapter`; it does not infer live native connectivity.
