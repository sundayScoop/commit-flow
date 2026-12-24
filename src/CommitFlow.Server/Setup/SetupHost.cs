namespace CommitFlow.Server.Setup;

/// <summary>
/// The setup page's server. It runs in place of the app until setup is finished, as the app can't start without the
/// config that setup makes.
/// </summary>
internal static class SetupHost
{
    /// <summary>Runs until setup is finished, or the process is told to stop: see <see cref="SetupFiles.Exist"/>.</summary>
    public static async Task RunAsync(string[] args, SetupFiles files)
    {
        var builder = WebApplication.CreateBuilder(args);
        builder.Services.AddSingleton(files);
        builder.Services.AddSingleton(new TideCloakAdmin(new HttpClient(new HttpClientHandler
        {
            AllowAutoRedirect = false, // a redirect here is to a payment page
        })
        {
            Timeout = TimeSpan.FromMinutes(5), // turning on IGA has the Tide network sign the whole realm
        }));
        builder.Services.AddSingleton<RealmGovernance>();
        builder.Services.AddSingleton<SetupService>();

        await using var app = builder.Build();
        app.MapSetupApi();
        app.MapUi();
        app.Logger.LogInformation("Commit Flow isn't set up yet. Open /setup in a browser to start.");
        await app.RunAsync();
    }
}
