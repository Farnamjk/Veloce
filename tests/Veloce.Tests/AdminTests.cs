using System.Net;

namespace Veloce.Tests;

[Collection("Api")]
public class AdminTests(ApiFixture fixture) : ApiTestBase(fixture)
{
    private async Task<HttpClient> AdminClientAsync()
    {
        var (token, _) = await LoginAsync(Client, "admin@veloce.local", "Admin123!");
        return Authed(token);
    }

    private async Task<HttpClient> CustomerClientAsync()
    {
        var (token, _, _) = await RegisterAsync(Client);
        return Authed(token);
    }

    private static object TestProduct(string slug, int price = 999) => new
    {
        slug,
        sku = $"VLC-TST-{slug.ToUpperInvariant()}",
        name = $"Test Product {slug}",
        @short = "Test",
        category = "cockpit",
        system = "SYS.99",
        price,
        unit = "Unit",
        material = "Test alloy",
        weightKg = 1.5,
        stock = 3,
        desc = "A test product created by the admin test suite.",
        overview = "Test overview.",
        compareAgainst = "Nothing",
        specStatValue = "1",
        specStatUnit = "x",
        specStatLabel = "Test stat",
        modelType = "turbo",
        finishes = new[] { new { key = "test-finish", name = "Test Finish", color = "#111111", delta = 0 } }
    };

    [Fact]
    public async Task Stats_ReturnsCounts_AndLowStock()
    {
        using var admin = await AdminClientAsync();
        var response = await admin.GetAsync("/api/admin/stats");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await Body(response);
        Assert.True(GetInt(body, "orderCount") >= 2);
        Assert.True(GetInt(body, "productCount") >= 6);
        Assert.True(GetInt(body, "totalRevenue") >= 16560); // seeded demo orders: 12270 + 4290
        var lowStock = body.GetProperty("lowStock").EnumerateArray()
            .Select(s => GetString(s, "slug")).ToList();
        Assert.Contains("t-works", lowStock); // stock 6 < 10
        Assert.Contains("ti-race", lowStock); // stock 8 < 10
    }

    [Fact]
    public async Task Admin_CreateProduct_ThenGet_ThenDelete()
    {
        using var admin = await AdminClientAsync();
        var slug = $"test-{Guid.NewGuid():N}"[..12];

        var created = await admin.PostAsync("/api/admin/products", Json(TestProduct(slug)));
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var createdBody = await Body(created);
        var id = GetInt(createdBody, "id");
        Assert.Equal(999, GetInt(createdBody, "price"));

        var fetched = await Client.GetAsync($"/api/products/{slug}");
        Assert.Equal(HttpStatusCode.OK, fetched.StatusCode);

        var deleted = await admin.DeleteAsync($"/api/admin/products/{id}");
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        var gone = await Client.GetAsync($"/api/products/{slug}");
        Assert.Equal(HttpStatusCode.NotFound, gone.StatusCode);
    }

    [Fact]
    public async Task Admin_DeleteProduct_ReferencedByOrders_Returns409()
    {
        using var admin = await AdminClientAsync();
        var product = await Body(await Client.GetAsync("/api/products/ccb-x"));
        var id = GetInt(product, "id");
        var response = await admin.DeleteAsync($"/api/admin/products/{id}");
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Admin_UpdateProduct_ChangesPrice()
    {
        using var admin = await AdminClientAsync();
        var slug = $"upd-{Guid.NewGuid():N}"[..12];
        var createdBody = await Body(await admin.PostAsync("/api/admin/products", Json(TestProduct(slug))));
        var id = GetInt(createdBody, "id");

        try
        {
            var updated = await admin.PutAsync($"/api/admin/products/{id}", Json(TestProduct(slug, price: 1234)));
            Assert.Equal(HttpStatusCode.OK, updated.StatusCode);
            var updatedBody = await Body(updated);
            Assert.Equal(1234, GetInt(updatedBody, "price"));
        }
        finally
        {
            await admin.DeleteAsync($"/api/admin/products/{id}");
        }
    }

    [Fact]
    public async Task Admin_Category_CreateRenameDelete()
    {
        using var admin = await AdminClientAsync();
        var slug = $"cat-{Guid.NewGuid():N}"[..12];

        var created = await admin.PostAsync("/api/admin/categories", Json(new { slug, name = "Test Category" }));
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);

        var renamed = await admin.PutAsync($"/api/admin/categories/{slug}", Json(new { name = "Renamed Category" }));
        Assert.Equal(HttpStatusCode.OK, renamed.StatusCode);
        Assert.Equal("Renamed Category", GetString(await Body(renamed), "name"));

        var deleted = await admin.DeleteAsync($"/api/admin/categories/{slug}");
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
    }

    [Fact]
    public async Task Admin_DeleteCategory_WithProducts_Returns409()
    {
        using var admin = await AdminClientAsync();
        var response = await admin.DeleteAsync("/api/admin/categories/braking");
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Admin_ListOrders_FilterByStatus()
    {
        using var admin = await AdminClientAsync();
        var response = await admin.GetAsync("/api/admin/orders?status=Delivered");
        var body = await Body(response);
        Assert.True(GetInt(body, "total") >= 1);
        Assert.All(body.GetProperty("items").EnumerateArray(),
            o => Assert.Equal("Delivered", GetString(o, "status")));
    }

    [Fact]
    public async Task Admin_UpdateOrderStatus_AdvancesTimeline()
    {
        // Create a fresh order to move (never touch the seeded demo orders).
        var (token, _, _) = await RegisterAsync(Client);
        using var user = Authed(token);
        await user.PostAsync("/api/cart/items", Json(new { productSlug = "vf-1", qty = 1 }));
        var checkout = await user.PostAsync("/api/orders/checkout", Json(new
        {
            shipping = new
            {
                fullName = "Admin Test",
                addressLine1 = "1 Test Street",
                city = "Modena",
                postalCode = "41121",
                country = "Italy"
            },
            payment = new
            {
                method = "sandbox-card",
                cardLast4 = "4242",
                cardholderName = "Admin Test",
                cardToken = "tok_visa_4242"
            }
        }));
        var orderId = GetInt(await Body(checkout), "id");

        using var admin = await AdminClientAsync();
        var response = await admin.PutAsync($"/api/admin/orders/{orderId}/status", Json(new { status = "Shipped" }));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await Body(response);
        Assert.Equal("Shipped", GetString(body, "status"));
        var timeline = body.GetProperty("timeline").EnumerateArray().ToList();
        Assert.True(timeline[3].GetProperty("done").GetBoolean()); // Shipped
        Assert.False(timeline[4].GetProperty("done").GetBoolean()); // not Delivered
    }

    [Fact]
    public async Task Admin_UpdateOrderStatus_InvalidStatus_Returns400()
    {
        using var admin = await AdminClientAsync();
        var orders = await Body(await admin.GetAsync("/api/admin/orders?pageSize=1"));
        var id = GetInt(orders.GetProperty("items")[0], "id");
        var response = await admin.PutAsync($"/api/admin/orders/{id}/status", Json(new { status = "Teleported" }));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Admin_NonAdmin_Forbidden()
    {
        using var customer = await CustomerClientAsync();
        var response = await customer.GetAsync("/api/admin/stats");
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Admin_Unauthenticated_Returns401()
    {
        var response = await Client.GetAsync("/api/admin/stats");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
