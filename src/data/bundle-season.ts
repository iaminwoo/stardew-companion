export type SeasonalRequirement = { id: string; quality: number | null; quantity: number; context?: string; choice: boolean };

export function groupRequirements<T extends SeasonalRequirement>(requirements: T[]) {
  const groups = new Map<string, { id: string; quality: number | null; entries: T[]; required: number; optional: number }>();
  for (const entry of requirements) {
    const key = JSON.stringify([entry.id, entry.quality]);
    let group = groups.get(key);
    if (!group) {
      group = { id: entry.id, quality: entry.quality, entries: [], required: 0, optional: 0 };
      groups.set(key, group);
    }
    group.entries.push(entry);
    if (entry.choice) group.optional += entry.quantity;
    else group.required += entry.quantity;
  }
  return [...groups.values()];
}

const methodOrder = ["재배", "채집", "낚시", "게잡이 통발", "과일나무 재배", "축산", "가공", "요리", "채광", "벌목"];
export function sortMethods(methods: string[]) {
  return [...methods].sort((a, b) => {
    const first = methodOrder.indexOf(a), second = methodOrder.indexOf(b);
    return (first < 0 ? methodOrder.length : first) - (second < 0 ? methodOrder.length : second);
  });
}
