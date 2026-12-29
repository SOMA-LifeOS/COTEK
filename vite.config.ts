import { fileURLToPath } from "node:url";
import { basename } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import base from "./src-tauri/tauri.conf.json";
import android from "./src-tauri/tauri.android.conf.json";
import ios from "./src-tauri/tauri.ios.conf.json";
import windows from "./src-tauri/tauri.windows.conf.json";

const nativeBuilds: Record<string, { devUrl?: string; frontendDist: string }> = {
  android: android.build,
  ios: ios.build,
  windows: windows.build,
};
const build = nativeBuilds[process.env.TAURI_ENV_PLATFORM ?? ""] ?? base.build;
const configDirectory = new URL("./src-tauri/", import.meta.url);
const frontendDist = fileURLToPath(new URL(build.frontendDist, configDirectory));
const localLab = process.env.COTEK_SOMA_LOCAL === "1";
const personalLab = localLab && base.identifier === "com.yeonsik.note";
if (localLab && process.env.COTEK_SOMA_PROJECT_REF) {
  throw new Error("Build local and hosted SOMA separately.");
}

export default defineConfig({
  plugins: [react()],
  // Keep both .env files and inherited VITE_* credentials out of hosted builds.
  envDir: personalLab ? undefined : false,
  envPrefix: personalLab ? "VITE_" : [],
  resolve: {
    // Hosted sessions use Rust exclusively. The old SDK is limited to the personal lab.
    alias: !personalLab ? [{
      find: /^\.\/syncClientFactory$/,
      replacement: fileURLToPath(new URL("./packages/data/src/sync/publicClientFactory.ts", import.meta.url)),
    }] : [],
  },
  define: {
    "import.meta.env.COTEK_PUBLIC": JSON.stringify(base.identifier === "com.yeonsik.cotek"),
    "import.meta.env.COTEK_SOMA_LOCAL": JSON.stringify(localLab),
    // The frontend knows availability only. The endpoint is fixed in Rust.
    "import.meta.env.COTEK_SOMA_CLOUD": JSON.stringify(!localLab),
  },
  cacheDir: `node_modules/.vite/${basename(frontendDist)}`,
  clearScreen: false,
  server: {
    host: process.env.TAURI_DEV_HOST || "127.0.0.1",
    port: Number(new URL(build.devUrl ?? base.build.devUrl).port),
    strictPort: true,
  },
  build: {
    outDir: frontendDist,
    target: "es2020",
  },
});
