using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using StardewModdingAPI;

namespace StardewCompanion;

internal sealed record BundleWireSlot(
    [property: JsonPropertyName("index")] int Index,
    [property: JsonPropertyName("kind")] string Kind,
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("quantity")] int Quantity,
    [property: JsonPropertyName("quality")] int? Quality,
    [property: JsonPropertyName("submitted")] bool? Submitted);
internal sealed record BundleWireItem(
    [property: JsonPropertyName("room")] string Room,
    [property: JsonPropertyName("number")] int Number,
    [property: JsonPropertyName("name")] string Name,
    [property: JsonPropertyName("required_slots")] int RequiredSlots,
    [property: JsonPropertyName("complete")] bool Complete,
    [property: JsonPropertyName("unlocked")] bool? Unlocked,
    [property: JsonPropertyName("slots")] BundleWireSlot[] Slots);
internal sealed record BundleWireRoom(
    [property: JsonPropertyName("room")] string Room,
    [property: JsonPropertyName("complete")] bool Complete);
internal sealed record BundleContent(
    [property: JsonPropertyName("farm_id")] string FarmId,
    [property: JsonPropertyName("schema_version")] int SchemaVersion,
    [property: JsonPropertyName("rooms")] BundleWireRoom[] Rooms,
    [property: JsonPropertyName("bundles")] BundleWireItem[] Bundles);
internal sealed record BundlePayload(
    [property: JsonPropertyName("farm_id")] string FarmId,
    [property: JsonPropertyName("schema_version")] int SchemaVersion,
    [property: JsonPropertyName("rooms")] BundleWireRoom[] Rooms,
    [property: JsonPropertyName("bundles")] BundleWireItem[] Bundles,
    [property: JsonPropertyName("captured_at")] string CapturedAt);

internal sealed class BundleStateSender
{
    private readonly HttpClient client;
    private readonly object gate = new();
    private readonly IMonitor monitor;
    private readonly string token;
    private readonly Uri? uri;
    private CancellationTokenSource cancellation = new();
    private int generation;
    private bool sending;
    private string? candidate;
    private string? acknowledged;
    private string? latest;
    private BundlePayload? payload;
    private DateTime retryAfter;
    private bool retryArmed = true;
    private DateTime lastWarning;
    private long lastTicks;

    public BundleStateSender(ModConfig config, IMonitor monitor) : this(config, monitor, new HttpClientHandler { AllowAutoRedirect = false }) { }

    internal BundleStateSender(ModConfig config, IMonitor monitor, HttpMessageHandler handler)
    {
        client = new HttpClient(handler) { Timeout = TimeSpan.FromSeconds(8) };
        this.monitor = monitor;
        token = config.ApiToken;
        string address = config.BundleApiUrl;
        if (string.IsNullOrWhiteSpace(address) && Uri.TryCreate(config.ApiUrl, UriKind.Absolute, out var gameUri) && gameUri.AbsolutePath.EndsWith("/api/game-state", StringComparison.Ordinal))
        {
            var builder = new UriBuilder(gameUri) { Path = gameUri.AbsolutePath[..^"game-state".Length] + "bundle-state", Query = "", Fragment = "" };
            address = builder.Uri.AbsoluteUri;
        }
        if (Uri.TryCreate(address, UriKind.Absolute, out var parsed) && (parsed.Scheme == Uri.UriSchemeHttp || parsed.Scheme == Uri.UriSchemeHttps)) uri = parsed;
    }

    internal static BundleContent CreateContent(string farmId, IReadOnlyList<BundleSnapshot> source)
    {
        var bundles = source.OrderBy(b => b.Room, StringComparer.Ordinal).ThenBy(b => b.Number).Select(b => new BundleWireItem(
            b.Room, b.Number, b.Name, b.RequiredSlots, b.Complete, b.Unlocked,
            b.Slots.OrderBy(s => s.Index).Select(s => new BundleWireSlot(s.Index,
                s.Kind == "골드" ? "gold" : s.Kind == "분류" ? "category" : "item",
                s.Id, s.Quantity, s.Kind == "골드" ? null : s.Quality, s.Submitted)).ToArray())).ToArray();
        var rooms = bundles.GroupBy(b => b.Room).Select(g => new BundleWireRoom(g.Key, g.All(b => b.Complete))).ToArray();
        return new(farmId, 1, rooms, bundles);
    }

    // Called on the game thread; the first matching observation merely establishes a candidate.
    public void Observe(string farmId, IReadOnlyList<BundleSnapshot>? snapshot)
    {
        if (snapshot is null || snapshot.Count == 0 || uri is null || string.IsNullOrWhiteSpace(token))
        {
            lock (gate) candidate = null;
            return;
        }
        var content = CreateContent(farmId, snapshot);
        string signature = JsonSerializer.Serialize(content);
        lock (gate)
        {
            if (candidate != signature) { candidate = signature; return; }
            if (latest != signature)
            {
                latest = signature;
                lastTicks = Math.Max(DateTime.UtcNow.Ticks, lastTicks + 10);
                payload = new(content.FarmId, content.SchemaVersion, content.Rooms, content.Bundles,
                    new DateTime(lastTicks, DateTimeKind.Utc).ToString("O", CultureInfo.InvariantCulture));
                retryAfter = DateTime.MinValue;
                retryArmed = true;
            }
            if (sending || signature == acknowledged || !retryArmed || DateTime.UtcNow < retryAfter) return;
            sending = true;
            int currentGeneration = generation;
            BundlePayload sendingPayload = payload!;
            CancellationToken ct = cancellation.Token;
            _ = Task.Run(() => Send(sendingPayload, signature, currentGeneration, ct));
        }
    }

    public void AllowRetry()
    {
        lock (gate) { if (DateTime.UtcNow >= retryAfter) retryArmed = true; }
    }

    public void Reset()
    {
        lock (gate)
        {
            generation++;
            cancellation.Cancel();
            cancellation.Dispose();
            cancellation = new();
            sending = false;
            candidate = null; acknowledged = null; latest = null; payload = null;
            retryAfter = DateTime.MinValue;
            retryArmed = true;
        }
    }

    private async Task Send(BundlePayload item, string signature, int expectedGeneration, CancellationToken ct)
    {
        bool success = false;
        bool stale = false;
        for (int attempt = 0; attempt < 3 && !ct.IsCancellationRequested; attempt++)
        {
            lock (gate) { if (generation != expectedGeneration || latest != signature) break; }
            try
            {
                using var request = new HttpRequestMessage(HttpMethod.Post, uri);
                request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
                request.Content = new StringContent(JsonSerializer.Serialize(item), Encoding.UTF8, "application/json");
                using var response = await client.SendAsync(request, ct).ConfigureAwait(false);
                if (response.IsSuccessStatusCode)
                {
                    using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct).ConfigureAwait(false));
                    string? result = body.RootElement.TryGetProperty("result", out var value) ? value.GetString() : null;
                    success = result is "applied" or "identical";
                    stale = result == "stale";
                    break;
                }
                if ((int)response.StatusCode < 500 && response.StatusCode != HttpStatusCode.TooManyRequests) break;
            }
            catch (Exception ex) when (ex is HttpRequestException or OperationCanceledException or InvalidOperationException or JsonException or IOException or NotSupportedException) { }
            if (attempt < 2 && !ct.IsCancellationRequested)
                try { await Task.Delay(TimeSpan.FromSeconds(attempt + 1), ct).ConfigureAwait(false); } catch (OperationCanceledException) { break; }
        }
        lock (gate)
        {
            if (generation != expectedGeneration) return;
            sending = false;
            if (success) acknowledged = signature;
            else if (latest == signature && !ct.IsCancellationRequested)
            {
                retryAfter = DateTime.UtcNow.AddMinutes(1);
                retryArmed = false;
                if (DateTime.UtcNow - lastWarning >= TimeSpan.FromMinutes(1))
                {
                    lastWarning = DateTime.UtcNow;
                    monitor.Log(stale ? "꾸러미 상태가 오래된 요청으로 거부되었습니다. 시스템 시계를 확인하세요." : "꾸러미 상태 전송에 실패했습니다. 연결을 확인하세요.", LogLevel.Warn);
                }
            }
        }
    }
}
