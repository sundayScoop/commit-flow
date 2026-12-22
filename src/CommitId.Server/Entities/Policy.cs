namespace CommitId.Server.Entities;

/// <summary>What has to happen before someone holding a role may carry out an action.</summary>
public sealed class Policy
{
    public int Id { get; set; }

    /// <summary>The realm role it belongs to, e.g. "repo::commit-id::developer" or "g-repo::developer".</summary>
    public required string RoleOwner { get; set; }

    public required PolicyAction Action { get; set; }

    /// <summary>JSON describing the policy: its flow of steps and links.</summary>
    public required string Data { get; set; }

    public required PolicyStatus Status { get; set; }

    /// <summary>The TideCloak id of the user who added it.</summary>
    public required string AddedBy { get; set; }
}

public enum PolicyAction
{
    GitCommit,
    ReleaseTag,
}

public enum PolicyStatus
{
    Pending,
    Ready,
}
