export type Season = "spring" | "summer" | "fall" | "winter";
export type GameState = {
  farm_id: string; farm_name: string; year: number; season: Season; day: number; game_time: number;
  today_weather: string | null; tomorrow_weather: string | null; daily_luck: number | null;
  joja_accessible?: boolean | null; community_center_completed?: boolean | null; online: boolean; captured_at: string; updated_at: string;
};
export type GameStateInput = Omit<GameState, "updated_at">;
const keys = ["farm_id", "farm_name", "year", "season", "day", "game_time", "today_weather", "tomorrow_weather", "daily_luck", "online", "captured_at"];
export function validateGameState(value: unknown): value is GameStateInput {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  if (!keys.every((key) => key in v) || Object.keys(v).some((key) => !keys.includes(key) && key !== "joja_accessible" && key !== "community_center_completed")) return false;
  const weather = (w: unknown) => w === null || (typeof w === "string" && w.length > 0 && w.length <= 80 && /^[a-zA-Z0-9_.-]+$/.test(w));
  return typeof v.farm_id === "string" && /^[0-9]{1,20}$/.test(v.farm_id)
    && typeof v.farm_name === "string" && v.farm_name.trim().length > 0 && v.farm_name.length <= 100
    && Number.isInteger(v.year) && (v.year as number) >= 1 && (v.year as number) <= 9999
    && typeof v.season === "string" && ["spring", "summer", "fall", "winter"].includes(v.season)
    && Number.isInteger(v.day) && (v.day as number) >= 1 && (v.day as number) <= 28
    && Number.isInteger(v.game_time) && (v.game_time as number) >= 600 && (v.game_time as number) <= 2600 && [0, 10, 20, 30, 40, 50].includes((v.game_time as number) % 100)
    && weather(v.today_weather) && weather(v.tomorrow_weather)
    && (v.daily_luck === null || (typeof v.daily_luck === "number" && Number.isFinite(v.daily_luck) && v.daily_luck >= -0.1 && v.daily_luck <= 0.1))
    && (v.joja_accessible === undefined || v.joja_accessible === null || typeof v.joja_accessible === "boolean")
    && (v.community_center_completed === undefined || v.community_center_completed === null || typeof v.community_center_completed === "boolean")
    && typeof v.online === "boolean" && typeof v.captured_at === "string"
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,7})?Z$/.test(v.captured_at)
    && Number.isFinite(Date.parse(v.captured_at)) && new Date(v.captured_at).toISOString().slice(0, 19) === v.captured_at.slice(0, 19)
    && Date.parse(v.captured_at) <= Date.now() + 300000;
}
