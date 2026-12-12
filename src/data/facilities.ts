import type { GameState } from "@/lib/game-state";

type FacilityId = "pierre" | "blacksmith" | "carpenter" | "ranch" | "fish" | "saloon" | "museum" | "clinic" | "guild" | "joja" | "cart";
type Facility = { id: FacilityId; name: string; image: string; wiki: string; location: string; hours: string; closed: string; services: string; open: number; close: number };
export type FacilityStatus = "영업 중" | "영업 전" | "영업 종료" | "휴무일" | "확인 불가";

// Operating hours describe the counter or service, rather than building access.
export const facilities: Facility[] = [
  { id: "pierre", name: "피에르네 잡화점", image: "Pierres_shop.png", wiki: "피에르네_잡화점", location: "마을 중앙", hours: "09:00–17:00", closed: "수요일", services: "씨앗 · 비료 · 식재료 · 가방", open: 900, close: 1700 },
  { id: "blacksmith", name: "대장간", image: "Blacksmith.png", wiki: "대장간", location: "마을 동쪽", hours: "09:00–16:00", closed: "없음", services: "광석 · 도구 강화 · 정동석 가공", open: 900, close: 1600 },
  { id: "carpenter", name: "목공 작업실", image: "Carpenter's_Shop.png", wiki: "목공_작업실", location: "산 남서쪽", hours: "09:00–17:00 · 금요일 16:00까지", closed: "화요일 (비가 오면 영업)", services: "목재 · 가구 · 건물 건설 · 집 확장", open: 900, close: 1700 },
  { id: "ranch", name: "마니의 목장", image: "Ranch.png", wiki: "마니의_목장", location: "숲 북동쪽", hours: "09:00–16:00", closed: "월·화요일 (비가 오면 영업)", services: "가축 · 건초 · 동물 용품", open: 900, close: 1600 },
  { id: "fish", name: "생선 가게", image: "Fish_Shop.png", wiki: "생선_가게", location: "바다 남쪽", hours: "09:00–17:00", closed: "토요일 (비가 오면 영업)", services: "낚싯대 · 미끼 · 낚시 도구", open: 900, close: 1700 },
  { id: "museum", name: "박물관", image: "Museum.png", wiki: "박물관", location: "마을 동쪽", hours: "08:00–18:00", closed: "없음", services: "유물 · 광물 기증 · 도서관", open: 800, close: 1800 },
  { id: "guild", name: "모험가의 길드", image: "Adventurer's_Guild.gif", wiki: "모험가의_길드", location: "산 북동쪽", hours: "14:00–다음 날 02:00", closed: "없음", services: "무기 · 장비 · 모험가 보상", open: 1400, close: 2600 },
  { id: "saloon", name: "스타드롭 주점", image: "Saloon.png", wiki: "스타드롭_주점", location: "마을 중앙", hours: "12:00–24:00", closed: "없음", services: "음식 · 음료 · 요리법", open: 1200, close: 2400 },
  { id: "clinic", name: "하비의 병원", image: "Medical_Clinic.png", wiki: "하비의_병원", location: "마을 중앙", hours: "판매 09:00–12:00 · 화·목 14:00까지", closed: "토요일 판매 휴무", services: "회복 아이템 · 진료", open: 900, close: 1200 },
  { id: "joja", name: "조자마트", image: "Jojamart.png", wiki: "조자마트", location: "마을 동쪽", hours: "09:00–23:00", closed: "없음", services: "씨앗 · 식재료 · 생활용품", open: 900, close: 2300 },
  { id: "cart", name: "여행 카트", image: "Traveling_Cart.png", wiki: "여행_카트", location: "숲 북서쪽", hours: "금·일 06:00–20:00 · 사막 축제 12:00–02:00 · 야시장 17:00–02:00", closed: "월~목·토요일 (행사 기간 제외)", services: "작물 · 씨앗 · 가구 · 각종 물품", open: 600, close: 2000 },
];

// Festivals which lock ordinary town buildings for the entire day.
const townFestivals: Record<string, number[]> = { spring: [13, 24], summer: [11], fall: [16], winter: [8, 25] };
const knownDry = new Set(["sun", "sunny", "wind", "debris", "snow", "festival", "wedding"]);
const knownRain = new Set(["rain", "storm", "lightning"]);
function during(time: number, open: number, close: number): FacilityStatus {
  return time < open ? "영업 전" : time < close ? "영업 중" : "영업 종료";
}

export function facilityStatus(facility: Facility, game: GameState | null): FacilityStatus {
  if (!game || !game.online) return "확인 불가";
  const { season, day, year, game_time: time } = game;
  const weekday = (day - 1) % 7; // Monday = 0
  const weather = game.today_weather?.toLowerCase();
  const desert = season === "spring" && day >= 15 && day <= 17;
  const market = season === "winter" && day >= 15 && day <= 17;
  if (facility.id === "cart") {
    if (desert) return "확인 불가"; // The desert's unlock status is not transmitted.
    if (market) return during(time, 1700, 2600);
    return weekday === 4 || weekday === 6 ? during(time, 600, 2000) : "휴무일";
  }
  if (townFestivals[season]?.includes(day)) return "휴무일";
  if (facility.id === "joja" && game.joja_accessible === false) return "휴무일";
  if (weather === "greenrain" && facility.id !== "museum") return "확인 불가";
  if (facility.id === "pierre" && weekday === 2) {
    if (game.community_center_completed == null) return "확인 불가";
    return game.community_center_completed ? during(time, 900, 1700) : "휴무일";
  }
  if (facility.id === "blacksmith") {
    if (season === "winter" && day === 16) return "휴무일";
    if (weekday === 4) {
      if (weather && knownRain.has(weather)) return during(time, 900, 1600);
      if (game.community_center_completed === false) return during(time, 900, 1600);
      if (!weather || !knownDry.has(weather) || game.community_center_completed == null) return "확인 불가";
      return "휴무일";
    }
  }
  if (facility.id === "carpenter") {
    if (season === "summer" && day === 18) return "휴무일";
    if (weekday === 1) {
      if (!weather || (!knownDry.has(weather) && !knownRain.has(weather))) return "확인 불가";
      if (!knownRain.has(weather)) return "휴무일";
    }
    return during(time, 900, weekday === 4 ? 1600 : 1700);
  }
  if (facility.id === "ranch") {
    if (season === "spring" && day === 17) return "확인 불가";
    if ((season === "fall" || season === "winter") && day === 18) return year >= 2 ? "확인 불가" : "휴무일";
    if (weekday === 0 || weekday === 1) {
      if (!weather || (!knownDry.has(weather) && !knownRain.has(weather))) return "확인 불가";
      if (knownRain.has(weather)) return during(time, 900, 1600);
      return year >= 2 ? "확인 불가" : "휴무일";
    }
  }
  if (facility.id === "fish") {
    if ((year === 1 && season === "spring" && day === 1) || (season === "summer" && day === 28)) return "휴무일";
    if (season === "spring" && day === 9) return during(time, 900, 1000);
    if (season === "winter" && day === 13) return during(time, 900, 1700);
    if (weekday === 5) {
      if (!weather || (!knownDry.has(weather) && !knownRain.has(weather))) return "확인 불가";
      if (!knownRain.has(weather)) return "휴무일";
    }
  }
  if (facility.id === "saloon" && season === "fall" && day === 4) return during(time, 1630, 2400);
  if (facility.id === "clinic") return weekday === 5 ? "휴무일" : during(time, 900, weekday === 1 || weekday === 3 ? 1400 : 1200);
  if (facility.id === "joja") {
    const base = during(time, facility.open, facility.close);
    return game.joja_accessible === true || base !== "영업 중" ? base : "확인 불가";
  }
  // Guild access depends on progression that we don't receive.
  if (facility.id === "guild") {
    const base = during(time, facility.open, facility.close);
    return base === "영업 중" ? "확인 불가" : base;
  }
  return during(time, facility.open, facility.close);
}

export function facilitySchedule(facility: Facility, game: GameState | null): { hours: string; closed: string } {
  const completed = game?.community_center_completed;
  if (facility.id === "pierre") return { hours: facility.hours, closed: completed === true ? "없음" : completed === false ? "수요일" : "수요일 (마을회관 복구 후 영업)" };
  if (facility.id === "blacksmith") return { hours: facility.hours, closed: completed === true ? "금요일 (비가 오면 영업)" : completed === false ? "없음" : "금요일 (마을회관 복구 후, 비가 오면 영업)" };
  if (facility.id === "joja") return { hours: facility.hours, closed: game?.joja_accessible === false ? "영구 폐점" : game?.joja_accessible === true ? "없음" : "마을회관 완료 행사 후 폐점" };
  return { hours: facility.hours, closed: facility.closed };
}
