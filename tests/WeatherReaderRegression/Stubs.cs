namespace StardewModdingAPI {
    public static class Context { public static bool IsWorldReady; public static bool IsMainPlayer; }
}
namespace StardewValley.Network {
    public class LocationWeather {
        public string Weather = ""; public string WeatherForTomorrow = "";
        public bool IsGreenRain, IsLightning, IsRaining, IsSnowing, IsDebrisWeather;
    }
    public class NetWorldState { public string WeatherForTomorrow = ""; public Dictionary<string, LocationWeather> LocationWeather = new(); }
}
namespace StardewValley {
    public class WorldDate {
        public int TotalDays; public WorldDate() {} public WorldDate(WorldDate other) { TotalDays = other.TotalDays; }
    }
    public class Root { public StardewValley.Network.NetWorldState? Value; }
    public static class Game1 {
        public static Root netWorldState = new(); public static WorldDate Date = new(); public static string weatherForTomorrow = "";
        public static string weather_wedding = "Wedding", weather_festival = "Festival", weather_sunny = "Sun", weather_green_rain = "GreenRain", weather_lightning = "Storm", weather_rain = "Rain", weather_snow = "Snow", weather_debris = "Wind";
        public static bool weddingToday;
        public static Func<WorldDate, string, string> Correct = (_, raw) => raw;
        public static string getWeatherModificationsForDate(WorldDate date, string raw) => Correct(date, raw);
    }
    public static class Utility { public static bool isFestivalDay() => false; }
}
