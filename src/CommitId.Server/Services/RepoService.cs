using CommitId.Server.Data;
using CommitId.Server.Entities;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace CommitId.Server.Services;

/// <summary>Stores and reads Git repositories. Everything else goes through this, never through DataContext.</summary>
public sealed class RepoService(DataContext db)
{
    public Task<List<Repo>> ListAsync(CancellationToken cancellationToken = default) =>
        db.Repos.AsNoTracking().OrderBy(repo => repo.Name).ToListAsync(cancellationToken);

    /// <summary>Adds a repo and returns it, or null if there is one with that name already.</summary>
    public async Task<Repo?> AddAsync(string name, string url, CancellationToken cancellationToken = default)
    {
        var repo = new Repo { Name = name, Url = url };
        db.Repos.Add(repo);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (ex.InnerException is SqliteException { SqliteExtendedErrorCode: UniqueViolation })
        {
            return null;
        }

        return repo;
    }

    // SQLITE_CONSTRAINT_UNIQUE: https://sqlite.org/rescode.html#constraint_unique
    private const int UniqueViolation = 2067;
}
