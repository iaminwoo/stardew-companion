namespace StardewModdingAPI;

public enum LogLevel { Trace, Debug, Info, Warn, Error, Alert }
public interface IMonitor { void Log(string message, LogLevel level = LogLevel.Trace); }
