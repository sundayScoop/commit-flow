using CommitFlow.Server.Data;
using CommitFlow.Server.Entities;
using Microsoft.EntityFrameworkCore;

namespace CommitFlow.Server.Services;

/// <summary>Stores and reads trigger flows. Everything else goes through this, never through DataContext.</summary>
public sealed class TriggerFlowService(DataContext db)
{
    public Task<List<TriggerFlow>> ListAsync(CancellationToken cancellationToken = default) =>
        db.TriggerFlows.AsNoTracking().OrderBy(triggerFlow => triggerFlow.Id).ToListAsync(cancellationToken);

    /// <summary>The trigger flow with this id, or null if there is none.</summary>
    public Task<TriggerFlow?> GetAsync(int id, CancellationToken cancellationToken = default) =>
        db.TriggerFlows.AsNoTracking().FirstOrDefaultAsync(triggerFlow => triggerFlow.Id == id, cancellationToken);

    /// <summary>Adds a trigger flow, pending, and returns it.</summary>
    public async Task<TriggerFlow> AddAsync(
        string name,
        TriggerFlowAction action,
        string data,
        string addedBy,
        CancellationToken cancellationToken = default)
    {
        var triggerFlow = new TriggerFlow
        {
            Name = name,
            Action = action,
            Data = data,
            Status = TriggerFlowStatus.Pending,
            AddedBy = addedBy,
        };
        db.TriggerFlows.Add(triggerFlow);
        await db.SaveChangesAsync(cancellationToken);
        return triggerFlow;
    }

    /// <summary>
    /// Replaces a ready trigger flow's data, which makes it pending. Returns it, or null if there is none or it's pending
    /// already.
    /// </summary>
    public async Task<TriggerFlow?> UpdateAsync(int id, string data, CancellationToken cancellationToken = default)
    {
        var triggerFlow = await db.TriggerFlows.FirstOrDefaultAsync(triggerFlow => triggerFlow.Id == id, cancellationToken);
        if (triggerFlow is not { Status: TriggerFlowStatus.Ready }) return null;

        triggerFlow.Data = data;
        triggerFlow.Status = TriggerFlowStatus.Pending;
        await db.SaveChangesAsync(cancellationToken);
        return triggerFlow;
    }
}
