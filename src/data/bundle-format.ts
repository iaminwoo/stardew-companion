import type { BundleItem } from "./bundles";

const seasonLabels: Record<string, string> = { spring: "봄", summer: "여름", fall: "가을", winter: "겨울" };

export function formatBundleSeasons(seasons: BundleItem["seasons"]): string {
  return ["spring", "summer", "fall", "winter"].every((season) => seasons.includes(season as BundleItem["seasons"][number]))
    ? "사계절" : seasons.map((season) => seasonLabels[season]).join(" · ");
}

export function formatBundleTime(value: number): string {
  return `${String(Math.floor(value / 100) % 24).padStart(2, "0")}:${String(value % 100).padStart(2, "0")}`;
}

export function formatBundleDuration(duration: NonNullable<BundleItem["duration"]>): string {
  if (duration.unit === "day") return `${duration.value}일`;
  if (duration.unit === "hour") return `${duration.value}시간`;
  if (duration.value >= 1600) {
    const days = duration.value / 1600;
    const approximate = Number.isInteger(days) ? `${days}일` : `${Math.floor(days)}~${Math.ceil(days)}일`;
    return `약 ${approximate} (${duration.value.toLocaleString("ko-KR")}분)`;
  }
  const hours = Math.floor(duration.value / 60);
  const minutes = duration.value % 60;
  return [hours && `${hours}시간`, minutes && `${minutes}분`].filter(Boolean).join(" ");
}
