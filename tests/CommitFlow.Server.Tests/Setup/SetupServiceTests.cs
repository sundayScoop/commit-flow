using CommitFlow.Server.Setup;
using Microsoft.Extensions.Logging.Abstractions;

namespace CommitFlow.Server.Tests.Setup;

// Setup can stop at any point, and has to carry on from what TideCloak has. Every attempt here is a new SetupService, as
// after a restart: nothing may depend on what the last one had in memory.
public sealed class SetupServiceTests : IDisposable
{
    private const int MoreThanAllRequests = 200;

    private readonly DirectoryInfo directory = Directory.CreateTempSubdirectory("commitflow-tests-");
    private readonly SetupFiles files;
    private readonly FakeTideCloak tideCloak = new();

    public SetupServiceTests() => files = new SetupFiles(directory.FullName);

    public void Dispose() => directory.Delete(recursive: true);

    [Fact]
    public async Task Goes_through_the_steps_in_order()
    {
        Assert.Equal(SetupStep.License, await NewSetup().GetStepAsync());
        await NewSetup().GetLicenseAsync("someone@example.com");
        Assert.Equal(SetupStep.LinkAccount, await NewSetup().GetStepAsync());
        tideCloak.IsLinked = true;
        Assert.Equal(SetupStep.Finish, await NewSetup().GetStepAsync());

        await NewSetup().FinishAsync();

        AssertFinished();
        Assert.Equal(1, tideCloak.Toggles);
    }

    [Fact]
    public async Task A_license_whose_settings_were_not_signed_is_not_done()
    {
        tideCloak.FailSigning = true;
        await Assert.ThrowsAsync<TideCloakException>(() => NewSetup().GetLicenseAsync("someone@example.com"));
        Assert.True(tideCloak.HasKey);
        Assert.Equal(SetupStep.License, await NewSetup().GetStepAsync());

        await NewSetup().GetLicenseAsync("someone@example.com");

        Assert.Equal(SetupStep.LinkAccount, await NewSetup().GetStepAsync());
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task License_carries_on_after_losing_any_request(bool afterActing) =>
        await LoseEachRequest(afterActing, () => new FakeTideCloak(), async server =>
        {
            await NewSetup(server).GetLicenseAsync("someone@example.com");
            Assert.True(server is { HasKey: true, HasProvider: true, IsSigned: true });
        });

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Finish_carries_on_after_losing_any_request(bool afterActing) =>
        await LoseEachRequest(afterActing, Linked, async server =>
        {
            await NewSetup(server).FinishAsync();
            AssertFinished(server);
            Assert.Equal(1, server.Toggles);
        });

    [Fact]
    public async Task The_password_stays_until_the_config_is_ready()
    {
        Link();
        tideCloak.OnPasswordRemoved = () =>
        {
            Assert.True(tideCloak.IsTideAdmin);
            Assert.True(File.Exists(files.Server + ".tmp") && File.Exists(files.Ui + ".tmp"));
        };
        await NewSetup().FinishAsync();
        AssertFinished();
    }

    [Fact]
    public async Task Without_an_enrollment_token_the_password_stays()
    {
        Link();
        tideCloak.HasEnrollmentToken = false;
        await Assert.ThrowsAsync<TideCloakException>(() => NewSetup().FinishAsync());
        Assert.True(tideCloak.HasPassword);
        Assert.False(files.Exist);
    }

    [Theory]
    [InlineData("Toggle completed with warnings: 0 entities failed to adopt, 0 CRs failed to commit, ADOPT scan failed (re-scan required).")]
    [InlineData("Toggle completed with warnings: 1 entity failed to adopt, 0 CRs failed to commit.")]
    [InlineData("Toggle completed with warnings: 10 entities failed to adopt, 0 CRs failed to commit.")]
    public async Task Stops_when_iga_does_not_cover_the_realm_and_again_on_retry(string warning)
    {
        Link();
        tideCloak.ToggleWarning = warning;
        for (var attempt = 0; attempt < 2; attempt++)
        {
            await Assert.ThrowsAsync<TideCloakException>(() => NewSetup().FinishAsync());
            Assert.True(tideCloak.HasPassword);
            Assert.False(tideCloak.IsTideAdmin);
            Assert.False(files.Exist);
        }
        Assert.Equal(1, tideCloak.Toggles);
    }

    [Fact]
    public async Task Requests_that_were_not_approved_at_first_are_only_a_warning()
    {
        Link();
        tideCloak.ToggleWarning = "Toggle completed with warnings: 0 entities failed to adopt, 2 CRs failed to commit.";
        await NewSetup().FinishAsync();
        AssertFinished();
    }

    [Fact]
    public async Task Waits_for_an_earlier_attempt_to_turn_on_iga()
    {
        Link();
        tideCloak.IgaJobState = "running";
        var finish = NewSetup().FinishAsync();
        await Task.Delay(50);
        Assert.Equal(0, tideCloak.Toggles);
        (tideCloak.IsIgaOn, tideCloak.IgaJobState) = (true, "completed");
        await finish;
        AssertFinished();
        Assert.Equal(0, tideCloak.Toggles);
    }

    [Fact]
    public async Task Never_turns_iga_off_again()
    {
        Link();
        (tideCloak.IsIgaOn, tideCloak.IgaJobState) = (true, "completed");
        tideCloak.Pending.Add("DISABLE_IGA");
        await NewSetup().FinishAsync();
        AssertFinished();
        Assert.Equal(["DISABLE_IGA"], tideCloak.Denied);
    }

    [Fact]
    public async Task The_session_outlives_a_restart_and_ends_with_setup()
    {
        var session = files.GetOrCreateSession();
        Assert.Equal(session, files.GetOrCreateSession());
        Link();
        await NewSetup().FinishAsync();
        Assert.NotEqual(session, files.GetOrCreateSession());
    }

    // Loses the first request, then the second in a fresh realm, and so on, until there are no more to lose.
    private async Task LoseEachRequest(bool afterActing, Func<FakeTideCloak> create, Func<FakeTideCloak, Task> step)
    {
        for (var request = 1; request < MoreThanAllRequests; request++)
        {
            foreach (var file in directory.GetFiles()) file.Delete();
            var server = create();
            (server.LoseRequest, server.LoseAfterActing) = (request, afterActing);
            var error = await Record.ExceptionAsync(() => step(server));
            if (!server.HasLost)
            {
                Assert.Null(error);
                Assert.True(request > 5, "It should have made more requests than that.");
                return;
            }
            Assert.IsType<TideCloakException>(error);
            await step(server);
        }
        Assert.Fail("It never got through.");
    }

    private void Link() => (tideCloak.HasKey, tideCloak.HasProvider, tideCloak.IsSigned, tideCloak.IsLinked) = (true, true, true, true);

    private static FakeTideCloak Linked() => new() { HasKey = true, HasProvider = true, IsSigned = true, IsLinked = true };

    private SetupService NewSetup() => NewSetup(tideCloak);

    private SetupService NewSetup(FakeTideCloak server)
    {
        var admin = new TideCloakAdmin(new HttpClient(server, disposeHandler: false));
        var governance = new RealmGovernance(admin, NullLogger<RealmGovernance>.Instance)
        {
            PollInterval = TimeSpan.FromMilliseconds(5),
        };
        return new SetupService(admin, governance, files, NullLogger<SetupService>.Instance);
    }

    private void AssertFinished() => AssertFinished(tideCloak);

    private void AssertFinished(FakeTideCloak server)
    {
        Assert.True(server.IsIgaOn);
        Assert.True(server.IsTideAdmin);
        Assert.True(server.HasFlow);
        Assert.False(server.HasPassword);
        Assert.Empty(server.Pending);
        Assert.True(files.Exist);
        Assert.False(File.Exists(Path.Combine(directory.FullName, "setup-session")));
    }
}
