"use client";

import { useState } from "react";
import Image from "next/image";
import MapViewer from "@/components/map-viewer";
import { townMapAreas, type TownMapArea } from "@/data/town-map";

function center(area: TownMapArea) {
  return { x: ((area.slot - 1) % 2) * 100 + 50, y: Math.floor((area.slot - 1) / 2) * 100 + ("rowSpan" in area ? area.rowSpan : 1) * 50 };
}

export default function TownMap() {
  const [selected, setSelected] = useState<TownMapArea | null>(null);
  const lines = townMapAreas.flatMap((area, index) => area.connections.flatMap((id) => {
    const otherIndex = townMapAreas.findIndex((other) => other.id === id);
    if (otherIndex <= index) return [];
    const other = townMapAreas[otherIndex];
    const from = center(area);
    const to = center(other);
    if (area.id === "town" && from.x !== to.x) from.y = to.y;
    if (other.id === "town" && from.x !== to.x) to.y = from.y;
    return [{ from, to, id: `${area.id}-${id}` }];
  }));

  return <section className={`town-map${selected && "image" in selected ? " town-map-with-viewer" : ""}`} aria-labelledby="town-map-title">
    {selected ? <div className="town-map-detail">
      <div className="town-map-detail-header"><button type="button" className="town-map-back" onClick={() => setSelected(null)}>← 전체 지도</button>
      <h2 id="town-map-title">{selected.name}</h2></div>
      {"image" in selected ? <MapViewer key={selected.id} src={selected.image} name={selected.name} initialZoom={selected.initialZoom} initialCenter={selected.initialCenter} /> : <p>상세 지도를 준비 중입니다.</p>}
    </div> : <>
      <h2 id="town-map-title">지역 연결 지도</h2>
      <div className="town-map-grid">
        <svg viewBox="0 0 200 500" preserveAspectRatio="none" className="town-map-lines" aria-hidden="true">
          {lines.map((line) => line.from.x !== line.to.x && line.from.y !== line.to.y
            ? <path key={line.id} d={`M${line.from.x} ${line.from.y} V${(line.from.y + line.to.y) / 2} H${line.to.x} V${line.to.y}`} />
            : <line key={line.id} x1={line.from.x} y1={line.from.y} x2={line.to.x} y2={line.to.y} />)}
        </svg>
        {townMapAreas.map((area) => {
          const row = Math.floor((area.slot - 1) / 2) + 1;
          const style = { gridColumn: (area.slot - 1) % 2 + 1, gridRow: "rowSpan" in area ? `${row} / span ${area.rowSpan}` : row };
          const connections = area.connections.map((id) => townMapAreas.find((other) => other.id === id)?.name).join(", ");
          const thumbnail = "thumbnail" in area ? area.thumbnail : null;
          const content = thumbnail ? <><Image src={thumbnail} alt="" fill sizes="(max-width: 640px) 50vw, 360px" unoptimized /><span className="town-map-node-label">{area.name}</span></> : area.name;
          return area.selectable
            ? <button key={area.id} type="button" className={`town-map-node${"rowSpan" in area ? " town-map-node-tall" : ""}${thumbnail ? " town-map-node-image" : ""}`} style={style} aria-label={`${area.name}, ${connections} 연결. 상세 지도 보기`} onClick={() => setSelected(area)}>{content}</button>
            : <div key={area.id} className={`town-map-node town-map-node-static${thumbnail ? " town-map-node-image" : ""}`} style={style} aria-label={`${area.name}, ${connections} 연결`}>{content}</div>;
        })}
      </div>
    </>}
  </section>;
}
