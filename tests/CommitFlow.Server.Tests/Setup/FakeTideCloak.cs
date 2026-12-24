using System.Net;
using System.Text;
using System.Text.Json.Nodes;
using System.Web;

namespace CommitFlow.Server.Tests.Setup;

/// <summary>
/// The parts of TideCloak's admin API that setup uses, with just enough state to tell whether setup got there. It can
/// lose one request: before TideCloak sees it, or after TideCloak has acted on it.
/// </summary>
internal sealed class FakeTideCloak : HttpMessageHandler
{
    /// <summary>The preset user's, while <see cref="HasPassword"/>.</summary>
    public const string Password = "pass";

    public bool HasKey, HasProvider, IsSigned, IsLinked, IsIgaOn, IsAdopted, IsTideAdmin;
    public bool HasPassword = true, HasEnrollmentToken = true;
    public bool HasFlow;
    public int Toggles;
    public string? IgaJobState, IgaJobMessage;
    public List<string> Pending { get; } = [];
    public List<string> Denied { get; } = [];

    /// <summary>Fails the next signing of the sign-in settings, after the key has been saved.</summary>
    public bool FailSigning;

    /// <summary>Has the next IGA toggle report this in place of a clean run.</summary>
    public string? ToggleWarning;

    /// <summary>The request to lose, counted from 1; 0 for none.</summary>
    public int LoseRequest;
    public bool LoseAfterActing;
    public bool HasLost { get; private set; }
    private int requests;

    /// <summary>Called when the password is removed.</summary>
    public Action OnPasswordRemoved = () => { };

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellation)
    {
        var lose = ++requests == LoseRequest;
        if (lose) HasLost = true;
        if (lose && !LoseAfterActing) throw new HttpRequestException("lost");

        var body = request.Content is null ? "" : await request.Content.ReadAsStringAsync(cancellation);
        var (status, reply) = Answer(request.Method.Method, request.RequestUri!, body);
        if (lose) throw new HttpRequestException("lost");

        return new HttpResponseMessage(status)
        {
            Content = reply is null ? new StringContent("") : new StringContent(
                reply is JsonValue text ? text.ToString() : reply.ToJsonString(), Encoding.UTF8,
                reply is JsonValue ? "text/plain" : "application/json"),
        };
    }

    private (HttpStatusCode, JsonNode?) Answer(string method, Uri uri, string body)
    {
        var path = uri.AbsolutePath.Replace("/admin/realms/commitflow", "");
        (HttpStatusCode, JsonNode?) Ok(JsonNode? reply = null) => (HttpStatusCode.OK, reply);

        switch (method, path)
        {
            case ("POST", "/realms/master/protocol/openid-connect/token"):
                return Ok(new JsonObject { ["access_token"] = "token" });
            case ("POST", "/realms/commitflow/protocol/openid-connect/token"):
                return HasPassword && HttpUtility.ParseQueryString(body)["password"] == Password
                    ? Ok(new JsonObject { ["access_token"] = "token" })
                    : (HttpStatusCode.Unauthorized, null);

            case ("GET", "/components"):
                return Ok(new JsonArray(new JsonObject
                {
                    ["providerId"] = "tide-vendor-key",
                    ["config"] = new JsonObject { ["vvkId"] = new JsonArray(HasKey ? "key" : "") },
                }));
            case ("GET", "/identity-provider/instances"):
                return Ok(HasProvider
                    ? new JsonArray(new JsonObject { ["alias"] = "tide", ["config"] = new JsonObject { ["settingsSig"] = IsSigned ? "sig" : "" } })
                    : new JsonArray());
            case ("POST", "/vendorResources/setUpTideRealm") when HasProvider:
                return (HttpStatusCode.InternalServerError, "the identity provider exists");
            case ("POST", "/vendorResources/setUpTideRealm" or "/vendorResources/CreateTideVendorKey"):
                HasKey = true;
                if (FailSigning)
                {
                    FailSigning = false;
                    return (HttpStatusCode.InternalServerError, "signing failed");
                }
                HasProvider = IsSigned = true;
                return Ok("CREATED");

            case ("GET", "/users"):
                return Ok(new JsonArray(new JsonObject
                {
                    ["id"] = "user",
                    ["attributes"] = IsLinked ? new JsonObject { ["tideUserKey"] = new JsonArray("key") } : null,
                }));
            case ("PUT", "/users/user"):
                return Ok();

            case ("GET", "/authentication/flows/browser/executions"):
                return Ok(new JsonArray(
                    new JsonObject { ["id"] = "redirector", ["level"] = 0, ["providerId"] = "identity-provider-redirector", ["authenticationConfig"] = HasFlow ? "config" : null },
                    new JsonObject { ["id"] = "forms", ["level"] = 0, ["displayName"] = "forms" }));
            case ("POST", "/authentication/executions/redirector/config") when !HasFlow:
            case ("PUT", "/authentication/config/config") when HasFlow:
                HasFlow = true;
                return Ok();
            case ("PUT", "/authentication/flows/browser/executions"):
                return Ok();

            case ("GET", "/tide-admin/iga-status"):
                return Ok(new JsonObject { ["enabled"] = IsIgaOn });
            case ("GET", "/tide-admin/toggle-iga/status/commitflow-setup"):
                return IgaJobState is null
                    ? (HttpStatusCode.NotFound, null)
                    : Ok(new JsonObject { ["state"] = IgaJobState, ["error"] = new JsonObject { ["message"] = IgaJobMessage } });
            case ("POST", "/tide-admin/toggle-iga"):
                Toggles++;
                if (HttpUtility.ParseQueryString(body)["jobId"] != "commitflow-setup") return (HttpStatusCode.BadRequest, null);
                if (IsIgaOn)
                {
                    Pending.Add("DISABLE_IGA");
                    return (HttpStatusCode.Accepted, null);
                }
                IsIgaOn = true;
                (IgaJobState, IgaJobMessage) = ToggleWarning is null ? ("completed", null) : ("completed_with_warnings", ToggleWarning);
                IsAdopted = ToggleWarning is null || !ToggleWarning.Contains("scan failed");
                if (IsAdopted) Pending.AddRange(["ADOPT_USER", "ADOPT_CLIENT"]);
                return Ok(new JsonObject { ["enabled"] = true });

            case ("GET", "/iga/change-requests"):
                return Ok(new JsonArray([.. Pending.Select(kind => new JsonObject { ["id"] = kind, ["actionType"] = kind })]));
            case ("POST", _) when path.StartsWith("/iga/change-requests/"):
                var parts = path.Split('/');
                if (!Pending.Remove(parts[3])) return (HttpStatusCode.NotFound, null);
                if (parts[4] == "deny")
                {
                    Denied.Add(parts[3]);
                    return (HttpStatusCode.NoContent, null);
                }
                if (parts[3] == "GRANT") IsTideAdmin = true;
                if (parts[3] == "DISABLE_IGA") IsIgaOn = false;
                return Ok(new JsonObject { ["mode"] = "recorded" });

            case ("GET", "/clients"):
                return Ok(new JsonArray(new JsonObject { ["id"] = HttpUtility.ParseQueryString(uri.Query)["clientId"] }));
            case ("GET", "/clients/realm-management/roles/tide-realm-admin") when IsIgaOn:
                return Ok(new JsonObject { ["name"] = "tide-realm-admin" });
            case ("GET", "/users/user/role-mappings/clients/realm-management"):
                return Ok(IsTideAdmin ? new JsonArray(new JsonObject { ["name"] = "tide-realm-admin" }) : new JsonArray());
            case ("POST", "/users/user/role-mappings/clients/realm-management"):
                if (IsIgaOn) Pending.Add("GRANT");
                else IsTideAdmin = true;
                return Ok();

            case ("GET", "/vendorResources/get-installations-provider"):
                var config = new JsonObject { ["jwk"] = new JsonObject(), ["vendorId"] = "vendor" };
                if (HasEnrollmentToken) config["enrollment_token"] = "enroll";
                return Ok(config);

            case ("GET", "/users/user/credentials"):
                var credentials = new JsonArray(new JsonObject { ["id"] = "tide", ["type"] = "tide" });
                if (HasPassword) credentials.Add(new JsonObject { ["id"] = "password", ["type"] = "password" });
                return Ok(credentials);
            case ("DELETE", "/users/user/credentials/password"):
                HasPassword = false;
                OnPasswordRemoved();
                return Ok();

            default:
                return (HttpStatusCode.NotImplemented, $"{method} {path}");
        }
    }
}
