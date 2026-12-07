using StardewModdingAPI;
using StardewValley;

namespace StardewCompanion;

internal static class WeatherReader
{
    // Read only: GetWeatherForLocation creates a weather entry when one is missing.
    public static (string? Today, string? Tomorrow) ReadDefaultWeather(bool dayInitialized)
    {
        if (!dayInitialized || !Context.IsWorldReady || Game1.netWorldState?.Value is not { } world ||
            !world.LocationWeather.TryGetValue("Default", out var weather) || weather is null)
            return (null, null);

        // Keep the original readiness check for today's clear-weather fallback.
        string? defaultTomorrow = string.IsNullOrWhiteSpace(weather.WeatherForTomorrow) ? null : weather.WeatherForTomorrow;
        string? tomorrow = ReadTvForecast(world);
        string? today = string.IsNullOrWhiteSpace(weather.Weather) ? null : weather.Weather;
        if (today is not null)
            return (today, tomorrow); // Preserve the game's exact vanilla or custom weather ID.

        // Green rain also sets the rain flag. Storm also sets the rain flag.
        today = ResolveFlags(weather.IsGreenRain, weather.IsLightning, weather.IsRaining, weather.IsSnowing, weather.IsDebrisWeather);
        if (today is not null)
            return (today, tomorrow);

        bool noWeatherFlags = !weather.IsGreenRain && !weather.IsLightning && !weather.IsRaining && !weather.IsSnowing && !weather.IsDebrisWeather;
        // DayStarted is raised after initialization for both hosts and connecting farmhands.
        // A missing default entry or forecast does not establish a clear day.
        if (!noWeatherFlags || defaultTomorrow is null)
            return (null, tomorrow);

        if (Game1.weddingToday) return (Game1.weather_wedding, tomorrow);
        if (Utility.isFestivalDay()) return (Game1.weather_festival, tomorrow);
        return (Game1.weather_sunny, tomorrow);
    }

    private static string? ReadTvForecast(StardewValley.Network.NetWorldState world)
    {
        try
        {
            // Match TV.getWeatherForecast: host uses Game1, farmhands use the synced world field.
            string? raw = Context.IsMainPlayer ? Game1.weatherForTomorrow : world.WeatherForTomorrow;
            var today = Game1.Date;
            if (string.IsNullOrWhiteSpace(raw) || today is null) return null;
            // The TV advances a copy, never the current game date.
            var date = new WorldDate(today);
            date.TotalDays++;
            string? forecast = Game1.getWeatherModificationsForDate(date, raw);
            return string.IsNullOrWhiteSpace(forecast) ? null : forecast;
        }
        catch (Exception)
        {
            // Weather data may not have finished loading; today's reading remains independent.
            return null;
        }
    }

    internal static string? ResolveFlags(bool greenRain, bool lightning, bool rain, bool snow, bool wind)
    {
        // Incompatible combinations cannot be identified reliably.
        if ((snow && (greenRain || lightning || rain || wind)) || (wind && (greenRain || lightning || rain)) || (greenRain && lightning)) return null;
        if (greenRain) return Game1.weather_green_rain;
        if (lightning) return Game1.weather_lightning;
        if (rain) return Game1.weather_rain;
        if (snow) return Game1.weather_snow;
        if (wind) return Game1.weather_debris;
        return null;
    }
}
