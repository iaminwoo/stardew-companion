import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const bundles = JSON.parse(await readFile(new URL("../src/data/bundles.json", import.meta.url), "utf8"));
const items = JSON.parse(await readFile(new URL("../src/data/bundle-items.json", import.meta.url), "utf8"));
const metadata = JSON.parse(await readFile(new URL("../src/data/bundle-item-metadata.json", import.meta.url), "utf8"));
assert.equal(bundles.filter((bundle) => bundle.variant === "standard").length, 31);
assert.equal(bundles.filter((bundle) => bundle.variant === "remixed").length, 43);
assert.equal(new Set(bundles.map((bundle) => bundle.id)).size, bundles.length);
assert.equal(Object.keys(items).length, 174);
const referenced = new Set();
for (const bundle of bundles) {
  assert(bundle.nameKo && bundle.nameEn && bundle.room && bundle.wiki && bundle.gameBundleId);
  if (bundle.money !== null) {
    assert(bundle.money > 0 && bundle.requiredSlots === 1 && bundle.slots.length === 0);
  } else {
    assert(bundle.requiredSlots > 0 && bundle.requiredSlots <= (bundle.randomPick ?? bundle.slots.length));
    if (bundle.randomPick !== null) assert(bundle.randomPick <= bundle.slots.length);
  }
  for (const slot of bundle.slots) {
    assert(slot.options.length > 0);
    for (const option of slot.options) {
      assert(items[option.itemId], `${bundle.id}: missing ${option.itemId}`);
      assert(option.quantity > 0 && [0, 1, 2, 4].includes(option.quality));
      referenced.add(option.itemId);
    }
  }
}
assert.equal(referenced.size, Object.keys(items).length);
for (const [id, item] of Object.entries(items)) {
  assert.deepEqual(Object.keys(item).sort(), ["id", "name", "category", "image", "method", "seasons", "locations", "timeRange", "weather", "duration", "wiki"].sort());
  assert(item.id === id && item.name && item.category && item.method && item.wiki && item.image);
  assert(metadata[id] && (metadata[id].qualifiedId || metadata[id].acceptedCategory !== null));
  assert(Array.isArray(item.seasons) && item.seasons.length && new Set(item.seasons).size === item.seasons.length && item.seasons.every((season) => ["spring", "summer", "fall", "winter"].includes(season)));
  assert(Array.isArray(item.locations) && item.locations.every((location) => typeof location === "string" && location.length && !location.includes("•")));
  assert(Array.isArray(item.weather) && item.weather.every((weather) => ["sunny", "rain", "greenRain", "springWind", "fallWind", "storm", "snow", "festival", "wedding"].includes(weather)));
  assert(item.timeRange === null || (Array.isArray(item.timeRange) && item.timeRange.length === 2 && item.timeRange.every((time) => Number.isInteger(time) && time >= 600 && time <= 2600 && time % 100 < 60) && item.timeRange[0] < item.timeRange[1]));
  assert(item.duration === null || (Object.keys(item.duration).sort().join(",") === "unit,value" && Number.isFinite(item.duration.value) && item.duration.value > 0 && ["day", "hour", "minute"].includes(item.duration.unit)));
  assert(item.wiki.startsWith("https://ko.stardewvalleywiki.com/"));
  const bytes = await readFile(new URL(`../public${item.image}`, import.meta.url));
  assert(bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), `Invalid PNG: ${id}`);
}
console.log(`꾸러미 ${bundles.length}개와 제출 대상 ${referenced.size}개, 이미지 참조 검사 통과`);
