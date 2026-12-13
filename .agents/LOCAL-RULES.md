# Local rules for this project

These are the project's own rules. They apply to every agent working in this repository, and toolkit updates never replace this file.

## Always

Read [product invariants](rules/product-invariants.md) before any task that touches application code, tests, content or tickets.

## When content or wording changes

Read [authored content](rules/authored-content.md) when changing guides, request templates, card examples, worksheets or any text a person using the site will read.

## Sources of truth

- `docs/product/PRD.md` holds the requirements, the 12 acceptance checks and the two calculation fixtures. `.scratch/first-build/spec.md` is the plan of record once it exists. If they conflict, stop and ask the owner.
- `CONTEXT.md` holds decisions and domain terms. `DESIGN.md` holds the experience brief once it exists.
- A skill name means `.agents/skills/<name>/SKILL.md`. A plugin or built-in skill with the same name is not a substitute.

## Workspace

- `MyNewAgent/` is a stale reference copy of the toolkit. Never read, search or edit it. The active toolkit is `.agents/`.
- The toolkit is private and this repository is public. Never force-add an ignored path, and never copy toolkit text into a tracked file.
- One writer per checkout. Implementers work in this checkout on `second-build` (the owner's word, 2026-12-06). After requested changes pass verification, commit on `second-build`, fast-forward merge `second-build` into `main`, and switch back to `second-build` without stopping to ask (the owner's word, 2026-12-12). There are no worktree workers and no ticket branches.
- After each ticket the coordinator reruns the ticket's named check and the project check command, runs the tier review on `<Baseline>...HEAD`, then commits the ticket file as `Done NN: <title>`.
- Ticket claims are written `claude@local`, not the machine name.

## Briefs to other agents

Reviewers and explorers start from their brief alone. Every brief to them lists the ticket, the spec, the diff command, `.agents/rules/product-invariants.md`, `.agents/rules/authored-content.md` when content changed, `.agents/rules/code-review.md`, and `DESIGN.md` for UI work. The two project rule files and `CONTEXT.md` are this repository's coding standards for code review.

Every implementer brief names `.agents/skills/tdd/SKILL.md` as a file to apply. When the owner has named typescript best practices for the session, the brief also passes `.agents/skills/typescript-best-practices/SKILL.md`.

## Needs the owner's word in the current conversation

Push, deploy, a new dependency, any third-party runtime origin, removing a worktree or branch, and sending repository text to another vendor's command line. Local commits on `second-build` and local fast-forward merges from `second-build` into `main` are pre-authorized once checks pass (the owner's word, 2026-12-12).
