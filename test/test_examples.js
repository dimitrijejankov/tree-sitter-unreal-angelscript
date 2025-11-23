const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const examplesDir = path.join(__dirname, "..", "examples");

// Get all .as files in the examples directory
const files = fs.readdirSync(examplesDir).filter((f) => f.endsWith(".as"));

let passed = 0;
let failed = 0;
const failures = [];

console.log("Testing example files...\n");

for (const file of files) {
  const filePath = path.join(examplesDir, file);
  try {
    const output = execSync(`npx tree-sitter parse "${filePath}"`, {
      encoding: "utf-8",
      stdio: ["pipe", "pipe", "pipe"],
    });

    // Check if output contains ERROR nodes
    if (output.includes("ERROR")) {
      const errorCount = (output.match(/ERROR/g) || []).length;
      console.log(`  \x1b[31m✗\x1b[0m ${file} (${errorCount} errors)`);
      failed++;
      failures.push({ file, errorCount });
    } else {
      console.log(`  \x1b[32m✓\x1b[0m ${file}`);
      passed++;
    }
  } catch (error) {
    console.log(`  \x1b[31m✗\x1b[0m ${file} (parse failed)`);
    failed++;
    failures.push({ file, error: error.message });
  }
}

console.log(`\n${passed} passed, ${failed} failed`);

if (failed > 0) {
  console.log("\nFailures:");
  for (const f of failures) {
    if (f.errorCount) {
      console.log(`  - ${f.file}: ${f.errorCount} ERROR nodes`);
    } else {
      console.log(`  - ${f.file}: ${f.error}`);
    }
  }
  process.exit(1);
}
