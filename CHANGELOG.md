# Changelog

Versions follow PEP 440 and are git tags prefixed with `v` (Copier sorts template tags with PEP 440).
Generated projects move between versions with `copier update`; entries that rename or remove template files
must come with a `_migrations` entry in `copier.yml`.

## Unreleased

- **OpenCode is the only harness.** The `harness` question and the Claude Code adapter (`.claude/`, `CLAUDE.md`, its
  hooks, settings, rules, skills and reviewer agent) are removed. The OpenCode adapter now lives in `.opencode/`
  (the `/check` command, the reviewer subagent, both skills) with `opencode.jsonc` as the single permission source
  (V2 `permissions` array). Agent rules moved to `docs/agent-rules/` and are indexed from `AGENTS.md`. A
  `_migrations` entry backs up an existing `.claude/` and `CLAUDE.md` to `*.bak` on update. ADR 0005 records the
  trade-offs (no Stop hook, no dynamic pre-install registry check).
- **Beads mirror fixed**: `just sync-tasks --bd` now creates issues with real titles, descriptions and external
  refs, deduplicates against all existing issues (closed included), and reports failures instead of swallowing
  them; `just ready` shows the unblocked queue.
- **Update path**: `template-test.yml` fails when no previous `v*` tag exists instead of silently skipping the
  update check.
- **Python ML pack** (`kind: python-ml`): a flat package with colocated tests, uv-managed environment, a
  deterministic numpy example (train/eval scripts, TOML configs), ruff + pyright strict + pytest/hypothesis +
  coverage gates, pip-audit in CI, a model card, JSON-only checkpoints and an opt-in `gpu` answer
  (`none`/`cuda`/`rocm`) documented in `docs/gpu-support.md`. ADR 0008.
- **Flutter pack** (`kind: flutter`): Dart/Flutter app with a counter example, unit and widget tests,
  `dart format` + `flutter analyze` + `flutter test` gates, a one-time `just platform` scaffold for the
  answered platform (`web` default or `linux`) and a CI release build. ADR 0009.
- **Godot pack** (`kind: godot`): a Godot 4 project with a data-owned scene, logic in a testable script, a
  minimal headless test runner, gdlint/gdformat, import + scene-boot gates, a committed web export preset,
  and a documented export-template gap (nixpkgs ships no templates). ADR 0010.
- Removed the expired `minimumReleaseAgeExclude` for better-auth 1.7.15.
- **`kind: rust-cli` pack**: a cargo workspace (`crates/<project_slug>`) with clap, thiserror, nextest, clippy,
  cargo-deny, cargo-audit, llvm-cov and mutants gates, a pinned-action CI workflow and ADR 0007.

## 0.1.0 (2026-11-12)

First release of vibe-forge: the enforced substrate of vibe-template (approach-2) combined with the knowledge
layer, pipelines and harness adapters of approach-1, plus the elements neither approach shipped.

- **Substrate (from vibe-template)**: Copier generator (`copier.yml`, `template/`, `new-project.sh`), the verified
  web/service scaffold (TanStack Start inside Hono, or Hono API only; Postgres, better-auth, pg-boss, email,
  feature flags, Sentry, OTel), the single `just check` quality gate wired into lefthook, the Claude Code Stop
  hook and CI, the security layer (sandbox, allow/ask/deny permissions, guard hooks, sops + age, SAST, the ASVS
  authorization suite, supply-chain workflows), CI/CD (ci, secpass, supply-chain, deploy, migrations,
  template-update), expand-only migrations with Squawk and the oasdiff breaking-change gate, and `copier update`
  following the template's `main`.
- **Harness adapters (new)**: the `harness` question (`claude`, `opencode` or `both`, default `both`). `.claude/`
  and `CLAUDE.md` render only for `claude`/`both`; a root `opencode.jsonc` (the permission posture mirroring
  the Claude deny/ask lists) and `.opencode/command/` (a `/check` command running the gate) render only for `opencode`/`both`.
  `AGENTS.md` is the shared, harness-neutral brief; `justfile`'s `shellcheck` and `doctor` recipes adapt to the
  rendered adapters. Gates stay in `just` recipes, so every harness (and a human) runs the identical gate.
- **Knowledge layer (new)**: `docs/glossary.md` (canonical terms), `docs/registry.md` (web only: the scoped
  component ledger with GLOBAL/ARCHETYPE/FEATURE/ATOM tiers), `docs/learnings.md` (dated post-mortems; promote
  recurring lessons into AGENTS.md or a rule), and `docs/metrics.md` (the monthly ledger: commits, first-pass CI
  rate, review-rework ratio, $ per merged change; `just metrics` prints the commit counts). `scripts/docs-drift.sh`
  fails when AGENTS.md exceeds 60 lines.
- **Pipelines (new)**: `pipelines/` holds pluggable interaction pipelines — `intent-driven`, `reference-study`
  (visual/asset harvesting and read-only code study merged into one pipeline) and `telemetry-driven` (a production
  signal becomes a failing test at the seam, then a fix, then a rule or ADR that makes the bug class impossible) —
  plus `_TEMPLATE.md` for new ones. Every pipeline ends in the mediator contract: `plans/<slug>/{spec,plan,tasks}.md`.
  Raw harvest material lives in the ephemeral `.scratch/pipelines/<slug>/` (git-ignored), with `just harvest-init`,
  `just prune-scratch` and `just distill` (show the glossary/registry diff; human approval before committing).
- **Task graph (new, optional)**: `scripts/sync-tasks.mjs` reads the `- [ ] T001 …` tasks and `dep:` links from
  `plans/**/*.md`, prints a dependency-ordered queue (cycles are errors), and with `--bd` mirrors them to the Beads
  CLI when it is installed; without `bd` it skips cleanly — markdown stays the canonical store either way.
- **Context hygiene (new)**: `scripts/offload-context.mjs` pipes verbose command output to
  `.scratch/context-dumps/` and returns a compact summary plus the path (outputs over 100 lines or 5 KiB); the
  `re-inject.sh` SessionStart hook adds the active plans, glossary size and last gate status to the session context
  so task context survives `/clear` and compaction.
- **Unattended runs (new)**: `scripts/agent-run.sh` wraps `claude --bare -p` with a budget cap and validates the
  JSON output parses (schema validation stays with Claude's own `--json-schema`).
- **Template CI (new)**: `template-test.yml` renders a seventh answer set (`service-opencode`, exercising the
  OpenCode-only path); `gate-flake-rate.yml` (weekly) renders a fresh default-web project and runs `just check`
  three times to catch gate flakiness; `golden-prompt.yml` (weekly, budget-capped, skipped without its secret) runs
  the documented worked-example brief unattended and asserts the gate goes green — an acceptance test for the vibe
  process itself.
- **Docs**: `COMPLETE_GUIDE.md` (the full walkthrough, rebranded), `README.md`, `docs/PLAYBOOK.md` (harness-neutral,
  with the tier table and the distill ritual), ADRs 0001–0003 from the substrate plus ADR 0004 (the knowledge layer
  and pipelines decision).
