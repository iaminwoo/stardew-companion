import { createClient, type RealtimeChannel, type SupabaseClient } from "@supabase/supabase-js";

type Listener = { onChange: () => void; onStatus: (status: string) => void };
type BrowserClient = {
  client: SupabaseClient;
  listeners: Set<Listener>;
  channel: RealtimeChannel | null;
  closing: boolean;
  channelNumber: number;
  status: string | null;
};

declare global {
  interface Window {
    __stardewSupabase?: BrowserClient;
  }
}

// The browser global survives Fast Refresh, unlike a module-level singleton.
export function getBrowserSupabase(): BrowserClient | null {
  if (typeof window === "undefined") return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  if (!window.__stardewSupabase) {
    window.__stardewSupabase = {
      client: createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      }),
      listeners: new Set(),
      channel: null,
      closing: false,
      channelNumber: 0,
      status: null,
    };
  }
  return window.__stardewSupabase;
}

function startChannel(browser: BrowserClient) {
  if (browser.channel || browser.closing || browser.listeners.size === 0) return;
  // A fresh topic also avoids reusing a channel whose unsubscribe timed out.
  const topic = `game-state-changes-${++browser.channelNumber}`;
  const channel = browser.client.channel(topic)
    .on("postgres_changes", { event: "*", schema: "public", table: "game_state" }, () => {
      if (browser.channel !== channel) return;
      browser.listeners.forEach((listener) => listener.onChange());
    })
    .subscribe((status) => {
      if (browser.channel !== channel) return;
      browser.status = status;
      browser.listeners.forEach((listener) => listener.onStatus(status));
    });
  browser.channel = channel;
}

export function subscribeGameState(browser: BrowserClient, listener: Listener): () => void {
  browser.listeners.add(listener);
  startChannel(browser);
  if (browser.status) {
    const status = browser.status;
    queueMicrotask(() => { if (browser.listeners.has(listener)) listener.onStatus(status); });
  }

  return () => {
    browser.listeners.delete(listener);
    // Strict Mode immediately re-subscribes; allow it to reuse the channel.
    queueMicrotask(() => {
      if (browser.listeners.size || !browser.channel || browser.closing) return;
      const channel = browser.channel;
      browser.channel = null;
      browser.status = null;
      browser.closing = true;
      void browser.client.removeChannel(channel).catch((error: unknown) => {
        console.error("Realtime 채널을 해제하지 못했습니다.", error);
      }).finally(() => {
        browser.closing = false;
        startChannel(browser);
      });
    });
  };
}
