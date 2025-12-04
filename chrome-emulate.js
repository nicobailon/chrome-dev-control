#!/usr/bin/env node

import { execSync } from "child_process";

const args = process.argv.slice(2);

if (args.length === 0 || args[0] === "--help") {
	console.log("Usage: chrome-emulate.js <option> [value]");
	console.log("\nEmulate device conditions: network, CPU, geolocation.");
	console.log("\nNetwork Throttling:");
	console.log('  --network "Slow 3G"    Throttle to Slow 3G');
	console.log('  --network "Fast 3G"    Throttle to Fast 3G');
	console.log('  --network "Slow 4G"    Throttle to Slow 4G');
	console.log('  --network "Fast 4G"    Throttle to Fast 4G');
	console.log('  --network "Offline"    Go offline');
	console.log('  --network "No emulation"  Disable throttling');
	console.log("\nCPU Throttling:");
	console.log("  --cpu N              Slowdown factor 1-20 (1 = no throttle)");
	console.log("\nGeolocation:");
	console.log("  --geo LAT LON        Set location (lat: -90 to 90, lon: -180 to 180)");
	console.log("  --geo-clear          Clear geolocation override");
	console.log("\nExamples:");
	console.log('  chrome-emulate.js --network "Slow 3G"');
	console.log("  chrome-emulate.js --cpu 4");
	console.log("  chrome-emulate.js --geo 37.7749 -122.4194   # San Francisco");
	console.log("  chrome-emulate.js --geo-clear");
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
let description = "";

for (let i = 0; i < args.length; i++) {
	const arg = args[i];

	if (arg === "--network") {
		options.networkConditions = args[++i];
		description = `Network: ${options.networkConditions}`;
	} else if (arg === "--cpu") {
		options.cpuThrottlingRate = Math.min(20, Math.max(1, parseInt(args[++i]) || 1));
		description = `CPU throttle: ${options.cpuThrottlingRate}x`;
	} else if (arg === "--geo") {
		const lat = parseFloat(args[++i]);
		const lon = parseFloat(args[++i]);
		options.geolocation = { latitude: lat, longitude: lon };
		description = `Geolocation: ${lat}, ${lon}`;
	} else if (arg === "--geo-clear") {
		options.geolocation = null;
		description = "Geolocation: cleared";
	}
}

if (Object.keys(options).length === 0) {
	console.error("Error: No emulation option provided");
	console.error("Run: chrome-emulate.js --help");
	process.exit(1);
}

try {
	callMcp("emulate", options);
	console.log(`Emulation set: ${description}`);
} catch (error) {
	console.error("Error:", error.message);
	process.exit(1);
}
