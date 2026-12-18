# <Scope>: agent guide

<!-- doc-route: always-loaded inside <scope>/. Budget 120–150 lines, ~1,500 tokens. Every fact here must match the code. -->

Applies to `<scope>/`. The root rules in [../AGENTS.md](../AGENTS.md) still apply. Where this file differs, this file wins (see Overrides).

## Commands

Run from `<scope>/`.

| Purpose | Command |
|---|---|
| Build | `<command>` |
| Test | `<command>` |
| Lint / format / typecheck | `<command>` |

## Scope rules

Only rules that apply to every task in this scope. Task-specific rules live in the routed docs below.

- <one-line imperative rule>
- <one-line imperative rule>

## Overrides of root rules

- Root: "<root rule>". Here: "<scope rule>".

## Read by task

| Task | Read | Checklist | Skip |
|---|---|---|---|
| <New endpoint> | [<Controllers>](../docs/agents/<scope>/api.md#controllers), [<Validation>](../docs/agents/<scope>/api.md#validation) | [<new-endpoint>](../docs/agents/<scope>/checklists/new-endpoint.md) | <UI docs> |
| <Schema change> | [<Migrations>](../docs/agents/<scope>/data.md#migrations) | [<schema-change>](../docs/agents/<scope>/checklists/schema-change.md) | <API docs> |
| <Bug fix> | The rule section for the code you touch, found through this table | — | Everything else |
| Anything else | Nothing extra | — | |

## Reference samples

| Task | Sample | Known deviations (do not copy) |
|---|---|---|
| <New endpoint> | `<path/to/sample>` | <how the sample breaks a current rule, and the correct way> |

## Open decisions

- TODO(<owner>): <question>. Until it is decided: <safe default>.
