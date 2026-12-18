# Changelog

All notable changes to this project are listed here. The version in `package.json` and the plugin manifests is still `0.1.0`.

## Unreleased

### Added

- `examples/minimal/`: a filled single-scope repo (root `AGENTS.md`, `CLAUDE.md`, one routed doc, one checklist).
- `examples/monorepo/`: a filled backend + web repo with scope guides, routed docs per scope, a shared contract doc, checklists, reference samples with known deviations, a named override, an open decision and a human-tier decision record.
- `examples/retrofit-proposal.md`: a filled retrofit proposal (sections A–H) for a fictional repo.
- README: CI badge, install instructions per harness (Claude Code plugin and personal skill, Codex, Antigravity, no skill system), a 5-minute quickstart, "When not to use doc-route" and a FAQ.
- GitHub Actions CI: `npm test`, `npm run check` and `npm run budget` on Node 18 and the current LTS.
- `CONTRIBUTING.md` and this changelog.
- `references/scaffold.md`: a repo profile table (small, medium, monorepo) and rules for mapping onto existing doc layouts.
- `SKILL.md`: a self-check list to run before reporting.
- Tests: examples must pass the link check, stay within budget and contain no leftover placeholders.

### Changed

- `.claude-plugin/marketplace.json`: the owner is now `AnhDyKhanh`.
- `.claude-plugin/plugin.json`: added `author`, `homepage` and `repository`.
- `references/rules.md` R8: documented that Claude Code reads `AGENTS.md` only when there is no `CLAUDE.md`, with a link to its docs.
- README: the numbers from the real-world case are now labeled as "before" measurements and targets, not as results.
- `npm run budget` now also checks the example guides and checklists.
- `SKILL.md`: the scripts are marked as optional.
