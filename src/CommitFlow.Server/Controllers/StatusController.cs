using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CommitFlow.Server.Controllers;

[ApiController]
[Authorize]
[Route("api/status")]
public sealed class StatusController : ControllerBase
{
    // Asgard saves the client mTLS certificate here (its default path) once it's approved in TideCloak.
    // resource.key is no sign of approval: Asgard creates it before it requests the certificate.
    private const string CertificatePath = "./resource.crt";

    [HttpGet]
    public StatusResponse Get() =>
        new(System.IO.File.Exists(CertificatePath) ? ServerStatus.Ready : ServerStatus.PendingApproval);
}

public enum ServerStatus
{
    /// <summary>The server's client mTLS certificate hasn't been approved, or hasn't been collected yet.</summary>
    PendingApproval,
    Ready,
}

public sealed record StatusResponse(ServerStatus Status);
