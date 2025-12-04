#!/usr/bin/env node

import { execSync } from "child_process";

const args = process.argv.slice(2);

if (args[0] === "--help") {
	console.log("Usage: chrome-network.js [options]");
	console.log("       chrome-network.js --get [reqid]");
	console.log("\nList or retrieve network requests from DevTools.");
	console.log("\nOptions:");
	console.log("  --types LIST     Filter by types: xhr,fetch,document,script,etc.");
	console.log("  --preserved      Include requests from last 3 navigations");
	console.log("  --limit N        Max requests to return");
	console.log("  --get [reqid]    Get request details (omit reqid for selected)");
	console.log("\nAvailable types: document, stylesheet, image, media, font, script,");
	console.log("  xhr, fetch, prefetch, websocket, manifest, ping, other");
	console.log("\nExamples:");
	console.log("  chrome-network.js");
	console.log("  chrome-network.js --types xhr,fetch");
	console.log("  chrome-network.js --preserved --limit 100");
	console.log("  chrome-network.js --get 123");
	console.log("  chrome-network.js --get              # Get selected in DevTools");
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
let reqId = null;
const options = {};

for (let i = 0; i < args.length; i++) {
	const arg = args[i];

	if (arg === "--get") {
		action = "get";
		const next = args[i + 1];
		if (next && !next.startsWith("--")) {
			reqId = parseInt(args[++i]);
		}
	} else if (arg === "--types") {
		options.resourceTypes = args[++i].split(",");
	} else if (arg === "--preserved") {
		options.includePreservedRequests = true;
	} else if (arg === "--limit") {
		options.pageSize = parseInt(args[++i]);
	}
}

try {
	let result;

	if (action === "get") {
		const params = reqId !== null && !isNaN(reqId) ? { reqid: reqId } : {};
		result = callMcp("get_network_request", params);
	} else {
		result = callMcp("list_network_requests", options);
	}

	console.log(result);
} catch (error) {
	console.error("Error:", error.message);
	process.exit(1);
}
