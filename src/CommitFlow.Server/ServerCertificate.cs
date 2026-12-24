namespace CommitFlow.Server;

/// <summary>
/// This server's client mTLS certificate. Asgard saves it in the working directory (its default path) once it's approved
/// in TideCloak. resource.key is no sign of approval: Asgard creates it before it requests the certificate.
/// </summary>
internal static class ServerCertificate
{
    private const string FileName = "resource.crt";

    // What Asgard saves for one realm. The key isn't among them, as it works with any realm.
    private static readonly string[] RealmFiles = [FileName, "root.crt", "resource.csr"];

    public static bool Exists => File.Exists(FileName);

    /// <summary>Makes Asgard request a new one, e.g. for a new realm.</summary>
    public static void Delete(string directory)
    {
        foreach (var file in RealmFiles) File.Delete(Path.Combine(directory, file));
    }
}
