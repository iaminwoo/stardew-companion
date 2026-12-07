namespace StardewCompanion;

public sealed class ModConfig
{
    public string ApiUrl { get; set; } = "http://localhost:3000/api/game-state";
    public string BundleApiUrl { get; set; } = "";
    public string ApiToken { get; set; } = "";
}
