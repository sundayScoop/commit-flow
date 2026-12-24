using System.Security.Cryptography;
using CommitFlow.Core;
using Cryptide.Models;
using Ork.Forseti.Sdk;
using static CommitFlow.Contract.Tests.ContractRunner;

namespace CommitFlow.Contract.Tests;

// CommitFlowPolicy writes a policy's params and the contract reads them, in different processes and with no shared code.
// These tests run one into the other.
public sealed class CommitFlowContractTests
{
    private const string Trailers = "CF-UserKey: dev\nCF-Repo: app";

    private static readonly Doken Dev = User("dev", "repo::app::developer");
    private static readonly Doken Qa = User("qa", "repo::app::qa");
    private static readonly Doken Lead = User("lead", "repo::app::lead");
    private static readonly Doken Security = User("security", "g-repo::security");

    [Fact]
    public void Contract_id_is_the_hash_of_the_source_as_checked_in()
    {
        var source = File.ReadAllBytes(Path.Combine(RepoRoot(), "src/CommitFlow.Contract/CommitFlowForsetiContract.cs"));

        Assert.DoesNotContain((byte)'\r', source); // see .gitattributes
        Assert.Equal(Convert.ToHexString(SHA512.HashData(source)), CommitFlowPolicy.CommitFlowContractId);
    }

    [Fact]
    public void Either_of_two_parallel_approvals_will_do()
    {
        AssertAllowed(Run(Flow(), Commit(), [Dev, Qa, Security], Dev));
        AssertAllowed(Run(Flow(), Commit(), [Dev, Lead, Security], Dev));
    }

    [Fact]
    public void Every_approval_on_a_path_is_needed()
    {
        AssertDenied("No approval path", Run(Flow(), Commit(), [Dev, Qa, Lead], Dev));
        AssertDenied("No approval path", Run(Flow(), Commit(), [Dev, Security], Dev));
    }

    [Fact]
    public void One_person_cant_give_two_approvals()
    {
        var both = User("both", "repo::app::qa", "g-repo::security");

        AssertDenied("No approval path", Run(Flow(), Commit(), [Dev, both], Dev));
        AssertAllowed(Run(Flow(), Commit(), [Dev, both, Security], Dev));
    }

    // Whoever has both roles is tried as qa first, and has to be moved to security.
    [Fact]
    public void People_are_matched_to_approvals_in_whatever_way_works()
    {
        var both = User("both", "repo::app::qa", "g-repo::security");

        AssertAllowed(Run(Flow(), Commit(), [Dev, both, Qa], Dev));
    }

    // As it works today: the requester isn't stopped from also giving one of the approvals.
    [Fact]
    public void Requester_can_give_an_approval_too()
    {
        var devAndQa = User("dev", "repo::app::developer", "repo::app::qa");

        AssertAllowed(Run(Flow(), Commit(), [devAndQa, Security], devAndQa));
    }

    [Fact]
    public void Requester_must_approve_and_have_a_connected_role()
    {
        AssertDenied("hasn't approved", Run(Flow(), Commit(), [Qa, Security], Qa));
        AssertDenied("no role in this policy", Run(Flow(), Commit(), [User("dev", "repo::app::intern"), Qa, Security], Qa));
    }

    [Fact]
    public void Roles_in_another_repo_dont_count()
    {
        var commit = Commit("Fix\n\nCF-UserKey: dev\nCF-Repo: other");

        AssertDenied("no role in this policy", Run(Flow(), commit, [Dev, Qa, Security], Dev));
    }

    [Fact]
    public void Executor_must_be_an_approver()
    {
        AssertDenied("executor", Run(Flow(), Commit(), [Dev, Qa, Security], User("other", "repo::app::developer")));
        AssertDenied("executor", Run(Flow(), Commit(), [], Dev));
    }

    [Theory]
    [InlineData("Fix")]
    [InlineData("Fix\n\nCF-UserKey: dev")]
    [InlineData("Fix\n\nCF-Repo: app")]
    [InlineData("Fix\n\nCF-UserKey: dev\nCF-UserKey: qa\nCF-Repo: app")]
    [InlineData("Fix\n\nCF-UserKey: dev\nCF-Repo: app\nCF-Repo: other")]
    [InlineData("Fix\n\nCF-UserKey: dev\nCF-Repo: app\n\nNot the last paragraph")]
    public void Message_must_end_with_one_of_each_trailer(string message) =>
        AssertDenied("must end with exactly one", Run(Flow(), Commit(message), [Dev, Qa, Security], Dev));

    [Fact]
    public void Only_the_approved_git_object_can_be_signed() =>
        AssertDenied("don't match", Run(Flow(), Commit(), [Dev, Qa, Security], Dev, SshSigningPayload(Commit("Other"))));

    [Theory]
    [InlineData("sign-commit", true, false)]
    [InlineData("sign-release-tag", false, true)]
    [InlineData("both", true, true)]
    public void Action_limits_what_can_be_signed(string action, bool commits, bool tags)
    {
        Assert.Equal(commits, Run(Flow(action), Commit(), [Dev, Qa, Security], Dev).Allowed);
        Assert.Equal(tags, Run(Flow(action), Tag(), [Dev, Qa, Security], Dev).Allowed);
    }

    // Known gaps: git writes these headers when merging a signed tag, and when i18n.commitEncoding is set.
    [Theory]
    [InlineData("mergetag object 2222222222222222222222222222222222222222")]
    [InlineData("encoding ISO-8859-1")]
    public void Commits_with_extra_headers_are_refused(string header) =>
        Assert.Throws<FormatException>(() => Run(Flow(), Commit(extraHeader: header), [Dev, Qa, Security], Dev));

    // developer requests; (qa or lead) and security approve.
    private static string Flow(string action = "sign-commit") => $$"""
        {
          "steps": [
            { "id": "request", "kind": "request", "action": "{{action}}" },
            { "id": "qa", "kind": "approval", "role": "qa", "scope": { "kind": "repo", "repoName": "app" } },
            { "id": "lead", "kind": "approval", "role": "lead", "scope": { "kind": "repo", "repoName": "app" } },
            { "id": "security", "kind": "approval", "role": "security", "scope": { "kind": "global" } },
            { "id": "execute", "kind": "execute" }
          ],
          "links": [
            { "from": "request", "to": "qa" },
            { "from": "request", "to": "lead" },
            { "from": "qa", "to": "security" },
            { "from": "lead", "to": "security" },
            { "from": "security", "to": "execute" }
          ],
          "triggerRoles": [{ "role": "developer", "scope": { "kind": "repo", "repoName": "app" } }]
        }
        """;

    private static string Commit(string message = "Fix\n\n" + Trailers, string? extraHeader = null) =>
        "tree 0000000000000000000000000000000000000000\n" +
        "parent 1111111111111111111111111111111111111111\n" +
        "author A <a@example.com> 1766000000 +0000\n" +
        "committer A <a@example.com> 1766000000 +0000\n" +
        (extraHeader is null ? "" : extraHeader + "\n") +
        $"\n{message}\n";

    private static string Tag() =>
        "object 1111111111111111111111111111111111111111\n" +
        "type commit\n" +
        "tag v1\n" +
        "tagger A <a@example.com> 1766000000 +0000\n" +
        $"\nRelease\n\n{Trailers}\n";

    private static void AssertAllowed(PolicyDecision decision) => Assert.True(decision.Allowed, decision.Error);

    private static void AssertDenied(string reason, PolicyDecision decision)
    {
        Assert.False(decision.Allowed);
        Assert.Contains(reason, decision.Error);
    }

    private static string RepoRoot()
    {
        var folder = new DirectoryInfo(AppContext.BaseDirectory);
        while (!File.Exists(Path.Combine(folder.FullName, "CommitFlow.slnx"))) folder = folder.Parent!;
        return folder.FullName;
    }
}
