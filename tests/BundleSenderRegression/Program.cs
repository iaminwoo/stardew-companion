using System.Collections.Concurrent;
using System.Net;
using System.Reflection;
using System.Runtime.Loader;
using System.Text;
using System.Text.Json;

if (args.Length != 2) throw new ArgumentException("모드 DLL과 게임 경로가 필요합니다.");
string gamePath = Path.GetFullPath(args[1]);
AssemblyLoadContext.Default.Resolving += (context, name) => {
    foreach (var dir in new[] { AppContext.BaseDirectory, gamePath, Path.Combine(gamePath, "smapi-internal") }) {
        string path = Path.Combine(dir, name.Name + ".dll"); if (File.Exists(path)) return context.LoadFromAssemblyPath(path);
    } return null;
};
var assembly = Assembly.LoadFrom(Path.GetFullPath(args[0]));
var configType = assembly.GetType("StardewCompanion.ModConfig")!;
var senderType = assembly.GetType("StardewCompanion.BundleStateSender")!;
var slotType = assembly.GetType("StardewCompanion.BundleSlot")!;
var bundleType = assembly.GetType("StardewCompanion.BundleSnapshot")!;
var monitorType = Assembly.Load("StardewModdingAPI").GetType("StardewModdingAPI.IMonitor")!;
var createProxy = typeof(DispatchProxy).GetMethods().Single(method => method.Name == "Create" && method.IsGenericMethodDefinition && method.GetGenericArguments().Length == 2);
var monitor = createProxy.MakeGenericMethod(monitorType, typeof(MonitorProxy)).Invoke(null, null)!;
var config = Activator.CreateInstance(configType)!;
configType.GetProperty("ApiUrl")!.SetValue(config, "http://localhost:3000/api/game-state");
configType.GetProperty("ApiToken")!.SetValue(config, "test-token");
var handler = new FakeHandler();
var sender = Activator.CreateInstance(senderType, BindingFlags.Instance | BindingFlags.NonPublic, null, new[] { config, monitor, handler }, null)!;
var observe = senderType.GetMethod("Observe")!;
var reset = senderType.GetMethod("Reset")!;
Array Snapshot(bool complete, bool? originalRoomComplete)
{
    var slots = Array.CreateInstance(slotType, 1);
    slots.SetValue(Activator.CreateInstance(slotType, 0, "아이템", "24", 1, 0, complete), 0);
    var values = Array.CreateInstance(bundleType, 1);
    values.SetValue(Activator.CreateInstance(bundleType, "Pantry", 0, "Spring", 1, complete, originalRoomComplete, null, slots), 0);
    return values;
}
void Observe(Array? snapshot) => observe.Invoke(sender, new object?[] { "123", snapshot });
async Task WaitFor(int count) { for (int i = 0; i < 120 && handler.Requests.Count < count; i++) await Task.Delay(50); if (handler.Requests.Count != count) throw new Exception($"요청 수 오류: {handler.Requests.Count}, 예상 {count}"); }
void Check(bool value, string error) { if (!value) throw new Exception(error); }
var first = Snapshot(false, false);
Observe(first); await Task.Delay(100); Check(handler.Requests.Count == 0, "첫 관찰을 즉시 전송함");
Observe(first); await WaitFor(1); await Task.Delay(150);
using (var body = JsonDocument.Parse(handler.Requests.First())) {
    Check(body.RootElement.GetProperty("farm_id").GetString() == "123", "농장 ID 오류");
    Check(!body.RootElement.GetProperty("rooms")[0].GetProperty("complete").GetBoolean(), "방 완료 오류");
}
for (int i = 0; i < 5; i++) Observe(first);
await Task.Delay(200); Check(handler.Requests.Count == 1, "변경 없는 데이터 중복 전송");
// Game room state changes alone must not affect the computed bundle-room result.
var same = Snapshot(false, true); Observe(same); Observe(same); await Task.Delay(200);
Check(handler.Requests.Count == 1, "게임 방 변수만 변경되어 전송됨");
var done = Snapshot(true, false); Observe(done); Observe(done); await WaitFor(2); await Task.Delay(150);
using (var body = JsonDocument.Parse(handler.Requests.Last())) Check(body.RootElement.GetProperty("rooms")[0].GetProperty("complete").GetBoolean(), "꾸러미 기준 방 완료 오류");
reset.Invoke(sender, null); Observe(done); Observe(done); await WaitFor(3); await Task.Delay(150);
Check(handler.Paths.All(path => path == "/api/bundle-state"), "API 주소 오류");
Check(handler.Auth.All(auth => auth == "Bearer test-token"), "인증 헤더 오류");
// Fail a new state three times; unchanged local observations must not spin requests.
handler.Fail = true; Observe(first); Observe(first); await WaitFor(6); await Task.Delay(300);
for (int i = 0; i < 5; i++) Observe(first);
await Task.Delay(300); Check(handler.Requests.Count == 6, "실패 이후 중복 재시도");
handler.Fail = false; reset.Invoke(sender, null); Observe(first); Observe(first); await WaitFor(7);
Console.WriteLine("꾸러미 최초·중복·변경·방 완료·실패·재접속 전송 검사 통과");

public class MonitorProxy : DispatchProxy { protected override object? Invoke(MethodInfo? method, object?[]? arguments) => null; }
public class FakeHandler : HttpMessageHandler {
    public readonly ConcurrentQueue<string> Requests = new();
    public readonly ConcurrentQueue<string> Paths = new();
    public readonly ConcurrentQueue<string> Auth = new();
    public bool Fail;
    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) {
        Requests.Enqueue(await request.Content!.ReadAsStringAsync(cancellationToken));
        Paths.Enqueue(request.RequestUri!.AbsolutePath); Auth.Enqueue(request.Headers.Authorization!.ToString());
        return new HttpResponseMessage(Fail ? HttpStatusCode.ServiceUnavailable : HttpStatusCode.OK) { Content = new StringContent("{\"result\":\"applied\"}", Encoding.UTF8, "application/json") };
    }
}
