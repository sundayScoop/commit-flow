namespace CommitFlow.Server;

/// <summary>Hosts the React app (CommitFlow.Server.Ui), whose build output arrives here as static web assets.</summary>
internal static class UiHosting
{
    public static void MapUi(this WebApplication app)
    {
        app.UseDefaultFiles();                   // "/" serves index.html
        app.MapStaticAssets();                   // the built files: index.html, assets/*, silent-check-sso.html
        app.MapFallbackToFile("/index.html");    // any other page path (e.g. /login, opened by `commitflow auth login`) loads the app
    }
}
