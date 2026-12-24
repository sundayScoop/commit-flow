using System.Text.Json.Serialization;
using CommitFlow.Server.Data;
using Tide.Asgard.AspNetCore.Authentication;
using Tide.Asgard.AspNetCore.Authentication.SetupHelpers;

var builder = WebApplication.CreateBuilder(args);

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

// Host the React app (CommitFlow.Server.Ui), whose build output arrives here as static web assets.
app.UseDefaultFiles();                   // "/" serves index.html
app.MapStaticAssets();                   // the built files: index.html, assets/*, silent-check-sso.html, tidecloak.json
app.MapFallbackToFile("/index.html");    // any other page path (e.g. /login, opened by `commitflow auth login`) loads the app

app.Run();
