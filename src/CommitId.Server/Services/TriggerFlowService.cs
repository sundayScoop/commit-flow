using CommitId.Server.Data;
using CommitId.Server.Entities;
using Microsoft.EntityFrameworkCore;

namespace CommitId.Server.Services;

/// <summary>Stores and reads trigger flows. Everything else goes through this, never through DataContext.</summary>
public sealed class TriggerFlowService(DataContext db)
{
    public Task<List<TriggerFlow>> ListAsync(CancellationToken cancellationToken = default) =>
        db.TriggerFlows.AsNoTracking().OrderBy(triggerFlow => triggerFlow.Id).ToListAsync(cancellationToken);

    /// <summary>The trigger flow with this id, or null if there is none.</summary>
    public Task<TriggerFlow?> GetAsync(int id, CancellationToken cancellationToken = default) =>
        db.TriggerFlows.AsNoTracking().FirstOrDefaultAsync(triggerFlow => triggerFlow.Id == id, cancellationToken);

    /// <summary>Adds a trigger flow, pending, and returns it, or null if the role has one for that action already.</summary>
    public async Task<TriggerFlow?> AddAsync(
        string roleOwner,
        TriggerFlowAction action,
        string data,
        string addedBy,
        CancellationToken cancellationToken = default)
    {
        var triggerFlow = new TriggerFlow
        {
            RoleOwner = roleOwner,
            Action = action,
            Data = data,
            Status = TriggerFlowStatus.Pending,
            AddedBy = addedBy,
        };
        db.TriggerFlows.Add(triggerFlow);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            return null;
        }

        return triggerFlow;
    }

    /// <summary>Replaces a trigger flow's data, which makes it pending. Returns it, or null if there is none.</summary>
    public async Task<TriggerFlow?> UpdateAsync(int id, string data, CancellationToken cancellationToken = default)
    {
        var triggerFlow = await db.TriggerFlows.FirstOrDefaultAsync(triggerFlow => triggerFlow.Id == id, cancellationToken);
        if (triggerFlow is null) return null;

        triggerFlow.Data = data;
        triggerFlow.Status = TriggerFlowStatus.Pending;
        await db.SaveChangesAsync(cancellationToken);
        return triggerFlow;
    }
}
