"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import type { GameState } from "@/lib/game-state";

export function useGameState() {
  const [state, setState] = useState<GameState | null>(null);
  const [connection, setConnection] = useState("연결 확인 중");
  const [staleAt, setStaleAt] = useState<string | null>(null);
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) { queueMicrotask(() => setConnection("연결 설정 필요")); return; }
    const client = createClient(url, key);
    let active = true, requestNumber = 0;
    const refresh = async () => {
      const request = ++requestNumber;
      const { data, error } = await client.from("game_state").select("*").order("updated_at", { ascending: false }).limit(1).maybeSingle();
      if (!active || request !== requestNumber) return;
      if (error) { setConnection("상태 조회 실패"); return; }
      setState(data as GameState | null);
    };
    const channel = client.channel("game-state-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "game_state" }, () => { void refresh(); })
      .subscribe((status) => {
        if (!active) return;
        if (status === "SUBSCRIBED") { setConnection("실시간 연결됨"); void refresh(); }
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") setConnection("실시간 연결 끊김");
      });
    const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    void refresh();
    return () => { active = false; document.removeEventListener("visibilitychange", onVisible); window.removeEventListener("pageshow", onVisible); void client.removeChannel(channel); };
  }, []);
  useEffect(() => {
    if (!state) return;
    const delay = Date.parse(state.updated_at) + 5 * 60_000 - Date.now();
    const timer = window.setTimeout(() => setStaleAt(state.updated_at), Math.max(0, delay));
    return () => window.clearTimeout(timer);
  }, [state]);
  const isStale = !!state && staleAt === state.updated_at;
  return { state, connection, isStale };
}
