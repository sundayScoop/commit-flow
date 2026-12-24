using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace CommitFlow.Server.Setup;

/// <summary>
/// What setup leaves behind, in the server's working directory: the TideCloak config of this server and of the React app.
/// Until both are there, the server runs the setup page instead of the app. They belong to one realm, so they aren't in git.
/// </summary>
internal sealed class SetupFiles(string directory)
{
    /// <summary>This server's config, in a "Keycloak" section as Asgard expects.</summary>
    public string Server { get; } = Path.GetFullPath("tidecloak-server.json", directory);

    /// <summary>The React app's config, served as /tidecloak.json.</summary>
    public string Ui { get; } = Path.GetFullPath("tidecloak-ui.json", directory);

    // The setup page's session. On disk so that it outlives a restart: halfway through setup, the default password no
    // longer works, so nobody could sign in again.
    private readonly string session = Path.GetFullPath("setup-session", directory);

    private static readonly JsonSerializerOptions Indented = new() { WriteIndented = true };

    public bool Exist => File.Exists(Server) && File.Exists(Ui);

    /// <summary>The secret that whoever signed in to the setup page holds. The same one until setup is finished.</summary>
    public string GetOrCreateSession()
    {
        if (File.Exists(session) && File.ReadAllText(session) is { Length: > 0 } existing) return existing;

        var secret = RandomNumberGenerator.GetHexString(64);
        File.WriteAllText(session, secret);
        if (!OperatingSystem.IsWindows()) File.SetUnixFileMode(session, UnixFileMode.UserRead | UnixFileMode.UserWrite);
        return secret;
    }

    /// <summary>Writes both next to where they go, so that <see cref="Commit"/> only has to move them.</summary>
    public void Prepare(JsonObject server, JsonObject ui)
    {
        server["enrollment_poll_interval_seconds"] = 5; // someone is watching the setup page while this is polled
        File.WriteAllText(Temporary(Server), new JsonObject { ["Keycloak"] = server }.ToJsonString(Indented));
        File.WriteAllText(Temporary(Ui), ui.ToJsonString(Indented));
    }

    public void Commit()
    {
        ServerCertificate.Delete(directory); // an earlier realm's, if any
        File.Move(Temporary(Ui), Ui, overwrite: true);
        File.Move(Temporary(Server), Server, overwrite: true);
        File.Delete(session);
    }

    private static string Temporary(string path) => path + ".tmp";
}
