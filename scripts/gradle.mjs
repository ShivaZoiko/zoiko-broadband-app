#!/usr/bin/env node
// Runs the Gradle wrapper in android/ on any OS, e.g. `node scripts/gradle.mjs assembleDebug`.
// With --copy, copies the release APK/AAB to the repo root as broadband.apk / .aab.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const android = join(root, "android");
const args = process.argv.slice(2);
const copy = args.includes("--copy");
const tasks = args.filter((a) => a !== "--copy");

const win = process.platform === "win32";
// Absolute path: npm's cmd.exe may not search the current directory (NoDefaultCurrentDirectoryInExePath).
const wrapper = join(android, win ? "gradlew.bat" : "gradlew");
const r = spawnSync(win ? `"${wrapper}"` : wrapper, tasks, { cwd: android, stdio: "inherit", shell: win });
if (r.status !== 0) process.exit(r.status ?? 1);

if (copy) {
  const outputs = [
    ["app/build/outputs/apk/release/app-release.apk", "broadband.apk"],
    ["app/build/outputs/bundle/release/app-release.aab", "broadband.aab"],
  ];
  for (const [from, to] of outputs) {
    const src = join(android, from);
    if (existsSync(src)) {
      copyFileSync(src, join(root, to));
      console.log(`copied ${from} -> ${to}`);
    }
  }
  const keyProps = [process.env.ZOIKO_KEYSTORE_PROPERTIES, join(android, "keystore.properties"), join(root, "..", "keys", "keystore.properties")];
  if (!keyProps.some((p) => p && existsSync(p))) {
    console.warn("WARNING: no keystore.properties found (ZOIKO_KEYSTORE_PROPERTIES, android/, or ../keys/), so the release build is UNSIGNED and cannot be uploaded to Play.");
  }
}
