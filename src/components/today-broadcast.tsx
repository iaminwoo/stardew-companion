import Image from "next/image";
import { getLuckDisplay, weatherDisplay, type BroadcastData } from "@/data/broadcast";
import { livingOffTheLand } from "@/data/living-off-the-land";
import type { GameState } from "@/lib/game-state";

export default function TodayBroadcast({ data, state }: { data: BroadcastData; state: GameState | null }) {
  const livingTip = state ? livingOffTheLand(state.year, state.season, state.day) : null;
  const broadcasts = [
    { title: "오늘 날씨", display: data.todayWeather ? weatherDisplay[data.todayWeather] : null },
    { title: "내일 날씨", display: data.tomorrowWeather ? weatherDisplay[data.tomorrowWeather] : null },
    { title: "오늘의 운세", display: getLuckDisplay(data.dailyLuck) },
  ];
  return <section className="broadcast" aria-labelledby="broadcast-title">
    <div className="broadcast-heading"><Image src="/images/tv/Floor_TV.png" alt="" width={28} height={28} style={{ width: 28, height: 28 }} unoptimized className="broadcast-image" /><h2 id="broadcast-title">오늘의 방송</h2></div>
    <div className="broadcast-grid">{broadcasts.map(({ title, display }) => <div className="broadcast-item" key={title}><span className="broadcast-label">{title}</span><span className="broadcast-picture">{display && <Image src={`/images/tv/${display.image}`} alt="" width={36} height={36} style={{ width: 36, height: 36 }} unoptimized className="broadcast-image" />}</span><strong>{display?.label ?? "데이터 없음"}</strong></div>)}</div>
    <div className="living-broadcast"><div className="living-heading"><Image src="/images/tv/Livin'_Off_The_Land.png" alt="" width={28} height={28} style={{ width: 28, height: 28 }} unoptimized className="broadcast-image" /><h3>자급자족 농경생활정보</h3></div><p>{livingTip ?? (state ? "방송 정보 없음" : "게임 데이터 없음")}</p>{data.todayWeather === "greenRain" && <p>초록비가 내리는 날에는 게임 내 TV 방송을 시청할 수 없어요.</p>}</div>
  </section>;
}
