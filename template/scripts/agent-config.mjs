#!/usr/bin/env node
// agent-config.mjs - the agent adapter is valid: opencode.jsonc parses, the files AGENTS.md names exist,
// and no removed Claude adapter is left active.
import { existsSync, readFileSync } from "node:fs";

let failed = false;
const fail = (message) => {
	console.error(`agent-config: ${message}`);
	failed = true;
};

const stripLineComments = (text) =>
	text
		.split("\n")
		.map((line) => line.replace(/^\s*\/\/.*$/, ""))
		.join("\n");

try {
	JSON.parse(stripLineComments(readFileSync("opencode.jsonc", "utf8")));
} catch (error) {
	fail(`opencode.jsonc does not parse: ${error.message}`);
}

for (const file of [
	"AGENTS.md",
	"docs/glossary.md",
	".opencode/command/check.md",
]) {
	if (!existsSync(file)) fail(`missing ${file}`);
}

const agents = existsSync("AGENTS.md") ? readFileSync("AGENTS.md", "utf8") : "";
for (const [, path] of agents.matchAll(/`(docs\/agent-rules\/[^`]+)`/g)) {
	if (!existsSync(path)) fail(`AGENTS.md names ${path}, which does not exist`);
}

if (existsSync(".claude") || existsSync("CLAUDE.md")) {
	console.warn(
		"agent-config: .claude/ or CLAUDE.md is left over from the removed Claude adapter; keep it only as *.bak",
	);
}

process.exit(failed ? 1 : 0);
