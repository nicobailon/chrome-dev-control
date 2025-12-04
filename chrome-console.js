#!/usr/bin/env node

import { execSync } from "child_process";

const args = process.argv.slice(2);

if (args[0] === "--help") {
	console.log("Usage: chrome-console.js [options]");
	console.log("       chrome-console.js --get <msgid>");
	console.log("\nList or retrieve console messages from the browser.");
	console.log("\nOptions:");
	console.log("  --types LIST     Filter by types: log,error,warn,info,debug");
	console.log("  --preserved      Include messages from last 3 navigations");
	console.log("  --limit N        Max messages to return");
	console.log("  --get <msgid>    Get specific message by ID");
	console.log("\nAvailable types: log, debug, info, error, warn, dir, dirxml,");
	console.log("  table, trace, clear, startGroup, endGroup, assert, count, timeEnd");
	console.log("\nExamples:");
	console.log("  chrome-console.js");
	console.log("  chrome-console.js --types error,warn");
	console.log("  chrome-console.js --preserved --limit 50");
	console.log("  chrome-console.js --get 42");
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
let action = "list";
let msgId = null;
const options = {};

for (let i = 0; i < args.length; i++) {
	const arg = args[i];

	if (arg === "--get") {
		action = "get";
		msgId = parseInt(args[++i]);
	} else if (arg === "--types") {
		options.types = args[++i].split(",");
	} else if (arg === "--preserved") {
		options.includePreservedMessages = true;
	} else if (arg === "--limit") {
		options.pageSize = parseInt(args[++i]);
	}
}

try {
	let result;

	if (action === "get") {
		if (msgId === null || isNaN(msgId)) {
			console.error("Error: Invalid message ID");
			process.exit(1);
		}
		result = callMcp("get_console_message", { msgid: msgId });
	} else {
		result = callMcp("list_console_messages", options);
	}

	console.log(result);
} catch (error) {
	console.error("Error:", error.message);
	process.exit(1);
}
