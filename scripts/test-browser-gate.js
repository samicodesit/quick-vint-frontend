// Only split the full local run when every group can have its own display.
// Explicit Playwright arguments, headed debugging and small machines stay serial.
const { spawn, spawnSync } = require("node:child_process");
const os = require("node:os");
const args = process.argv.slice(2);
const parallel = !args.length && process.platform === "linux" &&
  process.env.E2E_HEADED !== "1" && process.env.E2E_SERIAL !== "1" &&
  os.availableParallelism() >= 8 && os.totalmem() >= 12 * 1024 ** 3 &&
  spawnSync("xvfb-run", ["--help"]).status === 0;

function run(displayArgs, testArgs) {
  const command = [...displayArgs, process.execPath, require.resolve("@playwright/test/cli"), "test", ...testArgs];
  const child = spawn(command[0], command.slice(1), { stdio: "inherit" });
  child.on("error", error => {
    console.error(error);
    process.exitCode = 1;
  });
  child.on("close", code => {
    if (code !== 0) process.exitCode = 1;
  });
}

if (parallel) {
  const { projects } = require("../playwright.gate.config");
  projects.forEach(({ name }, index) => {
    run(["xvfb-run", "-a", "-n", String(140 + 10 * index)], [
      "--config=playwright.gate.config.js", "--project=" + name,
      "--output=test-results/" + name, "--reporter=list",
    ]);
  });
} else {
  run([], args);
}
