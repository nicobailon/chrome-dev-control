#!/usr/bin/env node

import { execSync } from "child_process";

const args = process.argv.slice(2);

if (args.length === 0 || args[0] === "--help") {
	console.log("Usage: chrome-screenshot.js [options]");
	console.log("\nCapture a screenshot of the current page or element.");
	console.log("\nOptions:");
	console.log("  --full       Capture full scrollable page (not just viewport)");
	console.log("  --uid ID     Capture specific element by UID from snapshot");
	console.log("  --file PATH  Save to file (default: outputs base64)");
	console.log("  --format FMT png, jpeg, or webp (default: png)");
	console.log("  --quality N  JPEG/WebP quality 0-100 (ignored for PNG)");
	console.log("\nExamples:");
	console.log("  chrome-screenshot.js --file /tmp/page.png");
	console.log("  chrome-screenshot.js --full --file /tmp/full.png");
	console.log("  chrome-screenshot.js --uid hero-image --file /tmp/hero.png");
	console.log("  chrome-screenshot.js --format jpeg --quality 85 --file /tmp/page.jpg");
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

	if (arg === "--full") {
		options.fullPage = true;
	} else if (arg === "--uid") {
		options.uid = args[++i];
	} else if (arg === "--file") {
		options.filePath = args[++i];
	} else if (arg === "--format") {
		options.format = args[++i];
	} else if (arg === "--quality") {
		options.quality = parseInt(args[++i]) || 85;
	}
}

// Validate
if (options.fullPage && options.uid) {
	console.error("Error: --full and --uid are mutually exclusive");
	process.exit(1);
}

try {
	const result = callMcp("take_screenshot", options);
	console.log(result);

	if (options.filePath) {
		console.log(`\nScreenshot saved to: ${options.filePath}`);
	}
} catch (error) {
	console.error("Error:", error.message);
	process.exit(1);
}
