using System.CommandLine;

namespace CommitId.Cli.Commands.Auth;


internal sealed class AuthCommand : Command
{
    public AuthCommand(IServiceProvider serviceProvider) : base("auth", "Authenticate to your Commit ID Service")
    {
        Subcommands.Add(new AuthLoginCommand(serviceProvider));
    }
}

