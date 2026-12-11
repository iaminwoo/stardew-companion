import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { familyLayouts } from "../src/data/relationship-layout.ts";
const people = JSON.parse(await readFile(new URL("../src/data/relationship-people.json", import.meta.url)));
const relationships = JSON.parse(await readFile(new URL("../src/data/relationships.json", import.meta.url)));
const knownPeople = new Set(people.map((person) => person.id));
const knownRelations = new Map(relationships.map((relation) => [relation.id, relation]));
const seenPeople = new Set(), seenRelations = new Set();
for (const family of familyLayouts) {
  const familyPeople = new Set(family.members.map((member) => member.id));
  for (const member of family.members) {
    assert.ok(knownPeople.has(member.id), `알 수 없는 인물: ${member.id}`);
    assert.ok(!seenPeople.has(member.id), `중복된 인물: ${member.id}`);
    seenPeople.add(member.id);
  }
  for (const link of family.links) for (const id of link.relations) {
    const relation = knownRelations.get(id);
    assert.ok(relation && familyPeople.has(relation.from) && familyPeople.has(relation.to), `잘못된 관계: ${id}`);
    assert.ok(!seenRelations.has(id), `중복된 관계: ${id}`);
    seenRelations.add(id);
  }
}
assert.deepEqual(relationships.filter((relation) => !seenRelations.has(relation.id)).map((relation) => relation.id), ["romance:Wizard:Witch"]);
assert.equal(familyLayouts.length, 7);
assert.equal(seenPeople.size, 26);
assert.equal(seenRelations.size, 28);
console.log("가족 7개, 인물 26개, 관계 28개 및 참조 무결성 검사 통과");
