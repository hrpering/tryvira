# MCP integration

Client: [`@tryvira/mcp`](https://www.npmjs.com/package/@tryvira/mcp), Node.js 20+. The registry-verified npm **`0.1.107` package advertises 102 tools**. The [versioned tool snapshot](mcp-published-tools.json) describes that published package. A catalog snapshot does not prove live hosted deployment, runtime schemas or permission parity. Check the installed version and `tools/list` before use.

```bash
npx -y @tryvira/mcp@latest
```

This is a stdio client of the Vira Control API, **not** another Vira runtime or authority. The installed package's `tools/list` and the customer's server-side permissions are authoritative. It does not automatically read a `.env` file.

## Configuration

Configure an MCP-compatible host with the following environment fields in **host-managed secret configuration**, not committed project files:

```text
VIRA_API_URL=https://api.tryvira.xyz
VIRA_API_KEY=<server-held-customer-key>
VIRA_ORGANIZATION_ID=<organization>
VIRA_PROJECT_ID=<project>
VIRA_ENVIRONMENT_ID=<environment>
```

The public production API root is `https://api.tryvira.xyz`, not the Studio URL and not a `/v1`-suffixed path. Use a different root only when the Vira operator explicitly provisioned one for the customer. The optional `VIRA_MCP_AUTHORITY_URL` defaults to `<VIRA_API_URL>/v1/mcp/authorize`. Effectful calls require an allow decision at this authority boundary. The scope bound to the key must match the requested scope.

## OpenCode 2.4.3: first-time setup

OpenCode's background service may not inherit variables exported by a terminal
after it started. In 2.4.3, do not use
`--env 'VIRA_API_URL={env:VIRA_API_URL}'` for a value that exists only in the
current shell: an unresolved reference becomes empty and Vira correctly exits
with `VIRA_API_URL_REQUIRED`.

Store only the API key in a user-only file (the prompt below is local and does
not echo the key):

```bash
bash <<'VIRA_SETUP'
set -eu
mkdir -p "$HOME/.config/vira"
chmod 700 "$HOME/.config/vira"
umask 077
read -r -s -p "Vira API key: " VIRA_KEY_INPUT
printf '\n'
printf '%s' "$VIRA_KEY_INPUT" > "$HOME/.config/vira/api-key"
unset VIRA_KEY_INPUT
VIRA_SETUP
```

Merge this entry into `~/.config/opencode/opencode.json`, preserving unrelated
settings and replacing the three identifier placeholders with the customer
scope supplied during onboarding:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "vira": {
        "type": "local",
        "command": ["npx", "-y", "@tryvira/mcp@latest"],
        "environment": {
          "VIRA_API_URL": "https://api.tryvira.xyz",
          "VIRA_API_KEY": "{file:~/.config/vira/api-key}",
          "VIRA_ORGANIZATION_ID": "<organization>",
          "VIRA_PROJECT_ID": "<project>",
          "VIRA_ENVIRONMENT_ID": "<environment>"
        }
      }
    }
  }
}
```

Verify the newly written config without reusing stale background state:

```bash
opencode --standalone debug config
opencode --standalone mcp list
```

The effective config must show `mcp.servers.vira`; the MCP list should report
Vira connected. A plain `opencode service restart` followed by `No MCP servers
configured` is an OpenCode service/config-view problem, not a reason to put the
API key into JSON.

## Discover and operate

The supported discovery flow is:

```text
server/discover → initialize → tools/list → tools/call
```

Find the exact tool and its schema in **your installed server's** `tools/list`. The 0.1.107 public catalog promotes scoped connections, semantic resolution, TaskRun lifecycle, Pack evaluation/approval/release, Teach proposals, review/conflict actions, and generic registered Control API tools. **Not every internal SDK/API operation is a separately advertised MCP tool.** Availability can be further constrained by role, scope, release eligibility or policy.

Prefer current canonical tool names such as `connect_ai_system`, `record_user_feedback` and `record_business_outcome` when they appear in live discovery; older compatibility aliases such as `connect_once`, `feedback` and `outcome` need not be advertised in `tools/list`. The installed catalog and schema win.

A useful read-only first call is `list_capabilities`; inspect the installed catalog for follow-up system/Pack listing tools or a documented registered Control API read. In the verified `0.1.107` catalog, `list_ai_systems` and `list_packs` are promoted. Other versions can differ. A real application run normally uses AUTO TaskRun. `resolve_task_run` provides a proposal; `start_task_run` requests admission, then `get_task_run` and `list_task_run_events` read persisted state. Do not treat ROUTED, 202 or COMPLETED as a verified end-user answer.

For writes, obtain explicit user/operator authorization; then obey Vira's role, scope, policy, evaluation and release checks. The MCP client cannot grant itself a role. Do not retry a denial through a different surface. The host must retain callback ownership for external tool execution. If an installed release exposes an `authorize_host_tool` operation, it authorizes a proposal rather than executing the tool itself; do not invent it when absent.

## A single agent-first workflow

The canonical sequence is **discover → connect → observe → Teach/author → materialize → evaluate → approve/release → AUTO TaskRun → readback → proposed improvement**. Each stage has its own server-returned identity, persisted state and approval requirements. Skills describe this process and call MCP first when available; an installed SDK is a documented fallback for an **absent** operation, not a way around Vira's denial.

See [one operation flow](../agent-first-operation-flow.md), [tool/Skill map](mcp-tools.md), and the [runnable MCP client](../../examples/frameworks/mcp-client/README.md).

## Problems and boundaries

- `MCP_SCOPE_MISMATCH`: scope in request differs from credential scope.
- `MCP_AUTHORITY_DENIED` or role-required errors: check the granted role; never bypass.
- Missing tool: inspect package version and `tools/list`; switch to a documented SDK method only for absence.
- Inbox, conflict and optimization writes: verify actual actor scope, approval and effect permission; never treat an inspection as a decision or a queued optimization as an approved release.
- Pending async work: inspect the returned job/task ID and readback before claiming completion.
- Provider-output verification is distinct from TaskRun completion; a successful MCP tool call is not a post-model PASS.
- Missing host interception/pre-display capability means that enforcement level is unavailable.

[Published npm versioned-tool inventory](mcp-published-tools.json) · [Source/npm parity](../mcp-surface-parity.md) · [Published package versions](../published-packages.md) · [JavaScript SDK](javascript-sdk.md) · [Python SDK](python-sdk.md) · [Operation reference](sdk-method-inventory.md).
