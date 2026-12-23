# 0005 — OpenCode as the only agent harness

- Status: Accepted
- Date: 2026-12-23

## Context

The template rendered two thin harness adapters (`harness: claude | opencode | both`, default `both`). They were
not equal: the Claude Code adapter carried hooks (pre-tool guard, install verification, a Stop-hook gate), a
sandbox posture, skills, rules and a reviewer subagent, while the OpenCode adapter shipped only a permission
posture and a `/check` command. Maintaining two surfaces doubled the render matrix and made "what is enforced"
depend on which adapter a project picked. The owner uses OpenCode only.

## Decision

OpenCode V2 is the only rendered harness.

- `AGENTS.md` stays the canonical brief (it is plain markdown and portable), and `opencode.jsonc` plus
  `.opencode/` are its adapter.
- The `harness` question is removed; every project gets the same adapter.
- The OpenCode permission rules in `opencode.jsonc` replace the Claude `settings.json` policy: reads of secrets are
  denied, installs/pushes/destructive commands ask, and forced destruction plus raw downloads are denied.
- The agent rules move to `docs/agent-rules/` as reference docs indexed from `AGENTS.md`; skills move to
  `.opencode/skills/`; the reviewer becomes an OpenCode subagent in `.opencode/agent/reviewer.md`.
- On update from a pre-0.2.0 project, the `.claude/` directory and `CLAUDE.md` are copied to `.claude.bak/` and
  `CLAUDE.md.bak` by a Copier migration before the adapter is removed.

## Consequences

- Gate enforcement is `just check` + lefthook + CI. OpenCode V2 has no Stop hook, so no turn-blocking gate exists;
  `AGENTS.md` and the playbook say so instead of implying one.
- The dynamic pre-install registry check (existence and package age) is not ported: it would require a plugin plus
  the `@opencode/plugin` dependency. CI and the pnpm release-age policy cover the same ground, less eagerly.
- `opencode.jsonc` is now the single permission source of truth and must be kept in sync with the threat model
  (see `docs/security.md`).
- Adding another harness later is a new thin adapter over the same `AGENTS.md`, not a change to the gates.
