import { timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { validateGameState } from "@/lib/game-state";

export async function POST(request: Request) {
  const token = process.env.GAME_STATE_API_TOKEN;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!token || !url || !secret) return Response.json({ error: "서버 설정이 필요합니다." }, { status: 503 });
  const auth = request.headers.get("authorization") ?? "";
  const expected = Buffer.from(`Bearer ${token}`), received = Buffer.from(auth);
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return Response.json({ error: "인증 실패" }, { status: 401 });
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 8192) return Response.json({ error: "요청이 너무 큽니다." }, { status: 413 });
  let body: unknown;
  try {
    const reader = request.body?.getReader();
    if (!reader) return Response.json({ error: "잘못된 JSON" }, { status: 400 });
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8192) {
        void reader.cancel().catch(() => {});
        return Response.json({ error: "요청이 너무 큽니다." }, { status: 413 });
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    body = JSON.parse(new TextDecoder().decode(bytes));
  } catch { return Response.json({ error: "잘못된 JSON" }, { status: 400 }); }
  if (!validateGameState(body)) return Response.json({ error: "유효하지 않은 게임 상태" }, { status: 400 });
  try {
    const client = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await client.rpc("upsert_game_state", { payload: body });
    if (error) { console.error("Game state save failed", error.message); return Response.json({ error: "저장 실패" }, { status: 500 }); }
    return Response.json({ applied: data });
  } catch { return Response.json({ error: "저장 서비스 연결 실패" }, { status: 503 }); }
}
