using Asp.Versioning;
using Microsoft.AspNetCore.Mvc;
using Veloce.Application.Common;
using Veloce.Application.DTOs;
using Veloce.Application.Services;

namespace Veloce.Api.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/[controller]")]
[Route("api/[controller]")]
public class ProductsController(ICatalogService catalog) : ApiControllerBase
{
    /// <summary>
    /// Paged product list. sort: featured (default) | price-asc | price-desc | name.
    /// finish filters products having that finish key or name.
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<PagedResult<ProductSummaryDto>>> List(
        [FromQuery] string? search,
        [FromQuery] string? category,
        [FromQuery] int? minPrice,
        [FromQuery] int? maxPrice,
        [FromQuery] string? finish,
        [FromQuery] string? sort,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 12,
        CancellationToken ct = default)
        => Ok(await catalog.ListProductsAsync(
            new ProductQuery(search, category, minPrice, maxPrice, finish, sort, page, pageSize), ct));

    [HttpGet("{slug}")]
    public async Task<ActionResult<ProductDetailDto>> Get(string slug, CancellationToken ct)
        => Ok(await catalog.GetProductAsync(slug, ct));

    [HttpGet("/api/v{version:apiVersion}/categories")]
    [HttpGet("/api/categories")]
    public async Task<ActionResult<IReadOnlyList<CategoryDto>>> Categories(CancellationToken ct)
        => Ok(await catalog.ListCategoriesAsync(ct));

    [HttpGet("/api/v{version:apiVersion}/vehicles")]
    [HttpGet("/api/vehicles")]
    public async Task<ActionResult<IReadOnlyList<VehicleDto>>> Vehicles(CancellationToken ct)
        => Ok(await catalog.ListVehiclesAsync(ct));
}
