import Image from "next/image";
import { facilities, facilitySchedule, facilityStatus, type FacilityStatus } from "@/data/facilities";
import type { GameState } from "@/lib/game-state";

const statusClass: Record<FacilityStatus, string> = {
  "영업 중": "open", "영업 전": "before", "영업 종료": "ended", "휴무일": "closed", "확인 불가": "unknown",
};

export default function Facilities({ game }: { game: GameState | null }) {
  return <section className="facilities-card" aria-labelledby="facilities-title">
    <h2 id="facilities-title">마을 시설 안내</h2>
    <div className="facilities-list">{facilities.map((facility) => {
      const status = facilityStatus(facility, game);
      const schedule = facilitySchedule(facility, game);
      return <a className="facility-row" key={facility.id} href={`https://ko.stardewvalleywiki.com/${encodeURIComponent(facility.wiki)}`} target="_blank" rel="noopener noreferrer">
        <span className="facility-image"><Image className="pixel-icon" src={`/images/facilities/${facility.image}`} alt="" width={72} height={64} style={{ width: 72, height: 64 }} unoptimized /></span>
        <span className="facility-info"><span className="facility-title"><strong>{facility.name}</strong><span className={`facility-status ${statusClass[status]}`}>{status}</span></span>
          <span className="facility-hours">{schedule.hours} · 휴무: {schedule.closed}</span><span className="facility-services">{facility.services}</span></span>
      </a>;
    })}</div>
    <p className="facilities-note">기본 영업 일정 기준이며 게임 진행 상황에 따라 달라질 수 있습니다.</p>
  </section>;
}
