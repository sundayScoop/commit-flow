using System.Net;
using System.Net.Http.Headers;
using System.Text.Json.Nodes;

namespace CommitFlow.Server.Setup;

/// <summary>TideCloak said no. The message is fit to show on the setup page.</summary>
internal sealed class TideCloakException(string message, HttpStatusCode? status = null) : Exception(message)
{
    public HttpStatusCode? Status => status;
}

/// <summary>
/// TideCloak's admin API for the commitflow realm, as TideCloak's own admin. That account is in the master realm, so it
/// stays signed in when turning IGA on ends every session in this one.
/// </summary>
internal sealed class TideCloakAdmin(HttpClient http)
{
    // Development only: these match compose.yaml and importConfigs/commitflow-realm.json.
    public const string Url = "http://localhost:8080";
    public const string Realm = "commitflow";
    private const string MasterUsername = "admin";
    private const string MasterPassword = "password";

    private static readonly TimeSpan TokenReuse = TimeSpan.FromSeconds(30); // they last 60

    // One object, so that requests running at the same time never see one token with another's age
    private sealed record CachedToken(string Value, DateTimeOffset From);

    private CachedToken? token;

    /// <summary>Is this the password of a user in the commitflow realm?</summary>
    public async Task<bool> IsPasswordAsync(string username, string password)
    {
        using var response = await RequestTokenAsync(Realm, username, password);
        if (response.IsSuccessStatusCode) return true;
        if (response.StatusCode is HttpStatusCode.BadRequest or HttpStatusCode.Unauthorized) return false;
        throw await FailureAsync("check the password", response);
    }

    public async Task<JsonNode?> GetAsync(string path) => await SendAsync(HttpMethod.Get, path);

    public async Task<JsonNode?> PostAsync(string path, JsonNode body) =>
        await SendAsync(HttpMethod.Post, path, JsonContent.Create(body));

    public async Task<JsonNode?> PostFormAsync(string path, Dictionary<string, string> form) =>
        await SendAsync(HttpMethod.Post, path, new FormUrlEncodedContent(form));

    public async Task PutAsync(string path, JsonNode body) => await SendAsync(HttpMethod.Put, path, JsonContent.Create(body));

    public async Task DeleteAsync(string path) => await SendAsync(HttpMethod.Delete, path);

    // The reply's JSON, or its text as a JSON string when it isn't JSON; null when empty.
    private async Task<JsonNode?> SendAsync(HttpMethod method, string path, HttpContent? content = null)
    {
        using var request = new HttpRequestMessage(method, $"{Url}/admin/realms/{Realm}{path}") { Content = content };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", await GetTokenAsync());

        using var response = await SendAsync(request);
        if (!response.IsSuccessStatusCode) throw await FailureAsync($"{method} {path.Split('?')[0]}", response);

        var text = await response.Content.ReadAsStringAsync();
        if (string.IsNullOrWhiteSpace(text)) return null;
        return response.Content.Headers.ContentType?.MediaType == "application/json" ? JsonNode.Parse(text) : JsonValue.Create(text);
    }

    private async Task<string> GetTokenAsync()
    {
        if (token is { } cached && DateTimeOffset.UtcNow - cached.From < TokenReuse) return cached.Value;

        var from = DateTimeOffset.UtcNow;
        using var response = await RequestTokenAsync("master", MasterUsername, MasterPassword);
        if (!response.IsSuccessStatusCode) throw await FailureAsync("sign in as TideCloak's admin", response);
        var reply = await response.Content.ReadFromJsonAsync<JsonObject>();
        var value = (string)reply!["access_token"]!;
        token = new CachedToken(value, from);
        return value;
    }

    private Task<HttpResponseMessage> RequestTokenAsync(string realm, string username, string password) =>
        SendAsync(new HttpRequestMessage(HttpMethod.Post, $"{Url}/realms/{realm}/protocol/openid-connect/token")
        {
            Content = new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["grant_type"] = "password",
                ["client_id"] = "admin-cli",
                ["username"] = username,
                ["password"] = password,
            }),
        });

    private async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request)
    {
        try
        {
            return await http.SendAsync(request);
        }
        catch (HttpRequestException)
        {
            throw new TideCloakException($"Could not reach TideCloak at {Url}. Is it running?");
        }
        catch (TaskCanceledException)
        {
            throw new TideCloakException("TideCloak took too long to answer.");
        }
    }

    private static async Task<TideCloakException> FailureAsync(string action, HttpResponseMessage response)
    {
        var text = await response.Content.ReadAsStringAsync();
        return new TideCloakException(
            $"TideCloak refused to {action} ({(int)response.StatusCode}): {(text.Length > 300 ? text[..300] : text)}",
            response.StatusCode);
    }
}
