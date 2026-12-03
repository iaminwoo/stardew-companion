export type Weather = "sunny" | "rain" | "greenRain" | "springWind" | "fallWind" | "storm" | "snow" | "festival" | "wedding";
type Display = { label: string; image: string };
export type BroadcastData = { todayWeather: Weather | null; tomorrowWeather: Weather | null; dailyLuck: number | null };

export const weatherDisplay: Record<Weather, Display> = {
  sunny: { label: "맑음", image: "SunAnimated.gif" },
  rain: { label: "비", image: "RainAnimated.gif" },
  greenRain: { label: "초록비", image: "GreenRainAnimated.gif" },
  springWind: { label: "봄바람", image: "SpringWindAnimated.gif" },
  fallWind: { label: "가을바람", image: "FallWindAnimated.gif" },
  storm: { label: "폭풍", image: "StormAnimated.gif" },
  snow: { label: "눈", image: "SnowAnimated.gif" },
  festival: { label: "축제", image: "FestivalWeatherAnimated.gif" },
  wedding: { label: "결혼식", image: "FestivalWeatherAnimated.gif" },
};

const luckDisplay: Record<"maximum" | "veryGood" | "good" | "neutral" | "bad" | "veryBad" | "minimum", Display> = {
  maximum: { label: "최고", image: "LuckStarMax.gif" },
  veryGood: { label: "매우 좋음", image: "LuckStar.gif" },
  good: { label: "좋음", image: "LuckPyramid.gif" },
  neutral: { label: "보통", image: "LuckSwirlingLights.gif" },
  bad: { label: "나쁨", image: "LuckBat.gif" },
  veryBad: { label: "매우 나쁨", image: "LuckSkull.gif" },
  minimum: { label: "최악", image: "LuckSkullMin.gif" },
};

export function getLuckDisplay(value: number | null): Display | null {
  if (value === null || !Number.isFinite(value) || value < -0.1 || value > 0.1) return null;
  if (value === 0.1) return luckDisplay.maximum;
  if (value === -0.1) return luckDisplay.minimum;
  if (value > 0.07) return luckDisplay.veryGood;
  if (value > 0.02) return luckDisplay.good;
  if (value >= -0.02) return luckDisplay.neutral;
  if (value >= -0.07) return luckDisplay.bad;
  return luckDisplay.veryBad;
}

export function mapGameWeather(value: string | null | undefined, season: string): Weather | null {
  switch (value?.toLowerCase()) {
    case "sun": case "sunny": return "sunny";
    case "rain": return "rain";
    case "greenrain": return "greenRain";
    case "wind": case "debris": return season === "spring" ? "springWind" : season === "fall" ? "fallWind" : null;
    case "storm": case "lightning": return "storm";
    case "snow": return "snow";
    case "festival": return "festival";
    case "wedding": return "wedding";
    default: return null;
  }
}
