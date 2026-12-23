using System.Security.Cryptography;
using Cryptide.Models;
using Cryptide.Tools;

namespace CommitId.Core;

public class CommitIdPolicy : Policy
{
    public const string PublicIdentifierPrefix = "sundayScoop/CommitIdPolicy";
    public const int CommitIdPolicyVersion = 1;

    // TODO: the real contract and model ids.
    private const string CommitIdContractId = "CONTRACT TODOOO";
    private const string CommitIdModelId = "CustomRequest<TODOOO>";

    public CommitIdPolicy(
        string keyId,
        PolicyParameters @params,
        ReadOnlyMemory<byte>? signature = null,
        long? expiry = null)
        : base(
            CommitIdContractId,
            [CommitIdModelId],
            keyId,
            ApprovalType.EXPLICIT,
            ExecutionType.PRIVATE,
            @params,
            signature,
            expiry)
    {
    }

    /// <summary>The policy for a flow, from the JSON the UI saves (PolicyFlow in policyFlow.ts).</summary>
    public static CommitIdPolicy From(string vendorId, string reactFlowData)
    {
        var flow = PolicyFlow.Parse(reactFlowData);
        var request = flow.Steps.OfType<RequestStep>().Single();
        var requester = request.Scope.RealmRole(request.Role);
        var (approvalParams, approvalTree) = flow.EncodeApprovals();

        var policyParams = new SortedDictionary<string, object>
        {
            ["v"] = CommitIdPolicyVersion,
            ["action"] = (int)request.Action,
            ["req_r"] = requester,
            ["ex_r"] = requester, // Version 1 quirk: the executor role is always the requester role. One day another user might request on their behalf.
            ["t"] = approvalTree,
            ["flowhash"] = SHA256.HashData(reactFlowData.FromUTF8ToByteArray()),
        };
        foreach (var (name, value) in approvalParams) policyParams.Add(name, value);

        return new CommitIdPolicy(vendorId, new PolicyParameters(policyParams));
    }
}
