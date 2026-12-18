# Scaffold: agent docs for a repo without them

## 1. Gather facts (read-only)

Find these in the repo. Ask the user only for what the repo cannot tell you:

- **Scopes:** modules, apps or services with their own stack or owners. Look at top-level folders, build files (`package.json`, `pom.xml`, `build.gradle`, `go.mod`, `pyproject.toml`, `*.csproj`) and workspace configs.
- **Commands:** build, test, lint, format and typecheck for each scope, taken from scripts or build files. Never guess a command.
- **Harnesses:** which agents the team uses. AGENTS.md is always the source of truth. Ask whether Claude Code is used, which decides whether CLAUDE.md files are needed.
- **Frequent task types:** 3–6 per scope (for example new endpoint, new screen, schema change, bug fix). Ask if the history does not show them.
- **Reference samples:** one existing, representative implementation per task type. Ask the user to confirm each one.
- **Existing rule sources:** lint, formatter and CI configs (do not restate them), plus team standards that must be summarized in the repo.

## 2. Propose the tree and wait for approval

Default layout. Adapt folder names to the repo's existing conventions:

```text
AGENTS.md                              # always-loaded: scope map, precedence, shared hard rules, task routing to scopes
CLAUDE.md                              # @AGENTS.md
<scope>/AGENTS.md                      # always-loaded in scope: scope rules, task routing to sections, samples
<scope>/CLAUDE.md                      # @AGENTS.md
docs/agents/<scope>/<topic>.md         # routed: canonical rules, one heading per rule group
docs/agents/<scope>/checklists/<task>.md
docs/human/                            # rationale, decisions, history, runbooks; never routed
```

- **Single-scope repo:** drop `<scope>/AGENTS.md` and route from the root.
- **Many scopes:** keep the root table to one row per scope plus shared tasks.

Show the tree, the routing rows you plan and the samples you picked. Wait for the user's OK.

## 3. Fill the templates

1. Copy the [templates](../templates/) and replace every `<placeholder>` with facts from step 1.
2. Delete sections that do not apply. Never leave empty headings.
3. Write each rule once, in its routed doc. Point to it from everywhere else ([rules R3](rules.md#r3-one-canonical-home-per-rule)).
4. Write the checklists for the frequent task types. Each one names its sample and the sample's known deviations.
5. Where a decision belongs to the team (for example test policy, or the precedence of a conflicting standard), write `TODO(owner): <question>` and list it in the report.

## 4. Verify

```bash
node scripts/measure.mjs <repo>/AGENTS.md <repo>/<scope>/AGENTS.md --max-lines 150 --max-tokens 1500
node scripts/measure.mjs <repo>/AGENTS.md <repo>/<scope>/AGENTS.md --max-total 5000
node scripts/measure.mjs "<repo>/docs/agents/<scope>/<topic>.md#<section>" <repo>/docs/agents/<scope>/checklists/<task>.md --max-total 10000
node scripts/check-links.mjs --root <repo>
```

Run one route measurement per routing row. Fix overruns by pointing to sections and splitting docs, not by deleting rules.

## 5. Report

- The files created.
- A budget table: always-loaded per file and total, and each route.
- The `check-links` result.
- `TODO(owner)` items.
- A reminder to confirm, in a fresh session of each harness, that the expected files were loaded automatically.
