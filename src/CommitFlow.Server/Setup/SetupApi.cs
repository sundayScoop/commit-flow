using System.ComponentModel.DataAnnotations;
using System.Security.Cryptography;
using System.Text;
using Tide.Asgard.Core;

namespace CommitFlow.Server.Setup;

/// <summary>What the setup page calls (the UI's api/commitflow/setup.ts).</summary>
internal static class SetupApi
{
    private const string Cookie = "commitflow-setup";

    /// <summary>
    /// Setup's one endpoint in the running app: is there anything left to do? It's done once the server has reached
    /// TideCloak with its certificate, which is checked until it has worked once.
    /// </summary>
    public static void MapSetupStatus(this WebApplication app)
    {
        var hasConnected = false;

        app.MapGet("/api/setup", async (IHttpClientFactory clients, CancellationToken cancellation) =>
        {
            if (!ServerCertificate.Exists) return Results.Ok(new SetupStatus(SetupStep.ApproveServer));
            if (hasConnected) return Results.Ok(new SetupStatus(SetupStep.Done));

            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellation);
            timeout.CancelAfter(TimeSpan.FromSeconds(5));
            try
            {
                // Asgard's own mTLS client, whose base address is the realm
                using var reply = await clients.CreateClient("Tidecloak").GetAsync("", timeout.Token);
                reply.EnsureSuccessStatusCode();
            }
            catch (Exception e) when (e is HttpRequestException or AsgardException or OperationCanceledException)
            {
                app.Logger.LogWarning(e, "The mTLS connection to TideCloak doesn't work");
                return Results.Problem(
                    "The server can't connect to TideCloak over mTLS. If TideCloak has just started, give it a minute. "
                        + "Otherwise, the server's log says why.",
                    statusCode: StatusCodes.Status502BadGateway);
            }
            hasConnected = true;
            return Results.Ok(new SetupStatus(SetupStep.Done));
        });
    }

    /// <summary>Every step of setup, for the setup page's server. All but signing in need the cookie that gives.</summary>
    public static void MapSetupApi(this WebApplication app)
    {
        // Whoever signed in with the default password, until setup is finished.
        var session = app.Services.GetRequiredService<SetupFiles>().GetOrCreateSession();
        var busy = new SemaphoreSlim(1, 1);

        bool IsSignedIn(HttpRequest request) =>
            request.Cookies[Cookie] is { } cookie
            && CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(cookie), Encoding.UTF8.GetBytes(session));

        // Runs one step at a time, and says what went wrong in words.
        async Task<IResult> Run(HttpRequest request, Func<Task<IResult>> step)
        {
            if (!IsSignedIn(request)) return Results.Problem("Sign in to continue.", statusCode: StatusCodes.Status401Unauthorized);
            if (!await busy.WaitAsync(0)) return Results.Problem("Setup is already working on this.", statusCode: StatusCodes.Status409Conflict);
            try
            {
                return await Try(step);
            }
            finally
            {
                busy.Release();
            }
        }

        async Task<IResult> Try(Func<Task<IResult>> step)
        {
            try
            {
                return await step();
            }
            catch (TideCloakException e)
            {
                app.Logger.LogWarning("Setup: {Message}", e.Message);
                return Results.Problem(e.Message, statusCode: StatusCodes.Status502BadGateway);
            }
        }

        app.MapGet("/api/setup", (HttpRequest request, SetupService setup) => Try(async () =>
            Results.Ok(new SetupStatus(IsSignedIn(request) ? await setup.GetStepAsync() : SetupStep.SignIn))));

        app.MapPost("/api/setup/sign-in", (SignInRequest body, HttpResponse response, TideCloakAdmin admin) => Try(async () =>
        {
            if (body.Username != SetupService.PresetUsername || !await admin.IsPasswordAsync(body.Username, body.Password))
                return Results.Problem("Wrong username or password.", statusCode: StatusCodes.Status401Unauthorized);

            response.Cookies.Append(Cookie, session, new CookieOptions
            {
                HttpOnly = true,
                SameSite = SameSiteMode.Strict,
                MaxAge = TimeSpan.FromDays(7), // so that closing the browser halfway doesn't lose it
            });
            return Results.NoContent();
        }));

        app.MapPost("/api/setup/license", (LicenseRequest body, HttpRequest request, SetupService setup) => Run(request, async () =>
        {
            if (!body.AcceptTerms) return Results.Problem("Agree to Tide's terms to continue.", statusCode: StatusCodes.Status400BadRequest);
            // The attribute takes a missing email for a valid one
            if (body.Email is null || !new EmailAddressAttribute().IsValid(body.Email)) return Results.Problem("Enter an email address.", statusCode: StatusCodes.Status400BadRequest);
            await setup.GetLicenseAsync(body.Email);
            return Results.NoContent();
        }));

        app.MapPost("/api/setup/link", (HttpRequest request, SetupService setup) =>
            Run(request, async () => Results.Ok(new LinkResponse(await setup.CreateLinkAsync()))));

        app.MapPost("/api/setup/finish", (HttpRequest request, SetupService setup) => Run(request, async () =>
        {
            await setup.FinishAsync();
            // Once the page has its answer, make way for the app
            request.HttpContext.Response.OnCompleted(() =>
            {
                app.Lifetime.StopApplication();
                return Task.CompletedTask;
            });
            return Results.NoContent();
        }));
    }

    private sealed record SetupStatus(SetupStep Step);
    private sealed record SignInRequest(string Username, string Password);
    private sealed record LicenseRequest(string? Email, bool AcceptTerms);
    private sealed record LinkResponse(string Url);
}
