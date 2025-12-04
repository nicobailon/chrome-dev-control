#!/usr/bin/env node

import { execSync } from "child_process";

const args = process.argv.slice(2);

if (args.length === 0 || args[0] === "--help") {
	console.log("Usage: chrome-navigate.js <url>");
	console.log("       chrome-navigate.js --back | --forward | --reload");
	console.log("       chrome-navigate.js --new <url>");
	console.log("       chrome-navigate.js --list | --select <idx> | --close <idx>");
	console.log("\nNavigate pages, manage tabs, and control browser history.");
	console.log("\nNavigation:");
	console.log("  <url>            Navigate current page to URL");
	console.log("  --back           Go back in history");
	console.log("  --forward        Go forward in history");
	console.log("  --reload         Reload page (add --no-cache to bypass cache)");
	console.log("  --wait <text>    Wait for text to appear on page");
	console.log("\nPage Management:");
	console.log("  --new <url>      Open new page at URL");
	console.log("  --list           List all open pages");
	console.log("  --select <idx>   Select page by index for subsequent commands");
	console.log("  --close <idx>    Close page by index");
	console.log("  --resize W H     Resize viewport to width x height");
	console.log("\nExamples:");
	console.log('  chrome-navigate.js "https://example.com"');
	console.log("  chrome-navigate.js --back");
	console.log("  chrome-navigate.js --reload --no-cache");
	console.log('  chrome-navigate.js --new "https://google.com"');
	console.log("  chrome-navigate.js --list");
	console.log("  chrome-navigate.js --select 0");
	console.log('  chrome-navigate.js --wait "Login successful"');
	console.log("  chrome-navigate.js --resize 1920 1080");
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
let action = "navigate";
let url = "";
let noCache = false;
let pageIdx = null;
let waitText = "";
let width = 0;
let height = 0;

for (let i = 0; i < args.length; i++) {
	const arg = args[i];

	if (arg === "--back") {
		action = "back";
	} else if (arg === "--forward") {
		action = "forward";
	} else if (arg === "--reload") {
		action = "reload";
	} else if (arg === "--no-cache") {
		noCache = true;
	} else if (arg === "--new") {
		action = "new";
		url = args[++i];
	} else if (arg === "--list") {
		action = "list";
	} else if (arg === "--select") {
		action = "select";
		pageIdx = parseInt(args[++i]);
	} else if (arg === "--close") {
		action = "close";
		pageIdx = parseInt(args[++i]);
	} else if (arg === "--wait") {
		action = "wait";
		waitText = args[++i];
	} else if (arg === "--resize") {
		action = "resize";
		width = parseInt(args[++i]);
		height = parseInt(args[++i]);
	} else if (!arg.startsWith("--") && !url) {
		url = arg;
	}
}

try {
	let result;

	switch (action) {
		case "navigate":
			if (!url) {
				console.error("Error: No URL provided");
				process.exit(1);
			}
			result = callMcp("navigate_page", { type: "url", url });
			console.log(`Navigated to: ${url}`);
			break;

		case "back":
			result = callMcp("navigate_page", { type: "back" });
			console.log("Navigated back");
			break;

		case "forward":
			result = callMcp("navigate_page", { type: "forward" });
			console.log("Navigated forward");
			break;

		case "reload":
			result = callMcp("navigate_page", { type: "reload", ignoreCache: noCache });
			console.log(`Reloaded${noCache ? " (cache bypassed)" : ""}`);
			break;

		case "new":
			if (!url) {
				console.error("Error: No URL provided for --new");
				process.exit(1);
			}
			result = callMcp("new_page", { url });
			console.log(`Opened new page: ${url}`);
			break;

		case "list":
			result = callMcp("list_pages", {});
			console.log("Open pages:\n");
			console.log(result);
			break;

		case "select":
			if (pageIdx === null || isNaN(pageIdx)) {
				console.error("Error: Invalid page index");
				process.exit(1);
			}
			result = callMcp("select_page", { pageIdx });
			console.log(`Selected page ${pageIdx}`);
			break;

		case "close":
			if (pageIdx === null || isNaN(pageIdx)) {
				console.error("Error: Invalid page index");
				process.exit(1);
			}
			result = callMcp("close_page", { pageIdx });
			console.log(`Closed page ${pageIdx}`);
			break;

		case "wait":
			if (!waitText) {
				console.error("Error: No text provided for --wait");
				process.exit(1);
			}
			result = callMcp("wait_for", { text: waitText });
			console.log(`Found: "${waitText}"`);
			break;

		case "resize":
			if (!width || !height) {
				console.error("Error: Both width and height required");
				process.exit(1);
			}
			result = callMcp("resize_page", { width, height });
			console.log(`Resized viewport to: ${width}x${height}`);
			break;
	}

	if (result && result.trim() && action !== "list") {
		console.log(result);
	}
} catch (error) {
	console.error("Error:", error.message);
	process.exit(1);
}
