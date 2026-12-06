using Asp.Versioning;
using Microsoft.AspNetCore.Mvc;
using Veloce.Application.DTOs;
using Veloce.Application.Services;

namespace Veloce.Api.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/[controller]")]
[Route("api/[controller]")]
public class ConfiguratorController(IConfiguratorService configurator, ICartService carts) : ApiControllerBase
{
    [HttpGet("brake-kit")]
    public async Task<ActionResult<BrakeKitDto>> GetBrakeKit(CancellationToken ct)
        => Ok(await configurator.GetBrakeKitAsync(ct));

    [HttpPost("brake-kit/price")]
    public async Task<ActionResult<BrakeKitPriceDto>> PriceBrakeKit(BrakeKitPriceRequest request, CancellationToken ct)
        => Ok(await configurator.PriceBrakeKitAsync(request, ct));

    [HttpPost("kit/price")]
    public async Task<ActionResult<KitPriceDto>> PriceKit(KitPriceRequest request, CancellationToken ct)
        => Ok(await configurator.PriceKitAsync(request, ct));

    /// <summary>
    /// Adds the configured brake kit to the cart as one line, with the
    /// selections stored as configurationJson. Works for signed-in users
    /// and for guests (X-Guest-Token header).
    /// </summary>
    [HttpPost("brake-kit/add-to-cart")]
    public async Task<ActionResult<CartDto>> AddBrakeKitToCart(BrakeKitAddToCartRequest request, CancellationToken ct)
    {
        var price = await configurator.PriceBrakeKitAsync(
            new BrakeKitPriceRequest(request.Finish, request.Rotor, request.Pads, request.Lines, request.Service), ct);

        var configuration = new System.Text.Json.JsonElement();
        using (var doc = System.Text.Json.JsonDocument.Parse(
                   System.Text.Json.JsonSerializer.Serialize(new
                   {
                       kind = "brake-kit",
                       productSlug = ConfiguratorService.BrakeKitProductSlug,
                       selections = price.Selections,
                       totalPrice = price.TotalPrice
                   })))
        {
            configuration = doc.RootElement.Clone();
        }

        var finishName = price.Selections.FirstOrDefault(s => s.Group == "finish")?.OptionName;
        // The cart line is priced at the full configurator total (all
        // option deltas), not just base price + finish delta.
        var cart = await carts.AddItemAsync(CurrentUserId, GuestToken,
            new AddCartItemDto(ConfiguratorService.BrakeKitProductSlug, finishName, request.Qty < 1 ? 1 : request.Qty, configuration),
            price.TotalPrice, ct);
        return Ok(cart);
    }
}
