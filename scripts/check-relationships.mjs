import { readFile, access } from "node:fs/promises";
const people = JSON.parse(await readFile(new URL("../src/data/relationship-people.json", import.meta.url), "utf8"));
const relations = JSON.parse(await readFile(new URL("../src/data/relationships.json", import.meta.url), "utf8"));
const ids = new Set(), pairs = new Set(), counts = {};
for (const person of people) {
  if (ids.has(person.id)) throw new Error(`중복 인물 ID: ${person.id}`);
  ids.add(person.id);
  const path = person.portrait ?? "/images/portraits/unknown.svg";
  await access(new URL(`../public${path}`, import.meta.url));
  if (person.portrait) {
    const bytes = await readFile(new URL(`../public${path}`, import.meta.url));
    if (!bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) throw new Error(`잘못된 초상화: ${person.id}`);
  }
}
for (const edge of relations) {
  if (!ids.has(edge.from) || !ids.has(edge.to) || edge.from === edge.to) throw new Error(`잘못된 관계 참조: ${edge.id}`);
  const key = `${edge.type}:${[edge.from, edge.to].sort().join(":")}`;
  if (pairs.has(key)) throw new Error(`중복 관계: ${key}`);
  pairs.add(key);
  if (!edge.description || !edge.sources.length || edge.sources.some((url) => !url.startsWith("https://stardewvalleywiki.com/"))) throw new Error(`출처 누락: ${edge.id}`);
  counts[edge.type] = (counts[edge.type] ?? 0) + 1;
}
console.log(JSON.stringify({ nodes: people.length, portraits: people.filter((person) => person.portrait).length, fallback: people.filter((person) => !person.portrait).length, relations: counts }, null, 2));
