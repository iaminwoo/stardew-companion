"use client";

import { useEffect, useRef, useState } from "react";
import calendar from "@/data/calendar.json";
import type { GameState } from "@/lib/game-state";

export default function FarmPicker({ farms, selectedFarmId, onSelect }: { farms: GameState[]; selectedFarmId: string | null; onSelect: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!container.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);

  return <div className="farm-picker" ref={container}>
    <button className="farm-picker-button" type="button" ref={button} aria-label="농장 전환" aria-expanded={open} aria-controls="farm-picker-list" disabled={farms.length === 0} onClick={() => setOpen((value) => !value)}>▾</button>
    {open && <div className="farm-picker-menu" id="farm-picker-list" role="group" aria-label="농장 선택">
      <strong className="farm-picker-heading">농장 선택</strong>
      <div className="farm-picker-list">{farms.map((farm, index) => <button className="farm-picker-option" type="button" key={farm.farm_id} aria-pressed={farm.farm_id === selectedFarmId} onClick={() => { onSelect(farm.farm_id); setOpen(false); button.current?.focus(); }}>
        <span className="farm-picker-option-text"><strong>{farm.farm_name}</strong><span>{farm.year}년차 {calendar[farm.season].label} {farm.day}일</span></span>
        {index === 0 && <span className="farm-picker-recent">최근 갱신</span>}
        {farm.farm_id === selectedFarmId && <span className="farm-picker-check" aria-label="선택됨">✓</span>}
      </button>)}</div>
    </div>}
  </div>;
}
