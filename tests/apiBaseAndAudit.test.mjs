import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

function createMemoryStorage() {
  const store = new Map();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

globalThis.window = {
  location: { href: "http://localhost:3002/SistemLoglari", pathname: "/SistemLoglari", search: "" },
  sessionStorage: createMemoryStorage(),
  localStorage: createMemoryStorage(),
  addEventListener: () => {},
  removeEventListener: () => {},
};
globalThis.sessionStorage = globalThis.window.sessionStorage;
globalThis.localStorage = globalThis.window.localStorage;
globalThis.document = {
  readyState: "complete",
  querySelector: () => null,
  createElement: () => ({ setAttribute: () => {}, httpEquiv: "", content: "" }),
  head: { appendChild: () => {}, insertBefore: () => {}, firstChild: null },
  documentElement: { lang: "tr" },
  addEventListener: () => {},
};

const cache = new Map();
function loadTs(relPath, mocks = {}) {
  const fullPath = path.resolve(repoRoot, relPath);
  const key = `${fullPath}::${Object.keys(mocks).sort().join(",")}`;
  if (cache.has(key)) return cache.get(key);

  const src = fs.readFileSync(fullPath, "utf8");
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: fullPath,
  });

  const mod = { exports: {} };
  cache.set(key, mod.exports);
  const localRequire = (spec) => {
    if (mocks[spec]) return mocks[spec];
    let targetPath = null;
    if (spec.startsWith("@/")) {
      targetPath = path.resolve(repoRoot, "src", `${spec.slice(2)}.ts`);
    } else if (spec.startsWith(".")) {
      targetPath = path.resolve(path.dirname(fullPath), `${spec}.ts`);
    }
    if (targetPath && fs.existsSync(targetPath)) {
      return loadTs(path.relative(repoRoot, targetPath), mocks);
    }
    return require(spec);
  };
  const fn = new vm.Script(`(function(exports, require, module) { ${outputText}\n})`, {
    filename: fullPath,
  }).runInThisContext();
  fn(mod.exports, localRequire, mod);
  return mod.exports;
}

test("apiFetch depolanan tokeni kullanir, 401de yeniler ve fetchServerLogText hatasini yuzeye cikarir", async () => {
  const { setStoredAuthTokens } = loadTs("src/utils/authStorage.ts");
  const { clearClientLogs, getClientLogs } = loadTs("src/utils/clientLogStore.ts");

  clearClientLogs();
  setStoredAuthTokens("expired-token", "refresh-token");

  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    calls.push({ input, init });
    if (calls.length === 1) {
      return new Response("Unauthorized", { status: 401, statusText: "Unauthorized" });
    }
    if (calls.length === 2) {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response("Log dosyası okunamadı test hatası", {
      status: 500,
      statusText: "Internal Server Error",
    });
  };

  try {
    const mocks = {
      "@/utils/authSession": {
        refreshAuthSession: async () => ({
          token: "fresh-token",
          refreshToken: "refresh-token-2",
        }),
      },
    };
    const { apiFetch } = loadTs("src/api/apiBase.ts", mocks);
    const { fetchServerLogText } = loadTs("src/api/Audit/AuditApi.ts", {
      "@/api/apiBase": { apiFetch, url: "http://localhost:5000/api" },
    });

    const okRes = await apiFetch("/Audit/AdminRecentActions", { method: "GET" });
    assert.equal(okRes.status, 200);
    assert.equal(calls.length, 2);
    assert.equal(calls[1].init.headers.Authorization, "Bearer fresh-token");

    await assert.rejects(
      () => fetchServerLogText(undefined, { fileName: "log-20261229.txt", tailLines: 500 }),
      /Log dosyası okunamadı test hatası/
    );

    const logs = getClientLogs();
    assert.ok(logs.some((l) => l.statusCode === 500 && l.source === "api"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});
