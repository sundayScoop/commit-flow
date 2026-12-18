using System.Security.Cryptography;

namespace CommitId.Core.Hashing;

public enum HashAlgorithmKind
{
    Sha256,
    Sha512,
}

/// <summary>Example service: lives in Core, is registered in DI by the CLI, and is used by the hash command.</summary>
public sealed class FileHasher
{
    public async Task<string> HashAsync(FileInfo file, HashAlgorithmKind algorithm, CancellationToken cancellationToken = default)
    {
        await using var stream = file.OpenRead();

        byte[] hash = algorithm switch
        {
            HashAlgorithmKind.Sha256 => await SHA256.HashDataAsync(stream, cancellationToken),
            HashAlgorithmKind.Sha512 => await SHA512.HashDataAsync(stream, cancellationToken),
            _ => throw new ArgumentOutOfRangeException(nameof(algorithm), algorithm, null),
        };

        return Convert.ToHexStringLower(hash);
    }
}
