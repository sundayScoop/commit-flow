# Commit Flow

Link git commits to a verifiable TideCloak identity.

## Getting started

```sh
docker compose up --build
```

Open http://localhost:5092 and follow the setup page. For development only.

## Architecture

```mermaid
flowchart LR
    git[Git] -. "signs commits (planned)" .-> cli[Commit Flow CLI]
    cli -- "opens the login page" --> ui

    subgraph browser[Browser]
        ui[React UI]
        enclave[Tide enclave]
    end

    subgraph compose[Docker Compose]
        server[Commit Flow server<br/>.NET, Asgard]
        db[(SQLite)]
        tidecloak[TideCloak<br/>users, roles, approvals]
    end

    tide[Tide network]

    ui -- "repos, trigger flows" --> server
    ui -- "sign in, manage access" --> tidecloak
    ui -- "asks to approve" --> enclave
    enclave -- "signs" --> tide
    server --> db
    server -- "mTLS" --> tidecloak
    tidecloak -- "license, keys, signatures" --> tide
```

## Finding your way around

| Folder | What's there |
| --- | --- |
| `src/CommitFlow.Server` | The API, which also serves the UI. `Setup/` is first-time setup. |
| `src/CommitFlow.Server.Ui` | The React UI. Its [README](src/CommitFlow.Server.Ui/src/README.md) explains the layers and has recipes for common changes. |
| `src/CommitFlow.Core` | Trigger flows as Tide policies: `PolicyFlow.cs` reads and encodes a flow, `CommitFlowPolicy.cs` makes the policy. |
| `src/CommitFlow.Contract` | The contract the Tide network runs to check a signing request against its policy: see [The contract](#the-contract). |
| `src/CommitFlow.Cli` | The `commitflow` command. |
| `importConfigs`, `docker` | The TideCloak realm that development starts with, and its image. |

### First-time setup

The server needs a TideCloak config that doesn't exist until the realm has a Tide license. So `Program.cs` first runs a
smaller server (`Setup/SetupHost.cs`), with only the setup page. When that finishes, it saves the config and the app starts
in the same process.

| File in `Setup/` | What it does |
| --- | --- |
| `SetupApi.cs` | The endpoints, and who may call them. |
| `SetupService.cs` | The steps, and which one is next. It works that out from TideCloak, so setup can stop at any point and carry on. |
| `RealmGovernance.cs` | Turning on IGA (approvals for privileged changes), and approving what setup itself causes. |
| `TideCloakAdmin.cs` | The HTTP client for TideCloak's admin API. The development URL and password are here. |
| `SetupFiles.cs` | The files setup leaves in the working directory. |

The last step, approving the server's certificate, happens in the running app: `setup/ApproveServerStep.tsx` in the UI.

### The contract

`CommitFlowForsetiContract.cs` runs on the Tide network's nodes (orks), not in the server. Each policy names it by id.

- **Any edit changes its id**, even to a comment: the id is the hash of the file. The changed contract has to be deployed
  to the orks before policies made with the new id work. Nothing in this repo deploys it.
- **It has to stand alone.** The orks compile that one file, so it can't use other code from this repo. They also reject
  some C#, such as static constructors and record classes; the tests don't check for that.
- **It reads what `CommitFlowPolicy.cs` and `PolicyFlow.cs` write.** Change them together. The bottom of `PolicyFlow.cs`
  explains the encoding.

The CLI's `ssh-keygen` command, which will ask for signatures, isn't implemented yet. The contract expects it to end the
message with a `CF-UserKey` and a `CF-Repo` trailer, and to send the git object as the request's data and the SSH signing
payload as its dynamic data.

Building the contract and its tests needs the unpublished `ork` repo, built, at `../project/ork`. So does building the whole
solution (`CommitFlow.slnx`). The server, the CLI and Docker don't need it.

### Checks

```sh
dotnet test tests/CommitFlow.Server.Tests              # also builds the server and the UI
dotnet test tests/CommitFlow.Contract.Tests            # needs the ork repo: see above
npm run lint --prefix src/CommitFlow.Server.Ui
```

The server's tests use a fake TideCloak (`FakeTideCloak.cs`), so they need nothing running.
