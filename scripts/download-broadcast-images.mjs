import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { inflateSync } from "node:zlib";

const recipes = ["Stir_Fry", "Coleslaw", "Radish_Salad", "Omelet", "Baked_Fish", "Pancakes", "Maki_Roll", "Bread", "Tortilla", "Trout_Soup", "Glazed_Yams", "Artichoke_Dip", "Plum_Pudding", "Chocolate_Cake", "Pumpkin_Pie", "Cranberry_Candy", "Pizza", "Hashbrowns", "Complete_Breakfast", "Lucky_Lunch", "Carp_Surprise", "Maple_Bar", "Pink_Cake", "Roasted_Hazelnuts", "Fruit_Salad", "Blackberry_Cobbler", "Crab_Cakes", "Fiddlehead_Risotto", "Poppyseed_Muffin", "Lobster_Bisque", "Bruschetta", "Shrimp_Cocktail"];
const files = [
  ...recipes.map((name) => ({ name: `${name}.png`, folder: "recipes/" })),
  { name: "Queen_of_Sauce.png", folder: "" },
  { name: "Livin'_Off_The_Land.png", folder: "" },
];
const base = new URL("../public/images/tv/", import.meta.url);
await mkdir(new URL("recipes/", base), { recursive: true });
const failed = [];
for (const { name, folder } of files) {
  const hash = createHash("md5").update(name).digest("hex");
  const url = `https://stardewvalleywiki.com/mediawiki/images/en/${hash[0]}/${hash.slice(0, 2)}/${encodeURIComponent(name)}`;
  try {
    const bytes = execFileSync("curl", ["--silent", "--show-error", "--fail", "--location", "--connect-timeout", "15", "--max-time", "40", url]);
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
    await writeFile(new URL(folder + name, base), bytes);
    console.log(`성공: ${name}`);
  } catch (error) { failed.push(`${name}: ${error.message}`); }
}
if (failed.length) { console.error(failed.join("\n")); process.exitCode = 1; }
