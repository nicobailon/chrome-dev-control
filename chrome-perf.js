#!/usr/bin/env node

import { execSync } from "child_process";

const args = process.argv.slice(2);

if (args.length === 0 || args[0] === "--help") {
	console.log("Usage: chrome-perf.js --start [options]");
	console.log("       chrome-perf.js --stop");
	console.log("       chrome-perf.js --insight <setId> <name>");
	console.log("\nPerformance tracing and Core Web Vitals analysis.");
	console.log("\nCommands:");
	console.log("  --start              Start performance trace");
	console.log("    --reload           Reload page when trace starts");
	console.log("    --auto-stop        Automatically stop recording");
	console.log("  --stop               Stop active trace");
	console.log("  --insight <id> <n>   Analyze specific insight");
	console.log("\nInsight names: DocumentLatency, LCPBreakdown, RenderBlocking, etc.");
	console.log("\nExamples:");
	console.log("  chrome-perf.js --start --reload --auto-stop");
	console.log("  chrome-perf.js --start --reload");
	console.log("  chrome-perf.js --stop");
	console.log('  chrome-perf.js --insight "set-123" "LCPBreakdown"');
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
let action = "";
let reload = false;
let autoStop = false;
let insightSetId = "";
let insightName = "";

for (let i = 0; i < args.length; i++) {
	const arg = args[i];

	if (arg === "--start") {
		action = "start";
	} else if (arg === "--stop") {
		action = "stop";
	} else if (arg === "--reload") {
		reload = true;
	} else if (arg === "--auto-stop") {
		autoStop = true;
	} else if (arg === "--insight") {
		action = "insight";
		insightSetId = args[++i];
		insightName = args[++i];
	}
}

if (!action) {
	console.error("Error: No action specified (--start, --stop, or --insight)");
	process.exit(1);
}

try {
	let result;

	switch (action) {
		case "start":
			result = callMcp("performance_start_trace", { reload, autoStop });
			console.log(`Performance trace started${reload ? " (with reload)" : ""}${autoStop ? " (auto-stop)" : ""}`);
			break;

		case "stop":
			result = callMcp("performance_stop_trace", {});
			console.log("Performance trace stopped");
			break;

		case "insight":
			if (!insightSetId || !insightName) {
				console.error("Error: Both insightSetId and insightName required");
				process.exit(1);
			}
			result = callMcp("performance_analyze_insight", { insightSetId, insightName });
			break;
	}

	if (result && result.trim()) {
		console.log(result);
	}
} catch (error) {
	console.error("Error:", error.message);
	process.exit(1);
}
