using Cryptide.Models;
using Ork.Forseti.Sdk;
using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text;

public class CommitFlowContract : IAccessPolicy
{
    private const int ContractVersion = 1;

    [PolicyParam(Required = true, Description = "Version of the policy structure")]
    public int v { get; set; }

    [PolicyParam(Required = true, Description = "Action identifier")]
    public int action { get; set; }

    [PolicyParam(Required = true, Description = "Approval logic tree encoded")]
    public byte[] t { get; set; }

    [PolicyParam(Required = true, Description = "Hash value of the react flow raw data that built this policy")]
    public byte[] flowhash { get; set; }

    // The commit or tag message, saved by ValidateData because ValidateApprovers can't see the git object.
    private string? message;

    // Everyone who approved, saved by ValidateApprovers because ValidateExecutor can't see their dokens.
    private IReadOnlyList<Doken>? approvers;

    private GitObjectType? requestedAction;

    public PolicyDecision ValidateData(DataContext ctx)
    {
        if(ContractVersion != v) return PolicyDecision.Deny("Policy version is ahead of this contract's version. Reissue this policy with the correct contract version.");
        
        // structure of custom sign request (DynamicCustom, so the orks sign dynamic data as it is):
        // data (draft) is the full git commit / tag, which is what everyone approves
        // dynamic data is the exact bytes the orks sign: the SSHSIG blob holding the hash of that git object
        // keep it this way round: approvals only cover data, so approvers must be approving the git object itself
        if (ctx.Data is not { } gitObject || !IsSshSigningPayload(gitObject, ctx.DynamicData)) return PolicyDecision.Deny("The bytes to sign don't match the approved git object.");

        // deserialize the git commit / release tag
        var gitAction = GetGitObjectType(gitObject);

        if ((action & (int)gitAction) == 0) return PolicyDecision.Deny("This policy doesn't allow signing this type of git object.");

        requestedAction = gitAction;

        // parsing also rejects malformed git objects
        message = gitAction == GitObjectType.Commit
            ? DeserializeCommitMessage(gitObject).Message
            : DeserializeTagMessage(gitObject).Message;

        return PolicyDecision.Allow();
    }

    public PolicyDecision ValidateApprovers(ApproversContext ctx)
    {
        // ensure the requester approved this request
        if (message is null || !CheckUserKeyTrailer(message, out var requesterUserKey)) return PolicyDecision.Deny("The message must end with exactly one CF-UserKey trailer.");
        var requester = FindDoken(ctx.Dokens, requesterUserKey);
        if (requester is null) return PolicyDecision.Deny("The user in the CF-UserKey trailer hasn't approved this request.");

        // ensure the requester can start this flow in the repo the commit / tag is for
        if (!CheckRepoTrailer(message, out var repo)) return PolicyDecision.Deny("The message must end with exactly one CF-Repo trailer.");
        if (!CanRequestInRepo(ctx.Policy!, requester, repo!)) return PolicyDecision.Deny("The requester has no role in this policy for the repo in the CF-Repo trailer.");

        // ensure every approval on at least one path through the tree is given
        if (!IsPathApproved(0, ctx.Policy!, ctx.Dokens!, repo!, new HashSet<string>())) return PolicyDecision.Deny("No approval path in this policy is fully approved.");

        approvers = ctx.Dokens;
        return PolicyDecision.Allow();
    }

    public PolicyDecision ValidateExecutor(ExecutorContext ctx)
    {
        // ensure the executor is one of the approvers
        if (FindDoken(approvers, ctx.Doken?.Payload.UserKey) is null) return PolicyDecision.Deny("The executor isn't one of this request's approvers.");

        return PolicyDecision.Allow();
    }

    // What an ssh key signs for git (PROTOCOL.sshsig). Strings are length-prefixed:
    // "SSHSIG", namespace "git", reserved "", hash algorithm "sha512", SHA-512 of the git object.
    private static bool IsSshSigningPayload(byte[] gitObject, byte[]? toSign)
    {
        var header = Encoding.ASCII.GetBytes("SSHSIG" + "\0\0\0\u0003git" + "\0\0\0\0" + "\0\0\0\u0006sha512" + "\0\0\0\u0040");
        return toSign is not null && Convert.ToHexString(toSign) == Convert.ToHexString(header) + Convert.ToHexString(SHA512.HashData(gitObject));
    }

    private static bool CheckUserKeyTrailer(string message, out string? userKey) => CheckTrailer(message, "CF-UserKey:", out userKey);

    private static bool CheckRepoTrailer(string message, out string? repo) => CheckTrailer(message, "CF-Repo:", out repo);

    // True if the message's last paragraph has exactly one of this trailer, with a value.
    private static bool CheckTrailer(string message, string key, out string? value)
    {
        value = null;
        var body = message.TrimEnd();
        var start = body.LastIndexOf("\n\n", StringComparison.Ordinal);
        if (start < 0) return false; // only a subject line

        foreach (var line in body[(start + 2)..].Split('\n'))
        {
            if (!line.StartsWith(key, StringComparison.OrdinalIgnoreCase)) continue;
            if (value is not null) return false; // repeated
            value = line[key.Length..].Trim();
        }
        return !string.IsNullOrEmpty(value);
    }

    private static Doken? FindDoken(IReadOnlyList<Doken>? dokens, string? userKey)
    {
        if (dokens is null || string.IsNullOrEmpty(userKey)) return null;
        foreach (var doken in dokens)
            if (doken.Payload.UserKey == userKey) return doken;
        return null;
    }

    // True if the requester has one of the policy's trigger roles (tr.1, tr.2, ...) that applies in this repo.
    private static bool CanRequestInRepo(Policy policy, Doken requester, string repo)
    {
        for (var i = 1; policy.Params.TryGetParameter<string>($"tr.{i}", out var role); i++)
            if (RoleApplies(role!, repo) && requester.Payload.RealmAccessRoleExists(role!)) return true;
        return false;
    }

    // True if some path from this step to Execute can be filled with a different approver for each approval.
    // t holds a (from, to) pair of bytes per link: see the bottom of PolicyFlow.cs. "used" is who has filled the steps so far.
    private bool IsPathApproved(byte step, Policy policy, IReadOnlyList<Doken> approvers, string repo, HashSet<string> used)
    {
        for (var i = 0; i + 1 < t.Length; i += 2)
        {
            if (t[i] != step) continue;
            var next = t[i + 1];
            if (next == 0) return true; // reached Execute

            if (!policy.Params.TryGetParameter<string>($"r.{next}", out var role) || !RoleApplies(role!, repo)) continue;
            foreach (var approver in approvers)
            {
                var userKey = approver.Payload.UserKey;
                if (string.IsNullOrEmpty(userKey) || !approver.Payload.RealmAccessRoleExists(role!) || !used.Add(userKey)) continue;
                if (IsPathApproved(next, policy, approvers, repo, used)) return true;
                used.Remove(userKey); // try someone else for this step
            }
        }
        return false;
    }

    // Role names are "repo::<repo>::<role>", or "g-repo::<role>" for any repo: see RoleScope in PolicyFlow.cs.
    private static bool RoleApplies(string role, string repo) =>
        role.StartsWith("g-repo::", StringComparison.Ordinal) || role.StartsWith($"repo::{repo}::", StringComparison.Ordinal);

    // Record structs, not record classes: those fail Forseti's IL vetter (UnresolvedTypeToken).
    public readonly record struct CommitMessage(string Tree, IReadOnlyList<string> Parents, string Author, string Committer, string Message);

    public readonly record struct TagMessage(string Object, string Type, string Tag, string Tagger, string Message);

    // Same bits as FlowAction, which the action param is set from (3 = both).
    public enum GitObjectType { Unknown = 0, Commit = 1, Tag = 2 }

    // Checks only the first header; the Deserialize functions validate the rest.
    private static GitObjectType GetGitObjectType(byte[] data)
    {
        var start = Encoding.ASCII.GetString(data, 0, Math.Min(data.Length, 7));
        if (start.StartsWith("tree ", StringComparison.Ordinal)) return GitObjectType.Commit;
        return start == "object " ? GitObjectType.Tag : GitObjectType.Unknown;
    }

    private static CommitMessage DeserializeCommitMessage(byte[] data)
    {
        var (headers, message) = SplitGitObject(data);
        var tree = TakeHeader(headers, "tree");
        var parents = new List<string>();
        while (headers.TryPeek(out var next) && next.StartsWith("parent ", StringComparison.Ordinal))
            parents.Add(TakeHeader(headers, "parent"));
        var commit = new CommitMessage(tree, parents, TakeHeader(headers, "author"), TakeHeader(headers, "committer"), message);
        return headers.Count == 0 ? commit : throw new FormatException($"Unexpected header: {headers.Peek()}");
    }

    private static TagMessage DeserializeTagMessage(byte[] data)
    {
        var (headers, message) = SplitGitObject(data);
        var tag = new TagMessage(TakeHeader(headers, "object"), TakeHeader(headers, "type"), TakeHeader(headers, "tag"), TakeHeader(headers, "tagger"), message);
        return headers.Count == 0 ? tag : throw new FormatException($"Unexpected header: {headers.Peek()}");
    }

    // Headers end at the first blank line; everything after it is the message.
    private static (Queue<string> Headers, string Message) SplitGitObject(byte[] data)
    {
        // Not a static field: that would need a static constructor, which Forseti forbids.
        var text = new UTF8Encoding(false, throwOnInvalidBytes: true).GetString(data);
        var end = text.IndexOf("\n\n", StringComparison.Ordinal);
        if (end < 0) throw new FormatException("Missing blank line after headers");
        return (new Queue<string>(text[..end].Split('\n')), text[(end + 2)..]);
    }

    private static string TakeHeader(Queue<string> headers, string name) =>
        headers.TryDequeue(out var line) && line.StartsWith(name + " ", StringComparison.Ordinal)
            ? line[(name.Length + 1)..]
            : throw new FormatException($"Expected '{name}' header");
}