using CommitId.Server.Data;
using CommitId.Server.Entities;
using Microsoft.EntityFrameworkCore;

namespace CommitId.Server.Services;

/// <summary>Stores and reads policies. Everything else goes through this, never through DataContext.</summary>
public sealed class PolicyService(DataContext db)
{
    public Task<List<Policy>> ListAsync(CancellationToken cancellationToken = default) =>
        db.Policies.AsNoTracking().OrderBy(policy => policy.Id).ToListAsync(cancellationToken);

    /// <summary>The policy with this id, or null if there is none.</summary>
    public Task<Policy?> GetAsync(int id, CancellationToken cancellationToken = default) =>
        db.Policies.AsNoTracking().FirstOrDefaultAsync(policy => policy.Id == id, cancellationToken);

    /// <summary>Adds a policy, pending, and returns it, or null if the role has one for that action already.</summary>
    public async Task<Policy?> AddAsync(
        string roleOwner,
        PolicyAction action,
        string data,
        string addedBy,
        CancellationToken cancellationToken = default)
    {
        var policy = new Policy
        {
            RoleOwner = roleOwner,
            Action = action,
            Data = data,
            Status = PolicyStatus.Pending,
            AddedBy = addedBy,
        };
        db.Policies.Add(policy);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            return null;
        }

        return policy;
    }

    /// <summary>Replaces a policy's data, which makes it pending. Returns it, or null if there is none.</summary>
    public async Task<Policy?> UpdateAsync(int id, string data, CancellationToken cancellationToken = default)
    {
        var policy = await db.Policies.FirstOrDefaultAsync(policy => policy.Id == id, cancellationToken);
        if (policy is null) return null;

        policy.Data = data;
        policy.Status = PolicyStatus.Pending;
        await db.SaveChangesAsync(cancellationToken);
        return policy;
    }
}
