using System.Net;
using System.Text.RegularExpressions;

namespace Veloce.Tests;

[Collection("Api")]
public class OrderTests(ApiFixture fixture) : ApiTestBase(fixture)
{
    private static object Shipping(string? email = null) => new
    {
        fullName = "Test Buyer",
        email,
        addressLine1 = "12 Test Street",
        city = "Tehran",
        postalCode = "12345",
        country = "Iran"
    };

    private static object Payment(string last4 = "4242", string? token = "tok_visa_4242") => new
    {
        method = "sandbox-card",
        cardLast4 = last4,
        cardholderName = "Test Buyer",
        cardToken = token
    };

    [Fact]
    public async Task Checkout_HappyPath_CreatesOrder_DecrementsStock_ClearsCart()
    {
        // Stock before, so the decrement is checked relatively.
        var before = await Body(await Client.GetAsync("/api/products/aero-gt"));
        var stockBefore = GetInt(before, "stock");

        var (token, _, _) = await RegisterAsync(Client);
        using var user = Authed(token);
        await user.PostAsync("/api/cart/items", Json(new { productSlug = "aero-gt", qty = 1 }));

        var response = await user.PostAsync("/api/orders/checkout", Json(new
        {
            shipping = Shipping(),
            payment = Payment()
        }));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var body = await Body(response);
        Assert.Matches(@"^VLC-\d{4}-\d{4}$", GetString(body, "number"));
        Assert.Equal("Order placed", GetString(body, "status"));
        Assert.Equal(3150, GetInt(body, "total"));
        Assert.Equal("SandboxApproved", GetString(body.GetProperty("payment"), "status"));
        Assert.StartsWith("SANDBOX-", GetString(body.GetProperty("payment"), "transactionId"));
        Assert.Single(body.GetProperty("items").EnumerateArray());

        var after = await Body(await Client.GetAsync("/api/products/aero-gt"));
        Assert.Equal(stockBefore - 1, GetInt(after, "stock"));

        var cart = await Body(await user.GetAsync("/api/cart"));
        Assert.Equal(0, cart.GetProperty("items").GetArrayLength());
    }

    [Fact]
    public async Task Checkout_DeclineCard0002_Returns402_AndKeepsCart()
    {
        var (token, _, _) = await RegisterAsync(Client);
        using var user = Authed(token);
        await user.PostAsync("/api/cart/items", Json(new { productSlug = "cs-1", qty = 1 }));
        var stockBefore = GetInt(await Body(await Client.GetAsync("/api/products/cs-1")), "stock");

        var response = await user.PostAsync("/api/orders/checkout", Json(new
        {
            shipping = Shipping(),
            payment = Payment("0002", "tok_visa_0002")
        }));
        Assert.Equal(HttpStatusCode.PaymentRequired, response.StatusCode);
        var body = await Body(response);
        Assert.Contains("declined", GetString(body, "detail").ToLowerInvariant());

        // Nothing was charged, stock untouched, cart intact.
        var stockAfter = GetInt(await Body(await Client.GetAsync("/api/products/cs-1")), "stock");
        Assert.Equal(stockBefore, stockAfter);
        var cart = await Body(await user.GetAsync("/api/cart"));
        Assert.Equal(1, cart.GetProperty("items").GetArrayLength());
    }

    [Fact]
    public async Task Checkout_EmptyCart_Returns400()
    {
        var (token, _, _) = await RegisterAsync(Client);
        using var user = Authed(token);
        var response = await user.PostAsync("/api/orders/checkout", Json(new
        {
            shipping = Shipping(),
            payment = Payment()
        }));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task GuestCheckout_WithEmail_Works()
    {
        var guestToken = Guid.NewGuid().ToString();
        using var guest = Guest(guestToken);
        await guest.PostAsync("/api/cart/items", Json(new { productSlug = "vf-1", qty = 1 }));

        var response = await guest.PostAsync("/api/orders/checkout", Json(new
        {
            shipping = Shipping($"guest-{Guid.NewGuid():N}@example.com"),
            payment = Payment(),
            guestToken
        }));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var body = await Body(response);
        Assert.Equal(1890, GetInt(body, "total"));
    }

    [Fact]
    public async Task ListOrders_DemoCustomer_SeesSeededOrders()
    {
        var (token, _) = await LoginAsync(Client, "user@veloce.local", "User123!");
        using var user = Authed(token);
        var response = await user.GetAsync("/api/orders");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await Body(response);
        Assert.True(body.GetArrayLength() >= 2);
        var statuses = body.EnumerateArray().Select(o => GetString(o, "status")).ToList();
        Assert.Contains("Delivered", statuses);
        Assert.Contains("In production", statuses);
    }

    [Fact]
    public async Task GetOrder_DeliveredOrder_TimelineAllDone()
    {
        var (token, _) = await LoginAsync(Client, "user@veloce.local", "User123!");
        using var user = Authed(token);
        var orders = await Body(await user.GetAsync("/api/orders"));
        var delivered = orders.EnumerateArray()
            .First(o => GetString(o, "status") == "Delivered");
        var id = GetInt(delivered, "id");

        var response = await user.GetAsync($"/api/orders/{id}");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await Body(response);
        Assert.Equal(12270, GetInt(body, "total"));
        Assert.Equal(2, body.GetProperty("items").GetArrayLength());
        var timeline = body.GetProperty("timeline").EnumerateArray().ToList();
        Assert.Equal(5, timeline.Count);
        Assert.Equal(new[] { "Order placed", "In production", "Quality check", "Shipped", "Delivered" },
            timeline.Select(t => GetString(t, "label")).ToArray());
        Assert.All(timeline, t => Assert.True(t.GetProperty("done").GetBoolean()));
        Assert.All(timeline, t => Assert.NotEqual("null", t.GetProperty("at").GetRawText()));
    }

    [Fact]
    public async Task GetOrder_InProductionOrder_TimelinePartial()
    {
        var (token, _) = await LoginAsync(Client, "user@veloce.local", "User123!");
        using var user = Authed(token);
        var orders = await Body(await user.GetAsync("/api/orders"));
        var inProduction = orders.EnumerateArray()
            .First(o => GetString(o, "status") == "In production");
        var id = GetInt(inProduction, "id");

        var body = await Body(await user.GetAsync($"/api/orders/{id}"));
        var timeline = body.GetProperty("timeline").EnumerateArray().ToList();
        Assert.True(timeline[0].GetProperty("done").GetBoolean());
        Assert.True(timeline[1].GetProperty("done").GetBoolean());
        Assert.False(timeline[2].GetProperty("done").GetBoolean());
        Assert.Equal("null", timeline[2].GetProperty("at").GetRawText());
    }

    [Fact]
    public async Task TrackOrder_Public_WithCorrectEmail()
    {
        var (token, _) = await LoginAsync(Client, "user@veloce.local", "User123!");
        using var user = Authed(token);
        var orders = await Body(await user.GetAsync("/api/orders"));
        var number = GetString(orders[0], "number");

        var response = await Client.GetAsync($"/api/orders/track/{number}?email=user@veloce.local");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await Body(response);
        Assert.Equal(number, GetString(body, "number"));
        Assert.Equal(5, body.GetProperty("timeline").GetArrayLength());
    }

    [Fact]
    public async Task TrackOrder_WrongEmail_Returns404()
    {
        var (token, _) = await LoginAsync(Client, "user@veloce.local", "User123!");
        using var user = Authed(token);
        var orders = await Body(await user.GetAsync("/api/orders"));
        var number = GetString(orders[0], "number");

        var response = await Client.GetAsync($"/api/orders/track/{number}?email=someone-else@example.com");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetOrder_OtherUsersOrder_Returns404()
    {
        // Demo customer's order, fetched by a different customer.
        var (demoToken, _) = await LoginAsync(Client, "user@veloce.local", "User123!");
        using var demo = Authed(demoToken);
        var orders = await Body(await demo.GetAsync("/api/orders"));
        var id = GetInt(orders[0], "id");

        var (token, _, _) = await RegisterAsync(Client);
        using var other = Authed(token);
        var response = await other.GetAsync($"/api/orders/{id}");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
