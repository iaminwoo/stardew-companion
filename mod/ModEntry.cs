using System.Globalization;
using Netcode;
using StardewModdingAPI;
using StardewValley;

namespace StardewCompanion;

public sealed class ModEntry : Mod
{
    private GameStateSender? sender;
    private GameSnapshot? lastSnapshot;
    private bool dayInitialized;
    private bool warnedAboutSync;

    public override void Entry(IModHelper helper)
    {
        var config = helper.ReadConfig<ModConfig>();
        sender = new GameStateSender(config, Monitor);
        if (string.IsNullOrWhiteSpace(config.ApiToken)) Monitor.Log("게임 상태 전송 비활성화: config.json에 API 토큰을 설정하세요.", LogLevel.Info);
        helper.ConsoleCommands.Add("companion_info", "현재 농장과 접속 중인 플레이어 정보를 표시합니다.", ShowInfo);
        helper.Events.GameLoop.SaveLoaded += (_, _) => { dayInitialized = false; warnedAboutSync = false; };
        helper.Events.GameLoop.DayStarted += (_, _) => { dayInitialized = true; CaptureState(); };
        helper.Events.GameLoop.DayEnding += (_, _) => dayInitialized = false;
        helper.Events.GameLoop.TimeChanged += (_, _) => CaptureState();
        helper.Events.GameLoop.ReturnedToTitle += (_, _) => {
            if (lastSnapshot is not null) sender?.Enqueue(lastSnapshot with { Online = false });
            lastSnapshot = null;
            dayInitialized = false;
        };
    }

    private void CaptureState()
    {
        if (!dayInitialized || !Context.IsWorldReady || Game1.netWorldState?.Value is not { } world || Game1.MasterPlayer is not { } host) return;
        // The guest's static ID is initially local; only send after it matches the host's network world state.
        try
        {
            var syncedId = Helper.Reflection.GetField<NetLong>(world, "uniqueIDForThisGame").GetValue().Value;
            if (unchecked((ulong)syncedId) != Game1.uniqueIDForThisGame) return;
        }
        catch (Exception ex)
        {
            if (!warnedAboutSync) { Monitor.Log($"농장 동기화 상태를 확인할 수 없어 전송을 보류합니다: {ex.Message}", LogLevel.Warn); warnedAboutSync = true; }
            return;
        }
        if (string.IsNullOrWhiteSpace(host.farmName.Value) || Game1.year < 1 || Game1.dayOfMonth is < 1 or > 28 ||
            Game1.currentSeason is not ("spring" or "summer" or "fall" or "winter") || Game1.timeOfDay is < 600 or > 2600 || Game1.timeOfDay % 100 is not (0 or 10 or 20 or 30 or 40 or 50)) return;
        string? today = null, tomorrow = null;
        try
        {
            (today, tomorrow) = WeatherReader.ReadDefaultWeather(dayInitialized);
        }
        catch (Exception) { /* Leave unavailable weather as null. */ }
        // Do not publish an initial snapshot while the default weather has not arrived.
        // A later game event will retry without polling; after the first snapshot, nulls remain explicit.
        if (lastSnapshot is null && (today is null || tomorrow is null)) return;
        double luck = host.team.sharedDailyLuck.Value;
        lastSnapshot = new GameSnapshot(Game1.uniqueIDForThisGame.ToString(CultureInfo.InvariantCulture), host.farmName.Value,
            Game1.year, Game1.currentSeason, Game1.dayOfMonth, Game1.timeOfDay,
            string.IsNullOrWhiteSpace(today) ? null : today, string.IsNullOrWhiteSpace(tomorrow) ? null : tomorrow,
            double.IsFinite(luck) && luck >= -0.1 && luck <= 0.1 ? luck : null, true, "");
        sender?.Enqueue(lastSnapshot);
    }

    private void ShowInfo(string command, string[] args)
    {
        if (!Context.IsWorldReady)
        {
            Monitor.Log("게임 저장을 불러온 후 companion_info 명령어를 입력해 주세요.", LogLevel.Info);
            return;
        }

        var player = Game1.player;
        Monitor.Log($"농장: {Game1.MasterPlayer?.farmName.Value ?? "확인 불가"}", LogLevel.Info);
        Monitor.Log($"날짜: {Game1.year}년 {Game1.currentSeason} {Game1.dayOfMonth}일 / 시간: {Game1.timeOfDay / 100:00}:{Game1.timeOfDay % 100:00}", LogLevel.Info);
        try
        {
            var (today, tomorrow) = WeatherReader.ReadDefaultWeather(dayInitialized);
            Monitor.Log($"오늘 날씨: {today ?? "확인 불가"} / 내일 날씨: {tomorrow ?? "확인 불가"}", LogLevel.Info);
        }
        catch (Exception ex)
        {
            Monitor.Log($"오늘 날씨: 확인 불가 / 내일 날씨: 확인 불가 ({ex.Message})", LogLevel.Warn);
        }
        Monitor.Log($"농장 공통 기본 일일 운세: {player.team.sharedDailyLuck.Value.ToString("F4", CultureInfo.InvariantCulture)}", LogLevel.Info);
        Monitor.Log($"멀티플레이: {(Context.IsMultiplayer ? "예" : "아니요")} / 역할: {(Context.IsMainPlayer ? "호스트" : "게스트")}", LogLevel.Info);
        foreach (Farmer farmer in Game1.getOnlineFarmers())
        {
            Monitor.Log($"플레이어: {farmer.Name} / ID: {farmer.UniqueMultiplayerID} / 일일 운세: {farmer.DailyLuck.ToString("F4", CultureInfo.InvariantCulture)} / 특별한 부적: {(farmer.hasSpecialCharm ? "있음" : "없음")}", LogLevel.Info);
        }
    }
}
