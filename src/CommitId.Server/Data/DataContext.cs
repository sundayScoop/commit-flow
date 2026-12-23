using CommitId.Server.Entities;
using Microsoft.EntityFrameworkCore;

namespace CommitId.Server.Data;

/// <summary>
/// The SQLite database. Use it only inside a service class (e.g. RepoService): endpoints and other code take the
/// service instead.
/// </summary>
public sealed class DataContext(DbContextOptions<DataContext> options) : DbContext(options)
{
    public DbSet<Repo> Repos => Set<Repo>();

    public DbSet<TriggerFlow> TriggerFlows => Set<TriggerFlow>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Repo>(repo =>
        {
            repo.ToTable("repos");
            repo.HasIndex(r => r.Name).IsUnique();
        });

        modelBuilder.Entity<TriggerFlow>(triggerFlow =>
        {
            triggerFlow.ToTable("TriggerFlows");
            triggerFlow.HasIndex(p => new { p.RoleOwner, p.Action }).IsUnique();
            triggerFlow.Property(p => p.Action).HasConversion<string>();
            triggerFlow.Property(p => p.Status).HasConversion<string>();
        });
    }
}
