namespace CommitFlow.Server.Entities;

/// <summary>A Git repository Commit Flow knows about.</summary>
public sealed class Repo
{
    public int Id { get; set; }

    public required string Name { get; set; }

    public required string Url { get; set; }
}
