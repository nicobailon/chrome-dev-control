#!/usr/bin/env node

import { execSync } from "child_process";

const args = process.argv.slice(2);

if (args.length < 2 || args[0] === "--help") {
	console.log("Usage: chrome-drag.js <from_uid> <to_uid>");
	console.log("\nDrag an element onto another element.");
	console.log("Get UIDs from chrome-snapshot.js output.");
	console.log("\nExamples:");
	console.log('  chrome-drag.js "draggable-item" "drop-zone"');
	console.log('  chrome-drag.js "task-card" "done-column"');
	process.exit(0);
}

const MCP_CMD = "npx -y @anthropic-ai/chrome-devtools-mcp@latest";
const SERVER = "chrome-devtools";

function callMcp(tool, params = {}) {
	const paramStr = Object.entries(params)
		.map(([k, v]) => `${k}:${JSON.stringify(v)}`)
		.join(" ");

	const cmd = `npx mcporter call --stdio "${MCP_CMD}" ${SERVER}.${tool} ${paramStr}`;

	try {
		return execSync(cmd, { encoding: "utf-8", stdio: ["pipe", "pipe", "pipe"] });
	} catch (error) {
		throw new Error(error.stderr || error.message);
	}
}

const from_uid = args[0];
const to_uid = args[1];

if (!from_uid || !to_uid) {
	console.error("Error: Both from_uid and to_uid required");
	process.exit(1);
}

try {
	callMcp("drag", { from_uid, to_uid });
	console.log(`Dragged "${from_uid}" to "${to_uid}"`);
} catch (error) {
	console.error("Error:", error.message);
	process.exit(1);
}
