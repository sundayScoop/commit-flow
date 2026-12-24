using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using CommitFlow.Core;
using Cryptide.Models;
using Ork.Forseti.Sdk;

namespace CommitFlow.Contract.Tests;

/// <summary>
/// Runs the contract on a policy made by CommitFlowPolicy, the way an ork does (Ork.Forseti.VmHost/Program.cs in the ork
/// repo). It leaves out what the ork does around that: checking signatures, compiling the source, and the IL vetter.
/// </summary>
internal static class ContractRunner
{
    private const string VendorId = "vendor";

    /// <summary>The decision on signing a git object. The bytes to sign are the right ones for it unless given.</summary>
    public static PolicyDecision Run(
        string flowJson, string gitObject, IReadOnlyList<Doken> approvers, Doken executor, byte[]? toSign = null)
    {
        // Through bytes, as that's how the ork gets it.
        var policy = Policy.From(CommitFlowPolicy.From(VendorId, flowJson).ToBytes());
        var data = Encoding.UTF8.GetBytes(gitObject);
        toSign ??= SshSigningPayload(gitObject);

        var contract = new CommitFlowContract();
        SetPolicyParams(contract, policy);

        var decision = contract.ValidateData(new DataContext { Policy = policy, Data = data, DynamicData = toSign });
        // An ork skips this stage when nobody has approved, so the contract has to cope without it.
        if (decision.Allowed && approvers.Count > 0)
            decision = contract.ValidateApprovers(new ApproversContext { Policy = policy, Dokens = approvers, DynamicData = toSign });
        if (decision.Allowed)
            decision = contract.ValidateExecutor(new ExecutorContext { Policy = policy, Doken = executor, DynamicData = toSign });
        return decision;
    }

    /// <summary>Someone signed in, holding these realm roles.</summary>
    public static Doken User(string userKey, params string[] realmRoles) => new(
        new Doken.DokenHeader(),
        new Doken.DokenPayload { UserKey = userKey, RealmAccess = JsonSerializer.Serialize(new { roles = realmRoles }) });

    /// <summary>What git has an SSH key sign for this object (PROTOCOL.sshsig in OpenSSH).</summary>
    public static byte[] SshSigningPayload(string gitObject)
    {
        using var payload = new MemoryStream();
        payload.Write("SSHSIG"u8);
        WriteString("git"u8);
        WriteString(""u8);
        WriteString("sha512"u8);
        WriteString(SHA512.HashData(Encoding.UTF8.GetBytes(gitObject)));
        return payload.ToArray();

        void WriteString(ReadOnlySpan<byte> value)
        {
            payload.Write([0, 0, 0, (byte)value.Length]);
            payload.Write(value);
        }
    }

    private static void SetPolicyParams(CommitFlowContract contract, Policy policy)
    {
        foreach (var property in typeof(CommitFlowContract).GetProperties())
        {
            if (property.GetCustomAttribute<PolicyParamAttribute>() is not { } param) continue;
            // The types must match exactly, or the ork sees the param as missing.
            if (policy.Params.TryGetParameter(property.Name, property.PropertyType, out var value)) property.SetValue(contract, value);
            else if (param.Required) throw new InvalidOperationException($"The policy has no '{property.Name}' of type {property.PropertyType}.");
        }
    }
}
