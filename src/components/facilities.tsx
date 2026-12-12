import Image from "next/image";
import { facilities, facilitySchedule, facilityStatus, type FacilityStatus } from "@/data/facilities";
import type { GameState } from "@/lib/game-state";

const statusClass: Record<FacilityStatus, string> = {
  "영업 중": "open", "영업 전": "before", "영업 종료": "ended", "휴무일": "closed", "확인 불가": "unknown",
};
const facilityPortraits: Record<string, string> = {
  pierre: "Pierre", blacksmith: "Clint", carpenter: "Robin", ranch: "Marnie", fish: "Willy",
  museum: "Gunther", guild: "Marlon", saloon: "Gus", clinic: "Harvey", joja: "Morris",
};

export default function Facilities({ game }: { game: GameState | null }) {
  return <section className="facilities-card" aria-labelledby="facilities-title">
    <h2 id="facilities-title">마을 시설 안내</h2>
    <div className="facility-legend" aria-label="영업 상태 범례">{[["영업 전", "before"], ["영업 중", "open"], ["영업 종료 · 휴무", "closed"], ["확인 불가", "unknown"]].map(([label, color]) => <span key={label}><i className={`facility-legend-swatch ${color}`} aria-hidden="true" />{label}</span>)}</div>
    <div className="facilities-list">{facilities.map((facility) => {
      const status = facilityStatus(facility, game);
      const schedule = facilitySchedule(facility, game);
      const portrait = facilityPortraits[facility.id];
      return <a className="facility-row" key={facility.id} href={`https://ko.stardewvalleywiki.com/${encodeURIComponent(facility.wiki)}`} target="_blank" rel="noopener noreferrer">
        <span className="facility-header"><span className="facility-title">{portrait ? <Image className="pixel-icon" src={`/images/villagers/${portrait}_Icon.png`} alt="" width={20} height={20} unoptimized /> : facility.id === "cart" ? <Image className="pixel-icon" src="/images/events/Traveling_Cart_Icon.png" alt="" width={20} height={20} unoptimized /> : null}<strong>{facility.name}</strong></span>
          <span className={`facility-status ${statusClass[status]}`}>{status}</span></span>
        <span className="facility-body">{portrait && <span className="facility-image"><Image className="pixel-icon" src={`/images/portraits/${portrait}.png`} alt="" fill sizes="72px" unoptimized /></span>}
          <span className={`facility-image${portrait ? "" : " facility-image-wide"}`}><Image className="pixel-icon" src={`/images/facilities/${facility.image}`} alt="" fill sizes="144px" unoptimized /></span>
          <span className="facility-info">
          <span className="facility-hours"><strong>위치:</strong> {facility.location}</span>
          <span className="facility-hours"><strong>영업시간:</strong> {schedule.hours}</span>
          <span className="facility-hours"><strong>휴무:</strong> {schedule.closed}</span>
          <span className="facility-services"><strong>판매 물품:</strong> {facility.services}</span></span></span>
      </a>;
    })}</div>
    <p className="facilities-note">기본 영업 일정 기준이며 게임 진행 상황에 따라 달라질 수 있습니다.</p>
  </section>;
}
