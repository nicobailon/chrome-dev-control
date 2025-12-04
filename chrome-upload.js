#!/usr/bin/env node

import { execSync } from "child_process";

const args = process.argv.slice(2);

if (args.length < 2 || args[0] === "--help") {
	console.log("Usage: chrome-upload.js <uid> <filepath>");
	console.log("\nUpload a file through a file input element.");
	console.log("Get UIDs from chrome-snapshot.js output.");
	console.log("\nExamples:");
	console.log('  chrome-upload.js "file-input" "/path/to/document.pdf"');
	console.log('  chrome-upload.js "avatar-upload" "/tmp/photo.jpg"');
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

const uid = args[0];
const filePath = args[1];

if (!uid || !filePath) {
	console.error("Error: Both uid and filepath required");
	process.exit(1);
}

try {
	callMcp("upload_file", { uid, filePath });
	console.log(`Uploaded "${filePath}" via "${uid}"`);
} catch (error) {
	console.error("Error:", error.message);
	process.exit(1);
}
