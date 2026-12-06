using System.Net;

namespace Veloce.Tests;

[Collection("Api")]
public class CartTests(ApiFixture fixture) : ApiTestBase(fixture)
{
    [Fact]
    public async Task GuestCart_AddItem_MergesSameProductAndFinish()
    {
        using var guest = Guest(Guid.NewGuid().ToString());
        var first = await guest.PostAsync("/api/cart/items", Json(new
        {
            productSlug = "ccb-x",
            finish = "Rosso Veloce",
            qty = 1
        }));
        Assert.Equal(HttpStatusCode.Created, first.StatusCode);

        var second = await guest.PostAsync("/api/cart/items", Json(new
        {
            productSlug = "ccb-x",
            finish = "Rosso Veloce",
            qty = 2
        }));
        Assert.Equal(HttpStatusCode.Created, second.StatusCode);
        var body = await Body(second);
        var items = body.GetProperty("items").EnumerateArray().ToList();
        Assert.Single(items);
        Assert.Equal(3, GetInt(items[0], "qty"));
        Assert.Equal(8490, GetInt(items[0], "unitPrice"));
        Assert.Equal(3 * 8490, GetInt(items[0], "lineTotal"));
        Assert.Equal(3 * 8490, GetInt(body, "subtotal"));
        Assert.Equal(3, GetInt(body, "itemCount"));
    }

    [Fact]
    public async Task GuestCart_AddItem_FinishDelta_ChangesUnitPrice()
    {
        using var guest = Guest(Guid.NewGuid().ToString());
        var response = await guest.PostAsync("/api/cart/items", Json(new
        {
            productSlug = "ccb-x",
            finish = "Blu Notte",
            qty = 1
        }));
        var body = await Body(response);
        var item = body.GetProperty("items")[0];
        Assert.Equal(8490 + 150, GetInt(item, "unitPrice"));
    }

    [Fact]
    public async Task GuestCart_AddNewProduct_CoilX_WorksWithFinishDelta()
    {
        using var guest = Guest(Guid.NewGuid().ToString());
        var response = await guest.PostAsync("/api/cart/items", Json(new
        {
            productSlug = "coil-x",
            finish = "Brass Anodise",
            qty = 2
        }));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var body = await Body(response);
        var item = body.GetProperty("items")[0];
        Assert.Equal("coil-x", GetString(item, "productSlug"));
        Assert.Equal(3480 + 180, GetInt(item, "unitPrice"));
        Assert.Equal(2, GetInt(item, "qty"));
        Assert.Equal(2 * (3480 + 180), GetInt(item, "lineTotal"));
    }

    [Fact]
    public async Task GuestCart_AddNewProduct_CoilX_ExceedsStock_Returns400()
    {
        using var guest = Guest(Guid.NewGuid().ToString());
        // COIL—X stock is 9.
        var response = await guest.PostAsync("/api/cart/items", Json(new
        {
            productSlug = "coil-x",
            qty = 10
        }));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task GuestCart_AddItem_ExceedsStock_Returns400()
    {
        using var guest = Guest(Guid.NewGuid().ToString());
        // T-Works stock is 6.
        var response = await guest.PostAsync("/api/cart/items", Json(new
        {
            productSlug = "t-works",
            qty = 7
        }));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task GuestCart_AddItem_UnknownProduct_Returns404()
    {
        using var guest = Guest(Guid.NewGuid().ToString());
        var response = await guest.PostAsync("/api/cart/items", Json(new
        {
            productSlug = "no-such-part",
            qty = 1
        }));
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GuestCart_UpdateQty_ThenZeroRemoves()
    {
        using var guest = Guest(Guid.NewGuid().ToString());
        var added = await Body(await guest.PostAsync("/api/cart/items", Json(new
        {
            productSlug = "vf-1",
            qty = 1
        })));
        var itemId = GetInt(added.GetProperty("items")[0], "id");

        var updated = await Body(await guest.PutAsync($"/api/cart/items/{itemId}", Json(new { qty = 3 })));
        Assert.Equal(3, GetInt(updated.GetProperty("items")[0], "qty"));
        Assert.Equal(3 * 1890, GetInt(updated, "subtotal"));

        var removed = await Body(await guest.PutAsync($"/api/cart/items/{itemId}", Json(new { qty = 0 })));
        Assert.Equal(0, removed.GetProperty("items").GetArrayLength());
        Assert.Equal(0, GetInt(removed, "subtotal"));
    }

    [Fact]
    public async Task GuestCart_RemoveItem_AndClear()
    {
        using var guest = Guest(Guid.NewGuid().ToString());
        var added = await Body(await guest.PostAsync("/api/cart/items", Json(new
        {
            productSlug = "aero-gt",
            qty = 1
        })));
        var itemId = GetInt(added.GetProperty("items")[0], "id");

        var afterRemove = await Body(await guest.DeleteAsync($"/api/cart/items/{itemId}"));
        Assert.Equal(0, afterRemove.GetProperty("items").GetArrayLength());

        await guest.PostAsync("/api/cart/items", Json(new { productSlug = "cs-1", qty = 1 }));
        var cleared = await guest.DeleteAsync("/api/cart");
        Assert.Equal(HttpStatusCode.NoContent, cleared.StatusCode);
        var empty = await Body(await guest.GetAsync("/api/cart"));
        Assert.Equal(0, empty.GetProperty("items").GetArrayLength());
    }

    [Fact]
    public async Task CartMerge_GuestIntoUser()
    {
        var guestToken = Guid.NewGuid().ToString();
        using var guest = Guest(guestToken);
        await guest.PostAsync("/api/cart/items", Json(new { productSlug = "cs-1", qty = 2 }));

        var (token, _, _) = await RegisterAsync(Client);
        using var user = Authed(token);

        var merged = await user.PostAsync("/api/cart/merge", Json(new { guestToken }));
        Assert.Equal(HttpStatusCode.OK, merged.StatusCode);
        var body = await Body(merged);
        var items = body.GetProperty("items").EnumerateArray().ToList();
        Assert.Single(items);
        Assert.Equal("cs-1", GetString(items[0], "productSlug"));
        Assert.Equal(2, GetInt(items[0], "qty"));

        // The guest cart is gone after the merge.
        var guestCart = await Body(await guest.GetAsync("/api/cart"));
        Assert.Equal(0, guestCart.GetProperty("items").GetArrayLength());
    }

    [Fact]
    public async Task CartMerge_RequiresAuth()
    {
        var response = await Client.PostAsync("/api/cart/merge", Json(new { guestToken = Guid.NewGuid().ToString() }));
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
