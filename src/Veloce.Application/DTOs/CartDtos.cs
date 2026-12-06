using System.Text.Json;

namespace Veloce.Application.DTOs;

public record CartItemDto(
    int Id,
    string ProductSlug,
    string Name,
    string? Finish,
    int UnitPrice,
    int Qty,
    int LineTotal,
    JsonElement? Configuration);

public record CartDto(
    int Id,
    IReadOnlyList<CartItemDto> Items,
    int Subtotal,
    int ItemCount,
    string? GuestToken);

public record AddCartItemDto(string ProductSlug, string? Finish, int Qty = 1, JsonElement? Configuration = null);

public record UpdateCartItemDto(int Qty);

public record MergeCartDto(string GuestToken);
