using System.CommandLine;

namespace CommitFlow.Cli.Commands.Auth;


internal sealed class AuthCommand : Command
{
    public AuthCommand(IServiceProvider serviceProvider) : base("auth", "Authenticate to your Commit Flow Service")
    {
        Subcommands.Add(new AuthLoginCommand(serviceProvider));
    }
}

