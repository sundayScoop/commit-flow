using System.Text.Json.Serialization;
using CommitFlow.Server;
using CommitFlow.Server.Data;
using CommitFlow.Server.Setup;
using Tide.Asgard.AspNetCore.Authentication;
using Tide.Asgard.AspNetCore.Authentication.SetupHelpers;

// The first time, run the setup page: it makes the config the app needs to start.
var setupFiles = new SetupFiles(Directory.GetCurrentDirectory());
if (!setupFiles.Exist) await SetupHost.RunAsync(args, setupFiles);
if (!setupFiles.Exist) return; // stopped before setup was finished

var builder = WebApplication.CreateBuilder(args);
builder.Configuration.AddJsonFile(setupFiles.Server);

builder.AddAsgard(opts =>
    {
        if (builder.Environment.IsDevelopment())
        {
            // Local TideCloak runs over plain http; everywhere else the metadata must come over https.
            opts.RequireHttpsMetadata = false;
        }
    })
    .RequireTokenBinding(opts =>
    {
        opts.SupportBindings = Binding.DPoP;
    });

builder.Services.AddScoped<TidecloakPolicyProvider>();
builder.Services.AddProblemDetails(); // required by UseExceptionHandler

builder.AddDatabase();

builder.Services.AddAuthorization();
builder.Services.AddControllers()
    // Enums travel by name, e.g. "GitCommit".
    .AddJsonOptions(opts => opts.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false)));

var app = builder.Build();

app.MigrateDatabase();

app.UseExceptionHandler(); // required by Asgard, which reports its errors through it
app.UseTide_over_DPoP(builder.Configuration, "commitflow-http-ui"); 

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.MapSetupStatus();
app.MapGet("/tidecloak.json", () => Results.File(setupFiles.Ui, "application/json"));
app.MapUi();

app.Run();
