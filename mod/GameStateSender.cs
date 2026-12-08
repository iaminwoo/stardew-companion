using System.Net;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using StardewModdingAPI;

namespace StardewCompanion;

internal sealed record GameSnapshot(
    [property: JsonPropertyName("farm_id")] string FarmId,
    [property: JsonPropertyName("farm_name")] string FarmName,
    [property: JsonPropertyName("year")] int Year,
    [property: JsonPropertyName("season")] string Season,
    [property: JsonPropertyName("day")] int Day,
    [property: JsonPropertyName("game_time")] int GameTime,
    [property: JsonPropertyName("today_weather")] string? TodayWeather,
    [property: JsonPropertyName("tomorrow_weather")] string? TomorrowWeather,
    [property: JsonPropertyName("daily_luck")] double? DailyLuck,
    [property: JsonPropertyName("joja_accessible")] bool? JojaAccessible,
    [property: JsonPropertyName("community_center_completed")] bool? CommunityCenterCompleted,
    [property: JsonPropertyName("online")] bool Online,
    [property: JsonPropertyName("captured_at")] string CapturedAt);

internal sealed class GameStateSender
{
    private readonly HttpClient client = new(new HttpClientHandler { AllowAutoRedirect = false }) { Timeout = TimeSpan.FromSeconds(8) };
    private readonly object gate = new();
    private readonly ModConfig config;
    private readonly IMonitor monitor;
    private GameSnapshot? pending;
    private bool running;
    private string? lastContent;
    private long lastTicks;
    private DateTime lastWarningUtc = DateTime.MinValue;

    public GameStateSender(ModConfig config, IMonitor monitor) { this.config = config; this.monitor = monitor; }

    public void Enqueue(GameSnapshot snapshot)
    {
        if (string.IsNullOrWhiteSpace(config.ApiToken) || !Uri.TryCreate(config.ApiUrl, UriKind.Absolute, out var uri) || (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps)) return;
        var content = JsonSerializer.Serialize(snapshot with { CapturedAt = "" });
        lock (gate)
        {
            if (content == lastContent) return;
            lastContent = content;
            // PostgreSQL preserves microseconds, so keep successive captures at least one microsecond apart.
            lastTicks = Math.Max(DateTime.UtcNow.Ticks, lastTicks + 10);
            pending = snapshot with { CapturedAt = new DateTime(lastTicks, DateTimeKind.Utc).ToString("O") };
            if (running) return;
            running = true;
        }
        _ = Task.Run(SendLoop);
    }

    private async Task SendLoop()
    {
        while (true)
        {
            GameSnapshot item;
            lock (gate) { if (pending is null) { running = false; return; } item = pending; pending = null; }
            bool sent = false;
            for (int attempt = 0; attempt < 3; attempt++)
            {
                lock (gate) { if (pending is not null) break; }
                try
                {
                    using var request = new HttpRequestMessage(HttpMethod.Post, config.ApiUrl);
                    request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", config.ApiToken);
                    request.Content = new StringContent(JsonSerializer.Serialize(item), Encoding.UTF8, "application/json");
                    using var response = await client.SendAsync(request).ConfigureAwait(false);
                    if (response.IsSuccessStatusCode) { sent = true; break; }
                    if ((int)response.StatusCode < 500 && response.StatusCode != HttpStatusCode.TooManyRequests) break;
                }
                catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or InvalidOperationException or FormatException) { }
                if (attempt < 2) await Task.Delay(TimeSpan.FromSeconds(attempt + 1)).ConfigureAwait(false);
            }
            if (!sent)
            {
                lock (gate)
                {
                    if (pending is not null) continue;
                    lastContent = null; // A later game event may retry the latest state.
                }
                var now = DateTime.UtcNow;
                if (now - lastWarningUtc >= TimeSpan.FromMinutes(1))
                {
                    lastWarningUtc = now;
                    monitor.Log("게임 상태를 전송하지 못했습니다. API 설정과 연결을 확인하세요. 다음 게임 상태 변경 시 다시 시도합니다.", LogLevel.Warn);
                }
            }
        }
    }
}
