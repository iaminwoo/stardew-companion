using System.Globalization;
using Netcode;
using StardewModdingAPI;
using StardewValley;

namespace StardewCompanion;

public sealed class ModEntry : Mod
{
    private GameStateSender? sender;
    private BundleStateSender? bundleSender;
    private GameSnapshot? lastSnapshot;
    private bool dayInitialized;
    private bool warnedAboutSync;

    public override void Entry(IModHelper helper)
    {
        var config = helper.ReadConfig<ModConfig>();
        sender = new GameStateSender(config, Monitor);
        bundleSender = new BundleStateSender(config, Monitor);
        if (string.IsNullOrWhiteSpace(config.ApiToken)) Monitor.Log("게임 상태 전송 비활성화: config.json에 API 토큰을 설정하세요.", LogLevel.Info);
        helper.ConsoleCommands.Add("companion_info", "현재 농장과 접속 중인 플레이어 정보를 표시합니다.", ShowInfo);
        helper.ConsoleCommands.Add("companion_bundles", "현재 월드의 꾸러미 구성과 제출 상태를 표시합니다.", ShowBundles);
        helper.Events.GameLoop.SaveLoaded += (_, _) => { dayInitialized = false; warnedAboutSync = false; bundleSender?.Reset(); };
        helper.Events.GameLoop.DayStarted += (_, _) => { dayInitialized = true; bundleSender?.AllowRetry(); CaptureState(); };
        helper.Events.GameLoop.DayEnding += (_, _) => dayInitialized = false;
        helper.Events.GameLoop.TimeChanged += (_, _) => { bundleSender?.AllowRetry(); CaptureState(); };
        helper.Events.GameLoop.UpdateTicked += (_, e) => {
            if (!e.IsMultipleOf(60) || !Context.IsWorldReady) return;
            var result = BundleReader.Read(Helper, dayInitialized);
            bundleSender?.Observe(Game1.uniqueIDForThisGame.ToString(CultureInfo.InvariantCulture), result.Bundles);
        };
        helper.Events.GameLoop.ReturnedToTitle += (_, _) => {
            if (lastSnapshot is not null) sender?.Enqueue(lastSnapshot with { Online = false });
            lastSnapshot = null;
            dayInitialized = false;
            bundleSender?.Reset();
        };
    }

    private void ShowBundles(string command, string[] args)
    {
        if (!Context.IsWorldReady)
        {
            Monitor.Log("게임 저장을 불러온 후 companion_bundles 명령어를 입력해 주세요.", LogLevel.Info);
            return;
        }

        var result = BundleReader.Read(Helper, dayInitialized);
        if (result.Bundles is not { } bundles)
        {
            Monitor.Log($"꾸러미 확인 불가: {result.Error}", LogLevel.Warn);
            if (result.Diagnostic is { } diagnostic) LogBundleDiagnostic(diagnostic);
            return;
        }

        Monitor.Log($"꾸러미 총 {bundles.Count}개 / 완료 {bundles.Count(bundle => bundle.Complete)}개", LogLevel.Info);
        foreach (var room in bundles.GroupBy(bundle => bundle.Room))
        {
            string roomStatus = room.First().RoomComplete switch { true => "완료", false => "미완료", null => "확인 불가" };
            Monitor.Log($"[{room.Key}] 방 완료: {roomStatus}", LogLevel.Info);
            foreach (var bundle in room)
            {
                string open = bundle.Unlocked switch { true => "개방", false => "미개방", null => "확인 불가" };
                Monitor.Log($"  #{bundle.Number} {bundle.Name} | {(bundle.Complete ? "완료" : "미완료")} | {open} | {bundle.Slots.Count}개 중 {bundle.RequiredSlots}개 필요", LogLevel.Info);
                foreach (var slot in bundle.Slots)
                {
                    string submitted = slot.Submitted switch { true => "제출 완료", false => "미제출", null => "알 수 없음" };
                    string requirement = slot.Kind == "골드" ? $"골드 {slot.Quantity}G" : $"{slot.Kind} ID {slot.Id} × {slot.Quantity}, 품질 {slot.Quality}";
                    Monitor.Log($"    [{slot.Index + 1}] {requirement} | {submitted}", LogLevel.Info);
                }
            }
        }
    }

    private void LogBundleDiagnostic(BundleDiagnostic diagnostic)
    {
        string[] fields = diagnostic.Definition.Split('/');
        string name = fields.Length > 0 && !string.IsNullOrWhiteSpace(fields[0]) ? fields[0] : "확인 불가";
        string[] tokens = fields.Length > 2 ? fields[2].Split(' ', StringSplitOptions.RemoveEmptyEntries) : Array.Empty<string>();
        int parsedCount = tokens.Length / 3;
        string needed = fields.Length < 3 ? "확인 불가" : fields.Length > 4 && !string.IsNullOrWhiteSpace(fields[4])
            ? fields[4] : $"{parsedCount} (기본값: 요구 항목 수)";

        Monitor.Log($"꾸러미 진단: #{diagnostic.Number} {name} / 방: {diagnostic.Room} / 역할: {(Context.IsMainPlayer ? "호스트" : "게스트")}", LogLevel.Warn);
        Monitor.Log($"원본 꾸러미 구성: {diagnostic.Definition}", LogLevel.Warn);
        Monitor.Log($"요구 아이템 수: {parsedCount} (토큰 {tokens.Length}개) / 필요 제출 슬롯 수: {needed}", LogLevel.Warn);
        if (parsedCount == 0) Monitor.Log("파싱된 요구 아이템: 없음", LogLevel.Warn);
        for (int i = 0; i < parsedCount; i++)
            Monitor.Log($"요구 항목 [{i + 1}]: ID={tokens[i * 3]}, 수량={tokens[i * 3 + 1]}, 품질={tokens[i * 3 + 2]}", LogLevel.Warn);
        if (tokens.Length % 3 != 0)
            Monitor.Log($"파싱되지 않은 나머지 토큰: {string.Join(" ", tokens.Skip(parsedCount * 3))}", LogLevel.Warn);
        Monitor.Log($"원본 제출 상태 배열 길이: {diagnostic.States.Length}", LogLevel.Warn);
        Monitor.Log($"원본 제출 상태 배열: [{string.Join(", ", diagnostic.States.Select(state => state ? "true" : "false"))}]", LogLevel.Warn);
        Monitor.Log($"유효성 검사 실패 이유: {diagnostic.Reason}", LogLevel.Warn);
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
        bool? jojaAccessible = null;
        try { jojaAccessible = Game1.isLocationAccessible("JojaMart"); }
        catch (Exception) { /* An unsynchronized world must not produce a guessed status. */ }
        bool? communityCenterCompleted = CommunityCenterReader.Read(host, dayInitialized);
        lastSnapshot = new GameSnapshot(Game1.uniqueIDForThisGame.ToString(CultureInfo.InvariantCulture), host.farmName.Value,
            Game1.year, Game1.currentSeason, Game1.dayOfMonth, Game1.timeOfDay,
            string.IsNullOrWhiteSpace(today) ? null : today, string.IsNullOrWhiteSpace(tomorrow) ? null : tomorrow,
            double.IsFinite(luck) && luck >= -0.1 && luck <= 0.1 ? luck : null, jojaAccessible, communityCenterCompleted, true, "");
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
