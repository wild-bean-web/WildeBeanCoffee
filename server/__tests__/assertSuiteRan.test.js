import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const script = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../scripts/assert-suite-ran.js",
);

function run(report) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "suite-ran-"));
  const file = path.join(dir, "results.json");
  const target = report === undefined ? path.join(dir, "missing.json") : file;
  if (report !== undefined) {
    fs.writeFileSync(file, JSON.stringify(report));
  }
  const result = spawnSync(process.execPath, [script, target, "example"], {
    encoding: "utf8",
  });
  fs.rmSync(dir, { recursive: true, force: true });
  return result;
}

describe("assert-suite-ran", () => {
  it("passes when the suite found at least one test", () => {
    const result = run({ numTotalTests: 2 });
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/2 tests found/);
  });

  it("fails when the suite found zero tests", () => {
    const result = run({ numTotalTests: 0 });
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/found 0 tests/);
  });

  it("fails when Jest did not write a result file", () => {
    const result = run(undefined);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/did not write a result file/);
  });
});
