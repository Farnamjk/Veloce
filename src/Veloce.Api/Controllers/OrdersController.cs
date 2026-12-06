using System.Security.Claims;
using Asp.Versioning;
using Microsoft.AspNetCore.Mvc;
using Veloce.Application.DTOs;
using Veloce.Application.Services;

namespace Veloce.Api.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/[controller]")]
[Route("api/[controller]")]
public class OrdersController(IOrderService orders) : ApiControllerBase
{
    /// <summary>
    /// Sandbox checkout. Signed-in users check out as themselves; guests
    /// check out with a guest cart (guestToken) and an email in the shipping
    /// form. No real money moves: the sandbox approves every card except
    /// one ending 0002 (402 PaymentDeclined).
    /// </summary>
    [HttpPost("checkout")]
    public async Task<ActionResult<CheckoutResultDto>> Checkout(CheckoutDto dto, CancellationToken ct)
    {
        var email = User.FindFirstValue(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Email)
            ?? User.FindFirstValue(ClaimTypes.Email);
        var result = await orders.CheckoutAsync(CurrentUserId, email, dto, ct);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<OrderSummaryDto>>> List(CancellationToken ct)
    {
        if (!CurrentUserId.HasValue)
            return Unauthorized();
        return Ok(await orders.ListMyOrdersAsync(CurrentUserId.Value, ct));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<OrderDetailDto>> Get(int id, CancellationToken ct)
    {
        if (!CurrentUserId.HasValue && !IsAdmin)
            return Unauthorized();
        return Ok(await orders.GetOrderAsync(id, CurrentUserId, IsAdmin, ct));
    }

    /// <summary>Public tracking: order number + the email from the order. No auth.</summary>
    [HttpGet("track/{number}")]
    public async Task<ActionResult<TrackOrderDto>> Track(string number, [FromQuery] string? email, CancellationToken ct)
        => Ok(await orders.TrackOrderAsync(number, email ?? string.Empty, ct));
}
