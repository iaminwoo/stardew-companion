import rawBundles from "./bundles.json";
import rawItems from "./bundle-items.json";

type Season = "spring" | "summer" | "fall" | "winter";
export type BundleItem = {
  id: string; name: string; category: string; image: string; method: string;
  seasons: Season[]; locations: string[]; timeRange: [number, number] | null;
  weather: import("./broadcast").Weather[];
  duration: { value: number; unit: "day" | "hour" | "minute" } | null;
  wiki: string;
};
export type Bundle = {
  id: string; gameId: string | null; gameBundleId: string; slotIndex: number | null; sprite: string | null;
  variant: "standard" | "remixed"; room: string; nameEn: string; nameKo: string; wiki: string;
  slots: { options: { itemId: string; quantity: number; quality: number }[] }[];
  requiredSlots: number; randomPick: number | null; money: number | null;
  reward: { nameKo: string | null; nameEn: string; quantity: number } | null;
};
export const bundles = rawBundles as Bundle[];
export const bundleItems = rawItems as unknown as Record<string, BundleItem>;
export const bundleRooms = [
  { id: "Crafts Room", label: "공예실" }, { id: "Pantry", label: "식료품 저장실" },
  { id: "Fish Tank", label: "어항" }, { id: "Boiler Room", label: "보일러실" },
  { id: "Bulletin Board", label: "게시판" }, { id: "Vault", label: "금고" },
  { id: "Abandoned Joja Mart", label: "버려진 조자마트" },
] as const;
