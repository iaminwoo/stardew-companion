import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { inflateSync } from "node:zlib";

const items = JSON.parse(await readFile(new URL("../src/data/bundle-items.json", import.meta.url), "utf8"));
const metadata = JSON.parse(await readFile(new URL("../src/data/bundle-item-metadata.json", import.meta.url), "utf8"));
const dir = new URL("../public/images/bundles/", import.meta.url);
await mkdir(dir, { recursive: true });
const entries = Object.values(items).map((item) => ({ ...item, imageSource: metadata[item.id].imageSource })).filter((item) => item.image && item.imageSource);
const run = promisify(execFile);
let index = 0, successes = 0;
const failures = [];
async function worker() {
  while (index < entries.length) {
    const item = entries[index++];
    try {
      const { stdout: bytes } = await run("curl", ["--silent", "--show-error", "--fail", "--location", "--connect-timeout", "10", "--max-time", "30", item.imageSource], { encoding: "buffer", maxBuffer: 5 * 1024 * 1024 });
      if (!bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) throw new Error("PNG 서명 오류");
      let offset = 8, end = false; const data = [];
      while (offset + 12 <= bytes.length) {
        const length = bytes.readUInt32BE(offset), type = bytes.toString("ascii", offset + 4, offset + 8);
        if (offset + length + 12 > bytes.length) throw new Error("잘린 PNG");
        if (type === "IDAT") data.push(bytes.subarray(offset + 8, offset + 8 + length));
        offset += length + 12;
        if (type === "IEND") { end = true; break; }
      }
      if (!end || !data.length || !inflateSync(Buffer.concat(data)).length) throw new Error("PNG 데이터 오류");
      await writeFile(new URL(item.image.split("/").at(-1), dir), bytes);
      successes++;
    } catch (error) { failures.push(`${item.id} ${item.name}: ${error.message}`); }
  }
}
await Promise.all(Array.from({ length: 12 }, worker));
console.log(`다운로드 성공: ${successes}/${entries.length}`);
if (failures.length) { console.error(failures.join("\n")); process.exitCode = 1; }
