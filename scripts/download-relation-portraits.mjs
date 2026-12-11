import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { inflateSync } from "node:zlib";

const people = JSON.parse(await readFile(new URL("../src/data/relationship-people.json", import.meta.url), "utf8"));
const entries = people.filter((person) => person.portrait);
const directory = new URL("../public/images/portraits/", import.meta.url);
await mkdir(directory, { recursive: true });
const run = promisify(execFile), failures = [];
let index = 0, success = 0;
async function worker() {
  while (index < entries.length) {
    const person = entries[index++];
    const name = `${person.id}.png`, hash = createHash("md5").update(name).digest("hex");
    const url = `https://stardewvalleywiki.com/mediawiki/images/en/${hash[0]}/${hash.slice(0, 2)}/${name}`;
    try {
      const { stdout: bytes } = await run("curl", ["--silent", "--show-error", "--fail", "--location", "--connect-timeout", "10", "--max-time", "25", url], { encoding: "buffer", maxBuffer: 4 * 1024 * 1024 });
      if (!bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) throw new Error("PNG 서명 오류");
      let offset = 8, ended = false; const data = [];
      while (offset + 12 <= bytes.length) { const length = bytes.readUInt32BE(offset), type = bytes.toString("ascii", offset + 4, offset + 8); if (offset + length + 12 > bytes.length) throw new Error("파일 손상"); if (type === "IDAT") data.push(bytes.subarray(offset + 8, offset + 8 + length)); offset += length + 12; if (type === "IEND") { ended = true; break; } }
      if (!ended || !data.length || !inflateSync(Buffer.concat(data)).length) throw new Error("PNG 데이터 오류");
      await writeFile(new URL(name, directory), bytes); success++;
    } catch (error) { failures.push(`${person.name} (${name}): ${error.message}`); }
  }
}
await Promise.all(Array.from({ length: 8 }, worker));
console.log(`초상화 다운로드 ${success}/${entries.length}`);
if (failures.length) { console.error(failures.join("\n")); process.exitCode = 1; }
