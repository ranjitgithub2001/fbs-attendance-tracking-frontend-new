import process from "node:process";
import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { assertAttendanceProductionEnv } from "./src/config/urlValidation.js";

export default defineConfig(({ command, mode }) => {
  if (command === "build") {
    assertAttendanceProductionEnv(loadEnv(mode, process.cwd(), ""));
  }

  return {
    plugins: [react()],
    test: {
      environment: "jsdom",
      setupFiles: "./src/test/setup.js",
    },
  };
});
