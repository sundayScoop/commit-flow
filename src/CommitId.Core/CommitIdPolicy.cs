using System.Collections.ObjectModel;
using Cryptide.Models;

namespace CommitId.Core;

public class CommitIdPolicy : Policy
{
    public CommitIdPolicy(string contractId, ReadOnlyCollection<string> modelIds, string keyId, PolicyParameters @params, ReadOnlyMemory<byte>? signature = null, long? expiry = null) : base(contractId, modelIds, keyId, ApprovalType.EXPLICIT, ExecutionType.PRIVATE, @params, signature, expiry)
    {
    }

    public static CommitIdPolicy From(string reactFlowData)
    {
        // get these values from the reactFlowData
        // requester role
        // action type
        // 
        var policyParams = new PolicyParameters()
    }
}

