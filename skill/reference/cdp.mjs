// Kendali browser lewat Chrome DevTools Protocol, tanpa dependensi (Node 22 ke atas).
//
//   node cdp.mjs launch <url>          jalankan Chrome headless dengan profil sementara, buka url
//   node cdp.mjs goto <url>            buka url di tab yang sama
//   node cdp.mjs reload
//   node cdp.mjs eval "<js>"           jalankan JS di halaman, cetak hasilnya sebagai JSON
//   node cdp.mjs click "<selector>"    klik mouse sungguhan di tengah elemen
//   node cdp.mjs key <key> [ctrl|alt|shift|meta ...]
//   node cdp.mjs type "<teks>"         ketik ke elemen yang sedang fokus
//   node cdp.mjs shot <out.png>
//   node cdp.mjs logs                  cetak log konsol dan error tak tertangkap sejak launch
//   node cdp.mjs close
//
// Port: CDP_PORT (bawaan 9223). Halaman: CDP_TARGET, potongan url halaman yang dikendalikan (bawaan halaman pertama).
// Browser: CHROME (bawaan Chrome lalu Edge di lokasi standar).
// Untuk aplikasi yang sudah membuka port debug sendiri (Electron, WebView2), lewati launch dan set CDP_PORT.

import { spawn } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PORT = Number(process.env.CDP_PORT || 9223);
const BASE = `http://127.0.0.1:${PORT}`;
const PROFILE = join(tmpdir(), `cdp-profile-${PORT}`);
const LOG_FILE = join(PROFILE, "chrome_debug.log");

const CANDIDATES = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);

async function waitForBrowser() {
  for (let i = 0; i < 50; i++) {
    try {
      await fetch(`${BASE}/json/version`);
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  throw new Error(`browser tidak menjawab di ${BASE}`);
}

async function pageSocketUrl() {
  const targets = await (await fetch(`${BASE}/json`)).json();
  const filter = process.env.CDP_TARGET || "";
  const page = targets.find((t) => t.type === "page" && t.url.includes(filter));
  if (!page) throw new Error(`tidak ada halaman${filter ? ` dengan url berisi "${filter}"` : ""} di ${BASE}`);
  return page.webSocketDebuggerUrl;
}

async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = () => reject(new Error(`gagal tersambung ke ${url}`));
  });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (msg) => {
    const data = JSON.parse(msg.data);
    if (!pending.has(data.id)) return;
    const { resolve, reject } = pending.get(data.id);
    pending.delete(data.id);
    data.error ? reject(new Error(`CDP: ${data.error.message}`)) : resolve(data.result);
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      pending.set(++id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  return { send, close: () => ws.close() };
}

async function evaluate(cdp, expression) {
  const r = await cdp.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) {
    throw new Error(`JS: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
  }
  return r.result.value;
}

async function waitForLoad(cdp) {
  for (let i = 0; i < 50; i++) {
    if ((await evaluate(cdp, "document.readyState")) === "complete") return;
    await new Promise((r) => setTimeout(r, 100));
  }
}

async function launch(url) {
  const browser = CANDIDATES.find((p) => existsSync(p));
  if (!browser) throw new Error("Chrome atau Edge tidak ditemukan; set CHROME ke path browser");
  rmSync(PROFILE, { recursive: true, force: true });
  spawn(
    browser,
    [
      "--headless=new",
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${PROFILE}`,
      "--enable-logging",
      "--v=0",
      "--window-size=1280,800",
      "--no-first-run",
      "--no-default-browser-check",
      "about:blank",
    ],
    { detached: true, stdio: "ignore" },
  ).unref();
  await waitForBrowser();
  const cdp = await connect(await pageSocketUrl());
  await cdp.send("Page.navigate", { url });
  await waitForLoad(cdp);
  return cdp;
}

const KEY_CODES = { Enter: 13, Escape: 27, Tab: 9, Backspace: 8, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39 };
const MODIFIERS = { alt: 1, ctrl: 2, meta: 4, shift: 8 };

async function pressKey(cdp, key, mods) {
  const modifiers = mods.reduce((sum, m) => sum + (MODIFIERS[m] ?? 0), 0);
  const single = key.length === 1;
  const base = {
    key,
    code: single && /[a-z]/i.test(key) ? `Key${key.toUpperCase()}` : key,
    modifiers,
    windowsVirtualKeyCode: KEY_CODES[key] ?? (single ? key.toUpperCase().charCodeAt(0) : 0),
  };
  await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", ...base, ...(single && !modifiers ? { text: key } : {}) });
  await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
}

async function click(cdp, selector) {
  const box = await evaluate(
    cdp,
    `(() => { const e = document.querySelector(${JSON.stringify(selector)});
      if (!e) return null; e.scrollIntoView({ block: "center" });
      const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`,
  );
  if (!box) throw new Error(`selector tidak ditemukan: ${selector}`);
  for (const type of ["mousePressed", "mouseReleased"]) {
    await cdp.send("Input.dispatchMouseEvent", { type, x: box.x, y: box.y, button: "left", clickCount: 1 });
  }
}

async function main() {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === "launch") {
    (await launch(args[0])).close();
    console.log(`browser jalan di ${BASE}, halaman ${args[0]}`);
    return;
  }
  if (!cmd) throw new Error("perintah kosong; lihat komentar di atas file");
  const cdp = await connect(await pageSocketUrl());
  try {
    if (cmd === "goto") {
      await cdp.send("Page.navigate", { url: args[0] });
      await waitForLoad(cdp);
    } else if (cmd === "reload") {
      await cdp.send("Page.reload");
      await new Promise((r) => setTimeout(r, 200));
      await waitForLoad(cdp);
    } else if (cmd === "eval") {
      console.log(JSON.stringify(await evaluate(cdp, args[0]), null, 1));
    } else if (cmd === "click") {
      await click(cdp, args[0]);
    } else if (cmd === "key") {
      await pressKey(cdp, args[0], args.slice(1));
    } else if (cmd === "type") {
      await cdp.send("Input.insertText", { text: args[0] });
    } else if (cmd === "shot") {
      const r = await cdp.send("Page.captureScreenshot", { format: "png" });
      writeFileSync(args[0], Buffer.from(r.data, "base64"));
      console.log(`ditulis ${args[0]}`);
    } else if (cmd === "logs") {
      if (!existsSync(LOG_FILE)) throw new Error(`log tidak ada di ${LOG_FILE}; logs hanya untuk browser dari launch`);
      const lines = readFileSync(LOG_FILE, "utf8").split("\n").filter((l) => l.includes(":CONSOLE"));
      console.log(lines.map((l) => l.replace(/^\[[^\]]*\] /, "")).join("\n"));
    } else if (cmd === "close") {
      await cdp.send("Browser.close").catch(() => {});
    } else {
      throw new Error(`perintah tidak dikenal: ${cmd}`);
    }
  } finally {
    cdp.close();
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
