using System.Text.Json;
using System.Text.Json.Serialization;

namespace CommitId.Cli.Configuration;

/// <summary>Settings kept between runs, in config.json (see <see cref="UserConfigStore"/>).</summary>
internal sealed class UserConfig
{
    /// <summary>Base URL of the Commit ID server, e.g. https://commitid.example.com</summary>
    public string? Server { get; set; }
}

/// <summary>Source-generated JSON for the config file, so it works under Native AOT.</summary>
[JsonSourceGenerationOptions(JsonSerializerDefaults.Web, WriteIndented = true)]
[JsonSerializable(typeof(UserConfig))]
internal sealed partial class UserConfigJson : JsonSerializerContext;
