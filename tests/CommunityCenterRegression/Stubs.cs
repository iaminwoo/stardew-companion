namespace StardewModdingAPI { public static class Context { public static bool IsWorldReady; } }
namespace StardewValley {
    public class Farmer {
        public HashSet<string> mailReceived = new();
        public bool Completed, Throw;
        public bool hasCompletedCommunityCenter() => Throw ? throw new InvalidOperationException() : Completed;
    }
}
