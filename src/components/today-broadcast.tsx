import Image from "next/image";
import { getLuckDisplay, weatherDisplay, type BroadcastData } from "@/data/broadcast";
import type { GameState } from "@/lib/game-state";

export default function TodayBroadcast({ data, state }: { data: BroadcastData; state: GameState | null }) {
  const broadcasts = [
    { title: "오늘 날씨", display: data.todayWeather ? weatherDisplay[data.todayWeather] : null },
    { title: "내일 날씨", display: data.tomorrowWeather ? weatherDisplay[data.tomorrowWeather] : null },
    { title: "오늘의 운세", display: getLuckDisplay(data.dailyLuck) },
  ];
  return <section className="broadcast" aria-labelledby="broadcast-title">
    <div className="broadcast-heading"><Image src="/images/tv/Floor_TV.png" alt="" width={28} height={28} style={{ width: 28, height: 28 }} unoptimized className="broadcast-image" /><h2 id="broadcast-title">오늘의 방송</h2>{state && <span className="broadcast-sample">{state.year}년 {({ spring: "봄", summer: "여름", fall: "가을", winter: "겨울" } as const)[state.season]} {state.day}일 · {String(Math.floor(state.game_time / 100)).padStart(2, "0")}:{String(state.game_time % 100).padStart(2, "0")}</span>}</div>
    <div className="broadcast-grid">{broadcasts.map(({ title, display }) => <div className="broadcast-item" key={title}><span className="broadcast-label">{title}</span><span className="broadcast-picture">{display && <Image src={`/images/tv/${display.image}`} alt="" width={36} height={36} style={{ width: 36, height: 36 }} unoptimized className="broadcast-image" />}</span><strong>{display?.label ?? "데이터 없음"}</strong></div>)}</div>
  </section>;
}
