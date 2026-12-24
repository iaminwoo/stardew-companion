"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import villagers from "@/data/villagers.json";
import calendar from "@/data/calendar.json";
import { mapGameWeather } from "@/data/broadcast";
import { queenOfSauce } from "@/data/queen-of-sauce";
import TodayBroadcast from "@/components/today-broadcast";
import TownInfo from "@/components/town-info";
import FarmPicker from "@/components/farm-picker";
import Bundles from "@/components/bundles";
import { useGameState } from "@/components/use-game-state";
import { useBundleState } from "@/components/use-bundle-state";
import type { GameState } from "@/lib/game-state";

type Season = Exclude<keyof typeof calendar, "wiki">;
type Entries = Record<string, string>;
type Event = { label: string; shortLabel: string; kind: "birthday" | "festival" | "cart" | "seasonal" | "broadcast"; note?: string; resident?: string; image?: string; wiki?: string };
const seasons: Season[] = ["spring", "summer", "fall", "winter"];
const weekdays = ["월", "화", "수", "목", "금", "토", "일"];
const weeklyEvents: { weekdays: number[]; event: Event }[] = [
  { weekdays: [4, 6], event: { label: "여행 카트", shortLabel: "여행 카트", kind: "cart", note: "신더샙 숲 · 오전 6시–오후 8시" } },
];

function wikiFor(event: Event): string {
  if (event.wiki) return event.wiki;
  if (event.kind === "birthday") return `https://ko.stardewvalleywiki.com/${encodeURIComponent(event.resident ?? "")}`;
  return (calendar.wiki as Entries)[event.label.replace(/ (시작|종료)$/, "")];
}

// Every view uses this mapping, including the fallback for missing images.
function iconFor(event: Event): { src?: string; fallback: string } {
  if (event.kind === "broadcast") return { src: event.image, fallback: "▣" };
  if (event.kind === "birthday") {
    const name = (villagers as Entries)[event.resident ?? ""];
    return { src: name ? `/images/villagers/${name}_Icon.png` : undefined, fallback: "✦" };
  }
  if (event.kind === "cart") return { src: "/images/events/Traveling_Cart_Icon.png", fallback: "▣" };
  if (event.label.includes("새먼베리")) return { src: "/images/events/Salmonberry.png", fallback: "●" };
  if (event.label.includes("블랙베리")) return { src: "/images/events/Blackberry.png", fallback: "●" };
  if (event.kind === "festival") {
    const file = ["송어 시합", "오징어 축제"].includes(event.label) ? "Hook_Icon.png" : ["사막 축제", "야시장"].includes(event.label) ? "Iridium_Quality.png" : "Calendar_Flag_Anim.gif";
    return { src: `/images/events/${file}`, fallback: "✿" };
  }
  return { fallback: "●" };
}

function EventIcon({ event, size = 24 }: { event: Event; size?: number }) {
  const { src, fallback } = iconFor(event);
  const [failedSrc, setFailedSrc] = useState<string>();
  return src && failedSrc !== src ? <Image className="pixel-icon" src={src} alt="" width={size} height={size} style={{ width: size, height: size }} unoptimized onError={() => setFailedSrc(src)} /> : <span className="icon-fallback" aria-hidden="true">{fallback}</span>;
}

function eventsFor(season: Season, day: number): Event[] {
  const data = calendar[season], key = String(day);
  const birthday = (data.birthdays as Entries)[key], festival = (data.festivals as Entries)[key], seasonal = (data.seasonal as Entries)[key];
  const events: Event[] = [];
  if (birthday) {
    const note = birthday === "켄트" ? "2년 차부터 마을에 거주" : birthday === "레오" ? "진저 섬 도착 후 만날 수 있음" : birthday === "샌디" ? "사막 접근 후 만날 수 있음" : undefined;
    events.push({ label: `${birthday}의 생일`, shortLabel: birthday, kind: "birthday", resident: birthday, note });
  }
  if (festival) {
    const cartNote = festival === "사막 축제" ? "축제 기간 여행 카트: 사막 · 오후 12시–오전 2시" : festival === "야시장" ? "야시장 여행 카트: 해변 · 오후 5시–오전 2시" : undefined;
    events.push({ label: festival, shortLabel: festival, kind: "festival", note: [(data.conditional.festival as Entries)[festival], cartNote].filter(Boolean).join(" · ") || undefined });
  }
  weeklyEvents.filter(({ weekdays }) => weekdays.includes((day - 1) % 7)).forEach(({ event }) => events.push(event));
  if (seasonal) events.push({ label: seasonal, shortLabel: seasonal, kind: "seasonal", note: (data.conditional.seasonal as Entries)[seasonal] });
  return events;
}

function detailedEvents(season: Season, day: number, game: GameState | null): Event[] {
  const events = eventsFor(season, day);
  const queen = game ? queenOfSauce(game.year, season, day) : null;
  if (queen) events.push({ label: `TV 소스의 여왕 : ${queen.name}`, shortLabel: queen.name, kind: "broadcast", image: queen.image, wiki: queen.wiki, note: game?.season === season && game.day === day && mapGameWeather(game.today_weather, game.season) === "greenRain" ? "초록비가 내리는 날에는 방송을 시청할 수 없어요." : undefined });
  return events;
}

function EventList({ events }: { events: Event[] }) {
  return events.length ? <div className="event-list">{events.map((event) => <a className={event.kind === "broadcast" ? "event-row" : `event-row ${event.kind}`} href={wikiFor(event)} target="_blank" rel="noopener noreferrer" key={`${event.kind}-${event.label}`}><span className="event-icon"><EventIcon event={event} size={30} /></span><div><strong>{event.label}</strong>{event.note && <p>{event.note}</p>}</div></a>)}</div> : <div className="quiet-day"><p>예정된 일정 없음</p></div>;
}

type Period = { start: number; end: number; event: Event };
function periodsFor(season: Season): Period[] {
  const periods: Period[] = [];
  for (const kind of ["festival", "seasonal"] as const) {
    for (let day = 1; day <= 28; day++) {
      const event = eventsFor(season, day).find((item) => item.kind === kind);
      if (!event) continue;
      const name = event.label.replace(/ (시작|종료)$/, "");
      let end = day;
      while (end < 28 && eventsFor(season, end + 1).some((item) => item.kind === kind && item.label.replace(/ (시작|종료)$/, "") === name)) end++;
      if (end > day) periods.push({ start: day, end, event: { ...event, label: name, shortLabel: name } });
      day = end;
    }
  }
  return periods;
}

export default function SeasonCalendar() {
  const [tab, setTab] = useState<"today" | "calendar" | "bundles" | "facilities">("today");
  const [selection, setSelection] = useState<{ season: Season; day: number }>({ season: "spring", day: 13 });
  const { state: game, farms, selectedFarmId, selectFarm } = useGameState();
  const bundleState = useBundleState(game?.farm_id);
  const gameFarmId = game?.farm_id, gameSeason = game?.season, gameDay = game?.day;
  const previousGameDay = useRef<{ farmId: string; season: Season; day: number } | null>(null);
  const { season, day: selectedDay } = selection;
  const data = calendar[season];
  useEffect(() => {
    try {
      const saved = localStorage.getItem("stardew-calendar-selection");
      const value = saved ? JSON.parse(saved) as { season?: Season; day?: number } : {};
      if (value.season && seasons.includes(value.season) && value.day && value.day >= 1 && value.day <= 28) queueMicrotask(() => setSelection({ season: value.season as Season, day: value.day as number }));
    } catch {}
  }, []);
  useEffect(() => { localStorage.setItem("stardew-calendar-selection", JSON.stringify(selection)); }, [selection]);
  useEffect(() => {
    if (gameFarmId === undefined || gameSeason === undefined || gameDay === undefined) return;
    const current = { farmId: gameFarmId, season: gameSeason, day: gameDay };
    const previous = previousGameDay.current;
    previousGameDay.current = current;
    queueMicrotask(() => setSelection((selected) => {
      if (selected.season === current.season && selected.day === current.day) return selected;
      return !previous || previous.farmId !== current.farmId || (selected.season === previous.season && selected.day === previous.day)
        ? { season: current.season, day: current.day }
        : selected;
    }));
  }, [gameFarmId, gameSeason, gameDay]);
  const selectedEvents = detailedEvents(season, selectedDay, game);
  const periods = periodsFor(season);
  return <main className={`app-shell season-${data.color}`}>
    <header className="hero"><div className="brand-mark"><Image className="pixel-icon" src="/images/ui/farmhouse.png" alt="" width={26} height={26} style={{ width: 26, height: 26 }} unoptimized /></div><h1>{game ? `${game.farm_name}${game.farm_name.trimEnd().endsWith("농장") ? "" : " 농장"}` : "농장 달력"}</h1><FarmPicker farms={farms} selectedFarmId={selectedFarmId} onSelect={selectFarm} />{game && <span className="hero-date">{game.year}년차 {calendar[game.season].label} {game.day}일 · {String(Math.floor(game.game_time / 100)).padStart(2, "0")}:{String(game.game_time % 100).padStart(2, "0")}</span>}</header>
    <div className="dashboard-layout"><div className="dashboard-column dashboard-primary">
    <div className={`dashboard-panel${tab === "today" ? " is-active" : ""}`}>
    <TodayBroadcast state={game} data={{ todayWeather: mapGameWeather(game?.today_weather, game?.season ?? ""), tomorrowWeather: mapGameWeather(game?.tomorrow_weather, game && game.day === 28 ? seasons[(seasons.indexOf(game.season) + 1) % 4] : game?.season ?? ""), dailyLuck: game?.daily_luck ?? null }} />
    <section className="schedule-card" aria-live="polite"><div className="schedule-top"><div><h2>오늘의 일정</h2>{game && <p className="schedule-hint">일정을 누르면 위키 페이지로 이동해요.</p>}</div></div>
      {game ? <EventList events={detailedEvents(game.season, game.day, game)} /> : <div className="quiet-day"><p>게임 데이터 없음</p></div>}
    </section>
    </div>
    <div className={`dashboard-panel${tab === "calendar" ? " is-active" : ""}`}>
    <section className="season-tabs" aria-label="계절 선택">{seasons.map((key) => <button key={key} className={key === season ? "active" : ""} onClick={() => setSelection({ season: key, day: selectedDay })}>{calendar[key].label}</button>)}</section>
    <section className="calendar-card" aria-label={`${data.label} 달력`}>
      <div className="weekday-row">{weekdays.map((day, index) => <span className="weekday" key={day}><span className="weekday-icons">{weeklyEvents.filter(({ weekdays }) => weekdays.includes(index)).map(({ event }) => <span key={event.label} title={event.label}><EventIcon event={event} size={20} /></span>)}</span>{day}</span>)}</div>
      <div className="calendar-weeks">{Array.from({ length: 4 }, (_, week) => {
        const start = week * 7 + 1, end = start + 6;
        const weekPeriods = periods.filter((period) => period.start <= end && period.end >= start);
        return <div className="calendar-week" key={week} style={{ gridTemplateRows: `minmax(64px, auto)${weekPeriods.length ? ` repeat(${weekPeriods.length}, auto)` : ""}` }}>
          {Array.from({ length: 7 }, (_, index) => {
            const day = start + index, events = eventsFor(season, day);
            const isToday = game?.season === season && game.day === day;
            const visible = events.filter((event) => event.kind !== "cart" && !periods.some((period) => period.start <= day && period.end >= day && period.event.kind === event.kind));
            return <button key={day} className={`day-cell ${day === selectedDay ? "selected" : ""} ${isToday ? "game-today" : ""} ${events.some((event) => event.kind === "festival") ? "festival-day" : ""}`} style={{ gridColumn: index + 1, gridRow: "1 / -1" }} onClick={() => setSelection({ season, day })} aria-pressed={day === selectedDay} aria-current={isToday ? "date" : undefined} aria-label={`${data.label} ${day}일${isToday ? ", 게임 속 오늘" : ""}${events.length ? `, ${events.map((event) => event.label).join(", ")}` : ""}`}>
              <span className="day-number">{day}</span><span className="day-events">{visible.map((event) => <span className="day-event" key={`${event.kind}-${event.label}`}><EventIcon event={event} size={24} /><span>{event.shortLabel}</span></span>)}</span>
            </button>;
          })}
          {weekPeriods.map((period, index) => <div key={`${period.start}-${period.event.label}`} className={`period-bar ${period.event.kind} ${period.start < start ? "continues-before" : ""} ${period.end > end ? "continues-after" : ""}`} style={{ gridRow: index + 2, gridColumn: `${Math.max(period.start, start) - start + 1} / ${Math.min(period.end, end) - start + 2}` }}><EventIcon event={period.event} size={16} /><span>{period.event.shortLabel}</span></div>)}
        </div>;
      })}</div>
    </section>
    <section className="schedule-card" aria-live="polite"><div className="schedule-top"><div><h2>{data.label} {selectedDay}일 <span>· {weekdays[(selectedDay - 1) % 7]}요일</span></h2><p className="schedule-hint">일정을 누르면 위키 페이지로 이동해요.</p></div><button className="today-button" type="button" disabled={!game} onClick={() => { if (game) setSelection({ season: game.season, day: game.day }); }}>오늘로 이동</button></div>
      <EventList events={selectedEvents} />
    </section>
    </div></div>
    <div className="dashboard-column"><div className={`dashboard-panel${tab === "bundles" ? " is-active" : ""}`}><Bundles state={bundleState?.data ?? null} loading={!!game && !bundleState} error={bundleState?.error ?? false} gameSeason={game?.season} /></div></div>
    <div className="dashboard-column"><div className={`dashboard-panel${tab === "facilities" ? " is-active" : ""}`}><TownInfo game={game} /></div></div></div>
    <nav className="bottom-nav" aria-label="주 메뉴">{([
      ["today", "오늘", "Junimo.gif", 48, 48], ["calendar", "달력", "Calendar.png", 39, 54],
      ["bundles", "꾸러미", "Golden_Scroll.png", 64, 64], ["facilities", "마을정보", "Catalogue.png", 48, 96],
    ] as const).map(([key, label, icon, width, height]) => <button key={key} type="button" className={tab === key ? "active" : ""} aria-current={tab === key ? "page" : undefined} onClick={() => setTab(key)}><span className="bottom-nav-icon"><Image src={`/images/navigation/${icon}`} alt="" width={width} height={height} className="pixel-icon" unoptimized /></span><span>{label}</span></button>)}</nav>
  </main>;
}
