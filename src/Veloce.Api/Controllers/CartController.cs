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
public class CartController(ICartService carts) : ApiControllerBase
{
    /// <summary>
    /// The current cart: the signed-in user's cart, or the guest cart named
    /// by the X-Guest-Token header. No identity → an empty cart.
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<CartDto>> Get(CancellationToken ct)
        => Ok(await carts.GetCartAsync(CurrentUserId, GuestToken, ct));

    [HttpPost("items")]
    public async Task<ActionResult<CartDto>> AddItem(AddCartItemDto dto, CancellationToken ct)
        => StatusCode(StatusCodes.Status201Created,
            await carts.AddItemAsync(CurrentUserId, GuestToken, dto, ct));

    [HttpPut("items/{itemId:int}")]
    public async Task<ActionResult<CartDto>> UpdateItem(int itemId, UpdateCartItemDto dto, CancellationToken ct)
        => Ok(await carts.UpdateItemAsync(CurrentUserId, GuestToken, itemId, dto.Qty, ct));

    [HttpDelete("items/{itemId:int}")]
    public async Task<ActionResult<CartDto>> RemoveItem(int itemId, CancellationToken ct)
        => Ok(await carts.RemoveItemAsync(CurrentUserId, GuestToken, itemId, ct));

    [HttpDelete]
    public async Task<IActionResult> Clear(CancellationToken ct)
    {
        await carts.ClearCartAsync(CurrentUserId, GuestToken, ct);
        return NoContent();
    }

    /// <summary>Merges the guest cart named by guestToken into the signed-in user's cart.</summary>
    [HttpPost("merge")]
    [Authorize]
    public async Task<ActionResult<CartDto>> Merge(MergeCartDto dto, CancellationToken ct)
        => Ok(await carts.MergeGuestCartAsync(CurrentUserId!.Value, dto.GuestToken, ct));
}
