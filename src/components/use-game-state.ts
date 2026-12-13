"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { GameState } from "@/lib/game-state";
import { getBrowserSupabase, subscribeGameState } from "@/lib/supabase-browser";

export function useGameState() {
  const [farms, setFarms] = useState<GameState[]>([]);
  const [selectedFarmId, setSelectedFarmId] = useState<string | null>(null);
  const selectedRef = useRef<string | null>(null);
  const [connection, setConnection] = useState("연결 확인 중");
  const [staleAt, setStaleAt] = useState<string | null>(null);
  useEffect(() => {
    try { selectedRef.current = localStorage.getItem("stardew-selected-farm"); } catch {}
    const browser = getBrowserSupabase();
    if (!browser) { queueMicrotask(() => setConnection("연결 설정 필요")); return; }
    const { client } = browser;
    let active = true, requestNumber = 0;
    const refresh = async () => {
      const request = ++requestNumber;
      const rows: GameState[] = [];
      const pageSize = 1000;
      let error: unknown = null;
      for (let offset = 0; ; offset += pageSize) {
        const result = await client.from("game_state").select("*").order("updated_at", { ascending: false }).order("farm_id", { ascending: true }).range(offset, offset + pageSize - 1);
        if (!active || request !== requestNumber) return;
        if (result.error) { error = result.error; break; }
        const page = (result.data ?? []) as GameState[];
        rows.push(...page);
        if (page.length < pageSize) break;
      }
      if (!active || request !== requestNumber) return;
      if (error) { setConnection("상태 조회 실패"); return; }
      const selected = rows.find((farm) => farm.farm_id === selectedRef.current)?.farm_id ?? rows[0]?.farm_id ?? null;
      selectedRef.current = selected;
      setFarms(rows);
      setSelectedFarmId(selected);
      try { if (selected) localStorage.setItem("stardew-selected-farm", selected); else localStorage.removeItem("stardew-selected-farm"); } catch {}
    };
    const unsubscribe = subscribeGameState(browser, {
      onChange: () => { void refresh(); },
      onStatus: (status) => {
        if (!active) return;
        if (status === "SUBSCRIBED") { setConnection("실시간 연결됨"); void refresh(); }
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") setConnection("실시간 연결 끊김");
      },
    });
    const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    void refresh();
    return () => { active = false; document.removeEventListener("visibilitychange", onVisible); window.removeEventListener("pageshow", onVisible); unsubscribe(); };
  }, []);
  const selectFarm = useCallback((farmId: string) => {
    if (!farms.some((farm) => farm.farm_id === farmId)) return;
    selectedRef.current = farmId;
    setSelectedFarmId(farmId);
    try { localStorage.setItem("stardew-selected-farm", farmId); } catch {}
  }, [farms]);
  const state = farms.find((farm) => farm.farm_id === selectedFarmId) ?? null;
  useEffect(() => {
    if (!state) return;
    const delay = Date.parse(state.updated_at) + 5 * 60_000 - Date.now();
    const timer = window.setTimeout(() => setStaleAt(state.updated_at), Math.max(0, delay));
    return () => window.clearTimeout(timer);
  }, [state]);
  const isStale = !!state && staleAt === state.updated_at;
  return { state, farms, selectedFarmId, selectFarm, connection, isStale };
}
