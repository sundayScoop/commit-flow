using System.Text.Json;

namespace CommitFlow.Cli.Configuration;

/// <summary>
/// Reads and writes the user's config.json. The directory is chosen the way most CLIs do it
/// (the same order as the GitHub CLI), first match wins:
///   1. $COMMITFLOW_CONFIG_DIR
///   2. $XDG_CONFIG_HOME/commitflow
///   3. %AppData%\commitflow         (Windows only)
///   4. ~/.config/commitflow
/// </summary>
internal sealed class UserConfigStore
{
    private const string AppDirectoryName = "commitflow";

    public string ConfigDirectory { get; } = ResolveConfigDirectory();

    public string ConfigFilePath => Path.Combine(ConfigDirectory, "config.json");

    /// <summary>Returns the saved config, or an empty one if nothing has been saved yet.</summary>
    public UserConfig Load()
    {
        if (!File.Exists(ConfigFilePath))
        {
            return new UserConfig();
        }

        try
        {
            using var stream = File.OpenRead(ConfigFilePath);
            return JsonSerializer.Deserialize(stream, UserConfigJson.Default.UserConfig) ?? new UserConfig();
        }
        catch (JsonException ex)
        {
            throw new InvalidOperationException($"Could not read {ConfigFilePath}: {ex.Message}", ex);
        }
    }

    public void Save(UserConfig config)
    {
        Directory.CreateDirectory(ConfigDirectory);

        // Write to a temporary file and then replace, so an interrupted write can't leave a half-written config.
        var tempPath = ConfigFilePath + ".tmp";
        File.WriteAllText(tempPath, JsonSerializer.Serialize(config, UserConfigJson.Default.UserConfig));
        File.Move(tempPath, ConfigFilePath, overwrite: true);
    }

    private static string ResolveConfigDirectory()
    {
        if (Environment.GetEnvironmentVariable("COMMITFLOW_CONFIG_DIR") is { Length: > 0 } overrideDir)
        {
            return overrideDir;
        }

        if (Environment.GetEnvironmentVariable("XDG_CONFIG_HOME") is { Length: > 0 } xdgConfigHome)
        {
            return Path.Combine(xdgConfigHome, AppDirectoryName);
        }

        if (OperatingSystem.IsWindows() && Environment.GetEnvironmentVariable("APPDATA") is { Length: > 0 } appData)
        {
            return Path.Combine(appData, AppDirectoryName);
        }

        var home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        return Path.Combine(home, ".config", AppDirectoryName);
    }
}
