# Pack contract

A *pack* is one stack that a Copier `kind` renders on top of the core. The core is the process substrate (agent
workflow, mediator plans, gates, security policy, docs, update path). A pack adds only its toolchain and the files
that toolchain owns.

This contract is what "a kind exists" means. It is enforced by review and by the boundary test, not by hope.

## Required of every pack

1. **Renders clean.** `copier copy --vcs-ref HEAD --data-file tests/answers/<kind>.yml` succeeds with no warning
   that hides a missing file.
2. **Gate is green.** In the rendered project: install, then `just check` exits 0. `just ci` runs the heavy gates
   (mutation, SAST, secrets, licences) and is documented even when CI-only.
3. **Artifact works.** The primary artifact builds and passes a smoke test (binary `--help`, web export served and
   loaded, wheel imported, APK built, scene exported and booted).
4. **One example feature with its test.** Not a toy file: a feature that exercises the pack's own conventions and
   is covered by the pack's test runner.
5. **Same target vocabulary.** `just` defines `check`, `ci`, `test`, `lint`, `fmt`, `typecheck`, `build`, `run`,
   `doctor` (or prints an explicit `SKIP: <reason>` for a target the stack does not have).
6. **Harness is the same.** `opencode.jsonc`, `AGENTS.md` and `.opencode/` are core-owned; a pack may add a bounded
   stack section to AGENTS.md (max 15 lines) and nothing else.
7. **Docs.** A README coverage row, a stack ADR, a section of COMPLETE_GUIDE, and a TREE.txt regeneration.
8. **Update path proven.** A project rendered from the previous tag updates to HEAD with no `.rej` and no conflict
   markers.
9. **Metrics recorded.** Render time, `just check` time and gate flake rate for the answer set, in `docs/metrics.md`
   of the template repo.
10. **Boundary test passes.** Diffing the pack render against the `workspace` render with identical answers yields
    only files matched by the pack's declared `owned_globs` plus documented core extension points.

## Owned globs

Each pack declares its owned paths in `tests/packs/<kind>.txt` (one glob per line). The boundary test uses this
manifest. A pack that touches a path outside its manifest either widens the manifest deliberately (review) or is
wrong.

## Core extension points

The core files a pack may change (through Jinja branches) are:

- `justfile.jinja` (recipes)
- `flake.nix.jinja` (devShell packages)
- `AGENTS.md.jinja` (bounded stack section)
- `README.md.jinja` (stack description)
- `docs/PLAYBOOK.md.jinja` (stack commands)
- `opencode.jsonc.jinja` (stack-specific permission rules only)
- `.github/workflows/ci.yml` (a matrix entry or job)
- `docs/glossary.md` (stack terms)

Any other difference is a boundary violation.

## Kill criteria

A pack is removed (or never merges) when, after its timebox:

- it cannot render and pass `just check` on a supported runner;
- its artifact smoke test cannot be made deterministic;
- it fails the boundary test more than once for the same reason;
- no real project uses it in a quarter (demand-driven rule).

## Adding a pack

1. Open the stack ADR with the toolchain, the platforms, the verification mode and the external gates (signing,
   store review, hardware) that `just check` cannot cover.
2. Timebox a spike. No pack code before a go/no-go note.
3. Add the `kind` choice, its answer set, and its `tests/packs/<kind>.txt` manifest.
4. Implement, then prove the ten points above.
5. Record the metrics and the known gaps in README's coverage table.
