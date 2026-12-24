using System.Net;
using System.Text.Json.Nodes;

namespace CommitFlow.Server.Setup;

/// <summary>
/// The realm's governance (IGA): with it on, a privileged change is a change request until it's approved. Turns it on, and
/// approves the change requests that setup itself causes.
/// </summary>
internal sealed class RealmGovernance(TideCloakAdmin admin, ILogger<RealmGovernance> logger)
{
    // Our name for turning on IGA, which TideCloak keeps the progress and outcome of.
    private const string JobId = "commitflow-setup";
    private const int MaxPolls = 150; // 5 minutes without progress
    private const int MaxApprovalRounds = 12;

    /// <summary>How long to wait between looks at work TideCloak is doing. Shorter in tests.</summary>
    internal TimeSpan PollInterval { get; init; } = TimeSpan.FromSeconds(2);

    /// <summary>Turns IGA on, or finishes an earlier attempt. Fails if it doesn't cover the whole realm.</summary>
    public async Task EnableAsync()
    {
        // Checked first, as the endpoint flips the setting whatever it is sent
        await WaitForJobAsync();
        if (!await IsEnabledAsync())
        {
            await admin.PostFormAsync("/tide-admin/toggle-iga", new() { ["isIGAEnabled"] = "true", ["jobId"] = JobId });
            if (!await IsEnabledAsync()) throw new TideCloakException("TideCloak did not turn on IGA.");
        }

        var job = await GetJobAsync();
        if ((string?)job?["state"] != "completed_with_warnings") return;

        // TideCloak calls it a success even when it couldn't bring what the realm already has under IGA, after which
        // nobody can sign in. Requests that weren't approved are in the same summary, but those are tried again below.
        var summary = (string?)job["error"]?["message"] ?? "";
        if (summary.Contains("scan failed") || !summary.Contains(" 0 entities failed to adopt"))
            throw new TideCloakException($"IGA is on, but does not cover the whole realm, so setup has to start again from nothing: see the help below. {summary}");
        logger.LogWarning("Setup: IGA is on, with warnings: {Warnings}", summary);
    }

    /// <summary>
    /// Approves what it can of the pending change requests. Until there is a Tide admin, TideCloak's own admin can approve;
    /// after that, this leaves them be. In rounds, as some requests wait for others.
    /// </summary>
    public async Task ApproveAllAsync()
    {
        for (var round = 0; round < MaxApprovalRounds; round++)
        {
            var pending = await GetPendingAsync();
            var approved = false;
            foreach (var request in pending)
            {
                try
                {
                    // Left by an attempt that crossed with another: IGA must stay on
                    if ((string?)request!["actionType"] == "DISABLE_IGA")
                    {
                        await admin.PostAsync($"/iga/change-requests/{Id(request)}/deny", new JsonObject());
                        continue;
                    }

                    var reply = await admin.PostAsync($"/iga/change-requests/{Id(request!)}/approve", new JsonObject());
                    if ((string?)reply?["mode"] != "recorded") return; // it needs a Tide admin now
                    approved = true;
                }
                catch (TideCloakException e) when (e.Status is HttpStatusCode.NotFound or HttpStatusCode.Conflict or HttpStatusCode.PreconditionFailed)
                {
                    // Settled meanwhile, or waiting for another: the next round sees which
                    logger.LogInformation("Setup: change request skipped for now: {Reason}", e.Message);
                }
            }
            if (!approved) return;
        }
    }

    public async Task EnsureNothingPendingAsync()
    {
        var left = await GetPendingAsync();
        if (left.Count == 0) return;
        var kinds = string.Join(", ", left.Select(request => (string?)request!["actionType"]).Distinct());
        throw new TideCloakException($"{left.Count} change requests could not be approved ({kinds}).");
    }

    private async Task<bool> IsEnabledAsync() =>
        (bool)(await admin.GetAsync("/tide-admin/iga-status"))!["enabled"]!;

    private async Task<JsonNode?> GetJobAsync()
    {
        try
        {
            return await admin.GetAsync($"/tide-admin/toggle-iga/status/{JobId}");
        }
        catch (TideCloakException e) when (e.Status == HttpStatusCode.NotFound)
        {
            return null; // not started
        }
    }

    // TideCloak carries on with an earlier attempt after we stopped waiting for its answer. One that makes no progress
    // is taken to have died with TideCloak.
    private async Task WaitForJobAsync()
    {
        var last = "";
        for (var polls = 0; polls < MaxPolls; polls++)
        {
            var job = await GetJobAsync();
            var running = (string?)job?["state"] == "running";
            if (!running && last == "") return;

            await Task.Delay(PollInterval); // also after the end, as the setting itself is saved just after
            if (!running) return;
            if (job!.ToJsonString() is var now && now != last) (last, polls) = (now, 0);
        }
    }

    private async Task<JsonArray> GetPendingAsync() => (await admin.GetAsync("/iga/change-requests?status=PENDING"))!.AsArray();

    private static string Id(JsonNode representation) => (string)representation["id"]!;
}
