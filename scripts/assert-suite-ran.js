/**
 * Fail when a Jest JSON report is missing or found no tests.
 * A suite that exits 0 after matching nothing must not count as a pass.
 */
const fs = require("fs");

const file = process.argv[2];
const label = process.argv[3] || "suite";

function fail(message) {
  console.error(`${label}: ${message}`);
  process.exit(1);
}

if (!file) {
  fail("missing result file path.");
}

if (!fs.existsSync(file)) {
  fail("Jest did not write a result file. Refusing to pass.");
}

let report;
try {
  report = JSON.parse(fs.readFileSync(file, "utf8"));
} catch {
  fail("Jest result file is not valid JSON. Refusing to pass.");
}

const total = report.numTotalTests;
if (!Number.isInteger(total) || total < 1) {
  fail(`found ${total ?? 0} tests. Refusing to pass.`);
}

console.log(`${label}: ${total} tests found.`);
