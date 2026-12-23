using System.Text.Json;
using System.Text.Json.Serialization;

namespace CommitId.Core;

// A policy as drawn in the UI. Matches PolicyFlow in policyFlow.ts.
public sealed record PolicyFlow(IReadOnlyList<FlowStep> Steps, IReadOnlyList<FlowLink> Links)
{
    // Leaves out the request's link to Execute.
    public IReadOnlyList<FlowLink> Links { get; } =
        [.. Links.Where(link => Steps.Any(step => step.Id == link.From && step is (ApprovalStep or AndStep or OrStep)))];

    public static PolicyFlow Parse(string json) =>
        JsonSerializer.Deserialize(json, PolicyFlowJson.Default.PolicyFlow)
            ?? throw new JsonException("The policy is empty.");

    // How the encoding works is explained at the bottom of this file.
    public (List<(string Name, string Value)> Params, byte[] Tree) EncodeApprovals()
    {
        var steps = Steps.Where(step => step is ApprovalStep or AndStep or OrStep)
            .OrderBy(step => step.Id, StringComparer.Ordinal)
            .ToList();
        var execute = Steps.OfType<ExecuteStep>().Single();
        CheckTree(steps, execute);

        var numbers = steps.Select((step, index) => (step.Id, Number: checked((byte)(index + 1))))
            .ToDictionary(step => step.Id, step => step.Number);
        numbers.Add(execute.Id, 0);

        var tree = steps.Select(step => numbers[Links.Single(link => link.From == step.Id).To]).ToArray();
        var @params = steps.Select(step => step switch
        {
            ApprovalStep approval => ($"r.{numbers[step.Id]}", approval.Scope.RealmRole(approval.Role)),
            AndStep => ($"g.{numbers[step.Id]}", "a"),
            _ => ($"g.{numbers[step.Id]}", "o"),
        }).ToList();
        return (@params, tree);
    }

    // Anyone can call the API, so the UI's checks aren't enough: an AND gate with no inputs would need no approvals.
    private void CheckTree(IReadOnlyList<FlowStep> steps, ExecuteStep execute)
    {
        var next = new Dictionary<string, FlowStep>(); // the step each one leads to, by id
        foreach (var step in steps)
        {
            var links = Links.Where(link => link.From == step.Id).ToList();
            if (links.Count != 1) throw Invalid($"step {step.Id} leads to {links.Count} steps, not one");

            next[step.Id] = Steps.SingleOrDefault(to => to.Id == links[0].To) is { } to and (AndStep or OrStep or ExecuteStep)
                ? to
                : throw Invalid($"step {step.Id} doesn't lead to a gate or Execute");
        }

        if (next.Values.Count(to => to == execute) > 1) throw Invalid("more than one step leads to Execute");

        foreach (var step in steps)
        {
            if (step is AndStep or OrStep && next.Values.Count(to => to == step) < 2)
                throw Invalid($"gate {step.Id} has fewer than two inputs");

            // More moves than steps means a loop.
            var at = step;
            for (var moves = 0; at != execute; moves++)
            {
                if (moves == steps.Count) throw Invalid($"step {step.Id} leads to a loop");
                at = next[at.Id];
            }
        }

        static InvalidOperationException Invalid(string reason) => new($"The policy's approvals aren't valid: {reason}.");
    }
}

public sealed record FlowLink(string From, string To, string Input);

[JsonPolymorphic(TypeDiscriminatorPropertyName = "kind")]
[JsonDerivedType(typeof(RequestStep), "request")]
[JsonDerivedType(typeof(ApprovalStep), "approval")]
[JsonDerivedType(typeof(AndStep), "and")]
[JsonDerivedType(typeof(OrStep), "or")]
[JsonDerivedType(typeof(ExecuteStep), "execute")]
public abstract record FlowStep(string Id);

public sealed record RequestStep(string Id, string Role, RoleScope Scope, FlowAction Action) : FlowStep(Id);

public sealed record ApprovalStep(string Id, string Role, RoleScope Scope) : FlowStep(Id);

// "Require All" in the UI.
public sealed record AndStep(string Id) : FlowStep(Id);

// "Require Any" in the UI.
public sealed record OrStep(string Id) : FlowStep(Id);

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

// The numbers are in signed policies: never change them.
[JsonConverter(typeof(JsonStringEnumConverter<FlowAction>))]
public enum FlowAction
{
    [JsonStringEnumMemberName("sign-commit")]
    SignCommit = 1,

    [JsonStringEnumMemberName("sign-release-tag")]
    SignReleaseTag = 2,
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
// Take a policy that needs (qa AND lead) OR security:
//
//   qa ───┐
//   lead ─┴─> AND ─┐
//   security ──────┴─> OR ──> Execute
//
// 1. Sort the approvals and gates by id, and number them from 1. The ids are random, so the order is too:
//
//      1 = qa, 2 = OR, 3 = security, 4 = AND, 5 = lead
//
// 2. Tree has one byte per step, in that order: the number of the gate it leads to, or 0 for Execute.
//
//      step   1   2   3   4   5
//      Tree  04  00  02  02  04
//
// 3. Params says what each number is: a role ("r.N"), or a gate ("g.N") that is "a" for AND or "o" for OR.
//
//      r.1 = repo::commit-id::qa
//      g.2 = o
//      r.3 = g-repo::security
//      g.4 = a
//      r.5 = repo::commit-id::lead
//
// To read it back, start at the step whose byte is 0. If it's a gate, the steps holding its number are its inputs:
// AND needs all of them, OR any one. Repeat for each input that is a gate. An empty Tree means no approval is needed.
