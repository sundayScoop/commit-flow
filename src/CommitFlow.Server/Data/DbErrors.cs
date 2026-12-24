using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace CommitFlow.Server.Data;

internal static class DbErrors
{
    // SQLITE_CONSTRAINT_UNIQUE: https://sqlite.org/rescode.html#constraint_unique
    private const int UniqueViolation = 2067;

    /// <summary>Was the save refused because a unique index has that value already?</summary>
    public static bool IsUniqueViolation(this DbUpdateException exception) =>
        exception.InnerException is SqliteException { SqliteExtendedErrorCode: UniqueViolation };
}
