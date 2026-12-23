#!/usr/bin/env node
// sync-tasks.mjs — read every plans/**/*.md, extract the task list ("- [ ] T001: title" lines
// with optional "dep: T001,T002" suffixes), and print a dependency-ordered queue. Cycles are
// errors. With --bd (and the bd CLI installed) the same tasks are mirrored into Beads.
//
// The mirror is idempotent and one-way by construction:
//   • markdown owns the text; Beads owns execution state (claim, close, blockers)
//   • a task's Beads title is "<feature>: T001 <title>", deduplicated against
//     `bd list --all --json -n 0` (closed issues included, so finished work is never recreated)
//   • only missing issues are created; this script never closes, reopens or deletes anything
//   • a checked task that Beads never saw is surfaced as a hint, not silently faked
// Verified against the bd CLI's `create --json <title> -d <desc> --external-ref <ref>` interface;
// run `bd --version` if a flag changes.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const useBd = process.argv.includes("--bd");
const plansDir = join(process.cwd(), "plans");
if (!existsSync(plansDir)) {
	console.log("sync-tasks: no plans/ directory yet");
	process.exit(0);
}

const files = [];
const walk = (dir) => {
	for (const e of readdirSync(dir, { withFileTypes: true })) {
		const p = join(dir, e.name);
		if (e.isDirectory()) walk(p);
		else if (e.name.endsWith(".md")) files.push(p);
	}
};
walk(plansDir);

// A plan lives at plans/<feature>/..., so the first path segment names the feature. Tasks in
// different features may reuse T001, so the map is keyed by "<feature>/<id>", not by id alone.
const featureOf = (file) => {
	const parts = relative(plansDir, file).split(sep);
	return parts.length > 1 ? parts[0] : parts[0].replace(/\.md$/, "");
};

const tasks = new Map();
let ignored = 0;
for (const file of files) {
	const feature = featureOf(file);
	const text = readFileSync(file, "utf8");
	for (const line of text.split("\n")) {
		const m = line.match(/^- \[([ xX])\] (T\d+):?(.*)$/);
		if (!m) {
			if (/^- \[[ xX]\]/.test(line)) ignored += 1;
			continue;
		}
		const [, done, id, rest] = m;
		const depMatch = rest.match(
			/\b(?:dep|depends)\s*[: ]\s*((?:T\d+)(?:\s*,\s*T\d+)*)/i,
		);
		const deps = depMatch ? depMatch[1].split(/\s*,\s*/) : [];
		const title = (depMatch ? rest.replace(depMatch[0], "") : rest)
			.replace(/^[:\s-]+/, "")
			.trim();
		tasks.set(`${feature}/${id}`, {
			key: `${feature}/${id}`,
			feature,
			id,
			title: title || "(untitled)",
			done: done !== " ",
			deps,
			file: relative(process.cwd(), file),
			raw: line,
		});
	}
}

if (tasks.size === 0) {
	console.log(
		"sync-tasks: no tasks found under plans/ (expected '- [ ] T001: title' lines)",
	);
	process.exit(0);
}

// Kahn topological order; cycles are reported, not silently dropped.
const open = [...tasks.values()].filter((t) => !t.done);
const ordered = [];
const state = new Map();
const visit = (t) => {
	if (state.get(t.key) === "done") return;
	if (state.get(t.key) === "visiting") {
		console.error(
			`sync-tasks: dependency cycle involving ${t.feature}/${t.id}`,
		);
		process.exit(1);
	}
	state.set(t.key, "visiting");
	for (const dep of t.deps) {
		const d = tasks.get(`${t.feature}/${dep}`);
		if (d && !d.done) visit(d);
	}
	state.set(t.key, "done");
	ordered.push(t);
};
for (const t of open) visit(t);

console.log(
	`sync-tasks: ${open.length} open of ${tasks.size} tasks (dependency order; the first with no open deps is ready)`,
);
for (const [i, t] of ordered.entries()) {
	const deps = t.deps.length ? `, dep: ${t.deps.join(",")}` : "";
	console.log(`  ${i + 1}. ${t.id} (${t.feature})${deps} (${t.file})`);
}
if (ignored > 0) {
	console.log(
		`sync-tasks: ${ignored} checkbox line(s) without a T### id were ignored`,
	);
}

if (!useBd) process.exit(0);

// Optional mirror into Beads: only when --bd was passed and the bd CLI is available.
const bd = existsSync(join(process.cwd(), "node_modules", ".bin", "bd"))
	? "node_modules/.bin/bd"
	: "bd";
try {
	execFileSync(bd, ["--version"], { stdio: "ignore" });
} catch {
	console.log(
		"sync-tasks: bd not installed; markdown remains the canonical store (npm i -g @beads/bd to enable)",
	);
	process.exit(0);
}
if (!existsSync(join(process.cwd(), ".beads"))) {
	console.log(
		"sync-tasks: .beads/ not initialized; run 'bd init' first (markdown remains canonical)",
	);
	process.exit(0);
}

let listed;
try {
	listed = execFileSync(bd, ["list", "--all", "--json", "-n", "0"], {
		encoding: "utf8",
	});
} catch (error) {
	console.error(
		`sync-tasks: bd list failed: ${error instanceof Error ? error.message : String(error)}`,
	);
	process.exit(1);
}
let tracked = new Set();
try {
	const issues = JSON.parse(listed || "[]");
	tracked = new Set(
		issues
			.filter((issue) => issue && typeof issue.title === "string")
			.map((issue) => issue.title),
	);
} catch {
	console.error("sync-tasks: could not parse `bd list --json` output");
	process.exit(1);
}

let created = 0;
let already = 0;
let hinted = 0;
let failed = 0;
for (const t of [...ordered, ...[...tasks.values()].filter((t) => t.done)]) {
	const title = `${t.feature}: ${t.id} ${t.title}`;
	if (tracked.has(title)) {
		already += 1;
		continue;
	}
	if (t.done) {
		// Checked in markdown but unknown to Beads: surface it instead of guessing a close.
		console.log(
			`hint: '${title}' is checked in ${t.file} but has no bd issue (was it closed under another title?)`,
		);
		hinted += 1;
		continue;
	}
	const desc = `Source: ${t.file}\nRaw: ${t.raw}\nMirrored by scripts/sync-tasks.mjs.`;
	try {
		execFileSync(
			bd,
			[
				"create",
				"--json",
				title,
				"-d",
				desc,
				"--external-ref",
				`tasks-md:${t.feature}/${t.id}`,
			],
			{ stdio: "ignore" },
		);
		created += 1;
	} catch {
		failed += 1;
		console.error(`sync-tasks: bd create failed for '${title}'`);
	}
}

console.log(
	`sync-tasks: ${created} created, ${already} already tracked, ${hinted} checked-but-untracked (see hints), ${failed} failed`,
);
if (failed > 0) process.exit(1);
