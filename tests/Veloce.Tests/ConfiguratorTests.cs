using System.Net;

namespace Veloce.Tests;

[Collection("Api")]
public class ConfiguratorTests(ApiFixture fixture) : ApiTestBase(fixture)
{
    [Fact]
    public async Task GetBrakeKit_ReturnsFiveGroups_Base8490()
    {
        var response = await Client.GetAsync("/api/configurator/brake-kit");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await Body(response);
        Assert.Equal(8490, GetInt(body, "basePrice"));
        Assert.Equal("ccb-x", GetString(body, "productSlug"));
        var groups = body.GetProperty("groups").EnumerateArray().ToList();
        Assert.Equal(5, groups.Count);
        Assert.Equal(new[] { "finish", "rotor", "pads", "lines", "service" },
            groups.Select(g => GetString(g, "key")).ToArray());
        Assert.Equal(5, groups[0].GetProperty("options").GetArrayLength());
        Assert.Equal(2, groups[1].GetProperty("options").GetArrayLength());
    }

    [Fact]
    public async Task PriceBrakeKit_Defaults_Total8490()
    {
        var response = await Client.PostAsync("/api/configurator/brake-kit/price", Json(new { }));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await Body(response);
        Assert.Equal(8490, GetInt(body, "basePrice"));
        Assert.Equal(8490, GetInt(body, "totalPrice"));
        Assert.Equal(5, body.GetProperty("selections").GetArrayLength());
    }

    [Fact]
    public async Task PriceBrakeKit_Rotor390_Saves700()
    {
        var response = await Client.PostAsync("/api/configurator/brake-kit/price",
            Json(new { rotor = "r390" }));
        var body = await Body(response);
        Assert.Equal(7790, GetInt(body, "totalPrice"));
        var rotor = body.GetProperty("selections").EnumerateArray()
            .First(s => GetString(s, "group") == "rotor");
        Assert.Equal(-700, GetInt(rotor, "priceDelta"));
    }

    [Fact]
    public async Task PriceBrakeKit_FullSelection_MathIsExact()
    {
        // blu +150, r390 −700, sprint +540, ti +410, race +190
        // 8490 + 150 − 700 + 540 + 410 + 190 = 9080
        var response = await Client.PostAsync("/api/configurator/brake-kit/price", Json(new
        {
            finish = "blu",
            rotor = "r390",
            pads = "sprint",
            lines = "ti",
            service = "race"
        }));
        var body = await Body(response);
        Assert.Equal(9080, GetInt(body, "totalPrice"));
    }

    [Fact]
    public async Task PriceBrakeKit_UnknownOption_Returns400()
    {
        var response = await Client.PostAsync("/api/configurator/brake-kit/price",
            Json(new { pads = "no-such-pad" }));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task PriceKit_AllFive_AppliesFivePercentDiscount()
    {
        // Base sum: 8490 + 1890 + 4290 + 3150 + 2740 = 20560; 5% = 1028; total 19532.
        var response = await Client.PostAsync("/api/configurator/kit/price", Json(new
        {
            items = new[]
            {
                new { productSlug = "ccb-x", qty = 1 },
                new { productSlug = "vf-1", qty = 1 },
                new { productSlug = "ti-race", qty = 1 },
                new { productSlug = "aero-gt", qty = 1 },
                new { productSlug = "cs-1", qty = 1 }
            }
        }));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await Body(response);
        Assert.Equal(20560, GetInt(body, "subtotal"));
        Assert.Equal(1028, GetInt(body, "discount"));
        Assert.Equal(19532, GetInt(body, "total"));
        Assert.Equal(5, body.GetProperty("lines").GetArrayLength());
    }

    [Fact]
    public async Task PriceKit_Subset_NoDiscount()
    {
        var response = await Client.PostAsync("/api/configurator/kit/price", Json(new
        {
            items = new[]
            {
                new { productSlug = "ccb-x", qty = 1 },
                new { productSlug = "vf-1", qty = 2 }
            }
        }));
        var body = await Body(response);
        Assert.Equal(8490 + 1890 * 2, GetInt(body, "subtotal"));
        Assert.Equal(0, GetInt(body, "discount"));
        Assert.Equal(8490 + 1890 * 2, GetInt(body, "total"));
    }

    [Fact]
    public async Task PriceKit_FinishDelta_ChangesUnitPrice()
    {
        // VF-1 Bronzo Satinato +180 → unit 2070.
        var response = await Client.PostAsync("/api/configurator/kit/price", Json(new
        {
            items = new[]
            {
                new { productSlug = "vf-1", finish = "Bronzo Satinato", qty = 1 }
            }
        }));
        var body = await Body(response);
        var line = body.GetProperty("lines")[0];
        Assert.Equal(2070, GetInt(line, "unitPrice"));
        Assert.Equal(2070, GetInt(line, "lineTotal"));
    }

    [Fact]
    public async Task PriceKit_NonKitProduct_Returns400()
    {
        var response = await Client.PostAsync("/api/configurator/kit/price", Json(new
        {
            items = new[] { new { productSlug = "t-works", qty = 1 } }
        }));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task PriceKit_NewCatalogProduct_NotInKit_Returns400()
    {
        // The six new products are catalog-only: the full kit stays the original five.
        var response = await Client.PostAsync("/api/configurator/kit/price", Json(new
        {
            items = new[] { new { productSlug = "coil-x", qty = 1 } }
        }));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task BrakeKitAddToCart_AddsConfiguredLine()
    {
        using var guest = Guest(Guid.NewGuid().ToString());
        var response = await guest.PostAsync("/api/configurator/brake-kit/add-to-cart", Json(new
        {
            finish = "blu",
            rotor = "r390",
            pads = "endurance",
            qty = 1
        }));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await Body(response);
        var items = body.GetProperty("items").EnumerateArray().ToList();
        Assert.Single(items);
        // 8490 + 150 (blu) − 700 (r390) + 320 (endurance) = 8260
        Assert.Equal(8260, GetInt(items[0], "unitPrice"));
        Assert.Equal("ccb-x", GetString(items[0], "productSlug"));
        Assert.Equal("Blu Notte", GetString(items[0], "finish"));
        Assert.Equal(8260, GetInt(body, "subtotal"));
        Assert.Equal("brake-kit", GetString(items[0].GetProperty("configuration"), "kind"));
    }
}
