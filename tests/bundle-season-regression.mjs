import assert from "node:assert/strict";
import { groupRequirements, sortMethods } from "../src/data/bundle-season.ts";

const entries = [
  { id: "724", quality: 0, quantity: 1, choice: false, context: "요리사" },
  { id: "724", quality: 0, quantity: 2, choice: true, context: "특수 채집" },
  { id: "724", quality: 0, quantity: 3, choice: false, context: "요리사" },
  { id: "724", quality: 2, quantity: 5, choice: false, context: "품질" },
  { id: "Carrot", quality: 0, quantity: 1, choice: false },
];
const groups = groupRequirements(entries);
assert.equal(groups.length, 3);
assert.equal(groups[0].required, 4);
assert.equal(groups[0].optional, 2);
assert.equal(groups[0].entries.length, 3);
assert.equal(groups[1].quality, 2);
assert.equal(groups[2].id, "Carrot");
assert.deepEqual(sortMethods(["기타", "낚시", "재배", "벌목", "채집", "가공", "다른 방법"]), ["재배", "채집", "낚시", "가공", "벌목", "기타", "다른 방법"]);
console.log("꾸러미 계절별 수량·품질 분리 및 획득 방법 정렬 검사 통과");
