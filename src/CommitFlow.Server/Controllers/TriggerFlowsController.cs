using System.Security.Claims;
using System.Text.Json.Serialization;
using CommitFlow.Core;
using CommitFlow.Server.Entities;
using CommitFlow.Server.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Tide.Asgard.AspNetCore.Authentication;
using Tide.Asgard.AspNetCore.Authentication.TokenExchange;

namespace CommitFlow.Server.Controllers;

[ApiController]
[Authorize]
[Route("api/trigger-flows")]
public sealed class TriggerFlowsController(
    TriggerFlowService triggerFlows,
    IAspAsgardService asgardService,
    TidecloakPolicyProvider policyProvider) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<TriggerFlow>>> List(CancellationToken cancellationToken) =>
        await triggerFlows.ListAsync(cancellationToken);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<TriggerFlow>> Get(int id, CancellationToken cancellationToken)
    {
        var triggerFlow = await triggerFlows.GetAsync(id, cancellationToken);
        return triggerFlow is null ? NotFound() : triggerFlow;
    }

    [HttpPost]
    [RequireExchangeApproval(ApprovalRequirement.Basic)]
    public async Task<ActionResult<AddTriggerFlowResponse>> Add(
        AddTriggerFlowRequest request, CancellationToken cancellationToken)
    {
        // The token's sub claim, which ASP.NET Core renames to NameIdentifier.
        if (User.FindFirstValue(ClaimTypes.NameIdentifier) is not { } userId) return Forbid();

        // TODO: a trigger flow whose policy is invalid, or can't be sent to TideCloak, stays saved as pending.
        var triggerFlow = await triggerFlows.AddAsync(
            request.Name, request.Action, request.Data, userId, cancellationToken);

        var tidePolicy = CommitFlowPolicy.From(asgardService.GetSettings().VendorId, request.Data);
        policyProvider.SetAuthentication(await asgardService.ExchangeContextTokenForApplicationToken());
        var changeRequestId = await policyProvider.AddPolicyWithChangeRequest(
            CommitFlowPolicy.PublicIdentifier(triggerFlow.Id), tidePolicy.ToBytes());

        return CreatedAtAction(nameof(Get), new { id = triggerFlow.Id }, new AddTriggerFlowResponse(triggerFlow, changeRequestId));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<TriggerFlow>> Update(
        int id, UpdateTriggerFlowRequest request, CancellationToken cancellationToken)
    {
        var triggerFlow = await triggerFlows.UpdateAsync(id, request.Data, cancellationToken);
        if (triggerFlow is not null) return triggerFlow;

        return await triggerFlows.GetAsync(id, cancellationToken) is null
            ? NotFound()
            : Problem("It is pending, so it can't be changed until it's approved.", statusCode: StatusCodes.Status409Conflict);
    }
}

// Action is marked required because an enum left out of the JSON would otherwise be read as its first value.
public sealed record AddTriggerFlowRequest(string Name, [property: JsonRequired] TriggerFlowAction Action, string Data);

/// <summary>The trigger flow added, and the TideCloak change request to approve it; null if it needs no approval.</summary>
public sealed record AddTriggerFlowResponse(TriggerFlow TriggerFlow, string? ChangeRequestId);

public sealed record UpdateTriggerFlowRequest(string Data);
