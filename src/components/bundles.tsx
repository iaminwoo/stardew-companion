"use client";

import Image from "next/image";
import { useState } from "react";
import { formatBundleDuration, formatBundleSeasons, formatBundleTime } from "@/data/bundle-format";
import { bundleItems, bundleRooms, bundles, type Bundle, type BundleItem } from "@/data/bundles";

const qualityLabel: Record<number, string> = { 0: "일반 이상", 1: "은별 이상", 2: "금별 이상", 4: "이리듐별" };
const seasons = ["spring", "summer", "fall", "winter"] as const;
const seasonLabels = { spring: "봄", summer: "여름", fall: "가을", winter: "겨울" };
const weatherLabels: Record<string, string> = { sunny: "맑음", rain: "비", storm: "폭풍", springWind: "봄바람", fallWind: "가을바람", greenRain: "초록비", snow: "눈", festival: "축제", wedding: "결혼식" };

function ItemOption({ item, quantity, quality }: { item: BundleItem; quantity?: number; quality?: number }) {
  return <details className="bundle-item"><summary>
    {item.image && <Image src={item.image} alt="" width={32} height={32} style={{ width: 32, height: 32 }} unoptimized className="pixel-icon" />}
    <span className="bundle-item-title"><strong>{item.name}{quantity !== undefined && ` × ${quantity}`}</strong><span>{quality !== undefined && `${qualityLabel[quality] ?? "품질 확인 필요"} · `}{item.method}</span></span>
  </summary><div className="bundle-item-details">
    <p>분류: {item.category}</p>
    <p>방법: {item.method}</p>
    <p>기본 계절: {formatBundleSeasons(item.seasons)}</p>
    {item.locations.length > 0 && <p>장소: {item.locations.join(" · ")}</p>}
    {item.timeRange && <p>시간: {item.timeRange.map(formatBundleTime).join("–")}</p>}
    {item.weather.length > 0 && <p>날씨: {item.weather.map((weather) => weatherLabels[weather]).join(" · ")}</p>}
    {item.duration && <p>{item.method === "과일나무 재배" ? "나무 성장 기간" : "소요 시간"}: {formatBundleDuration(item.duration)}</p>}
    <a href={item.wiki} target="_blank" rel="noopener noreferrer">위키에서 자세히 보기</a>
  </div></details>;
}

function BundleDetails({ bundle }: { bundle: Bundle }) {
  const count = bundle.slots.length;
  const requirement = bundle.money !== null ? `${bundle.money.toLocaleString("ko-KR")}골드 납부` : bundle.randomPick !== null && bundle.randomPick < count
    ? `후보 ${count}개 중 ${bundle.randomPick}개가 정해지며 ${bundle.requiredSlots}개 제출 필요`
    : `${count}개 중 ${bundle.requiredSlots}개 제출 필요`;
  return <details className="bundle-entry"><summary><span><strong>{bundle.nameKo}{bundle.room === "Vault" ? "" : " 꾸러미"}</strong><span className="bundle-meta">{bundle.room === "Vault" || bundle.room === "Abandoned Joja Mart" ? "기본 · 리믹스 공통" : bundle.variant === "standard" ? "기본" : "리믹스"} · {requirement}</span></span></summary>
    <div className="bundle-content">
      <p className="bundle-reward">완료 보상: {bundle.reward ? `${bundle.reward.nameKo ?? bundle.reward.nameEn}${bundle.reward.quantity > 1 ? ` × ${bundle.reward.quantity}` : ""}` : "없음"}</p>
      <a className="bundle-wiki" href={bundle.wiki} target="_blank" rel="noopener noreferrer">꾸러미 위키 보기</a>
      {bundle.slots.map((slot, index) => <div className="bundle-slot" key={index}>
        {slot.options.length > 1 && <p className="bundle-choice">이 슬롯의 무작위 후보</p>}
        {slot.options.map((option) => <ItemOption key={option.itemId} item={bundleItems[option.itemId]} quantity={option.quantity} quality={option.quality} />)}
      </div>)}
    </div>
  </details>;
}

export default function Bundles() {
  const [view, setView] = useState<"bundle" | "season">("bundle");
  const [season, setSeason] = useState<(typeof seasons)[number]>("spring");
  const seasonalItems = Object.values(bundleItems).filter((item) => item.seasons.includes(season));
  return <section className="bundles-card" aria-labelledby="bundles-title"><h2 id="bundles-title">꾸러미</h2>
    <p className="bundles-hint">기본과 리믹스의 모든 꾸러미를 확인할 수 있어요.</p>
    <div className="bundle-view-tabs" aria-label="꾸러미 보기 방식">
      <button type="button" className={view === "bundle" ? "active" : ""} aria-pressed={view === "bundle"} onClick={() => setView("bundle")}>꾸러미별</button>
      <button type="button" className={view === "season" ? "active" : ""} aria-pressed={view === "season"} onClick={() => setView("season")}>계절별</button>
    </div>
    {view === "bundle" ? bundleRooms.map((room) => <details className="bundle-room" key={room.id}><summary>{room.label}</summary>
      <div className="bundle-list">{bundles.filter((bundle) => bundle.room === room.id).map((bundle) => <BundleDetails key={bundle.id} bundle={bundle} />)}</div>
    </details>) : <>
      <div className="season-tabs" aria-label="꾸러미 계절 선택">{seasons.map((key) => <button type="button" key={key} className={season === key ? "active" : ""} aria-pressed={season === key} onClick={() => setSeason(key)}>{seasonLabels[key]}</button>)}</div>
      <p className="bundles-hint">대표 획득 계절 기준 · {seasonalItems.length}개</p>
      <div className="bundle-list">{seasonalItems.map((item) => <ItemOption key={item.id} item={item} />)}</div>
    </>}
    <p className="bundles-hint">리믹스의 후보 아이템과 꾸러미 구성은 저장 파일마다 달라질 수 있어요.</p>
    <p className="bundles-hint">획득 정보는 대표 방법이며, 자세한 조건은 위키에서 확인해 주세요.</p>
  </section>;
}
