using System.Globalization;
using Netcode;
using StardewModdingAPI;
using StardewValley;
using StardewValley.Locations;
using StardewValley.Network;

namespace StardewCompanion;

internal sealed record BundleSlot(int Index, string Kind, string Id, int Quantity, int Quality, bool? Submitted);
internal sealed record BundleSnapshot(string Room, int Number, string Name, int RequiredSlots, bool Complete, bool? RoomComplete, bool? Unlocked, IReadOnlyList<BundleSlot> Slots);
internal sealed record BundleDiagnostic(string Room, int Number, string Definition, bool[] States, string Reason);
internal sealed record BundleReadResult(IReadOnlyList<BundleSnapshot>? Bundles, string? Error, BundleDiagnostic? Diagnostic = null);

internal static class BundleReader
{
    private static readonly Dictionary<string, int> AreaNumbers = new(StringComparer.Ordinal)
    {
        ["Pantry"] = 0, ["Crafts Room"] = 1, ["Fish Tank"] = 2,
        ["Boiler Room"] = 3, ["Vault"] = 4, ["Bulletin Board"] = 5,
        ["Abandoned Joja Mart"] = 6,
    };

    public static BundleReadResult Read(IModHelper helper, bool dayInitialized)
    {
        if (!Context.IsWorldReady || !dayInitialized || Game1.netWorldState?.Value is not { } world || Game1.MasterPlayer is not { } host)
            return new(null, "게임 월드가 아직 준비되지 않았습니다.");

        try
        {
            long syncedId = helper.Reflection.GetField<NetLong>(world, "uniqueIDForThisGame").GetValue().Value;
            if (unchecked((ulong)syncedId) != Game1.uniqueIDForThisGame)
                return new(null, "농장 데이터가 아직 동기화되지 않았습니다.");

            // BundleData getter populates default data if empty; never call it here.
            var raw = helper.Reflection.GetField<NetStringDictionary<string, NetString>>(world, "netBundleData").GetValue();
            var center = Game1.locations?.OfType<CommunityCenter>().FirstOrDefault();
            if (raw is null || raw.Length == 0 || center is null || center.areasComplete.Count < 6 || world.Bundles.Length != raw.Length)
                return new(null, "꾸러미 또는 마을 회관 데이터가 아직 동기화되지 않았습니다.");

            var decoded = new List<BundleSnapshot>();
            var ids = new HashSet<int>();
            int notesCompleted = 0;
            foreach (var entry in raw.Pairs)
            {
                string[] key = entry.Key.Split('/');
                if (key.Length != 2 || !AreaNumbers.TryGetValue(key[0], out int area) ||
                    !int.TryParse(key[1], NumberStyles.None, CultureInfo.InvariantCulture, out int number) || !ids.Add(number))
                    return new(null, "꾸러미 방 또는 번호를 확인할 수 없습니다.");
                if (!world.Bundles.TryGetValue(number, out bool[]? states) || states is null)
                    return new(null, $"꾸러미 {number}의 제출 상태가 아직 동기화되지 않았습니다.");
                if (!TryParse(key[0], number, entry.Value, states, out var bundle, out string reason))
                    return new(null, $"꾸러미 {number}의 구성과 제출 상태가 일치하지 않습니다.",
                        new(key[0], number, entry.Value, states.ToArray(), reason));
                // CommunityCenter.numberOfCompleteBundles uses the entire array for note unlocks.
                if (states.All(state => state)) notesCompleted++;
                bool? roomComplete = area < 6 ? center.areasComplete[area] : null;
                decoded.Add(bundle! with { RoomComplete = roomComplete });
            }

            // Match the game's note thresholds, but only infer availability when the host
            // can read Junimo text and hasn't taken the Joja route. Completed notes vanish.
            bool canRead = host.mailReceived.Contains("canReadJunimoText");
            bool joja = host.mailReceived.Contains("JojaMember");
            for (int i = 0; i < decoded.Count; i++)
            {
                var bundle = decoded[i];
                int area = AreaNumbers[bundle.Room];
                bool? unlocked = null;
                if (!bundle.Complete && bundle.RoomComplete != true)
                {
                    if (area == 6)
                    {
                        if (!host.hasOrWillReceiveMail("ccMovieTheater"))
                            unlocked = Utility.doesMasterPlayerHaveMailReceivedButNotMailForTomorrow("abandonedJojaMartAccessible");
                    }
                    else if (canRead && !joja)
                    {
                        int threshold = area switch { 1 => 0, 0 or 2 => 1, 3 => 2, 5 => 3, 4 => 4, _ => int.MaxValue };
                        unlocked = notesCompleted >= threshold;
                    }
                }
                decoded[i] = bundle with { Unlocked = unlocked };
            }
            return new(decoded.OrderBy(bundle => AreaNumbers[bundle.Room]).ThenBy(bundle => bundle.Number).ToArray(), null);
        }
        catch (Exception ex)
        {
            return new(null, $"꾸러미 데이터를 읽지 못했습니다: {ex.GetType().Name}");
        }
    }

    internal static bool TryParse(string room, int number, string definition, bool[] states, out BundleSnapshot? bundle, out string reason)
    {
        bundle = null;
        reason = "";
        string[] fields = definition.Split('/');
        if (fields.Length < 4)
        {
            reason = $"구성 필드가 {fields.Length}개로, 최소 4개가 필요합니다.";
            return false;
        }
        if (string.IsNullOrWhiteSpace(fields[0]))
        {
            reason = "꾸러미 이름이 비어 있습니다.";
            return false;
        }
        string[] tokens = fields[2].Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (tokens.Length == 0 || tokens.Length % 3 != 0 || states.Length < tokens.Length / 3)
        {
            reason = tokens.Length == 0 ? "요구 아이템 목록이 비어 있습니다."
                : tokens.Length % 3 != 0 ? $"요구 항목 토큰 수 {tokens.Length}개가 3의 배수가 아닙니다."
                : $"제출 상태 배열 길이 {states.Length}가 요구 항목 수 {tokens.Length / 3}보다 짧습니다.";
            return false;
        }
        int count = tokens.Length / 3;
        int needed = count;
        if (fields.Length > 4 && !string.IsNullOrWhiteSpace(fields[4]) &&
            !int.TryParse(fields[4], NumberStyles.None, CultureInfo.InvariantCulture, out needed))
        {
            reason = $"필요 제출 슬롯 수 '{fields[4]}'를 정수로 읽을 수 없습니다.";
            return false;
        }
        if (needed < 1 || needed > count)
        {
            reason = $"필요 제출 슬롯 수 {needed}가 허용 범위 1~{count}를 벗어났습니다.";
            return false;
        }
        int submitted = states.Take(count).Count(state => state);
        // Bundle's menu constructor counts only the entries corresponding to ingredients.
        bool complete = submitted >= needed;
        var slots = new List<BundleSlot>(count);
        for (int i = 0; i < count; i++)
        {
            string id = tokens[i * 3];
            if (string.IsNullOrWhiteSpace(id))
            {
                reason = $"요구 항목 {i + 1}의 ID가 비어 있습니다.";
                return false;
            }
            if (!int.TryParse(tokens[i * 3 + 1], NumberStyles.None, CultureInfo.InvariantCulture, out int quantity) || quantity <= 0)
            {
                reason = $"요구 항목 {i + 1}의 수량 '{tokens[i * 3 + 1]}'이 양의 정수가 아닙니다.";
                return false;
            }
            if (!int.TryParse(tokens[i * 3 + 2], NumberStyles.Integer, CultureInfo.InvariantCulture, out int quality) || quality < 0)
            {
                reason = $"요구 항목 {i + 1}의 품질 '{tokens[i * 3 + 2]}'이 0 이상의 정수가 아닙니다.";
                return false;
            }
            bool gold = room == "Vault" && id == "-1";
            bool category = !gold && int.TryParse(id, NumberStyles.Integer, CultureInfo.InvariantCulture, out int numericId) && numericId < 0;
            // Once a choice bundle completes the game marks every candidate true.
            bool? deposited = complete && needed < count ? null : states[i];
            slots.Add(new(i, gold ? "골드" : category ? "분류" : "아이템", id, quantity, quality, deposited));
        }
        bundle = new(room, number, fields[0], needed, complete, null, null, slots);
        return true;
    }
}
