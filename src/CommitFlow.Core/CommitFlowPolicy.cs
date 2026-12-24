using System.Security.Cryptography;
using Cryptide.Models;
using Cryptide.Tools;

namespace CommitId.Core;

public class CommitIdPolicy : Policy
{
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

    /// <summary>
    /// What TideCloak knows a trigger flow's policy by. The Approvals page reads the id back out of it
    /// (TRIGGER_FLOW_IDENTIFIER in approval.ts).
    /// </summary>
    public static string PublicIdentifier(int triggerFlowId) => $"sundayScoop/CommitIdPolicy.ID:{triggerFlowId}";

    /// <summary>The policy for a trigger flow, from the JSON the UI saves (FlowData in triggerFlowsApi.ts).</summary>
    public static CommitIdPolicy From(string vendorId, string flowJson)
    {
        var flow = PolicyFlow.Parse(flowJson);
        var request = flow.Steps.OfType<RequestStep>().Single();
        var (approvalParams, approvalTree) = flow.EncodeApprovals();

        var policyParams = new SortedDictionary<string, object>
        {
            ["v"] = CommitIdPolicyVersion,
            ["action"] = (int)request.Action,
            ["t"] = approvalTree,
            ["flowhash"] = SHA256.HashData(flowJson.FromUTF8ToByteArray()),
        };
        foreach (var (name, value) in approvalParams) policyParams.Add(name, value);
        // tr.1, tr.2, ...: the roles that can start the flow.
        foreach (var (index, role) in flow.TriggerRealmRoles().Index()) policyParams.Add($"tr.{index + 1}", role);

        return new CommitIdPolicy(vendorId, new PolicyParameters(policyParams));
    }
}
