using CommitFlow.Server.Services;
using Microsoft.EntityFrameworkCore;

namespace CommitFlow.Server.Data;

/// <summary>Wires up the database and its services, so Program.cs never touches DataContext.</summary>
internal static class DatabaseSetup
{
    public static void AddDatabase(this WebApplicationBuilder builder)
    {
        var connectionString = builder.Configuration.GetConnectionString("CommitFlow")
            ?? throw new InvalidOperationException("Connection string 'CommitFlow' is missing from the configuration.");

        builder.Services.AddDbContext<DataContext>(options => options.UseSqlite(connectionString));
        builder.Services.AddScoped(services => new RepoService(services.GetRequiredService<DataContext>()));
        builder.Services.AddScoped(services => new TriggerFlowService(services.GetRequiredService<DataContext>()));
    }

    /// <summary>Creates the database if there is none, and applies any migrations it is missing.</summary>
    public static void MigrateDatabase(this WebApplication app)
    {
        using var scope = app.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<DataContext>().Database.Migrate();
    }
}
