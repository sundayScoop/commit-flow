using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using CommitFlow.Server.Setup;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace CommitFlow.Server.Tests.Setup;

// Setup over HTTP, as the setup page sees it: who may use it, and what the page is told. What the steps do is in
// SetupServiceTests.
public sealed class SetupApiTests : IAsyncLifetime
{
    private readonly DirectoryInfo directory = Directory.CreateTempSubdirectory("commitflow-tests-");
    private readonly FakeTideCloak tideCloak = new();
    private WebApplication app = null!;
    private HttpClient browser = null!; // keeps cookies

    public async Task InitializeAsync()
    {
        var builder = WebApplication.CreateBuilder();
        builder.Logging.ClearProviders();
        builder.WebHost.UseUrls("http://127.0.0.1:0"); // any free port
        builder.Services.AddSingleton(new SetupFiles(directory.FullName));
        builder.Services.AddSingleton(new TideCloakAdmin(new HttpClient(tideCloak)));
        builder.Services.AddSingleton<RealmGovernance>();
        builder.Services.AddSingleton<SetupService>();
        app = builder.Build();
        app.MapSetupApi();
        await app.StartAsync();
        browser = new HttpClient { BaseAddress = new Uri(app.Urls.Single()) };
    }

    public async Task DisposeAsync()
    {
        browser.Dispose();
        await app.DisposeAsync();
        directory.Delete(recursive: true);
    }

    [Theory]
    [InlineData("license")]
    [InlineData("link")]
    [InlineData("finish")]
    public async Task Every_step_needs_a_sign_in(string step)
    {
        var reply = await PostAsync(step, new { email = "someone@example.com", acceptTerms = true });

        Assert.Equal(HttpStatusCode.Unauthorized, reply.StatusCode);
        Assert.False(tideCloak.HasKey);
        Assert.Equal("SignIn", await GetStepAsync());
    }

    [Theory]
    [InlineData("admin", "wrong")]
    [InlineData("someone-else", FakeTideCloak.Password)]
    public async Task Only_the_preset_user_can_sign_in(string username, string password)
    {
        var reply = await PostAsync("sign-in", new { username, password });

        Assert.Equal(HttpStatusCode.Unauthorized, reply.StatusCode);
        Assert.Equal("SignIn", await GetStepAsync());
    }

    [Fact]
    public async Task Signing_in_leads_to_the_first_step()
    {
        await SignInAsync();
        Assert.Equal("License", await GetStepAsync());
    }

    [Theory]
    [InlineData(null, true)]
    [InlineData("not an email", true)]
    [InlineData("someone@example.com", false)]
    public async Task A_license_needs_an_email_and_the_terms(string? email, bool acceptTerms)
    {
        await SignInAsync();

        var reply = await PostAsync("license", new { email, acceptTerms });

        Assert.Equal(HttpStatusCode.BadRequest, reply.StatusCode);
        Assert.False(tideCloak.HasKey);
    }

    [Fact]
    public async Task A_failure_in_TideCloak_is_told_in_words()
    {
        await SignInAsync();
        tideCloak.FailSigning = true;

        var reply = await PostAsync("license", new { email = "someone@example.com", acceptTerms = true });

        Assert.Equal(HttpStatusCode.BadGateway, reply.StatusCode);
        var problem = await reply.Content.ReadFromJsonAsync<JsonObject>();
        Assert.Contains("signing failed", (string?)problem!["detail"]);
    }

    [Fact]
    public async Task Finishing_stops_the_setup_server_to_make_way_for_the_app()
    {
        await SignInAsync();
        (tideCloak.HasKey, tideCloak.HasProvider, tideCloak.IsSigned, tideCloak.IsLinked) = (true, true, true, true);

        var reply = await PostAsync("finish");

        Assert.Equal(HttpStatusCode.NoContent, reply.StatusCode);
        await app.WaitForShutdownAsync().WaitAsync(TimeSpan.FromSeconds(10));
        Assert.True(app.Services.GetRequiredService<SetupFiles>().Exist);
    }

    private async Task SignInAsync()
    {
        var reply = await PostAsync("sign-in", new { username = SetupService.PresetUsername, password = FakeTideCloak.Password });
        Assert.Equal(HttpStatusCode.NoContent, reply.StatusCode);
    }

    private Task<HttpResponseMessage> PostAsync(string step, object? body = null) =>
        browser.PostAsync($"/api/setup/{step}", body is null ? null : JsonContent.Create(body));

    // As text, as the page reads it
    private async Task<string?> GetStepAsync() => (string?)(await browser.GetFromJsonAsync<JsonObject>("/api/setup"))!["step"];
}
