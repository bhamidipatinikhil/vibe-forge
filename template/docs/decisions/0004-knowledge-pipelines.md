# 0004 — Knowledge layer, pipelines and harness adapters

Date: 2026-11-12

## Context

vibe-forge combines two earlier approaches. The first (approach-1) had strong process design — pluggable
interaction pipelines, a five-layer knowledge model, a task DAG, context hygiene — but no enforced substrate: its
ideas lived in prompts the agent could ignore, on an empty repository, with several hosted dependencies (a
Dolt-backed task CLI, a hosted vector memory, a tree-sitter MCP server) that all had to work. The second
(approach-2) had the opposite profile: a verified, enforced substrate (gates, sandbox, security, CI/CD, template
updates) but no answer for intent communication, knowledge persistence between sessions, or dependent tasks.

## Decision

1. **The substrate wins; the process layer is ported onto it.** All gates, security, CI/CD and update machinery of
   approach-2 are kept unchanged. The knowledge/process ideas of approach-1 are added as files and recipes that the
   existing gates check.
2. **The knowledge model is slimmed from five layers to three durable + one ephemeral.** Law lives in
   `docs/decisions/` (ADRs); language in `docs/glossary.md`; the component ledger in `docs/registry.md` (web only,
   with an optional `ARCHETYPE` tier documented rather than enforced by default). The episodic vector memory
   (opencode-mem + Turso) and the AST MCP server are dropped as defaults: they are hosted or binary dependencies
   whose failure modes outweigh their benefit when `docs/learnings.md`, path-scoped rules and the LSP plugin cover
   most of the need at zero infra. Both are documented as opt-ins, not shipped.
3. **The mediator is a convention, not a CLI.** Every pipeline ends in `plans/<slug>/{spec,plan,tasks}.md` — the
   same markdown artifact whichever pipeline produced it. Spec Kit's ceremony ("the spec kit tax" its own playbook
   named) is avoided; the tier table (A/B/C) right-sizes process instead. The task DAG is optional: markdown tasks
   are canonical, `scripts/sync-tasks.mjs --bd` creates missing Beads issues only when installed (markdown owns
   the text, Beads owns execution state; it never closes or deletes) and `just ready` shows the unblocked queue.
4. **OpenCode is the only harness.** `AGENTS.md` is the canonical brief; `.opencode/` and `opencode.jsonc` are
   its adapter; every gate is a `just` recipe so the definition of "done" is identical for the agent and for
   humans. OpenCode V2 has no Stop hook, so gate enforcement is `just check` plus lefthook plus CI, not a
   turn-blocking hook; the dynamic install check (registry existence and package age) is covered by CI and the
   pnpm release-age policy instead of a pre-tool hook. The permission posture is in `opencode.jsonc`.
5. **The process itself is measured.** `docs/metrics.md` ships with the template (commits, first-pass CI rate,
   review-rework ratio, $ per merged change), `scripts/agent-run.sh` makes unattended runs parse-safe, and the
   template's CI gains a gate-flake-rate check and a budget-capped golden-prompt smoke — an acceptance test for the
   vibe process itself.

## Consequences

- One adapter surface is maintained (OpenCode); `AGENTS.md` stays portable so another harness can be added as a
  thin adapter later, without changing the gates.
- Knowledge files can drift; mitigated by `docs-drift.sh` (AGENTS.md ≤ 60 lines is enforced), the `just distill`
  approval gate and the quarterly audit ritual.
- The golden-prompt smoke costs real tokens; it is weekly, manual-trigger by default, budget-capped, and skipped
  cleanly when its secret is absent.
- Dropping the vector memory and AST MCP means genuinely cross-session semantic search and whole-graph queries are
  not available by default; the opt-in path is documented in `docs/PLAYBOOK.md`.
