// Small Higgsfield helper for the local generation scripts (never used by the site).
// Usage:
//   node scripts/hf.ts estimate <endpoint> <input.json>
//   node scripts/hf.ts run <endpoint> <input.json> <out-file> [--upload key=path ...]
// Input JSON may contain "@upload:<key>" placeholders, replaced with the public URL of the uploaded file.
// Every paid run is appended to generated/spend.json with its estimated price.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, extname } from "node:path";
import { createHiggsfieldClient } from "@higgsfield/client/v2";

try {
  process.loadEnvFile(".env.local");
} catch {}
const credentials = (process.env.HF_CREDENTIALS || process.env.HF_KEY)?.trim();
if (!credentials) {
  console.error("HF_CREDENTIALS (or HF_KEY) is not set in .env.local.");
  process.exit(1);
}
const API = "https://api.higgsfield.ai";
const auth = { Authorization: `Key ${credentials}` };
const client = createHiggsfieldClient({ credentials, maxPollTime: 20 * 60 * 1000, pollInterval: 4000 });

const TYPES: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".mp4": "video/mp4" };

async function upload(path: string) {
  const content_type = TYPES[extname(path).toLowerCase()];
  if (!content_type) throw new Error(`Unsupported file type: ${path}`);
  const r = await fetch(`${API}/files/generate-upload-url`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ content_type }),
  });
  if (!r.ok) throw new Error(`upload url: ${r.status} ${await r.text()}`);
  const { upload_url, public_url, upload_headers } = await r.json();
  const put = await fetch(upload_url, { method: "PUT", headers: upload_headers, body: readFileSync(path) });
  if (!put.ok) throw new Error(`upload PUT: ${put.status}`);
  return public_url as string;
}

async function estimate(endpoint: string, input: unknown) {
  const r = await fetch(`${API}/estimate/${endpoint}`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return { status: r.status, body: await r.text() };
}

async function resolveInput(file: string, uploads: Record<string, string>) {
  let text = readFileSync(file, "utf8");
  for (const [k, path] of Object.entries(uploads)) {
    if (!text.includes(`@upload:${k}`)) continue;
    const url = await upload(path);
    console.log(`uploaded ${path}`);
    text = text.replaceAll(`@upload:${k}`, url);
  }
  return JSON.parse(text);
}

const [cmd, endpoint, inputFile, out, ...rest] = process.argv.slice(2);
const uploads: Record<string, string> = {};
for (let i = 0; i < rest.length; i++) if (rest[i] === "--upload") {
  const [k, v] = rest[++i].split("=");
  uploads[k] = v;
}

if (cmd === "estimate") {
  const input = JSON.parse(readFileSync(inputFile, "utf8").replace(/@upload:\w+/g, "https://example.com/x.png"));
  console.log(JSON.stringify(await estimate(endpoint, input)));
} else if (cmd === "run") {
  const input = await resolveInput(inputFile, uploads);
  const est = await estimate(endpoint, input);
  console.log(`estimate: ${est.body}`);
  console.log(`submitting ${endpoint} ...`);
  let result;
  try {
    result = await client.subscribe(endpoint, { input, withPolling: true });
  } catch (e) {
    console.error("request failed:", e instanceof Error ? e.message : e, (e as { response?: unknown }).response ?? "");
    process.exit(1);
  }
  console.log(`status: ${result.status} (${result.request_id})`);
  const url = result.video?.url ?? result.images?.[0]?.url;
  if (result.status !== "completed" || !url) {
    console.error("not completed, nothing downloaded", JSON.stringify(result).slice(0, 400));
    process.exit(1);
  }
  mkdirSync(dirname(out), { recursive: true });
  const d = await fetch(url);
  writeFileSync(out, Buffer.from(await d.arrayBuffer()));
  console.log(`saved ${out}`);
  const log = existsSync("generated/spend.json") ? JSON.parse(readFileSync("generated/spend.json", "utf8")) : [];
  log.push({ at: new Date().toISOString(), endpoint, request_id: result.request_id, estimate: est.body, out });
  writeFileSync("generated/spend.json", JSON.stringify(log, null, 2));
} else {
  console.error("usage: node scripts/hf.ts estimate|run <endpoint> <input.json> [out] [--upload key=path]");
  process.exit(1);
}
