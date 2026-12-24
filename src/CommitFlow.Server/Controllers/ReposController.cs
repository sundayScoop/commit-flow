using CommitFlow.Server.Entities;
using CommitFlow.Server.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CommitFlow.Server.Controllers;

[ApiController]
[Authorize]
[Route("api/repos")]
public sealed class ReposController(RepoService repos) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<Repo>>> List(CancellationToken cancellationToken) =>
        await repos.ListAsync(cancellationToken);

    [HttpPost]
    public async Task<ActionResult<Repo>> Add(AddRepoRequest request, CancellationToken cancellationToken)
    {
        var repo = await repos.AddAsync(request.Name, request.Url, cancellationToken);
        return repo is null ? Conflict() : StatusCode(StatusCodes.Status201Created, repo);
    }
}

public sealed record AddRepoRequest(string Name, string Url);
