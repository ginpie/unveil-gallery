import { mkdir, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { artPrompts } from "./art-prompts.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "..", "art-source");
const force = process.argv.includes("--force");
const only = process.argv.find((arg) => arg.startsWith("--only="))?.split("=")[1];
let first = true;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function exists(file) {
  try {
    return (await stat(file)).size > 40_000;
  } catch {
    return false;
  }
}

await mkdir(outDir, { recursive: true });

for (const muse of artPrompts) {
  if (only && only !== muse.id) continue;
  const target = join(outDir, `master-${muse.id}.jpg`);
  if (!force && (await exists(target))) {
    console.log(`skip ${muse.id}`);
    continue;
  }
  if (!first) {
    console.log("waiting for the image service rate limit...");
    await sleep(48_000);
  }
  first = false;
  const url =
    `https://image.pollinations.ai/prompt/${encodeURIComponent(muse.prompt)}` +
    `?width=896&height=1408&model=flux&seed=${muse.seed}&nologo=true`;

  let saved = false;
  for (let attempt = 1; attempt <= 12 && !saved; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { "user-agent": "unveil-gallery-art-fetch/1.0" },
      });
      const type = response.headers.get("content-type") ?? "";
      if (!response.ok || !type.startsWith("image/")) {
        const body = await response.text();
        const wait = Number(body.match(/Retry after (\\d+)s/i)?.[1] ?? 20);
        console.log(`${muse.id}: HTTP ${response.status}; retry ${attempt} in ${wait + 3}s`);
        await sleep((wait + 3) * 1000);
        continue;
      }
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length < 40_000) throw new Error(`tiny image (${bytes.length} bytes)`);
      await writeFile(target, bytes);
      console.log(`saved ${muse.id} (${bytes.length} bytes)`);
      saved = true;
    } catch (error) {
      console.log(`${muse.id}: ${error.message}; retry in 20s`);
      await sleep(20_000);
    }
  }
  if (!saved) process.exitCode = 1;
}
