import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { inflateSync } from "node:zlib";

const files = {
  "Floor_TV.png": "2/20", "SunAnimated.gif": "2/26", "RainAnimated.gif": "a/af",
  "GreenRainAnimated.gif": "2/2b", "SpringWindAnimated.gif": "9/95", "FallWindAnimated.gif": "5/55",
  "StormAnimated.gif": "9/92", "SnowAnimated.gif": "c/c0", "FestivalWeatherAnimated.gif": "b/b0",
  "LuckStarMax.gif": "8/8a", "LuckStar.gif": "6/65", "LuckPyramid.gif": "a/a0",
  "LuckSwirlingLights.gif": "9/9a", "LuckBat.gif": "b/be", "LuckSkull.gif": "d/d8", "LuckSkullMin.gif": "3/3b",
};
const directory = new URL("../public/images/tv/", import.meta.url);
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
    } else if (bytes.length < 14 || !/^GIF8[79]a$/.test(bytes.toString("ascii", 0, 6)) || !bytes.readUInt16LE(6) || !bytes.readUInt16LE(8) || bytes.at(-1) !== 0x3b) throw new Error("잘못된 GIF 데이터");
    await writeFile(new URL(filename, directory), bytes);
    console.log(`성공: ${filename}`);
  } catch (error) { failures.push(`${filename}: ${error.message}`); }
}
if (failures.length) { console.error(failures.join("\n")); process.exitCode = 1; }
