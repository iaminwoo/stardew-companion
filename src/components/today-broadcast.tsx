import Image from "next/image";
import { getLuckDisplay, weatherDisplay, type BroadcastData } from "@/data/broadcast";

export default function TodayBroadcast({ data }: { data: BroadcastData }) {
  const broadcasts = [
    { title: "오늘 날씨", display: data.todayWeather ? weatherDisplay[data.todayWeather] : null },
    { title: "내일 날씨", display: data.tomorrowWeather ? weatherDisplay[data.tomorrowWeather] : null },
    { title: "오늘의 운세", display: getLuckDisplay(data.dailyLuck) },
  ];
  return <section className="broadcast" aria-labelledby="broadcast-title">
    <div className="broadcast-heading"><Image src="/images/tv/Floor_TV.png" alt="" width={28} height={28} style={{ width: 28, height: 28 }} unoptimized className="broadcast-image" /><h2 id="broadcast-title">오늘의 방송</h2>{data.isSample && <span className="broadcast-sample">테스트 데이터</span>}</div>
    <div className="broadcast-grid">{broadcasts.map(({ title, display }) => <div className="broadcast-item" key={title}><span className="broadcast-label">{title}</span><span className="broadcast-picture">{display && <Image src={`/images/tv/${display.image}`} alt="" width={36} height={36} style={{ width: 36, height: 36 }} unoptimized className="broadcast-image" />}</span><strong>{display?.label ?? "데이터 없음"}</strong></div>)}</div>
  </section>;
}
