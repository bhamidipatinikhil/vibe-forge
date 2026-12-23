// Tests the Beads mirror in scripts/sync-tasks.mjs with a stub `bd`: real titles and external
// refs are created, idempotency holds on the second run, and checked tasks are only hinted.
import { execFileSync } from "node:child_process";
import {
	chmodSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const script = join(process.cwd(), "scripts", "sync-tasks.mjs");
const dirs: string[] = [];

const workspace = () => {
	const dir = mkdtempSync(join(tmpdir(), "sync-tasks-"));
	dirs.push(dir);
	mkdirSync(join(dir, "plans", "demo"), { recursive: true });
	mkdirSync(join(dir, ".beads"), { recursive: true });
	mkdirSync(join(dir, "bin"), { recursive: true });
	const calls = join(dir, "bd-calls.log");
	const stub = join(dir, "bin", "bd");
	writeFileSync(
		stub,
		`#!/usr/bin/env bash
case "$1" in
  --version) exit 0 ;;
  list) printf '%s' "\${BD_LIST:-[]}" ;;
  create) printf 'create|%s|%s\\n' "$3" "$7" >> "$BD_CALLS" ;;
esac
`,
	);
	chmodSync(stub, 0o755);
	writeFileSync(
		join(dir, "plans", "demo", "tasks.md"),
		"- [ ] T001: First task\n- [ ] T002: Second task dep: T001\n- [x] T003: Done task\n",
	);
	return { calls, dir };
};

const run = (dir: string, calls: string, list = "[]") => {
	const { PATH } = process.env;
	return execFileSync(process.execPath, [script, "--bd"], {
		cwd: dir,
		encoding: "utf8",
		env: {
			...process.env,
			BD_CALLS: calls,
			BD_LIST: list,
			PATH: `${join(dir, "bin")}:${PATH ?? ""}`,
		},
	});
};

afterEach(() => {
	for (const dir of dirs.splice(0))
		rmSync(dir, { recursive: true, force: true });
});

describe("sync-tasks --bd", () => {
	it("creates open tasks with real titles and external refs, and hints checked ones", () => {
		const { calls, dir } = workspace();
		const out = run(dir, calls);
		const log = readFileSync(calls, "utf8");
		expect(log).toContain("create|demo: T001 First task|tasks-md:demo/T001");
		expect(log).toContain("create|demo: T002 Second task|tasks-md:demo/T002");
		expect(log).not.toContain("T003");
		expect(out).toContain("2 created");
		expect(out).toContain("'demo: T003 Done task' is checked");
	});

	it("is idempotent: a second run creates nothing already tracked", () => {
		const { calls, dir } = workspace();
		const list = JSON.stringify([
			{ title: "demo: T001 First task" },
			{ title: "demo: T002 Second task" },
		]);
		const out = run(dir, calls, list);
		expect(out).toContain("0 created, 2 already tracked");
		expect(existsSync(calls)).toBe(false); // no create ever ran, so the stub wrote no log
	});
});
