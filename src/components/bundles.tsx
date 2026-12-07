"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { formatBundleDuration, formatBundleSeasons, formatBundleTime } from "@/data/bundle-format";
import { groupRequirements, sortMethods } from "@/data/bundle-season";
import { bundleItems, bundleRooms, bundles, type Bundle, type BundleItem } from "@/data/bundles";
import { bundleIcons, bundleIconFallback } from "@/data/bundle-icons";
import type { BundleInput, BundleSlotInput } from "@/lib/bundle-state";
import type { BundleState } from "@/components/use-bundle-state";
import type { Season } from "@/lib/game-state";

const seasons = ["spring", "summer", "fall", "winter"] as const;
const seasonLabels = { spring: "봄", summer: "여름", fall: "가을", winter: "겨울" };
const weatherLabels: Record<string, string> = { sunny: "맑음", rain: "비", storm: "폭풍", springWind: "봄바람", fallWind: "가을바람", greenRain: "초록비", snow: "눈", festival: "축제", wedding: "결혼식" };
const qualityIcons: Record<number, string> = { 1: "/images/events/Silver_Quality.png", 2: "/images/events/Gold_Quality.png", 4: "/images/events/Iridium_Quality.png" };
const qualityNames: Record<number, string> = { 1: "은별 이상", 2: "금별 이상", 4: "이리듐별" };
const roomIcons: Record<string, string> = { "Crafts Room": "16", Pantry: "24", "Fish Tank": "128", "Boiler Room": "334", "Bulletin Board": "340", Vault: "336", "Abandoned Joja Mart": "74" };
const lostRoom = "Abandoned Joja Mart";

type Requirement = { key: string; item?: BundleItem; id: string; quantity: number; quality: number | null; submitted?: boolean | null; context?: string; choice: boolean };
function itemId(slot: BundleSlotInput): string { return slot.kind === "category" ? `category:${slot.id}` : slot.id.replace(/^\(O\)/, ""); }
function findItem(id: string) { return Object.hasOwn(bundleItems, id) ? bundleItems[id] : undefined; }
function staticBundle(bundle: BundleInput): Bundle | undefined {
  const candidates = bundles.filter((item) => item.room === bundle.room && item.gameBundleId === bundle.name);
  const score = (candidate: Bundle) => bundle.slots.filter((slot) => candidate.slots.some((item) => item.options.some((option) => option.itemId === itemId(slot)))).length;
  return candidates.sort((a, b) => score(b) - score(a))[0];
}
function bundleName(bundle: BundleInput) {
  const match = staticBundle(bundle);
  return match ? `${match.nameKo}${bundle.room === "Vault" ? "" : " 꾸러미"}` : bundle.name;
}
function staticName(bundle: Bundle) { return `${bundle.nameKo}${bundle.room === "Vault" ? "" : " 꾸러미"}`; }
function liveRequirement(slot: BundleSlotInput, context?: string): Requirement {
  const id = itemId(slot);
  return { key: String(slot.index), id, item: findItem(id), quantity: slot.quantity, quality: slot.quality, submitted: slot.submitted, context, choice: false };
}
function staticRequirements(bundle: Bundle): Requirement[] {
  return bundle.slots.flatMap((slot, index) => slot.options.map((option, optionIndex) => ({ key: `${index}-${optionIndex}`, id: option.itemId, item: findItem(option.itemId), quantity: option.quantity, quality: option.quality, choice: bundle.requiredSlots < bundle.slots.length || (bundle.randomPick !== null && bundle.randomPick < bundle.slots.length) || slot.options.length > 1 })));
}
function Progress({ done, total }: { done: number; total: number }) {
  return <span className="bundle-progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label={`${done}/${total}`}><span style={{ width: `${total ? Math.min(100, done / total * 100) : 0}%` }} /></span>;
}
function BundleIcon({ room, name, itemImage }: { room: string; name: string; itemImage?: string }) {
  const [failed, setFailed] = useState<string[]>([]);
  const sources = [bundleIcons[`${room}|${name}`], bundleIconFallback, itemImage].filter((value): value is string => !!value);
  const source = sources.find((value) => !failed.includes(value));
  return <span className="bundle-icon">{source && <Image src={source} alt="" width={28} height={28} unoptimized className="pixel-icon" onError={() => setFailed((previous) => [...previous, source])} />}</span>;
}
function Reveal({ open, children, kind = "detail" }: { open: boolean; children: ReactNode; kind?: "room" | "group" | "detail" }) {
  return <div className={`bundle-reveal bundle-reveal-${kind}`} data-open={open} aria-hidden={!open} inert={!open}><div className="bundle-reveal-inner">{children}</div></div>;
}
function Quality({ quality }: { quality: number | null }) {
  if (!quality) return null;
  const image = qualityIcons[quality];
  return image ? <Image src={image} alt={qualityNames[quality]} title={qualityNames[quality]} width={14} height={14} className="pixel-icon bundle-quality" unoptimized /> : <span className="bundle-quality-unknown">품질 {quality}</span>;
}
function ItemDetails({ item }: { item: BundleItem }) {
  return <div className="bundle-item-details"><p>방법: {item.method}</p><p>기본 계절: {formatBundleSeasons(item.seasons)}</p>
    {!!item.locations.length && <p>장소: {item.locations.join(" · ")}</p>}
    {item.timeRange && <p>시간: {item.timeRange.map(formatBundleTime).join("–")}</p>}
    {!!item.weather.length && <p>날씨: {item.weather.map((value) => weatherLabels[value] ?? value).join(" · ")}</p>}
    {item.duration && <p>{item.method === "과일나무 재배" ? "나무 성장 기간" : "소요 시간"}: {formatBundleDuration(item.duration)}</p>}
    <a href={item.wiki} target="_blank" rel="noopener noreferrer">위키에서 자세히 보기</a>
  </div>;
}
function shortInfo(item: BundleItem) {
  const place = item.locations.join(" · ");
  const time = item.timeRange?.map(formatBundleTime).join("–");
  const weather = item.weather.map((value) => weatherLabels[value] ?? value).join(" · ");
  const duration = item.duration && `${item.method === "과일나무 재배" ? "나무 성장" : item.method === "재배" ? "성장" : "소요"} ${formatBundleDuration(item.duration)}`;
  if (item.method === "낚시") return [place, time, weather].filter(Boolean).join(" · ");
  if (item.method.includes("재배") || item.method === "가공") return duration || "";
  return [place, duration].filter(Boolean).join(" · ");
}
function ItemGrid({ items }: { items: Requirement[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [shown, setShown] = useState<string | null>(null);
  const active = items.find((item) => item.key === shown);
  return <><div className="bundle-grid">{items.map((entry) => <button type="button" key={entry.key} className={`bundle-grid-item ${entry.submitted === true ? "is-submitted" : ""} ${selected === entry.key ? "is-selected" : ""}`} aria-expanded={selected === entry.key} onClick={() => { setShown(entry.key); setSelected(selected === entry.key ? null : entry.key); }}>
    <span className="bundle-grid-image">{entry.item?.image && <Image src={entry.item.image} alt="" width={40} height={40} unoptimized className="pixel-icon" />}{entry.submitted === true && <span className="bundle-check" aria-label="제출 완료">✓</span>}</span>
    <span>{entry.item?.name ?? `ID: ${entry.id}`}</span><span className="bundle-grid-quantity">{entry.quantity > 1 && `× ${entry.quantity}`} <Quality quality={entry.quality} /></span>
    {entry.submitted === null && <span className="bundle-grid-unknown">제출 여부 확인 불가</span>}
  </button>)}</div><Reveal open={selected !== null && !!active}>{active && (active.item ? <ItemDetails item={active.item} /> : <p className="bundle-reward">아이템 정보 없음: {active.id}</p>)}</Reveal></>;
}
function Reward({ bundle }: { bundle?: Bundle }) {
  if (!bundle) return null;
  return <div className="bundle-footer"><span>보상: {bundle.reward ? `${bundle.reward.nameKo ?? bundle.reward.nameEn}${bundle.reward.quantity > 1 ? ` × ${bundle.reward.quantity}` : ""}` : "없음"}</span><a href={bundle.wiki} target="_blank" rel="noopener noreferrer">꾸러미 위키</a></div>;
}
function LiveBundleDetails({ bundle }: { bundle: BundleInput }) {
  const completed = bundle.complete ? bundle.required_slots : bundle.slots.filter((slot) => slot.submitted === true).length;
  const gold = bundle.slots.find((slot) => slot.kind === "gold");
  return <div className={`bundle-entry ${bundle.complete ? "bundle-complete" : ""}`}><div className="bundle-entry-heading"><BundleIcon key={`${bundle.room}|${bundle.name}`} room={bundle.room} name={bundle.name} itemImage={bundle.slots.map((slot) => findItem(itemId(slot))?.image).find(Boolean)} /><span className="bundle-entry-info"><span className="bundle-entry-title"><strong>{bundleName(bundle)} {bundle.complete && <span className="bundle-done" aria-label="완료">✓</span>}</strong><span>{completed}/{bundle.required_slots}</span></span><Progress done={completed} total={bundle.required_slots} />{(bundle.required_slots < bundle.slots.length || bundle.unlocked === false) && <span className="bundle-meta">{bundle.required_slots < bundle.slots.length && `후보 ${bundle.slots.length}개 중 ${bundle.required_slots}개 필요`}{bundle.required_slots < bundle.slots.length && bundle.unlocked === false && " · "}{bundle.unlocked === false && "미개방"}</span>}</span></div>
    <div className="bundle-content">{gold ? <p className="bundle-gold">{gold.quantity.toLocaleString("ko-KR")}골드 · {bundle.complete ? "납부 완료" : "미납부"}</p> : <ItemGrid items={bundle.slots.map((slot) => liveRequirement(slot))} />}<Reward bundle={staticBundle(bundle)} /></div>
  </div>;
}
function StaticBundleDetails({ bundle }: { bundle: Bundle }) {
  return <div className="bundle-entry"><div className="bundle-entry-heading"><BundleIcon key={`${bundle.room}|${bundle.gameBundleId}`} room={bundle.room} name={bundle.gameBundleId} itemImage={staticRequirements(bundle).map((entry) => entry.item?.image).find(Boolean)} /><span className="bundle-entry-info"><span className="bundle-entry-title"><strong>{staticName(bundle)}</strong><span>{bundle.variant === "standard" ? "기본" : "리믹스"}</span></span><span className="bundle-meta">{bundle.money !== null ? `${bundle.money.toLocaleString("ko-KR")}골드` : bundle.randomPick !== null && bundle.randomPick < bundle.slots.length ? `후보 ${bundle.slots.length}개 중 ${bundle.randomPick}개 선택 · ${bundle.requiredSlots}개 제출` : `${bundle.slots.length}개 중 ${bundle.requiredSlots}개 제출`}</span></span></div>
    <div className="bundle-content">{bundle.money !== null ? <p className="bundle-gold">{bundle.money.toLocaleString("ko-KR")}골드</p> : <ItemGrid items={staticRequirements(bundle)} />}<Reward bundle={bundle} /></div>
  </div>;
}
type SeasonalGroup = ReturnType<typeof groupRequirements<Requirement>>[number];
function SeasonalItem({ group, season, staticView }: { group: SeasonalGroup; season: Season; staticView: boolean }) {
  const [open, setOpen] = useState(false);
  const item = group.entries[0].item;
  if (!item) return null;
  const titleQuantity = staticView && group.entries.length > 1 ? 0 : group.optional === 0 ? group.required : group.required === 0 && group.entries.length === 1 ? group.optional : 0;
  const info = shortInfo(item);
  return <div className="bundle-season-item"><button type="button" className="bundle-season-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}><Image src={item.image} alt="" width={36} height={36} unoptimized className="pixel-icon" /><span className="bundle-season-text"><strong>{item.name}{titleQuantity > 1 && ` × ${titleQuantity}`} <Quality quality={group.quality} />{item.seasons.length === 1 && <span className="bundle-season-exclusive">{seasonLabels[season]} 한정</span>}</strong>
    {(group.optional > 0 || group.entries.length > 1) && <span>{staticView && group.entries.length > 1 ? "구성별 요구 수량" : <>{group.required > 0 && `필수 ${group.required}개`}{group.required > 0 && group.optional > 0 && " · "}{group.optional > 0 && `선택 후보 ${group.optional}개`}</>}</span>}
    {info && <span>{info}</span>}<span>{group.entries.map((entry) => `${entry.context} × ${entry.quantity}${entry.choice ? " (선택)" : ""}`).join(" · ")}</span></span><span className="bundle-arrow" aria-hidden="true" /></button><Reveal open={open}><ItemDetails item={item} /></Reveal></div>;
}

function BundleRoom({ room, entries, staticEntries, live }: { room: (typeof bundleRooms)[number]; entries: BundleInput[]; staticEntries: Bundle[]; live: boolean }) {
  const [open, setOpen] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);
  const completed = entries.filter((bundle) => bundle.complete);
  const incomplete = entries.filter((bundle) => !bundle.complete);
  const total = live ? entries.length : staticEntries.length;
  const complete = live && total > 0 && completed.length === total;
  return <section className={`bundle-room ${complete ? "is-complete" : ""}`}>
    <button type="button" className="bundle-room-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}><Image src={`/images/bundles/${roomIcons[room.id]}.png`} alt="" width={36} height={36} unoptimized className="pixel-icon" /><span className="bundle-room-info"><span><strong>{room.label} {complete && <span className="bundle-done" aria-label="완료">✓</span>}</strong><span>{live ? `${completed.length}/${total}` : `${total}개`}</span></span>{live && <Progress done={completed.length} total={total} />}</span><span className="bundle-arrow" aria-hidden="true" /></button>
    <Reveal open={open} kind="room"><div className="bundle-list">{live ? <>
      {incomplete.map((bundle) => <LiveBundleDetails key={bundle.number} bundle={bundle} />)}
      {completed.length > 0 && <div className="bundle-completed-group"><button type="button" className="bundle-completed-toggle" aria-expanded={showCompleted} onClick={() => setShowCompleted((value) => !value)}>완료된 꾸러미 {completed.length}개<span className="bundle-arrow" aria-hidden="true" /></button><Reveal open={showCompleted} kind="group"><div className="bundle-completed-list">{completed.map((bundle) => <LiveBundleDetails key={bundle.number} bundle={bundle} />)}</div></Reveal></div>}
    </> : staticEntries.map((bundle) => <StaticBundleDetails key={bundle.id} bundle={bundle} />)}</div></Reveal>
  </section>;
}

export default function Bundles({ state, loading, error, gameSeason }: { state: BundleState | null; loading: boolean; error: boolean; gameSeason?: Season }) {
  const [view, setView] = useState<"bundle" | "season">("bundle");
  const [chosenSeason, setChosenSeason] = useState<Season | null>(null);
  const [method, setMethod] = useState("전체");
  const season = chosenSeason ?? gameSeason ?? "spring";
  const centerBundles = state?.bundles.filter((bundle) => bundle.room !== lostRoom) ?? [];
  const centerComplete = bundleRooms.filter((room) => room.id !== lostRoom).every((room) => centerBundles.some((bundle) => bundle.room === room.id)) && centerBundles.every((bundle) => bundle.complete);
  const visibleLive = state?.bundles.filter((bundle) => bundle.room !== lostRoom || centerComplete) ?? [];
  const visibleStatic = bundles.filter((bundle) => bundle.room !== lostRoom);
  const completed = centerBundles.filter((bundle) => bundle.complete).length;
  const rooms = bundleRooms.filter((room) => state ? visibleLive.some((bundle) => bundle.room === room.id) : room.id !== lostRoom)
    .map((room, index) => ({ ...room, index, entries: visibleLive.filter((bundle) => bundle.room === room.id) }))
    .sort((a, b) => Number(a.entries.length > 0 && a.entries.every((bundle) => bundle.complete)) - Number(b.entries.length > 0 && b.entries.every((bundle) => bundle.complete)) || a.index - b.index);
  const liveSeasonal = visibleLive.flatMap((bundle) => bundle.complete ? [] : bundle.slots.filter((slot) => slot.kind !== "gold" && slot.submitted === false).map((slot) => ({ ...liveRequirement(slot, bundleName(bundle)), key: `${bundle.number}-${slot.index}`, choice: bundle.required_slots < bundle.slots.length })));
  const staticSeasonal = visibleStatic.flatMap((bundle) => staticRequirements(bundle).map((entry) => ({ ...entry, key: `${bundle.id}-${entry.key}`, context: `${staticName(bundle)} (${bundle.variant === "standard" ? "기본" : "리믹스"})` })));
  const seasonal = (state ? liveSeasonal : staticSeasonal).filter((entry) => entry.item?.seasons.includes(season));
  const grouped = groupRequirements(seasonal).sort((a, b) => a.entries[0].item!.seasons.length - b.entries[0].item!.seasons.length);
  const methods = sortMethods([...new Set(grouped.map((group) => group.entries[0].item!.method))]);
  const activeMethod = methods.includes(method) ? method : "전체";
  const filtered = grouped.filter((group) => activeMethod === "전체" || group.entries[0].item?.method === activeMethod);
  const groups = activeMethod === "전체" ? methods : [activeMethod];
  return <section className="bundles-card" aria-labelledby="bundles-title"><div className="bundle-heading"><h2 id="bundles-title">꾸러미</h2><span>{state ? `현재 농장${error ? " · 갱신 실패" : ""}` : loading ? "확인 중 · 정적 정보" : error ? "조회 실패 · 정적 정보" : "정적 정보"}</span></div>
    {state ? <div className="bundle-overall"><div><strong>마을 회관</strong><span>{completed}/{centerBundles.length} 완료</span></div><Progress done={completed} total={centerBundles.length} /></div> : <p className="bundles-hint">농장 진행 정보가 없습니다.</p>}
    <div className="bundle-view-tabs" aria-label="꾸러미 보기 방식"><button type="button" className={view === "bundle" ? "active" : ""} aria-pressed={view === "bundle"} onClick={() => setView("bundle")}>꾸러미별</button><button type="button" className={view === "season" ? "active" : ""} aria-pressed={view === "season"} onClick={() => setView("season")}>계절별</button></div>
    {view === "bundle" ? rooms.map((room) => <BundleRoom key={room.id} room={room} entries={room.entries} staticEntries={visibleStatic.filter((bundle) => bundle.room === room.id)} live={!!state} />) : <><div className="season-tabs" aria-label="꾸러미 계절 선택">{seasons.map((key) => <button type="button" key={key} className={season === key ? "active" : ""} aria-pressed={season === key} onClick={() => { setChosenSeason(key); setMethod("전체"); }}>{seasonLabels[key]}</button>)}</div>
      <div className="bundle-methods" aria-label="획득 방법">{["전체", ...methods].map((value) => <button type="button" key={value} className={activeMethod === value ? "active" : ""} aria-pressed={activeMethod === value} onClick={() => setMethod(value)}>{value}</button>)}</div><p className="bundles-hint">{filtered.length}개</p>
      {groups.map((group) => <div className="bundle-season-group" key={group}><h3>{group}</h3>{filtered.filter((entry) => entry.entries[0].item?.method === group).map((entry) => <SeasonalItem key={JSON.stringify([entry.id, entry.quality])} group={entry} season={season} staticView={!state} />)}</div>)}
    </>}
  </section>;
}
