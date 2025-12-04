#!/usr/bin/env node

import { execSync } from "child_process";

const args = process.argv.slice(2);

if (args[0] === "--help") {
	console.log("Usage: chrome-snapshot.js [options]");
	console.log("\nTake an accessibility tree snapshot of the current page.");
	console.log("Returns element UIDs needed for interactions (click, fill, etc.)");
	console.log("\nOptions:");
	console.log("  --verbose    Include full a11y tree details");
	console.log("  --file PATH  Save snapshot to file instead of stdout");
	console.log("\nExamples:");
	console.log("  chrome-snapshot.js");
	console.log("  chrome-snapshot.js --verbose");
	console.log("  chrome-snapshot.js --file /tmp/snapshot.txt");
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
const options = {};

for (let i = 0; i < args.length; i++) {
	const arg = args[i];

	if (arg === "--verbose") {
		options.verbose = true;
	} else if (arg === "--file") {
		options.filePath = args[++i];
	}
}

try {
	const result = callMcp("take_snapshot", options);
	console.log(result);
	console.log("\n💡 Use UIDs from this snapshot with chrome-click.js, chrome-fill.js, etc.");
} catch (error) {
	console.error("Error:", error.message);
	process.exit(1);
}
