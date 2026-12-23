# 0006 — Pack contract for multi-stack support

- Status: Accepted
- Date: 2026-12-23

## Context

The template started as one stack (TypeScript/Hono/Postgres with an optional web UI). Supporting Flutter, Godot,
Python ML and Rust CLI by piling more conditionals into the same files would make every change a cross-stack
regression risk, and "it renders" would become the only test. A boundary is needed between the process substrate
(which every project shares) and a stack (which only some projects need).

## Decision

- Keep one Copier template with `kind` as the pack selector for now. Split into an umbrella core+pack repository
  only when a measured trigger fires (> 9 kinds, > 60 s render, > 3 cross-pack regressions in a month,
  `copier.yml` > 300 lines, `justfile.jinja` > 500 lines).
- The core owns: the mediator contract and pipelines, AGENTS.md skeleton, harness adapter, `just` target
  vocabulary, security policy, docs-drift, sync-tasks, update logic and migrations.
- A pack owns: stack dependencies, stack recipes, `src/` layout, platform scaffolding, platform CI jobs, release
  workflow, stack ADR and example feature.
- `docs/pack-contract.md` defines the ten requirements, the owned-globs manifest (`tests/packs/<kind>.txt`), the
  core extension points and the kill criteria.
- A boundary test renders `workspace` and each pack with identical answers and fails on any file-set or content
  difference outside the manifest plus extension points.
- `workspace` is the universal fallback: core only, no app, no database, no auth. Any stack is usable on day one;
  a pack only adds generated code and stack-specific gates.

## Consequences

- Adding a kind is a bounded, testable unit instead of a conditional in every file.
- The render matrix grows by one answer set per kind; minimal answer sets keep it affordable.
- The `workspace` kind has no app scaffolding, so `just check` there covers process files only (markdown, shell,
  secrets, docs drift).
- The split trigger is measured, not guessed; the single-template form stays until then.
