import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { loadConfigFromFile } from "vite";
import { afterEach, expect, it, vi } from "vitest";
import base from "../src-tauri/tauri.conf.json";
import windows from "../src-tauri/tauri.windows.conf.json";

it("keeps the Windows installer and native profile identity across display-name changes", () => {
  const effective = { ...base, ...windows };
  expect(effective).toMatchObject({
    productName: "Yeonsik_Note",
    mainBinaryName: "Yeonsik_Note",
    identifier: "com.yeonsik.note",
    bundle: { targets: "nsis" },
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it.each([false, true])("ships hosted SOMA by default and isolates the opt-in lab (lab=%s)", async local => {
  vi.stubEnv("COTEK_SOMA_PROJECT_REF", undefined);
  vi.stubEnv("COTEK_SOMA_LOCAL", local ? "1" : undefined);
  const loaded = await loadConfigFromFile({ command: "build", mode: "production" }, resolve("vite.config.ts"));
  const project = readFileSync("src-tauri/soma-project.txt", "utf8").trim();
  expect(project).toMatch(/^[a-z0-9]{20}$/);
  expect(loaded?.config.define).toMatchObject({
    "import.meta.env.COTEK_SOMA_CLOUD": JSON.stringify(!local),
    "import.meta.env.COTEK_SOMA_LOCAL": JSON.stringify(local),
  });
  expect(JSON.stringify(loaded?.config.define)).not.toContain(project);
  if (!local) {
    expect(loaded?.config.envDir).toBe(false);
    expect(loaded?.config.envPrefix).toEqual([]);
  }
});

it.each([
  { target: "web", port: 1420 },
  { target: "windows", port: 1420 },
  { target: "android", port: 1421 },
  { target: "ios", port: 1422 },
])("serves and builds the $target frontend in its own target directory", async ({ target, port }) => {
  const mobile = target === "android" || target === "ios";
  vi.stubEnv("TAURI_ENV_PLATFORM", target === "web" ? undefined : target);
  vi.stubEnv("TAURI_DEV_HOST", mobile ? "192.0.2.1" : undefined);

  const loaded = await loadConfigFromFile({ command: "build", mode: "production" }, resolve("vite.config.ts"));
  expect(loaded?.config.server?.port).toBe(port);
  expect(loaded?.config.server?.host).toBe(mobile ? "192.0.2.1" : "127.0.0.1");
  expect(loaded?.config.build?.outDir).toBe(resolve("dist", target));
  expect(loaded?.config.cacheDir).toBe(`node_modules/.vite/${target}`);
});
