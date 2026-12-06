using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Veloce.Application.DTOs;
using Veloce.Application.Services;

namespace Veloce.Api.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/[controller]")]
[Route("api/[controller]")]
[Authorize]
public class WishlistController(IWishlistService wishlist) : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<WishlistItemDto>>> List(CancellationToken ct)
        => Ok(await wishlist.ListAsync(CurrentUserId!.Value, ct));

    /// <summary>Idempotent: adding a product that is already wishlisted returns the existing entry.</summary>
    [HttpPost]
    public async Task<ActionResult<WishlistItemDto>> Add(AddWishlistDto dto, CancellationToken ct)
        => StatusCode(StatusCodes.Status201Created,
            await wishlist.AddAsync(CurrentUserId!.Value, dto.ProductSlug, ct));

    [HttpDelete("{productSlug}")]
    public async Task<IActionResult> Remove(string productSlug, CancellationToken ct)
    {
        await wishlist.RemoveAsync(CurrentUserId!.Value, productSlug, ct);
        return NoContent();
    }
}
