namespace CommitFlow.Server.Entities;

/// <summary>What has to happen before someone holding a connected role may carry out an action.</summary>
public sealed class TriggerFlow
{
    public int Id { get; set; }

    public required string Name { get; set; }

    public required TriggerFlowAction Action { get; set; }

    /// <summary>The steps, links and connected roles, as JSON (PolicyFlow in CommitFlow.Core reads it).</summary>
    public required string Data { get; set; }

    public required TriggerFlowStatus Status { get; set; }

    /// <summary>The TideCloak id of the user who added it.</summary>
    public required string AddedBy { get; set; }
}

// One bit per action, so a trigger flow can be for several.
[Flags]
public enum TriggerFlowAction
{
    GitCommit = 1,
    ReleaseTag = 2,
    Both = GitCommit | ReleaseTag,
}

public enum TriggerFlowStatus
{
    Pending,
    Ready,
}
