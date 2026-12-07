"use client";

import { useEffect, useState } from "react";
import type { BundleStateInput } from "@/lib/bundle-state";
import { getBrowserSupabase } from "@/lib/supabase-browser";

export type BundleState = BundleStateInput & { updated_at: string };
type Result = { farmId: string; data: BundleState | null; error: boolean };
let channelNumber = 0;

export function useBundleState(farmId: string | undefined) {
  const [result, setResult] = useState<Result | null>(null);
  useEffect(() => {
    if (!farmId) return;
    const browser = getBrowserSupabase();
    if (!browser) return;
    let active = true, requestNumber = 0;
    const refresh = async () => {
      const request = ++requestNumber;
      const { data, error } = await browser.client.from("bundle_state").select("*").eq("farm_id", farmId).maybeSingle();
      if (!active || request !== requestNumber) return;
      if (error) {
        setResult((previous) => ({ farmId, data: previous?.farmId === farmId ? previous.data : null, error: true }));
        return;
      }
      setResult({ farmId, data: data?.farm_id === farmId ? data as BundleState : null, error: false });
    };
    const channel = browser.client.channel(`bundle-state-${farmId}-${++channelNumber}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "bundle_state", filter: `farm_id=eq.${farmId}` }, () => { void refresh(); })
      .subscribe((status) => { if (active && status === "SUBSCRIBED") void refresh(); });
    const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    void refresh();
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
      void browser.client.removeChannel(channel).catch(() => {});
    };
  }, [farmId]);
  return result?.farmId === farmId ? result : null;
}
