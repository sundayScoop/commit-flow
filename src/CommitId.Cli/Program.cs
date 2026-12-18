using System.CommandLine;
using CommitId.Cli.Commands;
using CommitId.Cli.Commands.Auth;
using CommitId.Cli.Configuration;
using CommitId.Core.Hashing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

var builder = Host.CreateApplicationBuilder(new HostApplicationBuilderSettings
{
    // args are deliberately not passed to the host: System.CommandLine owns them,
    // and the host's command-line config provider would read options as config keys.
    // Resolve appsettings.json next to the binary, not the caller's working directory.
    ContentRootPath = AppContext.BaseDirectory,
});

// stdout belongs to the command's output (Git reads it when this runs as its signing program),
// so all log output goes to stderr.
builder.Logging.ClearProviders();
builder.Logging.AddConsole(o => o.LogToStandardErrorThreshold = LogLevel.Trace);

builder.Services.AddSingleton<FileHasher>();
builder.Services.AddSingleton<UserConfigStore>();

// The host supplies configuration, logging and DI only. It is never started:
// a CLI runs one command and exits.
using var host = builder.Build();

var rootCommand = new RootCommand("Keyless Git signing provider")
{
    Subcommands =
    {
        new AuthCommand(host.Services),
        new SSHKeyGenWrapper()
    },
};

return await rootCommand.Parse(args).InvokeAsync();
