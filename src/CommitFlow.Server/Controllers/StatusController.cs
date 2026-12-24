using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CommitFlow.Server.Controllers;

[ApiController]
[Authorize]
[Route("api/status")]
public sealed class StatusController : ControllerBase
{
    [HttpGet]
    public StatusResponse Get() =>
        new(ServerCertificate.Exists ? ServerStatus.Ready : ServerStatus.PendingApproval);
}

public enum ServerStatus
{
    /// <summary>The server's client mTLS certificate hasn't been approved, or hasn't been collected yet.</summary>
    PendingApproval,
    Ready,
}

public sealed record StatusResponse(ServerStatus Status);
