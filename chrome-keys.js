#!/usr/bin/env node

import { execSync } from "child_process";

const args = process.argv.slice(2);

if (args.length === 0 || args[0] === "--help") {
	console.log("Usage: chrome-keys.js <key>");
	console.log("\nPress keyboard keys or key combinations.");
	console.log("Use when fill() cannot be used (shortcuts, navigation, special keys).");
	console.log("\nModifiers: Control, Shift, Alt, Meta");
	console.log("\nExamples:");
	console.log('  chrome-keys.js "Enter"');
	console.log('  chrome-keys.js "Escape"');
	console.log('  chrome-keys.js "Tab"');
	console.log('  chrome-keys.js "Control+A"');
	console.log('  chrome-keys.js "Control+C"');
	console.log('  chrome-keys.js "Control+V"');
	console.log('  chrome-keys.js "Control+Shift+R"');
	console.log('  chrome-keys.js "ArrowDown"');
	console.log('  chrome-keys.js "PageDown"');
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

const key = args[0];

if (!key) {
	console.error("Error: No key provided");
	process.exit(1);
}

try {
	callMcp("press_key", { key });
	console.log(`Pressed: ${key}`);
} catch (error) {
	console.error("Error:", error.message);
	process.exit(1);
}
