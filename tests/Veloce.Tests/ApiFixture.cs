using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;

[assembly: CollectionBehavior(DisableTestParallelization = true)]

namespace Veloce.Tests;

/// <summary>
/// One shared factory (and one seeded database) for the whole suite.
/// Tests run sequentially and use unique users / guest tokens / slugs so
/// they do not interfere with each other.
/// </summary>
public class ApiFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly string _dbFile = $"veloce-tests-{Guid.NewGuid():N}.db";

    public HttpClient Client { get; private set; } = null!;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:Default"] = $"Data Source={_dbFile}"
            });
        });
    }

    public Task InitializeAsync()
    {
        Client = CreateClient();
        return Task.CompletedTask;
    }

    public new Task DisposeAsync()
    {
        Client.Dispose();
        try
        {
            var dir = AppContext.BaseDirectory;
            foreach (var suffix in new[] { "", "-shm", "-wal" })
            {
                var path = Path.Combine(dir, _dbFile + suffix);
                if (File.Exists(path))
                    File.Delete(path);
            }
        }
        catch (IOException)
        {
            // Best effort cleanup of the throwaway test database.
        }
        return base.DisposeAsync().AsTask();
    }
}

[CollectionDefinition("Api")]
public class ApiCollection : ICollectionFixture<ApiFixture>
{
}

public abstract class ApiTestBase(ApiFixture fixture)
{
    protected readonly ApiFixture Fixture = fixture;
    protected readonly HttpClient Client = fixture.Client;

    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    protected static StringContent Json(object value)
        => new(JsonSerializer.Serialize(value, JsonOptions), Encoding.UTF8, "application/json");

    protected static async Task<JsonElement> Body(HttpResponseMessage response)
    {
        var text = await response.Content.ReadAsStringAsync();
        return JsonDocument.Parse(text).RootElement.Clone();
    }

    protected static async Task<(string Token, string RefreshToken, int UserId)> RegisterAsync(HttpClient client)
    {
        var email = $"test-{Guid.NewGuid():N}@example.com";
        var response = await client.PostAsync("/api/auth/register", Json(new
        {
            name = "Test User",
            email,
            password = "Test1234"
        }));
        response.EnsureSuccessStatusCode();
        var body = await Body(response);
        return (
            body.GetProperty("token").GetString()!,
            body.GetProperty("refreshToken").GetString()!,
            body.GetProperty("user").GetProperty("id").GetInt32());
    }

    protected static async Task<(string Token, string RefreshToken)> LoginAsync(HttpClient client, string email, string password)
    {
        var response = await client.PostAsync("/api/auth/login", Json(new { email, password }));
        response.EnsureSuccessStatusCode();
        var body = await Body(response);
        return (
            body.GetProperty("token").GetString()!,
            body.GetProperty("refreshToken").GetString()!);
    }

    /// <summary>
    /// A client wired to the factory's in-memory TestServer (no real TCP).
    /// A raw <c>new HttpClient()</c> would try a real loopback connection,
    /// which this VM's sandbox redirects to the egress proxy.
    /// </summary>
    protected HttpClient Authed(string token)
    {
        var authed = Fixture.CreateClient();
        authed.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return authed;
    }

    protected HttpClient Guest(string guestToken)
    {
        var guest = Fixture.CreateClient();
        guest.DefaultRequestHeaders.Add("X-Guest-Token", guestToken);
        return guest;
    }

    protected static int GetInt(JsonElement el, string name) => el.GetProperty(name).GetInt32();
    protected static string GetString(JsonElement el, string name) => el.GetProperty(name).GetString()!;
}
