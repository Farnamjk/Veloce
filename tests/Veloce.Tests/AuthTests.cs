using System.Net;

namespace Veloce.Tests;

[Collection("Api")]
public class AuthTests(ApiFixture fixture) : ApiTestBase(fixture)
{
    [Fact]
    public async Task Register_Returns201_WithTokenAndUser()
    {
        var email = $"new-{Guid.NewGuid():N}@example.com";
        var response = await Client.PostAsync("/api/auth/register", Json(new
        {
            name = "New User",
            email,
            password = "Pass1234"
        }));

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var body = await Body(response);
        Assert.Equal("New User", GetString(body.GetProperty("user"), "name"));
        Assert.Equal(email, GetString(body.GetProperty("user"), "email"));
        Assert.Equal("Customer", GetString(body.GetProperty("user"), "role"));
        Assert.False(string.IsNullOrWhiteSpace(GetString(body, "token")));
        Assert.False(string.IsNullOrWhiteSpace(GetString(body, "refreshToken")));
    }

    [Fact]
    public async Task Register_DuplicateEmail_Returns400()
    {
        var email = $"dup-{Guid.NewGuid():N}@example.com";
        var payload = Json(new { name = "Dup", email, password = "Pass1234" });
        Assert.Equal(HttpStatusCode.Created, (await Client.PostAsync("/api/auth/register", payload)).StatusCode);

        var response = await Client.PostAsync("/api/auth/register", Json(new { name = "Dup", email, password = "Pass1234" }));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Register_WeakPassword_Returns400()
    {
        var response = await Client.PostAsync("/api/auth/register", Json(new
        {
            name = "Weak",
            email = $"weak-{Guid.NewGuid():N}@example.com",
            password = "password" // no digit
        }));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Login_DemoCustomer_Returns200()
    {
        var response = await Client.PostAsync("/api/auth/login", Json(new
        {
            email = "user@veloce.local",
            password = "User123!"
        }));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await Body(response);
        Assert.Equal("Demo Customer", GetString(body.GetProperty("user"), "name"));
        Assert.Equal("Customer", GetString(body.GetProperty("user"), "role"));
    }

    [Fact]
    public async Task Login_WrongPassword_Returns401()
    {
        var response = await Client.PostAsync("/api/auth/login", Json(new
        {
            email = "user@veloce.local",
            password = "Wrong123!"
        }));
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Refresh_RotatesToken_OldTokenRejected()
    {
        var (_, refreshToken) = await LoginAsync(Client, "user@veloce.local", "User123!");

        var first = await Client.PostAsync("/api/auth/refresh", Json(new { refreshToken }));
        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        var firstBody = await Body(first);
        var newRefresh = GetString(firstBody, "refreshToken");
        Assert.NotEqual(refreshToken, newRefresh);

        // The old refresh token is revoked and cannot be reused.
        var reuse = await Client.PostAsync("/api/auth/refresh", Json(new { refreshToken }));
        Assert.Equal(HttpStatusCode.Unauthorized, reuse.StatusCode);

        // The new one works.
        var second = await Client.PostAsync("/api/auth/refresh", Json(new { refreshToken = newRefresh }));
        Assert.Equal(HttpStatusCode.OK, second.StatusCode);
    }

    [Fact]
    public async Task Logout_RevokesToken_RefreshFails()
    {
        var (_, refreshToken) = await LoginAsync(Client, "user@veloce.local", "User123!");

        var logout = await Client.PostAsync("/api/auth/logout", Json(new { refreshToken }));
        Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);

        var refresh = await Client.PostAsync("/api/auth/refresh", Json(new { refreshToken }));
        Assert.Equal(HttpStatusCode.Unauthorized, refresh.StatusCode);
    }

    [Fact]
    public async Task Me_ReturnsCurrentUser_WhenAuthenticated()
    {
        var (token, _) = await LoginAsync(Client, "admin@veloce.local", "Admin123!");
        using var admin = Authed(token);

        var response = await admin.GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await Body(response);
        Assert.Equal("admin@veloce.local", GetString(body, "email"));
        Assert.Equal("Admin", GetString(body, "role"));
    }

    [Fact]
    public async Task Me_Unauthenticated_Returns401()
    {
        var response = await Client.GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
