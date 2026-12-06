using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Veloce.Application.Services;

namespace Veloce.Api.Controllers;

/// <summary>Shared helpers: current user id (JWT sub claim) and guest token header.</summary>
public abstract class ApiControllerBase : ControllerBase
{
    protected int? CurrentUserId
    {
        get
        {
            var raw = User.FindFirstValue(JwtRegisteredClaimNames.Sub)
                ?? User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.TryParse(raw, out var id) ? id : null;
        }
    }

    protected bool IsAdmin => User.IsInRole("Admin");

    protected string? GuestToken => Request.Headers.TryGetValue(CartService.GuestTokenHeader, out var value)
        ? value.ToString()
        : null;
}
