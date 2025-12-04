#!/usr/bin/env node

import { execSync } from "child_process";

const args = process.argv.slice(2);

if (args.length === 0 || args[0] === "--help") {
	console.log("Usage: chrome-scroll.js <direction> [amount]");
	console.log("       chrome-scroll.js --to <uid>");
	console.log("\nScroll the page or to a specific element.");
	console.log("\nDirections:");
	console.log("  down [px]        Scroll down (default: 500px)");
	console.log("  up [px]          Scroll up (default: 500px)");
	console.log("  top              Scroll to top of page");
	console.log("  bottom           Scroll to bottom of page");
	console.log("  page-down        Scroll down one viewport height");
	console.log("  page-up          Scroll up one viewport height");
	console.log("\nElement Scrolling:");
	console.log("  --to <uid>       Scroll element into view (smooth)");
	console.log("  --to <uid> --instant   Scroll element into view (instant)");
	console.log("\nExamples:");
	console.log("  chrome-scroll.js down");
	console.log("  chrome-scroll.js down 1000");
	console.log("  chrome-scroll.js up 300");
	console.log("  chrome-scroll.js top");
	console.log("  chrome-scroll.js bottom");
	console.log("  chrome-scroll.js page-down");
	console.log('  chrome-scroll.js --to "footer"');
	console.log('  chrome-scroll.js --to "section-3" --instant');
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
let direction = "";
let amount = 500;
let toUid = "";
let instant = false;

for (let i = 0; i < args.length; i++) {
	const arg = args[i];

	if (arg === "--to") {
		toUid = args[++i];
	} else if (arg === "--instant") {
		instant = true;
	} else if (!arg.startsWith("--")) {
		if (!direction) {
			direction = arg.toLowerCase();
		} else {
			amount = parseInt(arg) || 500;
		}
	}
}

// Build JavaScript function based on action
let jsFunction = "";
let description = "";

if (toUid) {
	// Scroll element into view
	const behavior = instant ? "instant" : "smooth";
	jsFunction = `(el) => { el.scrollIntoView({ behavior: "${behavior}", block: "center" }); return "scrolled"; }`;
	description = `Scrolled to element: ${toUid}`;
} else {
	switch (direction) {
		case "down":
			jsFunction = `() => { window.scrollBy({ top: ${amount}, behavior: "smooth" }); return window.scrollY; }`;
			description = `Scrolled down ${amount}px`;
			break;

		case "up":
			jsFunction = `() => { window.scrollBy({ top: -${amount}, behavior: "smooth" }); return window.scrollY; }`;
			description = `Scrolled up ${amount}px`;
			break;

		case "top":
			jsFunction = `() => { window.scrollTo({ top: 0, behavior: "smooth" }); return "top"; }`;
			description = "Scrolled to top";
			break;

		case "bottom":
			jsFunction = `() => { window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }); return "bottom"; }`;
			description = "Scrolled to bottom";
			break;

		case "page-down":
			jsFunction = `() => { window.scrollBy({ top: window.innerHeight * 0.9, behavior: "smooth" }); return window.scrollY; }`;
			description = "Scrolled down one page";
			break;

		case "page-up":
			jsFunction = `() => { window.scrollBy({ top: -window.innerHeight * 0.9, behavior: "smooth" }); return window.scrollY; }`;
			description = "Scrolled up one page";
			break;

		default:
			console.error(`Error: Unknown direction "${direction}"`);
			console.error("Valid: down, up, top, bottom, page-down, page-up");
			process.exit(1);
	}
}

try {
	const params = { function: jsFunction };

	if (toUid) {
		params.args = [{ uid: toUid }];
	}

	callMcp("evaluate_script", params);
	console.log(description);
} catch (error) {
	console.error("Error:", error.message);
	process.exit(1);
}
