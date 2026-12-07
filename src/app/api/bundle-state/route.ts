import { timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { validateBundleState } from "@/lib/bundle-state";

const maxBytes = 256 * 1024;
export async function POST(request: Request) {
  const token = process.env.GAME_STATE_API_TOKEN;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!token || !url || !secret) return Response.json({ error: "서버 설정이 필요합니다." }, { status: 503 });
  const expected = Buffer.from(`Bearer ${token}`), received = Buffer.from(request.headers.get("authorization") ?? "");
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return Response.json({ error: "인증 실패" }, { status: 401 });
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) return Response.json({ error: "요청이 너무 큽니다." }, { status: 413 });
  let body: unknown;
  try {
    const reader = request.body?.getReader();
    if (!reader) return Response.json({ error: "잘못된 JSON" }, { status: 400 });
    const chunks: Uint8Array[] = []; let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) { void reader.cancel().catch(() => {}); return Response.json({ error: "요청이 너무 큽니다." }, { status: 413 }); }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size); let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    body = JSON.parse(new TextDecoder().decode(bytes));
  } catch { return Response.json({ error: "잘못된 JSON" }, { status: 400 }); }
  if (!validateBundleState(body)) return Response.json({ error: "유효하지 않은 꾸러미 상태" }, { status: 400 });
  try {
    const client = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await client.rpc("upsert_bundle_state", { payload: body });
    if (error) { console.error("Bundle state save failed", error.message); return Response.json({ error: "저장 실패" }, { status: 500 }); }
    if (!["applied", "identical", "stale"].includes(data)) return Response.json({ error: "저장 결과 오류" }, { status: 500 });
    return Response.json({ result: data });
  } catch { return Response.json({ error: "저장 서비스 연결 실패" }, { status: 503 }); }
}
