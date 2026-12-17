const { defineConfig } = require("@playwright/test");
const base = require("./playwright.config");

// Keep a single worker per display. Give every new test a home by default.
const groups = {
  extension: /\/(extension|silent-renewal)\.spec\.js$/,
  recovery: /\/(auth-[^/]+|batch-evidence|telemetry-[^/]+)\.spec\.js$/,
  batch: /\/batch-(?!evidence\.)[^/]+\.spec\.js$/,
};

module.exports = defineConfig(base, {
  projects: [
    ...Object.entries(groups).map(([name, testMatch]) => ({ name, testMatch })),
    { name: "other", testIgnore: Object.values(groups) },
  ],
});
