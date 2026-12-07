import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { bundleIcons, bundleIconFallback } from "../src/data/bundle-icons.ts";

const bundles = JSON.parse(await readFile(new URL("../src/data/bundles.json", import.meta.url)));
for (const bundle of bundles) {
  const path = bundleIcons[`${bundle.room}|${bundle.gameBundleId}`];
  assert.ok(path, `${bundle.room} / ${bundle.gameBundleId}: 이미지 매핑 누락`);
  await access(new URL(`../public${path}`, import.meta.url));
}
await access(new URL(`../public${bundleIconFallback}`, import.meta.url));
assert.match(bundleIcons["Crafts Room|Spring Foraging"], /Spring_Foraging_Bundle\.png$/);
assert.match(bundleIcons["Pantry|Rare Crops"], /Rare_Crops_Bundle\.png$/);
assert.match(bundleIcons["Boiler Room|Blacksmith's"], /Blacksmith_Bundle\.png$/);
assert.match(bundleIcons["Vault|2,500g"], /2500_Bundle\.png$/);
console.log(`꾸러미 ${bundles.length}개 및 공통 대체 이미지 매핑 검사 통과`);
