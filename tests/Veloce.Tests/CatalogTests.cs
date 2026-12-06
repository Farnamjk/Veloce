using System.Net;

namespace Veloce.Tests;

[Collection("Api")]
public class CatalogTests(ApiFixture fixture) : ApiTestBase(fixture)
{
    [Fact]
    public async Task ListProducts_ReturnsSeededCatalog()
    {
        var response = await Client.GetAsync("/api/products?pageSize=12");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await Body(response);
        Assert.Equal(12, GetInt(body, "total"));
        var slugs = body.GetProperty("items").EnumerateArray()
            .Select(i => GetString(i, "slug")).ToList();
        Assert.Contains("ccb-x", slugs);
        Assert.Contains("vf-1", slugs);
        Assert.Contains("ti-race", slugs);
        Assert.Contains("t-works", slugs);
        Assert.Contains("aero-gt", slugs);
        Assert.Contains("cs-1", slugs);
        Assert.Contains("coil-x", slugs);
        Assert.Contains("sw-1", slugs);
        Assert.Contains("ic-1", slugs);
        Assert.Contains("im-1", slugs);
        Assert.Contains("lsd-1", slugs);
        Assert.Contains("led-1", slugs);
    }

    [Fact]
    public async Task ListProducts_FilterByCategory_Braking()
    {
        var response = await Client.GetAsync("/api/products?category=braking");
        var body = await Body(response);
        Assert.Equal(1, GetInt(body, "total"));
        Assert.Equal("ccb-x", GetString(body.GetProperty("items")[0], "slug"));
    }

    [Fact]
    public async Task ListProducts_Search_Turbo()
    {
        var response = await Client.GetAsync("/api/products?search=turbo");
        var body = await Body(response);
        Assert.True(GetInt(body, "total") >= 1);
        Assert.Contains(body.GetProperty("items").EnumerateArray(),
            i => GetString(i, "slug") == "t-works");
    }

    [Fact]
    public async Task ListProducts_SortPriceDesc_FirstIsMostExpensive()
    {
        var response = await Client.GetAsync("/api/products?sort=price-desc&pageSize=6");
        var body = await Body(response);
        var items = body.GetProperty("items").EnumerateArray().ToList();
        Assert.Equal("ccb-x", GetString(items[0], "slug"));
        Assert.Equal(8490, GetInt(items[0], "price"));
        var prices = items.Select(i => GetInt(i, "price")).ToList();
        Assert.Equal(prices.OrderByDescending(p => p).ToList(), prices);
    }

    [Fact]
    public async Task ListProducts_SortPriceAsc_FirstIsCheapest()
    {
        var response = await Client.GetAsync("/api/products?sort=price-asc&pageSize=12");
        var body = await Body(response);
        var items = body.GetProperty("items").EnumerateArray().ToList();
        Assert.Equal("sw-1", GetString(items[0], "slug"));
        Assert.Equal(1640, GetInt(items[0], "price"));
    }

    [Fact]
    public async Task ListProducts_Pagination_Page2()
    {
        var response = await Client.GetAsync("/api/products?page=2&pageSize=2&sort=featured");
        var body = await Body(response);
        Assert.Equal(2, GetInt(body, "page"));
        Assert.Equal(2, GetInt(body, "pageSize"));
        Assert.Equal(2, body.GetProperty("items").GetArrayLength());
        Assert.Equal("ti-race", GetString(body.GetProperty("items")[0], "slug"));
    }

    [Fact]
    public async Task ListProducts_FilterByPriceRange()
    {
        var response = await Client.GetAsync("/api/products?minPrice=4000&maxPrice=5000");
        var body = await Body(response);
        var slugs = body.GetProperty("items").EnumerateArray()
            .Select(i => GetString(i, "slug")).ToList();
        Assert.Contains("ti-race", slugs);
        Assert.DoesNotContain("ccb-x", slugs);
        Assert.DoesNotContain("vf-1", slugs);
    }

    [Fact]
    public async Task ListProducts_FilterByFinish_Rosso()
    {
        var response = await Client.GetAsync("/api/products?finish=rosso&pageSize=20");
        var body = await Body(response);
        // ccb-x, vf-1, t-works, aero-gt, cs-1 all offer a Rosso finish.
        Assert.Equal(5, GetInt(body, "total"));
    }

    [Fact]
    public async Task GetProduct_CcbX_ReturnsFullDetail()
    {
        var response = await Client.GetAsync("/api/products/ccb-x");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await Body(response);
        Assert.Equal("CCB—X Carbon Ceramic Brake System", GetString(body, "name"));
        Assert.Equal("VLC—BRK—410X", GetString(body, "sku"));
        Assert.Equal(8490, GetInt(body, "price"));
        Assert.Equal(12, GetInt(body, "stock"));
        Assert.Equal("braking", GetString(body, "category"));
        Assert.Equal("Braking", GetString(body, "categoryLabel"));
        Assert.Equal(5, body.GetProperty("finishes").GetArrayLength());
        Assert.Equal("1,150", GetString(body.GetProperty("specStat"), "value"));
        Assert.Equal("°C", GetString(body.GetProperty("specStat"), "unit"));
        Assert.Equal("Thermal ceiling", GetString(body.GetProperty("specStat"), "label"));
        Assert.Equal(4, body.GetProperty("vehicles").GetArrayLength());
        Assert.Contains("410 mm C/SiC rotors", GetString(body, "desc"));
    }

    [Fact]
    public async Task GetProduct_Unknown_Returns404()
    {
        var response = await Client.GetAsync("/api/products/no-such-product");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Categories_ReturnsSix_WithCounts()
    {
        var response = await Client.GetAsync("/api/categories");
        var body = await Body(response);
        Assert.Equal(6, body.GetArrayLength());
        var braking = body.EnumerateArray().First(c => GetString(c, "slug") == "braking");
        Assert.Equal("Braking", GetString(braking, "name"));
        Assert.Equal(1, GetInt(braking, "productCount"));
        var chassis = body.EnumerateArray().First(c => GetString(c, "slug") == "chassis");
        Assert.Equal(2, GetInt(chassis, "productCount"));
        var powertrain = body.EnumerateArray().First(c => GetString(c, "slug") == "powertrain");
        Assert.Equal(5, GetInt(powertrain, "productCount"));
        var cockpit = body.EnumerateArray().First(c => GetString(c, "slug") == "cockpit");
        Assert.Equal(2, GetInt(cockpit, "productCount"));
        var lighting = body.EnumerateArray().First(c => GetString(c, "slug") == "lighting");
        Assert.Equal("Lighting", GetString(lighting, "name"));
        Assert.Equal(1, GetInt(lighting, "productCount"));
    }

    [Fact]
    public async Task ListProducts_FilterByCategory_Lighting()
    {
        var response = await Client.GetAsync("/api/products?category=lighting");
        var body = await Body(response);
        Assert.Equal(1, GetInt(body, "total"));
        Assert.Equal("led-1", GetString(body.GetProperty("items")[0], "slug"));
    }

    [Fact]
    public async Task ListProducts_FilterByCategory_Powertrain_Five()
    {
        var response = await Client.GetAsync("/api/products?category=powertrain&pageSize=12");
        var body = await Body(response);
        Assert.Equal(5, GetInt(body, "total"));
        var slugs = body.GetProperty("items").EnumerateArray()
            .Select(i => GetString(i, "slug")).ToList();
        Assert.Contains("ic-1", slugs);
        Assert.Contains("im-1", slugs);
        Assert.Contains("lsd-1", slugs);
    }

    [Theory]
    [InlineData("coil-x", "COIL—X Coilover Suspension", "VLC—CHS—CLX", "chassis", "Chassis", 3480, 9, 4, "24", "", "Damping clicks")]
    [InlineData("sw-1", "SW—1 Carbon Steering Wheel", "VLC—COK—SW1", "cockpit", "Cockpit", 1640, 16, 3, "350", "mm", "Wheel diameter")]
    [InlineData("ic-1", "IC—1 Front-Mount Intercooler", "VLC—PWR—IC1", "powertrain", "Powertrain", 1980, 11, 3, "8", "°C", "Above ambient at full boost")]
    [InlineData("im-1", "IM—1 Intake Manifold", "VLC—PWR—IM1", "powertrain", "Powertrain", 2260, 7, 3, "+12", "%", "Mid-range airflow")]
    [InlineData("lsd-1", "LSD—1 Limited-Slip Differential", "VLC—PWR—LSD", "powertrain", "Powertrain", 2890, 8, 3, "40", "%", "Lockup under power")]
    [InlineData("led-1", "LED—1 Matrix Headlight", "VLC—LGT—LED", "lighting", "Lighting", 3190, 10, 3, "84", "", "LED segments per lamp")]
    public async Task GetProduct_NewProduct_ReturnsFullDetail(
        string slug, string name, string sku, string category, string categoryLabel,
        int price, int stock, int finishCount, string specValue, string specUnit, string specLabel)
    {
        var response = await Client.GetAsync($"/api/products/{slug}");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await Body(response);
        Assert.Equal(name, GetString(body, "name"));
        Assert.Equal(sku, GetString(body, "sku"));
        Assert.Equal(price, GetInt(body, "price"));
        Assert.Equal(stock, GetInt(body, "stock"));
        Assert.Equal(category, GetString(body, "category"));
        Assert.Equal(categoryLabel, GetString(body, "categoryLabel"));
        Assert.Equal(finishCount, body.GetProperty("finishes").GetArrayLength());
        Assert.Equal(specValue, GetString(body.GetProperty("specStat"), "value"));
        Assert.Equal(specUnit, GetString(body.GetProperty("specStat"), "unit"));
        Assert.Equal(specLabel, GetString(body.GetProperty("specStat"), "label"));
        Assert.Equal(4, body.GetProperty("vehicles").GetArrayLength());
    }

    [Fact]
    public async Task Vehicles_ReturnsFour()
    {
        var response = await Client.GetAsync("/api/vehicles");
        var body = await Body(response);
        Assert.Equal(4, body.GetArrayLength());
        var slugs = body.EnumerateArray().Select(v => GetString(v, "slug")).ToList();
        Assert.Equal(new[] { "gt", "roadster", "suv", "track" }, slugs);
    }

    [Fact]
    public async Task VersionedRoute_ApiV1_Products_Works()
    {
        var response = await Client.GetAsync("/api/v1/products/ccb-x");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await Body(response);
        Assert.Equal("ccb-x", GetString(body, "slug"));
    }
}
