"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Facilities from "@/components/facilities";
import type { GameState } from "@/lib/game-state";
import peopleData from "@/data/relationship-people.json";
import relationshipData from "@/data/relationships.json";
import { familyLayouts, type FamilyLayout } from "@/data/relationship-layout";

type Person = { id: string; name: string; portrait: string | null; status: string | null };
const people = new Map((peopleData as Person[]).map((person) => [person.id, person]));
const relations = new Map(relationshipData.map((relation) => [relation.id, relation]));

function FamilyDiagram({ family }: { family: FamilyLayout }) {
  const graphRef = useRef<HTMLDivElement>(null);
  const [heights, setHeights] = useState<Record<string, number>>({});

  useEffect(() => {
    const graph = graphRef.current;
    if (!graph) return;
    let active = true;
    const cards = graph.querySelectorAll<HTMLElement>("[data-person]");
    const measure = () => {
      if (!active) return;
      const next: Record<string, number> = {};
      cards.forEach((card) => { if (card.dataset.person) next[card.dataset.person] = card.offsetHeight; });
      setHeights((previous) => Object.keys(next).every((id) => previous[id] === next[id]) ? previous : next);
    };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    cards.forEach((card) => observer?.observe(card));
    window.addEventListener("resize", measure);
    queueMicrotask(measure);
    return () => { active = false; observer?.disconnect(); window.removeEventListener("resize", measure); };
  }, [family]);

  const graphHeight = Math.max(...family.members.map((member) => member.y + (heights[member.id] ?? 90))) + 8;
  const pathFor = (link: FamilyLayout["links"][number]) => {
    let path = link.path;
    const start = /^M(\d+) (\d+)/.exec(path);
    const source = start && family.members.find((member) => member.x === Number(start[1]) && member.y + 90 === Number(start[2]));
    if (source && heights[source.id]) path = path.replace(/^M\d+ \d+/, `M${source.x} ${source.y + heights[source.id]}`);
    const targetId = relations.get(link.relations[0])?.to;
    const target = family.members.find((member) => member.id === targetId);
    if (target && heights[target.id] && path.endsWith(`V${target.y + 90}`)) path = path.replace(/V\d+$/, `V${target.y + heights[target.id]}`);
    return path;
  };

  return <article className="town-family">
    <h3>{family.title}</h3>
    <div className="town-family-graph" ref={graphRef} style={{ height: graphHeight }}>
      <svg className="town-family-lines" viewBox={`0 0 300 ${graphHeight}`} preserveAspectRatio="none" aria-hidden="true"><defs><marker id={`family-arrow-${family.id}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill="#987048" /></marker><marker id={`romance-arrow-${family.id}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill="#b36c66" /></marker></defs>
        {family.links.map((link, index) => <g key={link.relations.join("|") || `visual-${index}`}><path d={pathFor(link)} className={link.neutral ? "town-line-neutral" : link.emotional ? "town-line-romance" : "town-line-family"} markerEnd={link.arrow ? `url(#${link.emotional ? "romance" : "family"}-arrow-${family.id})` : undefined} /><text x={link.x} y={link.y} className={`town-line-label${link.emotional ? " emotional" : ""}${link.neutral ? " neutral" : ""}`} textAnchor="middle">{link.label}</text></g>)}
      </svg>
      {family.members.map((member) => {
        const person = people.get(member.id);
        if (!person) return null;
        return <div key={person.id} data-person={person.id} className="town-person" style={{ left: `${member.x / 3}%`, top: member.y }}><Image src={person.portrait ?? "/images/portraits/unknown.svg"} alt="" width={52} height={52} className="pixel-icon" unoptimized /><strong>{person.name}</strong>{person.status?.split("\n").map((status) => <span key={status}>{status}</span>)}</div>;
      })}
    </div>
    <ul className="town-sr-only">{family.links.flatMap((link) => link.relations.map((id) => { const relation = relations.get(id); return relation ? <li key={id}>{relation.description}</li> : null; }))}</ul>
  </article>;
}

function RelationshipGraph() {
  return <section className="town-relationships" aria-labelledby="relationships-title">
    <h2 id="relationships-title">주민 관계도</h2>
    <div className="town-families">{familyLayouts.map((family) => <FamilyDiagram family={family} key={family.id} />)}</div>
  </section>;
}

export default function TownInfo({ game }: { game: GameState | null }) {
  const [tab, setTab] = useState<"facilities" | "map" | "relations">("facilities");
  return <div className="town-info"><nav className="town-tabs" aria-label="마을 정보 메뉴">{([ ["facilities", "시설"], ["map", "지도"], ["relations", "관계도"] ] as const).map(([key, label]) => <button type="button" key={key} className={tab === key ? "active" : ""} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>)}</nav>
    {tab === "facilities" ? <Facilities game={game} /> : tab === "map" ? <section className="town-map-placeholder"><h2>지도</h2><p>지도를 준비 중입니다.</p></section> : <RelationshipGraph />}
  </div>;
}
