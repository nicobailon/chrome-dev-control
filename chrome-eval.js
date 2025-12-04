#!/usr/bin/env node

import { execSync } from "child_process";

const args = process.argv.slice(2);

if (args.length === 0 || args[0] === "--help") {
	console.log("Usage: chrome-eval.js '<js_function>'");
	console.log("       chrome-eval.js '<js_function>' --args '<json>'");
	console.log("\nEvaluate JavaScript in the page context.");
	console.log("Functions must return JSON-serializable values.");
	console.log("\nOptions:");
	console.log("  --args JSON   Pass element arguments by UID from snapshot");
	console.log("\nExamples:");
	console.log("  chrome-eval.js '() => document.title'");
	console.log("  chrome-eval.js '() => window.location.href'");
	console.log("  chrome-eval.js '() => document.querySelectorAll(\"a\").length'");
	console.log("  chrome-eval.js 'async () => await fetch(\"/api\").then(r => r.json())'");
	console.log("");
	console.log("  # Scrolling");
	console.log("  chrome-eval.js '() => window.scrollBy(0, 500)'");
	console.log("  chrome-eval.js '() => window.scrollTo(0, 0)'");
	console.log("  chrome-eval.js '() => window.scrollTo(0, document.body.scrollHeight)'");
	console.log("");
	console.log("  # With element args");
	console.log("  chrome-eval.js '(el) => el.innerText' --args '[{\"uid\":\"heading\"}]'");
	console.log("  chrome-eval.js '(el) => el.scrollIntoView()' --args '[{\"uid\":\"footer\"}]'");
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
let fn = "";
let argsJson = "";

for (let i = 0; i < args.length; i++) {
	const arg = args[i];

	if (arg === "--args") {
		argsJson = args[++i];
	} else if (!arg.startsWith("--")) {
		fn = arg;
	}
}

if (!fn) {
	console.error("Error: No function provided");
	process.exit(1);
}

try {
	const params = { function: fn };
	if (argsJson) {
		params.args = JSON.parse(argsJson);
	}

	const result = callMcp("evaluate_script", params);
	console.log(result);
} catch (error) {
	console.error("Error:", error.message);
	process.exit(1);
}
