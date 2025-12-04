#!/usr/bin/env node

import { execSync } from "child_process";

const args = process.argv.slice(2);

if (args.length === 0 || args[0] === "--help") {
	console.log("Usage: chrome-click.js <uid> [options]");
	console.log("\nClick, double-click, or hover on an element by UID.");
	console.log("Get UIDs from chrome-snapshot.js output.");
	console.log("\nOptions:");
	console.log("  --double     Double-click instead of single click");
	console.log("  --hover      Hover only (no click)");
	console.log("\nExamples:");
	console.log('  chrome-click.js "submit-btn"');
	console.log('  chrome-click.js "folder-icon" --double');
	console.log('  chrome-click.js "dropdown-menu" --hover');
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

// Parse arguments
let uid = "";
let mode = "click";
let dblClick = false;

for (let i = 0; i < args.length; i++) {
	const arg = args[i];

	if (arg === "--double") {
		dblClick = true;
	} else if (arg === "--hover") {
		mode = "hover";
	} else if (!arg.startsWith("--")) {
		uid = arg;
	}
}

if (!uid) {
	console.error("Error: No UID provided");
	console.error("Run chrome-snapshot.js first to get element UIDs");
	process.exit(1);
}

try {
	let result;
	if (mode === "hover") {
		result = callMcp("hover", { uid });
		console.log(`Hovered on: ${uid}`);
	} else {
		result = callMcp("click", { uid, dblClick });
		console.log(`${dblClick ? "Double-clicked" : "Clicked"} on: ${uid}`);
	}

	if (result.trim()) {
		console.log(result);
	}
} catch (error) {
	console.error("Error:", error.message);
	process.exit(1);
}
