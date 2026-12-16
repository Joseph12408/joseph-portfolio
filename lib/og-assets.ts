import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";

/**
 * Read a file for the generated icons and share image. Cached, so those images are prerendered at build time
 * (with Cache Components, uncached file reads would make them render on every request).
 */
export async function ogAsset(path: string): Promise<Uint8Array> {
  "use cache";
  cacheLife("max");
  return new Uint8Array(await readFile(join(process.cwd(), path)));
}
