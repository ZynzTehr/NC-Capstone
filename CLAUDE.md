# Claude instructions

<!-- myagent:begin -->
@.agents/AGENTS.md
Before working, read the project-root `.agents/AGENTS.md` once per session and follow its instructions. Read it again if it changes.
Resolve relative paths in that configuration against the project-root `.agents/` directory. Other harness entry points reference this same configuration; do not load it repeatedly.
<!-- myagent:end -->

## Agent skills

The files under `docs/agents/` are local agent records and are not part of this repository.

### Issue tracker

Issues and specs are local markdown files under `.scratch/`. The plan of record for this build is `.scratch/first-build/`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` and `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` and `docs/adr/` at the repository root. See `docs/agents/domain.md`.

@AGENTS.md
