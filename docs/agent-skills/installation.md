# Install Vira Agent Skills

The default product is **one self-contained `vira` Skill at the repository root**, following the open Agent Skills format. It covers the operational routing of the 28 specialist manuals without installing them all. The specialist directories and portable archives remain optional.

## Licenses and bundled resources

The 28 Skills have their own [installation and commercial-use license](../../skills/vira-observe/LICENSE),
permitting copying into client apps, modifying the instructions, and distributing
them in project repositories with attribution. The public documentation outside
an official Skill archive and Vira's private backend retain different rights.
The Skill license is a custom application-use license rather than an OSI-approved open-source license; review its terms for your intended distribution.

`npx skills add` installs source Skill files. Its remote documentation links
require network access. To install an **offline instructional/resource archive**,
build and verify the portable `.skill` ZIPs:

~~~bash
python3 scripts/package_agent_skills.py --out /tmp/tryvira-skills
python3 scripts/verify_portable_skills.py /tmp/tryvira-skills --expected 28
~~~

Each archive bundles the needed repository-owned references, selected runnable example folders (including three graded Packs and the Next.js chatbot) and source
examples in `references/repo/` and rewrites owned links locally. This does
**not** bundle external npm/PyPI SDKs or grant Vira hosted access.

## Operate without Studio

Install the single root `vira` Skill. It chooses connected MCP tools when the host supports MCP and routes SDK fallbacks only when those tools are absent. Discover the actual tools from `tools/list`. Where a tool is absent, `vira-operator` can run the documented installed `@tryvira/sdk` method, or use the existing Python SDK in Python projects. No Studio login cookie or undocumented UI endpoint is used. A denied MCP call is **not** a reason to fall back to SDK. See the [product parity matrix](studio-less-parity.md) for missing customer API operations.

~~~bash
npx skills add hrpering/tryvira --skill vira
~~~

[Common operation flow](../agent-first-operation-flow.md) · [MCP host example](../../examples/frameworks/mcp-client/README.md)

## skills.sh / Codex / Claude Code / Cursor

From the target application repository, install a skill from this public repository's `main` branch:

```bash
npx skills add hrpering/tryvira
```

The repository-root `SKILL.md` provides the default `vira` entrypoint. For explicit selection, use:

```bash
npx skills add hrpering/tryvira --skill vira
```

OpenCode global installation (verified with the public Skills CLI):

```bash
npx -y skills add hrpering/tryvira --skill vira --agent opencode -g -y
```

The command installs to `~/.agents/skills/vira`. Start a new OpenCode session
before checking the available Skills.

For a separate specialist, use its direct GitHub path, for example:

```bash
npx skills add https://github.com/hrpering/tryvira/tree/main/skills/vira-js-sdk
```

Installing the root Skill **does not bundle 28 specialist folders**, install MCP/SDK, or create a Vira account. It provides the consolidated workflow itself. Existing skills.sh entries for previously indexed specialists may remain visible until the directory refreshes.

Use `npx skills add --help` to check current selector flags. The CLI documents support for Codex, Claude Code, and Cursor; installation writes skill files into the target repository for the selected agent. Start a new agent session after installation and confirm the installed skill appears before relying on it. The GitHub repository is the source for installing this root Skill; the public skills.sh directory's indexing and cache are controlled by that service, not by the Vira repository.

## Direct local installation

Copy one complete folder, including its `SKILL.md`, supporting resources, and `agents/` metadata, into the agent's supported skill location:

- **Codex:** `$CODEX_HOME/skills/vira-js-sdk/` (commonly `~/.codex/skills/vira-js-sdk/`)
- **Claude Code project:** `.claude/skills/vira-js-sdk/`
- **Claude Code personal:** `~/.claude/skills/vira-js-sdk/`
- **Cursor:** use the skills CLI, which selects and configures the supported target layout

For local experiments, point the agent directly at this repository's `skills/` directory if it supports additional skill directories. Do not copy the whole repository into an agent config directory.

## Codex metadata

`agents/openai.yaml` provides Codex UI display metadata. It is supplementary; the portable skill's required instructions and trigger description live in `SKILL.md`. Other agents can ignore `agents/openai.yaml`.

## Upgrade and removal

Re-run the skills CLI after updating the chosen repository ref; inspect the resulting diff before accepting it. To remove a skill, delete only the installed skill folder through the selected agent's normal project config workflow. Do not remove credentials or Vira application files as part of a skill update.

## Security

Review third-party skills before enabling them: skills may cause the agent to read files, run commands, or make network calls with the user's permissions. These Vira skills require environment-based credentials for API use, preserve scoped authority, and do not request production mutations without explicit authorization. The skill package itself contains no Vira credentials.

## Compatibility references

- [Agent Skills format](https://agentskills.io/specification)
- [skills CLI](https://skills.sh/docs/cli)
- [Claude Code skills](https://docs.anthropic.com/en/docs/claude-code/skills)
- [Cursor skills via skills CLI](https://www.skills.sh/agent/cursor)
- [Codex skills via skills CLI](https://www.skills.sh/agent/codex)
