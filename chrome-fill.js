#!/usr/bin/env node

import { execSync } from "child_process";

const args = process.argv.slice(2);

if (args.length === 0 || args[0] === "--help") {
	console.log("Usage: chrome-fill.js <uid> <value>");
	console.log("       chrome-fill.js --form '<json>'");
	console.log("\nFill input fields, textareas, or select dropdowns.");
	console.log("Get UIDs from chrome-snapshot.js output.");
	console.log("\nOptions:");
	console.log("  --form JSON  Fill multiple fields at once");
	console.log("\nExamples:");
	console.log('  chrome-fill.js "email-input" "user@example.com"');
	console.log('  chrome-fill.js "country-select" "United States"');
	console.log('  chrome-fill.js --form \'[{"uid":"email","value":"a@b.com"},{"uid":"pass","value":"secret"}]\'');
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
let value = "";
let formJson = "";

for (let i = 0; i < args.length; i++) {
	const arg = args[i];

	if (arg === "--form") {
		formJson = args[++i];
	} else if (!arg.startsWith("--")) {
		if (!uid) {
			uid = arg;
		} else if (!value) {
			value = arg;
		}
	}
}

try {
	if (formJson) {
		const elements = JSON.parse(formJson);
		callMcp("fill_form", { elements });
		console.log(`Filled ${elements.length} form field(s)`);
		elements.forEach((el, i) => {
			console.log(`  ${i + 1}. ${el.uid}: "${el.value}"`);
		});
	} else {
		if (!uid || !value) {
			console.error("Error: Both <uid> and <value> required");
			console.error("Usage: chrome-fill.js <uid> <value>");
			process.exit(1);
		}

		callMcp("fill", { uid, value });
		console.log(`Filled "${uid}" with: "${value}"`);
	}
} catch (error) {
	console.error("Error:", error.message);
	process.exit(1);
}
