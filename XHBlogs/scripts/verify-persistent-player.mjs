import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import net from "node:net";
import path from "node:path";

import { chromium } from "playwright-core";

const root = path.resolve(import.meta.dirname, "..");
const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close(() => {
        resolve(typeof address === "object" && address ? address.port : 0);
      });
    });
  });
}

async function waitFor(check, message, timeout = 60000) {
  const deadline = Date.now() + timeout;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const value = await check();
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`${message}${lastError ? `: ${lastError.message}` : ""}`);
}

async function launchBrowser() {
  const channel = process.env.PLAYWRIGHT_CHANNEL;
  if (channel) return chromium.launch({ headless: true, channel });
  if (process.platform === "win32") {
    return chromium.launch({ headless: true, channel: "msedge" });
  }
  return chromium.launch({ headless: true });
}

const port = await getFreePort();
const baseUrl = `http://127.0.0.1:${port}`;
const server = spawn(
  process.execPath,
  [nextBin, "dev", "--hostname", "127.0.0.1", "--port", String(port)],
  {
    cwd: root,
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  },
);

let serverOutput = "";
server.stdout.on("data", (chunk) => {
  serverOutput += chunk.toString();
});
server.stderr.on("data", (chunk) => {
  serverOutput += chunk.toString();
});

let browser;

async function stopServer() {
  if (server.exitCode !== null) return;
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(server.pid), "/T", "/F"], {
      stdio: "ignore",
    });
    return;
  }
  server.kill("SIGTERM");
}

try {
  await waitFor(
    async () => (await fetch(baseUrl)).ok,
    `Next dev server did not become ready:\n${serverOutput.slice(-2000)}`,
  );

  browser = await launchBrowser();
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  const errors = [];
  let documentRequests = 0;
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("request", (request) => {
    if (request.resourceType() === "document") documentRequests += 1;
  });

  await page.goto(baseUrl, { waitUntil: "networkidle", timeout: 60000 });
  const audio = page.locator("audio");
  await waitFor(
    () => audio.evaluate((element) => Boolean(element.getAttribute("src"))),
    "Music provider did not become hydrated",
  );
  await page.getByRole("button", { name: "播放", exact: true }).click();
  await waitFor(
    () =>
      audio.evaluate(
        (element) => !element.paused && element.currentTime > 0.4,
      ),
    "Audio did not start",
  );

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  documentRequests = 0;
  await page.getByRole("link", { name: "归档", exact: true }).click();
  await page.waitForURL(/\/timeline\/?$/, { timeout: 30000 });
  await page.waitForTimeout(1000);

  assert.equal(documentRequests, 0, "navigation should stay client-side");
  assert.equal(await audio.count(), 1, "exactly one audio element should exist");
  assert.equal(
    await audio.evaluate((element) => element.paused),
    false,
    "audio should continue after navigation",
  );
  assert.ok(
    (await audio.evaluate((element) => element.currentTime)) > 0.8,
    "playback time should advance after navigation",
  );

  const floating = page.getByRole("button", { name: /打开播放器：/ });
  await floating.waitFor({ state: "visible", timeout: 15000 });

  await page.getByRole("button", { name: "暂停悬浮播放" }).click();
  assert.equal(await audio.evaluate((element) => element.paused), true);
  await page.getByRole("button", { name: "继续悬浮播放" }).click();
  assert.equal(await audio.evaluate((element) => element.paused), false);

  await floating.click();
  const dialog = page.getByRole("dialog", { name: "播放器" });
  await dialog.waitFor({ state: "visible", timeout: 15000 });
  assert.equal(
    await floating.count(),
    0,
    "floating control must hide while the expanded player is open",
  );

  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden", timeout: 15000 });
  await floating.waitFor({ state: "visible", timeout: 15000 });

  await page.getByRole("button", { name: "停止播放并关闭悬浮球" }).click();
  assert.equal(await audio.evaluate((element) => element.paused), true);
  assert.ok(
    (await audio.evaluate((element) => element.currentTime)) < 0.25,
    "stop-and-close should reset playback time",
  );
  assert.equal(await floating.count(), 0);

  const fallbackPage = await browser.newPage({
    viewport: { width: 1200, height: 900 },
    reducedMotion: "reduce",
  });
  await fallbackPage.addInitScript(() => {
    const original = HTMLMediaElement.prototype.canPlayType;
    HTMLMediaElement.prototype.canPlayType = function canPlayType(type) {
      if (type === "audio/flac") return "";
      if (type === "audio/mp4") return "probably";
      return original.call(this, type);
    };
  });
  await fallbackPage.goto(baseUrl, {
    waitUntil: "networkidle",
    timeout: 60000,
  });
  const fallbackAudio = fallbackPage.locator("audio");
  await waitFor(
    () =>
      fallbackAudio.evaluate((element) => Boolean(element.getAttribute("src"))),
    "Fallback source was not selected",
  );
  await fallbackPage
    .getByRole("button", { name: "播放", exact: true })
    .click();
  await waitFor(
    () =>
      fallbackAudio.evaluate(
        (element) =>
          !element.paused &&
          element.currentTime > 0 &&
          element.currentSrc.endsWith(".m4a"),
      ),
    "M4A fallback did not start",
  );
  assert.deepEqual(errors, []);

  console.log(
    JSON.stringify({
      status: "pass",
      clientNavigation: true,
      audioCount: 1,
      floatingHiddenUnderDialog: true,
      stopResetTime: true,
      m4aFallback: true,
      errors,
    }),
  );
} catch (error) {
  if (serverOutput) {
    console.error(serverOutput.slice(-3000));
  }
  throw error;
} finally {
  await browser?.close();
  await stopServer();
}
