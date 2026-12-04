#!/usr/bin/env node
// Safety check run before every `cap sync` (guide 13.3, 14.5). Fails the build on any unsafe setting.
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const errors = [];
const fail = (msg) => errors.push(msg);

// ── capacitor.config.json ──
const cfg = JSON.parse(read("capacitor.config.json"));
const APP_HOSTS = ["zoikobroadband.com", "www.zoikobroadband.com"];

if (cfg.appId !== "com.zoikobroadband.app") fail(`appId changed to "${cfg.appId}". It is permanent once on Play.`);
if (!existsSync(join(root, cfg.webDir, "index.html"))) fail(`${cfg.webDir}/index.html is missing (Capacitor needs it even with server.url).`);
if (!existsSync(join(root, cfg.webDir, "offline.html"))) fail(`${cfg.webDir}/offline.html is missing (ShellWebViewClient shows it when offline).`);
else if (!read(join(cfg.webDir, "offline.html")).includes("__RETRY_URL__")) fail("offline.html lost its __RETRY_URL__ token.");

const server = cfg.server ?? {};
if (!server.url) fail("server.url is not set.");
else {
  const u = new URL(server.url);
  if (u.protocol !== "https:") fail(`server.url must be https, got ${server.url}.`);
  if (!APP_HOSTS.includes(u.hostname)) fail(`server.url host ${u.hostname} is not the Zoiko site (dev URL left in?).`);
}
if (server.cleartext) fail("server.cleartext is on. Development only; never commit it.");
if (server.errorPath) fail("server.errorPath is set. Offline handling is done natively by ShellWebViewClient.");
for (const h of server.allowNavigation ?? []) {
  if (/^https?:|[/*]/.test(h) && !/^\*\.[a-z0-9.-]+$/.test(h)) fail(`allowNavigation entry "${h}" should be a bare host.`);
  if (/localhost|10\.0\.2\.2|192\.168\.|127\.0\.0\.1/.test(h)) fail(`allowNavigation contains a dev host: ${h}.`);
}
if (cfg.android?.allowMixedContent) fail("android.allowMixedContent must be false.");
if (cfg.android?.webContentsDebuggingEnabled) fail("android.webContentsDebuggingEnabled must not be forced on.");
if (cfg.plugins?.App?.disableBackButtonHandler !== true) fail("plugins.App.disableBackButtonHandler must be true (MainActivity handles back).");

// ── AndroidManifest.xml ──
const manifestPath = "android/app/src/main/AndroidManifest.xml";
if (existsSync(join(root, manifestPath))) {
  const m = read(manifestPath);
  if (!/android:allowBackup="false"/.test(m)) fail("Manifest: allowBackup must be false.");
  if (!/android:usesCleartextTraffic="false"/.test(m)) fail("Manifest: usesCleartextTraffic must be false.");
  if (/android:debuggable="true"/.test(m)) fail("Manifest: debuggable must not be set.");
  // Permissions the app requests; entries marked tools:node="remove" strip library permissions and are fine.
  const perms = [...m.matchAll(/<uses-permission android:name="([^"]+)"\s*(tools:node="remove")?/g)].filter((x) => !x[2]).map((x) => x[1]);
  const allowed = new Set(["android.permission.INTERNET", "android.permission.USE_BIOMETRIC", "android.permission.USE_FINGERPRINT"]); // biometric: BiometricPlugin
  for (const p of perms) if (!allowed.has(p)) fail(`Manifest: unexpected permission ${p}. Add it to check-shell.mjs only with a Play justification.`);
}

// ── Capacitor versions must share one major ──
const pkg = JSON.parse(read("package.json"));
const deps = { ...pkg.dependencies, ...pkg.devDependencies };
const majors = new Set(
  Object.entries(deps)
    .filter(([n]) => n.startsWith("@capacitor/") && n !== "@capacitor/assets")
    .map(([, v]) => String(v).replace(/^[^\d]*/, "").split(".")[0]),
);
if (majors.size > 1) fail(`@capacitor/* packages are on different majors: ${[...majors].join(", ")}.`);

// ── No secrets in the shipped web folder or the repo's app config ──
const SECRET = /sk_live_|sk_test_|rk_live_|BEGIN (RSA |EC )?PRIVATE KEY|service_role|DATABASE_URL|STRIPE_SECRET|NEXT_BT_CLIENT_SECRET|GROQ_API_KEY|ANTHROPIC_API_KEY|storePassword=/;
const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
for (const f of [...walk(join(root, cfg.webDir)), join(root, "capacitor.config.json")]) {
  if (SECRET.test(readFileSync(f, "utf8"))) fail(`Possible secret in ${f.slice(root.length + 1)}.`);
}

if (errors.length) {
  console.error("check-shell: FAILED\n" + errors.map((e) => "  ✗ " + e).join("\n"));
  process.exit(1);
}
console.log("check-shell: OK");
