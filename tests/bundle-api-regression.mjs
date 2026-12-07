import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, mkdir, cp, writeFile, symlink, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const fake = createServer((request, response) => {
  let body = "";
  request.on("data", (chunk) => { body += chunk; });
  request.on("end", () => {
    fake.calls++;
    fake.lastPath = request.url;
    fake.payload = JSON.parse(body);
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify(fake.result));
  });
});
fake.calls = 0; fake.result = "applied";
fake.listen(0, "127.0.0.1"); await once(fake, "listening");
const fakePort = fake.address().port;
const temp = createServer(); temp.listen(0, "127.0.0.1"); await once(temp, "listening");
const appPort = temp.address().port; await new Promise((resolve) => temp.close(resolve));
const isolated = await mkdtemp(join(tmpdir(), "bundle-api-test-"));
await mkdir(join(isolated, "src/app/api/bundle-state"), { recursive: true });
await mkdir(join(isolated, "src/lib"), { recursive: true });
await cp("src/app/api/bundle-state/route.ts", join(isolated, "src/app/api/bundle-state/route.ts"));
await cp("src/lib/bundle-state.ts", join(isolated, "src/lib/bundle-state.ts"));
await writeFile(join(isolated, "package.json"), '{"private":true}');
await writeFile(join(isolated, "tsconfig.json"), JSON.stringify({ compilerOptions: { target: "ES2017", lib: ["dom", "esnext"], strict: true, skipLibCheck: true, noEmit: true, module: "esnext", moduleResolution: "bundler", paths: { "@/*": ["./src/*"] } }, include: ["src/**/*.ts"] }));
await symlink(resolve("node_modules"), join(isolated, "node_modules"));
const next = resolve("node_modules/next/dist/bin/next");
const env = { ...process.env, GAME_STATE_API_TOKEN: "local-test-token", NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${fakePort}`, SUPABASE_SERVICE_ROLE_KEY: "local-test-secret" };
const build = spawn(process.execPath, [next, "build", "--webpack"], { cwd: isolated, env, stdio: "ignore" });
const [buildCode] = await once(build, "exit");
if (buildCode !== 0) { fake.close(); await rm(isolated, { recursive: true, force: true }); throw new Error("격리 테스트 빌드 실패"); }
const app = spawn(process.execPath, [next, "start", "--hostname", "127.0.0.1", "--port", String(appPort)], { cwd: isolated, env, stdio: "ignore" });
const base = `http://127.0.0.1:${appPort}/api/bundle-state`;
const payload = { farm_id: "123", schema_version: 1, captured_at: new Date().toISOString(), rooms: [{ room: "Pantry", complete: false }], bundles: [{ room: "Pantry", number: 0, name: "Spring Crops", required_slots: 1, complete: false, unlocked: null, slots: [{ index: 0, kind: "item", id: "24", quantity: 1, quality: 0, submitted: false }] }] };
const post = (body, token = "local-test-token") => fetch(base, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body });
try {
  for (let i = 0; i < 100; i++) { try { await fetch(base); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  assert.equal((await post("{}", "wrong")).status, 401);
  assert.equal((await post("{" )).status, 400);
  assert.equal((await post(JSON.stringify({ ...payload, farm_id: "invalid" }))).status, 400);
  assert.equal((await post("x".repeat(256 * 1024 + 1))).status, 413);
  assert.equal(fake.calls, 0);
  let response = await post(JSON.stringify(payload));
  const firstBody = await response.json();
  if (response.status !== 200) console.error("격리 테스트 응답:", response.status, firstBody, "모의 호출:", fake.calls, fake.lastPath);
  assert.equal(response.status, 200); assert.deepEqual(firstBody, { result: "applied" });
  assert.equal(fake.calls, 1); assert.match(fake.lastPath, /\/rest\/v1\/rpc\/upsert_bundle_state/);
  assert.deepEqual(fake.payload.payload, payload);
  fake.result = "stale";
  response = await post(JSON.stringify(payload)); assert.deepEqual(await response.json(), { result: "stale" });
  console.log("격리된 모의 Supabase API 인증·검증·크기 제한·저장 결과 검사 통과");
} finally {
  app.kill("SIGTERM");
  await new Promise((resolve) => fake.close(resolve));
  await rm(isolated, { recursive: true, force: true });
}
