import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { inflateSync } from "node:zlib";
import { execFileSync } from "node:child_process";

const villagers = JSON.parse(await readFile(new URL("../src/data/villagers.json", import.meta.url), "utf8"));
const directory = new URL("../public/images/villagers/", import.meta.url);
await mkdir(directory, { recursive: true });
const failures = [];
for (const [korean, english] of Object.entries(villagers)) {
  const filename = `${english}_Icon.png`;
  const hash = createHash("md5").update(filename).digest("hex");
  const url = `https://stardewvalleywiki.com/mediawiki/images/en/${hash[0]}/${hash.slice(0, 2)}/${filename}`;
  try {
    const bytes = execFileSync("curl", ["--silent", "--show-error", "--fail", "--location", "--user-agent", "Mozilla/5.0", url]);
    if (!bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) throw new Error("invalid PNG signature");
    let offset = 8; const compressed = []; let ended = false;
    while (offset + 12 <= bytes.length) {
      const length = bytes.readUInt32BE(offset); const type = bytes.toString("ascii", offset + 4, offset + 8);
      if (offset + 12 + length > bytes.length) throw new Error("truncated PNG");
      if (type === "IDAT") compressed.push(bytes.subarray(offset + 8, offset + 8 + length));
      offset += 12 + length;
      if (type === "IEND") { ended = true; break; }
    }
    if (!ended || !compressed.length || !inflateSync(Buffer.concat(compressed)).length) throw new Error("invalid PNG data");
    await writeFile(new URL(filename, directory), bytes);
    console.log(`OK ${korean} (${filename})`);
  } catch (error) { failures.push(`${korean} (${english}): ${error.message}`); }
}
if (failures.length) { console.error(`실패: ${failures.join(", ")}`); process.exitCode = 1; }
