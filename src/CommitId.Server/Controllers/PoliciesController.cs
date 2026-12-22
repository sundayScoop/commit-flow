using System.Security.Claims;
using System.Text.Json.Serialization;
using CommitId.Server.Entities;
using CommitId.Server.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CommitId.Server.Controllers;

[ApiController]
[Authorize]
[Route("api/policies")]
public sealed class PoliciesController(PolicyService policies) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<Policy>>> List(CancellationToken cancellationToken) =>
        await policies.ListAsync(cancellationToken);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Policy>> Get(int id, CancellationToken cancellationToken)
    {
        var policy = await policies.GetAsync(id, cancellationToken);
        return policy is null ? NotFound() : policy;
    }

    [HttpPost]
    public async Task<ActionResult<Policy>> Add(AddPolicyRequest request, CancellationToken cancellationToken)
    {
        // The token's sub claim, which ASP.NET Core renames to NameIdentifier.
        if (User.FindFirstValue(ClaimTypes.NameIdentifier) is not { } userId) return Forbid();

        var policy = await policies.AddAsync(
            request.RoleOwner, request.Action, request.Data, userId, cancellationToken);
        return policy is null ? Conflict() : CreatedAtAction(nameof(Get), new { id = policy.Id }, policy);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<Policy>> Update(
        int id, UpdatePolicyRequest request, CancellationToken cancellationToken)
    {
        var policy = await policies.UpdateAsync(id, request.Data, cancellationToken);
        return policy is null ? NotFound() : policy;
    }
}

// Action is marked required because an enum left out of the JSON would otherwise be read as its first value.
public sealed record AddPolicyRequest(string RoleOwner, [property: JsonRequired] PolicyAction Action, string Data);

public sealed record UpdatePolicyRequest(string Data);
