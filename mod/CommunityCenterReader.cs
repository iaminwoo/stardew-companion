using StardewModdingAPI;
using StardewValley;

namespace StardewCompanion;

internal static class CommunityCenterReader
{
    public static bool? Read(Farmer? host, bool dayInitialized)
    {
        if (!dayInitialized || !Context.IsWorldReady || host is null) return null;
        try
        {
            // The six cc* mail flags can also be awarded on the Joja route.
            return host.mailReceived.Contains("ccIsComplete") ||
                (!host.mailReceived.Contains("JojaMember") && host.hasCompletedCommunityCenter());
        }
        catch (Exception) { return null; }
    }
}
