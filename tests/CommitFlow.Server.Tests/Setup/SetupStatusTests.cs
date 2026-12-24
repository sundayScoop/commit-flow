using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using CommitFlow.Server.Setup;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace CommitFlow.Server.Tests.Setup;

// What the running app says about setup: done only once its mTLS connection to TideCloak has worked.
public sealed class SetupStatusTests : IAsyncLifetime
{
    private const string Certificate = "resource.crt"; // in the working directory, where Asgard saves it

    private readonly Connection connection = new();
    private WebApplication app = null!;
    private HttpClient browser = null!;

    public async Task InitializeAsync()
    {
        File.Delete(Certificate);
        var builder = WebApplication.CreateBuilder();
        builder.Logging.ClearProviders();
        builder.WebHost.UseUrls("http://127.0.0.1:0"); // any free port
        builder.Services.AddHttpClient("Tidecloak", client => client.BaseAddress = new Uri("https://tidecloak.invalid/"))
            .ConfigurePrimaryHttpMessageHandler(() => connection);
        app = builder.Build();
        app.MapSetupStatus();
        await app.StartAsync();
        browser = new HttpClient { BaseAddress = new Uri(app.Urls.Single()) };
    }

    public async Task DisposeAsync()
    {
        browser.Dispose();
        await app.DisposeAsync();
        File.Delete(Certificate);
    }

    [Fact]
    public async Task Without_a_certificate_the_server_needs_approving()
    {
        Assert.Equal("ApproveServer", await GetStepAsync());
        Assert.Equal(0, connection.Requests);
    }

    [Fact]
    public async Task With_a_certificate_it_is_done_once_the_connection_works()
    {
        await File.WriteAllTextAsync(Certificate, "");

        var reply = await browser.GetAsync("/api/setup");
        Assert.Equal(HttpStatusCode.BadGateway, reply.StatusCode);
        Assert.Contains("mTLS", (string?)(await reply.Content.ReadFromJsonAsync<JsonObject>())!["detail"]);

        connection.Works = true;
        Assert.Equal("Done", await GetStepAsync());

        // TideCloak being down later doesn't mean setup isn't done
        connection.Works = false;
        Assert.Equal("Done", await GetStepAsync());
    }

    private async Task<string?> GetStepAsync() => (string?)(await browser.GetFromJsonAsync<JsonObject>("/api/setup"))!["step"];

    private sealed class Connection : HttpMessageHandler
    {
        public bool Works;
        public int Requests;

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellation)
        {
            Requests++;
            return Works
                ? Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK))
                : throw new HttpRequestException("The TLS handshake failed.");
        }
    }
}
