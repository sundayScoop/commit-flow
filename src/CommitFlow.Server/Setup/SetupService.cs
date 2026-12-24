using System.Text.Json.Nodes;
using System.Text.Json.Serialization;

namespace CommitFlow.Server.Setup;

/// <summary>What the setup page has to do next. Travels by name: SetupStep in the UI's api/commitflow/setup.ts.</summary>
[JsonConverter(typeof(JsonStringEnumConverter<SetupStep>))]
public enum SetupStep
{
    SignIn,
    License,
    LinkAccount,
    Finish,

    /// <summary>The app is running, but its server's certificate hasn't been approved yet.</summary>
    ApproveServer,
    Done,
}

/// <summary>
/// Turns the imported commitflow realm into a Tide realm whose first user is its Tide admin. Every step looks at what
/// TideCloak already has, so a step that failed can be run again.
/// </summary>
internal sealed class SetupService(
    TideCloakAdmin admin, RealmGovernance governance, SetupFiles files, ILogger<SetupService> logger)
{
    /// <summary>The user the realm comes with (importConfigs/commitflow-realm.json), who becomes the Tide admin.</summary>
    public const string PresetUsername = "admin";

    private const string UiClient = "commitflow-http-ui";
    private const string ServerClient = "commitflow-http-server";
    private const string TideAdminRole = "tide-realm-admin";
    private const int InviteLifespanSeconds = 60 * 60;

    public async Task<SetupStep> GetStepAsync()
    {
        if (!await IsLicensedAsync()) return SetupStep.License;
        return IsLinked(await GetPresetUserAsync()) ? SetupStep.Finish : SetupStep.LinkAccount;
    }

    /// <summary>Gets the realm a free Tide license under this email, which also becomes the preset user's.</summary>
    public async Task GetLicenseAsync(string email)
    {
        if (await IsLicensedAsync()) return;

        // First, as licensing makes an email compulsory
        var user = await GetPresetUserAsync();
        user["email"] = email;
        await admin.PutAsync($"/users/{Id(user)}", user);

        // Both finish a license that was left half done, but setUpTideRealm always creates the identity provider, so it
        // can't be used once there is one
        var form = new Dictionary<string, string> { ["email"] = email, ["licensingTier"] = "FreeTier" };
        var endpoint = await GetTideIdentityProviderAsync() is not null ? "CreateTideVendorKey" : "setUpTideRealm";
        var reply = (await admin.PostFormAsync($"/vendorResources/{endpoint}", form))?.ToString();
        if (reply != "CREATED") throw new TideCloakException($"TideCloak did not get a Tide license. It answered: {reply}");
    }

    /// <summary>A link for the preset user to create or link their Tide account. Whoever opens it becomes the Tide admin.</summary>
    public async Task<string> CreateLinkAsync()
    {
        var user = await GetPresetUserAsync();
        var url = await admin.PostAsync(
            $"/tideAdminResources/get-required-action-link?userId={Id(user)}&lifespan={InviteLifespanSeconds}",
            new JsonArray("link-tide-account-action"));
        return url?.ToString().Trim() ?? throw new TideCloakException("TideCloak sent back no link.");
    }

    /// <summary>Everything that needs no more input. Ends with this server's config saved, ready to start the app.</summary>
    public async Task FinishAsync()
    {
        var user = await GetPresetUserAsync();
        if (!IsLinked(user)) throw new TideCloakException("Link a Tide account first.");

        logger.LogInformation("Setup: sending sign-ins straight to Tide");
        await SignInWithTideOnlyAsync();

        logger.LogInformation("Setup: turning on IGA");
        await governance.EnableAsync();
        await governance.ApproveAllAsync();
        await governance.EnsureNothingPendingAsync();

        // Last of the governed changes: from here on, only a Tide admin can approve
        logger.LogInformation("Setup: making the first user the Tide admin");
        await GrantTideAdminAsync(Id(user));

        files.Prepare(await GetConfigAsync(ServerClient), await GetConfigAsync(UiClient));

        // Once nothing is left that could need the user to sign in again
        logger.LogInformation("Setup: removing the default password");
        await RemovePasswordAsync(Id(user));
        files.Commit();
    }

    private async Task<bool> IsLicensedAsync()
    {
        var keys = await admin.GetAsync("/components?type=org.keycloak.keys.KeyProvider");
        var tideKey = keys!.AsArray().FirstOrDefault(key => (string?)key!["providerId"] == "tide-vendor-key");
        // Empty until the realm's key exists on the Tide network
        if (string.IsNullOrEmpty((string?)tideKey?["config"]?["vvkId"]?[0])) return false;

        // TideCloak saves the key first, and then has the sign-in settings signed with it, which can fail by itself
        var provider = await GetTideIdentityProviderAsync();
        return !string.IsNullOrEmpty((string?)provider?["config"]?["settingsSig"]);
    }

    private async Task<JsonNode?> GetTideIdentityProviderAsync()
    {
        var providers = await admin.GetAsync("/identity-provider/instances");
        return providers!.AsArray().FirstOrDefault(provider => (string?)provider!["alias"] == "tide");
    }

    private async Task<JsonObject> GetPresetUserAsync()
    {
        var users = await admin.GetAsync($"/users?username={PresetUsername}&exact=true&briefRepresentation=false");
        return users!.AsArray().FirstOrDefault()?.AsObject()
            ?? throw new TideCloakException($"The realm has no user named {PresetUsername}.");
    }

    private static bool IsLinked(JsonObject user) => !string.IsNullOrEmpty((string?)user["attributes"]?["tideUserKey"]?[0]);

    private static string Id(JsonNode representation) => (string)representation["id"]!;

    // Points the browser login flow at Tide, and turns off its password form.
    private async Task SignInWithTideOnlyAsync()
    {
        const string flow = "/authentication/flows/browser/executions";
        var executions = (await admin.GetAsync(flow))!.AsArray();

        var redirector = executions.First(e => (string?)e!["providerId"] == "identity-provider-redirector")!;
        var config = new JsonObject
        {
            ["alias"] = "tide",
            ["config"] = new JsonObject { ["defaultProvider"] = "tide" },
        };
        if ((string?)redirector["authenticationConfig"] is { } configId)
        {
            config["id"] = configId;
            await admin.PutAsync($"/authentication/config/{configId}", config);
        }
        else
        {
            await admin.PostAsync($"/authentication/executions/{Id(redirector)}/config", config);
        }

        foreach (var execution in executions)
        {
            if ((int)execution!["level"]! != 0 || (string?)execution["displayName"] is not ("forms" or "Organization")) continue;
            execution["requirement"] = "DISABLED";
            await admin.PutAsync(flow, execution);
        }
    }

    private async Task GrantTideAdminAsync(string userId)
    {
        var clientId = await GetClientIdAsync("realm-management");
        var mappings = $"/users/{userId}/role-mappings/clients/{clientId}";
        if (await HasTideAdminAsync(mappings)) return;

        var role = await admin.GetAsync($"/clients/{clientId}/roles/{TideAdminRole}");
        await admin.PostAsync(mappings, new JsonArray(role));
        await governance.ApproveAllAsync();

        if (!await HasTideAdminAsync(mappings)) throw new TideCloakException("The Tide admin role was not granted.");
    }

    private async Task<bool> HasTideAdminAsync(string mappings) =>
        (await admin.GetAsync(mappings))!.AsArray().Any(role => (string?)role!["name"] == TideAdminRole);

    private async Task<string> GetClientIdAsync(string clientId)
    {
        var clients = await admin.GetAsync($"/clients?clientId={clientId}");
        return clients!.AsArray().FirstOrDefault() is { } client
            ? Id(client)
            : throw new TideCloakException($"The realm has no client named {clientId}.");
    }

    // A client's adapter config. The server's comes with a token for requesting its certificate.
    private async Task<JsonObject> GetConfigAsync(string clientId)
    {
        var id = await GetClientIdAsync(clientId);
        var reply = await admin.GetAsync(
            $"/vendorResources/get-installations-provider?clientId={id}&providerId=keycloak-oidc-keycloak-json");
        // It comes as JSON or as text, depending on the content type
        var config = (reply is JsonObject ? reply : JsonNode.Parse(reply!.ToString()))!.AsObject();
        if (config["jwk"] is null || config["vendorId"] is null)
            throw new TideCloakException($"The config of {clientId} has no Tide keys in it.");
        if (clientId == ServerClient && config["enrollment_token"] is null)
            throw new TideCloakException("TideCloak gave this server no token for requesting its certificate.");
        return config;
    }

    // Removes passwords only: the user's link to Tide is a credential too.
    private async Task RemovePasswordAsync(string userId)
    {
        var credentials = await admin.GetAsync($"/users/{userId}/credentials");
        foreach (var credential in credentials!.AsArray().Where(credential => (string?)credential!["type"] == "password"))
        {
            await admin.DeleteAsync($"/users/{userId}/credentials/{Id(credential!)}");
        }
    }
}
