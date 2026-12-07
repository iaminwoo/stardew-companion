export type BundleSlotInput = { index: number; kind: "item" | "category" | "gold"; id: string; quantity: number; quality: number | null; submitted: boolean | null };
export type BundleInput = { room: string; number: number; name: string; required_slots: number; complete: boolean; unlocked: boolean | null; slots: BundleSlotInput[] };
export type BundleStateInput = { farm_id: string; schema_version: 1; rooms: { room: string; complete: boolean }[]; bundles: BundleInput[]; captured_at: string };

const rooms = new Set(["Pantry", "Crafts Room", "Fish Tank", "Boiler Room", "Vault", "Bulletin Board", "Abandoned Joja Mart"]);
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const exactKeys = (value: Record<string, unknown>, keys: string[]) => Object.keys(value).length === keys.length && keys.every((key) => key in value);
const intRange = (value: unknown, min: number, max: number): value is number => typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
const nullableBoolean = (value: unknown) => value === null || typeof value === "boolean";
const safeText = (value: unknown, max: number): value is string => typeof value === "string" && value.length > 0 && value.length <= max && !/[\u0000-\u001f\u007f]/.test(value);

export function validateBundleState(value: unknown): value is BundleStateInput {
  if (!record(value) || !exactKeys(value, ["farm_id", "schema_version", "rooms", "bundles", "captured_at"])) return false;
  if (typeof value.farm_id !== "string" || !/^[0-9]{1,20}$/.test(value.farm_id) || value.schema_version !== 1) return false;
  if (typeof value.captured_at !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,7})?Z$/.test(value.captured_at)) return false;
  const timestamp = Date.parse(value.captured_at);
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 19) !== value.captured_at.slice(0, 19) || timestamp > Date.now() + 300_000) return false;
  if (!Array.isArray(value.bundles) || value.bundles.length < 1 || value.bundles.length > 256 || !Array.isArray(value.rooms) || value.rooms.length < 1 || value.rooms.length > rooms.size) return false;
  const ids = new Set<number>();
  const completion = new Map<string, boolean>();
  for (const item of value.bundles) {
    if (!record(item) || !exactKeys(item, ["room", "number", "name", "required_slots", "complete", "unlocked", "slots"])) return false;
    if (typeof item.room !== "string" || !rooms.has(item.room) || !intRange(item.number, 0, 2_147_483_647) || ids.has(item.number) || !safeText(item.name, 200) || typeof item.complete !== "boolean" || !nullableBoolean(item.unlocked)) return false;
    ids.add(item.number);
    if (!Array.isArray(item.slots) || item.slots.length < 1 || item.slots.length > 128 || !intRange(item.required_slots, 1, item.slots.length)) return false;
    let submitted = 0;
    for (let i = 0; i < item.slots.length; i++) {
      const slot = item.slots[i];
      if (!record(slot) || !exactKeys(slot, ["index", "kind", "id", "quantity", "quality", "submitted"])) return false;
      if (slot.index !== i || !safeText(slot.id, 120) || !intRange(slot.quantity, 1, 2_147_483_647) || !nullableBoolean(slot.submitted)) return false;
      if (slot.kind === "gold") { if (item.room !== "Vault" || slot.id !== "-1" || slot.quality !== null) return false; }
      else if (slot.kind === "category") { if (!/^-[1-9]\d*$/.test(slot.id) || !intRange(slot.quality, 0, 2_147_483_647)) return false; }
      else if (slot.kind === "item") { if (/^-\d+$/.test(slot.id) || !intRange(slot.quality, 0, 2_147_483_647)) return false; }
      else return false;
      if (item.complete && item.required_slots < item.slots.length) { if (slot.submitted !== null) return false; }
      else if (typeof slot.submitted !== "boolean") return false;
      if (slot.submitted === true) submitted++;
    }
    if (!item.complete && submitted >= item.required_slots) return false;
    if (item.complete && item.required_slots === item.slots.length && submitted !== item.slots.length) return false;
    completion.set(item.room, (completion.get(item.room) ?? true) && item.complete);
  }
  if (completion.size !== value.rooms.length) return false;
  const seen = new Set<string>();
  for (const room of value.rooms) {
    if (!record(room) || !exactKeys(room, ["room", "complete"]) || typeof room.room !== "string" || seen.has(room.room) || typeof room.complete !== "boolean" || completion.get(room.room) !== room.complete) return false;
    seen.add(room.room);
  }
  return true;
}
