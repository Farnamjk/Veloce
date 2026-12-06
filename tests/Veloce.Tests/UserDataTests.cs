using System.Net;

namespace Veloce.Tests;

[Collection("Api")]
public class UserDataTests(ApiFixture fixture) : ApiTestBase(fixture)
{
    [Fact]
    public async Task Wishlist_Add_IsIdempotent_AndRemove()
    {
        var (token, _, _) = await RegisterAsync(Client);
        using var user = Authed(token);

        var first = await user.PostAsync("/api/wishlist", Json(new { productSlug = "ccb-x" }));
        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        var firstBody = await Body(first);
        Assert.Equal("ccb-x", GetString(firstBody, "productSlug"));
        Assert.Equal(8490, GetInt(firstBody, "price"));

        // Adding again is idempotent — still one entry.
        var second = await user.PostAsync("/api/wishlist", Json(new { productSlug = "ccb-x" }));
        Assert.Equal(HttpStatusCode.Created, second.StatusCode);
        var list = await Body(await user.GetAsync("/api/wishlist"));
        Assert.Single(list.EnumerateArray());

        var removed = await user.DeleteAsync("/api/wishlist/ccb-x");
        Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
        var empty = await Body(await user.GetAsync("/api/wishlist"));
        Assert.Equal(0, empty.GetArrayLength());
    }

    [Fact]
    public async Task Wishlist_AddUnknownProduct_Returns404()
    {
        var (token, _, _) = await RegisterAsync(Client);
        using var user = Authed(token);
        var response = await user.PostAsync("/api/wishlist", Json(new { productSlug = "no-such-part" }));
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Wishlist_Unauthenticated_Returns401()
    {
        var response = await Client.GetAsync("/api/wishlist");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task SavedConfigurations_Create_List_Delete()
    {
        var (token, _, _) = await RegisterAsync(Client);
        using var user = Authed(token);

        var created = await user.PostAsync("/api/configurations", Json(new
        {
            name = "My track brakes",
            kind = "brake-kit",
            payload = new { finish = "blu", rotor = "r390", pads = "sprint" }
        }));
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var createdBody = await Body(created);
        Assert.Equal("My track brakes", GetString(createdBody, "name"));
        Assert.Equal("brake-kit", GetString(createdBody, "kind"));
        var id = GetInt(createdBody, "id");

        var list = await Body(await user.GetAsync("/api/configurations"));
        Assert.Contains(list.EnumerateArray(), c => GetInt(c, "id") == id);

        var deleted = await user.DeleteAsync($"/api/configurations/{id}");
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        var after = await Body(await user.GetAsync("/api/configurations"));
        Assert.DoesNotContain(after.EnumerateArray(), c => GetInt(c, "id") == id);
    }

    [Fact]
    public async Task SavedConfigurations_InvalidKind_Returns400()
    {
        var (token, _, _) = await RegisterAsync(Client);
        using var user = Authed(token);
        var response = await user.PostAsync("/api/configurations", Json(new
        {
            name = "Bad kind",
            kind = "not-a-kind",
            payload = new { }
        }));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
