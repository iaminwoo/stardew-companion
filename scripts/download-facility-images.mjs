import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { inflateSync } from "node:zlib";

// Original infobox images from each facility's official wiki page.
const files = {
  "Pierres_shop.png": "4/4a", "Blacksmith.png": "b/be", "Carpenter's_Shop.png": "c/ca",
  "Ranch.png": "8/87", "Fish_Shop.png": "2/2b", "Saloon.png": "6/69",
  "Museum.png": "a/ae", "Medical_Clinic.png": "b/b2", "Adventurer's_Guild.gif": "8/8c",
  "Jojamart.png": "f/f9", "Traveling_Cart.png": "9/94",
};
const dir = new URL("../public/images/facilities/", import.meta.url);
await mkdir(dir, { recursive: true });
const failures = [];
for (const [name, path] of Object.entries(files)) {
  try {
    const url = `https://stardewvalleywiki.com/mediawiki/images/en/${path}/${encodeURIComponent(name)}`;
    const bytes = execFileSync("curl", ["--silent", "--show-error", "--fail", "--location", "--connect-timeout", "15", "--max-time", "45", url]);
    if (name.endsWith(".png")) {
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
    } else if (!/^GIF8[79]a$/.test(bytes.toString("ascii", 0, 6)) || bytes.at(-1) !== 0x3b) throw new Error("GIF 데이터 오류");
    await writeFile(new URL(name, dir), bytes);
    console.log(`성공: ${name}`);
  } catch (error) { failures.push(`${name}: ${error.message}`); }
}
if (failures.length) { console.error(failures.join("\n")); process.exitCode = 1; }
