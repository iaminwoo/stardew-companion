import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { inflateSync } from "node:zlib";

const files = { "Salmonberry.png": "5/59", "Blackberry.png": "2/25", "Iridium_Quality.png": "b/bc", "Calendar_Flag_Anim.gif": "4/47", "Traveling_Cart_Icon.png": "a/a6", "Hook_Icon.png": "2/23" };
const directory = new URL("../public/images/events/", import.meta.url);
await mkdir(directory, { recursive: true });
const failures = [];
for (const [filename, path] of Object.entries(files)) {
  try {
    const bytes = execFileSync("curl", ["--silent", "--show-error", "--fail", "--location", "--user-agent", "Mozilla/5.0", `https://stardewvalleywiki.com/mediawiki/images/en/${path}/${filename}`]);
    if (filename.endsWith(".png")) {
      if (!bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) throw new Error("잘못된 PNG 서명");
      let offset = 8, end = false; const data = [];
      while (offset + 12 <= bytes.length) {
        const length = bytes.readUInt32BE(offset), type = bytes.toString("ascii", offset + 4, offset + 8);
        if (offset + length + 12 > bytes.length) throw new Error("잘린 PNG");
        if (type === "IDAT") data.push(bytes.subarray(offset + 8, offset + 8 + length));
        offset += length + 12;
        if (type === "IEND") { end = true; break; }
      }
      if (!end || !data.length || !inflateSync(Buffer.concat(data)).length) throw new Error("잘못된 PNG 데이터");
    } else if (!/^GIF8[79]a$/.test(bytes.toString("ascii", 0, 6)) || bytes.at(-1) !== 0x3b) throw new Error("잘못된 GIF 데이터");
    await writeFile(new URL(filename, directory), bytes);
    console.log(`성공: ${filename}`);
  } catch (error) { failures.push(`${filename}: ${error.message}`); }
}
if (failures.length) { console.error(failures.join("\n")); process.exitCode = 1; }
