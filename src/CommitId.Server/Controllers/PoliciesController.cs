using System.Security.Claims;
using System.Text.Json.Serialization;
using CommitId.Core;
using CommitId.Server.Entities;
using CommitId.Server.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Tide.Asgard.AspNetCore.Authentication;
using Tide.Asgard.AspNetCore.Authentication.TokenExchange;

namespace CommitId.Server.Controllers;

[ApiController]
[Authorize]
[Route("api/policies")]
public sealed class PoliciesController(
    PolicyService policies,
    IAspAsgardService asgardService,
    TidecloakPolicyProvider policyProvider) : ControllerBase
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
    [RequireExchangeApproval(ApprovalRequirement.Basic)]
    public async Task<ActionResult<AddPolicyResponse>> Add(AddPolicyRequest request, CancellationToken cancellationToken)
    {
        // The token's sub claim, which ASP.NET Core renames to NameIdentifier.
        if (User.FindFirstValue(ClaimTypes.NameIdentifier) is not { } userId) return Forbid();

        // Before saving, so a policy that can't be sent to TideCloak isn't kept.
        var tidePolicy = CommitIdPolicy.From(asgardService.GetSettings().VendorId, request.Data);
        policyProvider.SetAuthentication(await asgardService.ExchangeContextTokenForApplicationToken());

        var policy = await policies.AddAsync(
            request.RoleOwner, request.Action, request.Data, userId, cancellationToken);

        if (policy is null) return Conflict();

        var changeRequestId = await policyProvider.AddPolicyWithChangeRequest(
            $"{CommitIdPolicy.PublicIdentifierPrefix}.ID:{policy.Id}" , 
            tidePolicy.ToBytes());

        return CreatedAtAction(nameof(Get), new { id = policy.Id }, new AddPolicyResponse(policy, changeRequestId));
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

/// <summary>The policy added, and the TideCloak change request to approve it; null if it needs no approval.</summary>
public sealed record AddPolicyResponse(Policy Policy, string? ChangeRequestId);

public sealed record UpdatePolicyRequest(string Data);
