using System.CommandLine;

namespace CommitId.Cli.Commands;

/// <summary>
/// Stands in for ssh-keygen as Git's SSH signing program (gpg.ssh.program).
/// It accepts the arguments Git passes, but nothing is implemented yet: every call fails.
///
///   commitid ssh-keygen -Y sign -n git -f ~/.ssh/key.pub /tmp/.git_signing_buffer_tmpXXXXXX
///   commitid ssh-keygen -Y find-principals -f ~/.ssh/allowed_signers -s /tmp/.git_vtag_tmpXXXXXX -Overify-time=20261215170002
///   commitid ssh-keygen -Y verify -n git -f ~/.ssh/allowed_signers -I user@example.com -s /tmp/.git_vtag_tmpXXXXXX -Overify-time=20261215170002
///   commitid ssh-keygen -Y check-novalidate -n git -s /tmp/.git_vtag_tmpXXXXXX -Overify-time=20261215170002
///
/// What Git expects from each operation:
///   sign              write the signature to &lt;file&gt;.sig and exit 0 (Git does not read stdout)
///   find-principals   print the names in the allowed signers file that own the signature's key, one per line
///   verify            check the signature against the data on stdin, then print: Good "git" signature for &lt;name&gt; ...
///   check-novalidate  check the signature against the data on stdin, without looking up who signed
/// </summary>
internal sealed class SSHKeyGenWrapper : Command
{
    private readonly Option<string> _operationOption = new Option<string>("-Y")
    {
        Description = "The operation Git asks for",
        HelpName = "operation",
        Required = true,
    }.AcceptOnlyFromAmong("sign", "find-principals", "verify", "check-novalidate");

    private readonly Option<string> _namespaceOption = new("-n")
    {
        Description = "Signature namespace (Git always passes \"git\")",
        HelpName = "namespace",
    };

    private readonly Option<FileInfo> _keyFileOption = new Option<FileInfo>("-f")
    {
        Description = "sign: the signing key (user.signingkey). find-principals, verify: the allowed signers file",
        HelpName = "file",
    }.AcceptExistingOnly();

    private readonly Option<FileInfo> _signatureFileOption = new Option<FileInfo>("-s")
    {
        Description = "The signature to check",
        HelpName = "signature_file",
    }.AcceptExistingOnly();

    private readonly Option<string> _principalOption = new("-I")
    {
        Description = "verify: the signer to check for, as found by find-principals",
        HelpName = "signer_identity",
    };

    private readonly Option<FileInfo> _revocationFileOption = new Option<FileInfo>("-r")
    {
        Description = "verify: file listing revoked keys (only passed when gpg.ssh.revocationFile is set)",
        HelpName = "revocation_file",
    }.AcceptExistingOnly();

    private readonly Option<string[]> _extraOptionsOption = new("-O")
    {
        Description = "Extra setting, such as verify-time=YYYYMMDDHHMMSS (Git passes the commit's time)",
        HelpName = "option",
    };

    private readonly Argument<FileInfo> _dataFileArgument = new Argument<FileInfo>("file")
    {
        Description = "sign: the file holding the data to sign",
        Arity = ArgumentArity.ZeroOrOne,
    }.AcceptExistingOnly();

    public SSHKeyGenWrapper() : base("ssh-keygen", "Stand in for ssh-keygen when Git signs or checks commits (not implemented)")
    {
        Options.Add(_operationOption);
        Options.Add(_namespaceOption);
        Options.Add(_keyFileOption);
        Options.Add(_signatureFileOption);
        Options.Add(_principalOption);
        Options.Add(_revocationFileOption);
        Options.Add(_extraOptionsOption);
        Arguments.Add(_dataFileArgument);
        SetAction(Execute);
    }

    private int Execute(ParseResult parseResult)
    {
        // Not implemented: no signing or checking happens yet, so Git sees every call fail.
        return 1;
    }
}
