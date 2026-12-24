using System.CommandLine;
using System.Diagnostics;
using CommitFlow.Cli.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace CommitFlow.Cli.Commands.Auth;

/// <summary>
///   commitflow auth login [--url https://commitflow.example.com [--save-url]]
///   1. --url given? Use it for this run (and save it if --save-url is given).
///      Otherwise: is a server URL saved? If not, ask for it and save it.
///   2. Open the browser at {server}/login.
/// </summary>
internal sealed class AuthLoginCommand : Command
{
    private readonly IServiceProvider _serviceProvider;

    private readonly Option<string> _urlOption = new("--url")
    {
        Description = "Commit Flow server URL to use instead of the saved one, e.g. https://commitflow.example.com",
        HelpName = "url",
    };

    private readonly Option<bool> _saveUrlOption = new("--save-url")
    {
        Description = "Save the --url value as the server URL for later runs",
    };

    public AuthLoginCommand(IServiceProvider serviceProvider) : base("login", "Sign in to your Commit Flow Service")
    {
        _serviceProvider = serviceProvider;

        // Reject an invalid --url while parsing, so the error comes with the command's help.
        _urlOption.Validators.Add(result =>
        {
            var value = result.GetValueOrDefault<string>();
            if (value is not null && TryNormalizeServerUrl(value) is null)
            {
                result.AddError($"'{value}' is not a valid server URL. Give the full URL, e.g. https://commitflow.example.com");
            }
        });

        // --save-url only means something together with --url.
        Validators.Add(result =>
        {
            if (result.GetValue(_saveUrlOption) && result.GetResult(_urlOption) is null)
            {
                result.AddError("--save-url needs --url, e.g. --url https://commitflow.example.com --save-url");
            }
        });

        Options.Add(_urlOption);
        Options.Add(_saveUrlOption);
        SetAction(Execute);
    }

    private int Execute(ParseResult parseResult)
    {
        var configStore = _serviceProvider.GetRequiredService<UserConfigStore>();
        UserConfig config;
        try
        {
            config = configStore.Load();
        }
        catch (InvalidOperationException ex)
        {
            Console.Error.WriteLine($"auth login: {ex.Message}");
            return 1;
        }

        // --url wins over the saved URL; with neither, ask.
        string? server;
        bool save;
        if (parseResult.GetValue(_urlOption) is { } urlOption)
        {
            server = TryNormalizeServerUrl(urlOption); // never null here: the parser already validated it
            save = parseResult.GetValue(_saveUrlOption);
        }
        else if (!string.IsNullOrEmpty(config.Server))
        {
            server = config.Server;
            save = false;
        }
        else
        {
            server = PromptForServerUrl();
            if (server is null)
            {
                Console.Error.WriteLine("auth login: no Commit Flow server URL given");
                return 1;
            }

            save = true; // first run: remember the answer
        }

        if (save && server != config.Server)
        {
            config.Server = server;
            configStore.Save(config);
            Console.Error.WriteLine($"Saved server URL {server} to {configStore.ConfigFilePath}");
        }

        var loginUrl = $"{server}/login";
        Console.Error.WriteLine($"Opening {loginUrl} in your browser");

        if (!TryOpenBrowser(loginUrl))
        {
            Console.Error.WriteLine($"Could not open a browser. Open this URL yourself:{Environment.NewLine}  {loginUrl}");
        }

        return 0;
    }

    /// <summary>Asks for the server URL until a valid one is given. Null if input ends (Ctrl+D, or stdin isn't a terminal).</summary>
    private static string? PromptForServerUrl()
    {
        while (true)
        {
            // Prompts go to stderr: stdout is kept for command output.
            Console.Error.Write("Commit Flow server URL (e.g. https://commitflow.example.com): ");
            var input = Console.ReadLine();
            if (input is null)
            {
                Console.Error.WriteLine();
                return null;
            }

            input = input.Trim();
            if (input.Length == 0)
            {
                continue;
            }

            if (TryNormalizeServerUrl(input) is { } server)
            {
                return server;
            }

            Console.Error.WriteLine($"'{input}' is not a valid server URL. Give the full URL, including http:// or https://");
        }
    }

    /// <summary>
    /// Accepts only a full http:// or https:// URL (http so http://localhost:5000 works for local development).
    /// Returns it without a trailing slash, or null if it isn't a valid server URL.
    /// </summary>
    private static string? TryNormalizeServerUrl(string input)
    {
        if (!Uri.TryCreate(input.Trim(), UriKind.Absolute, out var uri)
            || (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp)
            || uri.Host.Length == 0
            || uri.Query.Length > 0
            || uri.Fragment.Length > 0)
        {
            return null;
        }

        return uri.GetLeftPart(UriPartial.Path).TrimEnd('/');
    }

    private static bool TryOpenBrowser(string url)
    {
        try
        {
            // Windows: the default browser. macOS: open. Linux: xdg-open.
            Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
            return true;
        }
        catch (Exception)
        {
            return false;
        }
    }
}
