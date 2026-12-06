using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Veloce.Application.Common;
using Veloce.Application.DTOs;
using Veloce.Application.Interfaces;
using Veloce.Domain.Entities;

namespace Veloce.Application.Services;

public interface ICartService
{
    Task<CartDto> GetCartAsync(int? userId, string? guestToken, CancellationToken ct = default);
    Task<CartDto> AddItemAsync(int? userId, string? guestToken, AddCartItemDto dto, CancellationToken ct = default);
    /// <summary>
    /// Adds a line with an explicit unit price (used for configured items,
    /// e.g. a brake kit whose price is the configurator total, not
    /// base price + finish delta). The public cart endpoint never accepts
    /// a client-supplied price; only server-side code passes an override.
    /// </summary>
    Task<CartDto> AddItemAsync(int? userId, string? guestToken, AddCartItemDto dto, int? unitPriceOverride, CancellationToken ct = default);
    Task<CartDto> UpdateItemAsync(int? userId, string? guestToken, int itemId, int qty, CancellationToken ct = default);
    Task<CartDto> RemoveItemAsync(int? userId, string? guestToken, int itemId, CancellationToken ct = default);
    Task ClearCartAsync(int? userId, string? guestToken, CancellationToken ct = default);
    Task<CartDto> MergeGuestCartAsync(int userId, string guestToken, CancellationToken ct = default);
}

public class CartService(IAppDbContext db) : ICartService
{
    public const string GuestTokenHeader = "X-Guest-Token";

    public async Task<CartDto> GetCartAsync(int? userId, string? guestToken, CancellationToken ct = default)
    {
        var cart = await FindCartAsync(userId, guestToken, ct);
        return cart is null
            ? new CartDto(0, Array.Empty<CartItemDto>(), 0, 0, guestToken)
            : await ToDtoAsync(cart, ct);
    }

    public async Task<CartDto> AddItemAsync(int? userId, string? guestToken, AddCartItemDto dto, CancellationToken ct = default)
        => await AddItemAsync(userId, guestToken, dto, unitPriceOverride: null, ct);

    public async Task<CartDto> AddItemAsync(int? userId, string? guestToken, AddCartItemDto dto, int? unitPriceOverride, CancellationToken ct = default)
    {
        if (dto.Qty < 1)
            throw new InvalidOperationException("Quantity must be at least 1.");

        var product = await db.Products
            .Include(p => p.Finishes)
            .FirstOrDefaultAsync(p => p.Slug == dto.ProductSlug.ToLowerInvariant() && !p.IsDeleted, ct)
            ?? throw new KeyNotFoundException($"Product '{dto.ProductSlug}' was not found.");

        var delta = ConfiguratorService.ResolveFinishDelta(product, dto.Finish);
        var unitPrice = unitPriceOverride ?? product.Price + delta;
        var configJson = dto.Configuration is null ? null : JsonSerializer.Serialize(dto.Configuration.Value);

        var cart = await FindCartAsync(userId, guestToken, ct) ?? await CreateCartAsync(userId, guestToken, ct);

        // Same product + finish + configuration merges into one line.
        var existing = cart.Items.FirstOrDefault(i =>
            i.ProductSlug == product.Slug
            && string.Equals(i.Finish ?? string.Empty, dto.Finish ?? string.Empty, StringComparison.OrdinalIgnoreCase)
            && string.Equals(i.ConfigurationJson ?? string.Empty, configJson ?? string.Empty, StringComparison.Ordinal));
        var newQty = (existing?.Qty ?? 0) + dto.Qty;
        if (newQty > product.Stock)
            throw new InsufficientStockException(
                $"Only {product.Stock} unit(s) of '{product.Name}' are in stock; {newQty} requested.");

        if (existing is not null)
        {
            existing.Qty = newQty;
        }
        else
        {
            cart.Items.Add(new CartItem
            {
                ProductSlug = product.Slug,
                Finish = dto.Finish,
                UnitPrice = unitPrice,
                Qty = dto.Qty,
                ConfigurationJson = configJson
            });
        }

        cart.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return await ToDtoAsync(cart, ct);
    }

    public async Task<CartDto> UpdateItemAsync(int? userId, string? guestToken, int itemId, int qty, CancellationToken ct = default)
    {
        if (qty < 0)
            throw new InvalidOperationException("Quantity cannot be negative.");

        var cart = await FindCartAsync(userId, guestToken, ct)
            ?? throw new KeyNotFoundException("Cart was not found.");
        var item = cart.Items.FirstOrDefault(i => i.Id == itemId)
            ?? throw new KeyNotFoundException($"Cart item {itemId} was not found.");

        if (qty == 0)
        {
            db.CartItems.Remove(item);
        }
        else
        {
            var product = await db.Products.FirstOrDefaultAsync(p => p.Slug == item.ProductSlug, ct);
            if (product is not null && qty > product.Stock)
                throw new InsufficientStockException(
                    $"Only {product.Stock} unit(s) of '{product.Name}' are in stock; {qty} requested.");
            item.Qty = qty;
        }

        cart.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return await ToDtoAsync(cart, ct);
    }

    public async Task<CartDto> RemoveItemAsync(int? userId, string? guestToken, int itemId, CancellationToken ct = default)
    {
        var cart = await FindCartAsync(userId, guestToken, ct)
            ?? throw new KeyNotFoundException("Cart was not found.");
        var item = cart.Items.FirstOrDefault(i => i.Id == itemId)
            ?? throw new KeyNotFoundException($"Cart item {itemId} was not found.");

        db.CartItems.Remove(item);
        cart.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return await ToDtoAsync(cart, ct);
    }

    public async Task ClearCartAsync(int? userId, string? guestToken, CancellationToken ct = default)
    {
        var cart = await FindCartAsync(userId, guestToken, ct);
        if (cart is null)
            return;
        db.CartItems.RemoveRange(cart.Items);
        cart.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    public async Task<CartDto> MergeGuestCartAsync(int userId, string guestToken, CancellationToken ct = default)
    {
        var guestCart = await FindCartAsync(null, guestToken, ct);
        if (guestCart is null || guestCart.Items.Count == 0)
            return await GetCartAsync(userId, null, ct);

        var userCart = await FindCartAsync(userId, null, ct) ?? await CreateCartAsync(userId, null, ct);

        foreach (var guestItem in guestCart.Items.ToList())
        {
            var product = await db.Products.FirstOrDefaultAsync(p => p.Slug == guestItem.ProductSlug, ct);
            var existing = userCart.Items.FirstOrDefault(i =>
                i.ProductSlug == guestItem.ProductSlug
                && string.Equals(i.Finish ?? string.Empty, guestItem.Finish ?? string.Empty, StringComparison.OrdinalIgnoreCase)
                && string.Equals(i.ConfigurationJson ?? string.Empty, guestItem.ConfigurationJson ?? string.Empty, StringComparison.Ordinal));
            var mergedQty = (existing?.Qty ?? 0) + guestItem.Qty;
            if (product is not null && mergedQty > product.Stock)
                mergedQty = product.Stock; // cap at stock rather than dropping the line
            if (mergedQty <= 0)
                continue;

            if (existing is not null)
                existing.Qty = mergedQty;
            else
                userCart.Items.Add(new CartItem
                {
                    ProductSlug = guestItem.ProductSlug,
                    Finish = guestItem.Finish,
                    UnitPrice = guestItem.UnitPrice,
                    Qty = mergedQty,
                    ConfigurationJson = guestItem.ConfigurationJson
                });
        }

        db.Carts.Remove(guestCart);
        userCart.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return await ToDtoAsync(userCart, ct);
    }

    private async Task<Cart?> FindCartAsync(int? userId, string? guestToken, CancellationToken ct)
    {
        if (userId.HasValue)
            return await db.Carts.Include(c => c.Items)
                .FirstOrDefaultAsync(c => c.UserId == userId.Value, ct);
        if (!string.IsNullOrWhiteSpace(guestToken))
            return await db.Carts.Include(c => c.Items)
                .FirstOrDefaultAsync(c => c.GuestToken == guestToken, ct);
        return null;
    }

    private async Task<Cart> CreateCartAsync(int? userId, string? guestToken, CancellationToken ct)
    {
        var cart = new Cart
        {
            UserId = userId,
            GuestToken = userId.HasValue ? null : (guestToken ?? Guid.NewGuid().ToString())
        };
        db.Carts.Add(cart);
        await db.SaveChangesAsync(ct);
        return cart;
    }

    private async Task<CartDto> ToDtoAsync(Cart cart, CancellationToken ct)
    {
        var slugs = cart.Items.Select(i => i.ProductSlug).Distinct().ToList();
        var names = await db.Products
            .Where(p => slugs.Contains(p.Slug))
            .ToDictionaryAsync(p => p.Slug, p => p.Name, ct);

        var items = cart.Items.Select(i => new CartItemDto(
            i.Id,
            i.ProductSlug,
            names.TryGetValue(i.ProductSlug, out var name) ? name : i.ProductSlug,
            i.Finish,
            i.UnitPrice,
            i.Qty,
            i.UnitPrice * i.Qty,
            ParseConfig(i.ConfigurationJson))).ToList();

        return new CartDto(
            cart.Id,
            items,
            items.Sum(i => i.LineTotal),
            items.Sum(i => i.Qty),
            cart.GuestToken);
    }

    internal static JsonElement? ParseConfig(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
            return null;
        try
        {
            using var doc = JsonDocument.Parse(json);
            return doc.RootElement.Clone();
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
