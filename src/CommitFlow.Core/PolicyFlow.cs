using System.Text.Json;
using System.Text.Json.Serialization;

namespace CommitFlow.Core;

// A policy as drawn in the UI. Matches FlowData in triggerFlowsApi.ts.
public sealed record PolicyFlow(
    IReadOnlyList<FlowStep> Steps, IReadOnlyList<FlowLink> Links, IReadOnlyList<TriggerRole> TriggerRoles)
{
    // Throws if the JSON isn't a complete, valid flow.
    public static PolicyFlow Parse(string json)
    {
        var flow = JsonSerializer.Deserialize(json, PolicyFlowJson.Default.PolicyFlow)
            ?? throw new JsonException("The policy is empty.");
        flow.Check();
        return flow;
    }

    // The connected roles, by their names in TideCloak, e.g. "repo::commit-flow::developer".
    public IEnumerable<string> TriggerRealmRoles() => TriggerRoles.Select(role => role.Scope.RealmRole(role.Role));

    // How the encoding works is explained at the bottom of this file.
    public (List<(string Name, string Value)> Params, byte[] Tree) EncodeApprovals()
    {
        var approvals = Steps.OfType<ApprovalStep>().OrderBy(step => step.Id, StringComparer.Ordinal).ToList();

        // The request and Execute are both 0: nothing leads to the request, and Execute leads nowhere.
        var numbers = Steps.ToDictionary(step => step.Id, _ => (byte)0);
        for (var i = 0; i < approvals.Count; i++) numbers[approvals[i].Id] = checked((byte)(i + 1));

        var tree = Links.Select(link => (From: numbers[link.From], To: numbers[link.To]))
            .Order()
            .SelectMany(link => new[] { link.From, link.To })
            .ToArray();
        var @params = approvals
            .Select(approval => ($"r.{numbers[approval.Id]}", approval.Scope.RealmRole(approval.Role)))
            .ToList();
        return (@params, tree);
    }

    // The same rules as findProblems and checkLink in flow.ts. Anyone can call the API, so the UI's checks aren't enough.
    private void Check()
    {
        if (TriggerRoles.Count == 0) throw Invalid("no role is connected");
        if (Steps.OfType<RequestStep>().Count() != 1) throw Invalid("it needs exactly one request");
        if (Steps.OfType<ExecuteStep>().Count() != 1) throw Invalid("it needs exactly one Execute step");
        if (Steps.DistinctBy(step => step.Id).Count() != Steps.Count) throw Invalid("two steps have the same id");
        if (Links.Distinct().Count() != Links.Count) throw Invalid("two steps are linked twice");

        var steps = Steps.ToDictionary(step => step.Id);
        foreach (var link in Links)
        {
            if (!steps.TryGetValue(link.From, out var from) || !steps.TryGetValue(link.To, out var to))
                throw Invalid("a link is to or from a step that doesn't exist");
            if (from is ExecuteStep) throw Invalid("Execute leads to another step");
            if (to is RequestStep) throw Invalid("a step leads to the request");
        }

        foreach (var step in Steps)
        {
            if (step is not RequestStep && !Links.Any(link => link.To == step.Id))
                throw Invalid($"nothing leads to step {step.Id}");
            if (step is not ExecuteStep && !Links.Any(link => link.From == step.Id))
                throw Invalid($"step {step.Id} leads nowhere");
        }

        foreach (var link in Links)
        {
            if (LeadsTo(link.To, link.From, Links)) throw Invalid($"step {link.From} is in a loop");
            if (LeadsTo(link.From, link.To, Links.Where(other => other != link)))
                throw Invalid($"the link from {link.From} to {link.To} skips approvals");
        }

        static InvalidOperationException Invalid(string reason) => new($"The policy's flow isn't valid: {reason}.");
    }

    // Whether following links forward from one step reaches another.
    private static bool LeadsTo(string start, string target, IEnumerable<FlowLink> links)
    {
        var next = links.ToLookup(link => link.From, link => link.To);
        var seen = new HashSet<string>();
        var pending = new Stack<string>([start]);
        while (pending.TryPop(out var id))
        {
            if (id == target) return true;
            if (!seen.Add(id)) continue;
            foreach (var to in next[id]) pending.Push(to);
        }
        return false;
    }
}

public sealed record FlowLink(string From, string To);

// A role connected to the policy, in one place.
public sealed record TriggerRole(string Role, RoleScope Scope);

[JsonPolymorphic(TypeDiscriminatorPropertyName = "kind")]
[JsonDerivedType(typeof(RequestStep), "request")]
[JsonDerivedType(typeof(ApprovalStep), "approval")]
[JsonDerivedType(typeof(ExecuteStep), "execute")]
public abstract record FlowStep(string Id);

// Who can make it is in PolicyFlow.TriggerRoles.
public sealed record RequestStep(string Id, FlowAction Action) : FlowStep(Id);

public sealed record ApprovalStep(string Id, string Role, RoleScope Scope) : FlowStep(Id);

public sealed record ExecuteStep(string Id) : FlowStep(Id);

[JsonPolymorphic(TypeDiscriminatorPropertyName = "kind")]
[JsonDerivedType(typeof(RepoScope), "repo")]
[JsonDerivedType(typeof(GlobalScope), "global")]
public abstract record RoleScope
{
    // The role's name in TideCloak. Must match roleRealmName in role.ts.
    public abstract string RealmRole(string role);
}

public sealed record RepoScope(string RepoName) : RoleScope
{
    public override string RealmRole(string role) => $"repo::{RepoName}::{role}";
}

public sealed record GlobalScope : RoleScope
{
    public override string RealmRole(string role) => $"g-repo::{role}";
}

// One bit per action. The numbers are in signed policies: never change them.
[Flags]
[JsonConverter(typeof(JsonStringEnumConverter<FlowAction>))]
public enum FlowAction
{
    [JsonStringEnumMemberName("sign-commit")]
    SignCommit = 1,

    [JsonStringEnumMemberName("sign-release-tag")]
    SignReleaseTag = 2,

    [JsonStringEnumMemberName("both")]
    Both = SignCommit | SignReleaseTag,
}

[JsonSourceGenerationOptions(
    JsonSerializerDefaults.Web,
    AllowOutOfOrderMetadataProperties = true, // the UI doesn't always write "kind" first
    RespectRequiredConstructorParameters = true,
    RespectNullableAnnotations = true)]
[JsonSerializable(typeof(PolicyFlow))]
internal sealed partial class PolicyFlowJson : JsonSerializerContext;

// How the approvals are encoded (EncodeApprovals)
//
// The action is allowed once every approval on at least one path from the request to Execute is given. Take a policy
// that needs (qa OR lead) AND security:
//
//   Request ─┬─> qa ───┬─> security ──> Execute
//            └─> lead ─┘
//
// 1. Sort the approvals by id, and number them from 1. The ids are random, so the order is too:
//
//      1 = security, 2 = qa, 3 = lead
//
// 2. Tree has two bytes per link, sorted: the number it comes from, then the number it goes to. A 0 first is the
//    request, and a 0 second is Execute.
//
//      link   request>qa   request>lead   security>Execute   qa>security   lead>security
//      Tree   00 02        00 03          01 00              02 01         03 01
//
// 3. Params says which role each number is:
//
//      r.1 = g-repo::security
//      r.2 = repo::commit-flow::qa
//      r.3 = repo::commit-flow::lead
//
// To read it back, start at 0 and follow the links until one goes to 0: the numbers passed are the approvals one path
// needs. The same role twice on a path means two different people. No approval needed is 00 00, so an empty Tree is
// never valid.
