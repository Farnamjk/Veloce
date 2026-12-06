using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Veloce.Application.Common;
using Veloce.Application.DTOs;
using Veloce.Application.Services;

namespace Veloce.Api.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/[controller]")]
[Route("api/[controller]")]
[Authorize(Policy = "AdminOnly")]
public class AdminController(IAdminService admin) : ApiControllerBase
{
    // --- Products ---

    [HttpGet("products")]
    public async Task<ActionResult<PagedResult<ProductSummaryDto>>> ListProducts(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? search = null,
        CancellationToken ct = default)
        => Ok(await admin.ListProductsAsync(page, pageSize, search, ct));

    [HttpPost("products")]
    public async Task<ActionResult<ProductDetailDto>> CreateProduct(AdminProductDto dto, CancellationToken ct)
        => StatusCode(StatusCodes.Status201Created, await admin.CreateProductAsync(dto, ct));

    [HttpPut("products/{id:int}")]
    public async Task<ActionResult<ProductDetailDto>> UpdateProduct(int id, AdminProductDto dto, CancellationToken ct)
        => Ok(await admin.UpdateProductAsync(id, dto, ct));

    [HttpDelete("products/{id:int}")]
    public async Task<IActionResult> DeleteProduct(int id, CancellationToken ct)
    {
        try
        {
            await admin.DeleteProductAsync(id, ct);
            return NoContent();
        }
        catch (InvalidOperationException ex) when (ex.Message.Contains("cannot be deleted"))
        {
            // Referenced by orders: 409 Conflict, not 400.
            return Conflict(new { detail = ex.Message });
        }
    }

    // --- Categories ---

    [HttpPost("categories")]
    public async Task<ActionResult<CategoryDto>> CreateCategory(CategoryWriteDto dto, CancellationToken ct)
        => StatusCode(StatusCodes.Status201Created, await admin.CreateCategoryAsync(dto, ct));

    [HttpPut("categories/{slug}")]
    public async Task<ActionResult<CategoryDto>> RenameCategory(string slug, CategoryRenameDto dto, CancellationToken ct)
        => Ok(await admin.RenameCategoryAsync(slug, dto, ct));

    [HttpDelete("categories/{slug}")]
    public async Task<IActionResult> DeleteCategory(string slug, CancellationToken ct)
    {
        try
        {
            await admin.DeleteCategoryAsync(slug, ct);
            return NoContent();
        }
        catch (InvalidOperationException ex) when (ex.Message.Contains("cannot be deleted"))
        {
            return Conflict(new { detail = ex.Message });
        }
    }

    // --- Orders ---

    [HttpGet("orders")]
    public async Task<ActionResult<PagedResult<OrderSummaryDto>>> ListOrders(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? status = null,
        CancellationToken ct = default)
        => Ok(await admin.ListOrdersAsync(page, pageSize, status, ct));

    [HttpGet("orders/{id:int}")]
    public async Task<ActionResult<OrderDetailDto>> GetOrder(int id, CancellationToken ct)
        => Ok(await admin.GetOrderAsync(id, ct));

    [HttpPut("orders/{id:int}/status")]
    public async Task<ActionResult<OrderDetailDto>> UpdateOrderStatus(int id, UpdateOrderStatusDto dto, CancellationToken ct)
        => Ok(await admin.UpdateOrderStatusAsync(id, dto.Status, ct));

    // --- Stats ---

    [HttpGet("stats")]
    public async Task<ActionResult<AdminStatsDto>> Stats(CancellationToken ct)
        => Ok(await admin.GetStatsAsync(ct));
}
