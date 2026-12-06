using Microsoft.EntityFrameworkCore;
using Veloce.Application.DTOs;
using Veloce.Application.Interfaces;
using Veloce.Domain.Entities;

namespace Veloce.Application.Services;

public interface IWishlistService
{
    Task<IReadOnlyList<WishlistItemDto>> ListAsync(int userId, CancellationToken ct = default);
    Task<WishlistItemDto> AddAsync(int userId, string productSlug, CancellationToken ct = default);
    Task RemoveAsync(int userId, string productSlug, CancellationToken ct = default);
}

public class WishlistService(IAppDbContext db) : IWishlistService
{
    public async Task<IReadOnlyList<WishlistItemDto>> ListAsync(int userId, CancellationToken ct = default)
    {
        var items = await db.WishlistItems
            .Where(w => w.UserId == userId)
            .OrderByDescending(w => w.AddedAt)
            .ToListAsync(ct);
        var slugs = items.Select(i => i.ProductSlug).ToList();
        var products = await db.Products
            .Where(p => slugs.Contains(p.Slug))
            .ToDictionaryAsync(p => p.Slug, p => (p.Name, p.Price), ct);
        return items
            .Where(i => products.ContainsKey(i.ProductSlug))
            .Select(i => new WishlistItemDto(i.ProductSlug, products[i.ProductSlug].Name, products[i.ProductSlug].Price, i.AddedAt))
            .ToList();
    }

    public async Task<WishlistItemDto> AddAsync(int userId, string productSlug, CancellationToken ct = default)
    {
        var slug = productSlug.Trim().ToLowerInvariant();
        var product = await db.Products.FirstOrDefaultAsync(p => p.Slug == slug && !p.IsDeleted, ct)
            ?? throw new KeyNotFoundException($"Product '{productSlug}' was not found.");

        // Idempotent: adding twice returns the existing entry.
        var existing = await db.WishlistItems
            .FirstOrDefaultAsync(w => w.UserId == userId && w.ProductSlug == slug, ct);
        if (existing is not null)
            return new WishlistItemDto(existing.ProductSlug, product.Name, product.Price, existing.AddedAt);

        var item = new WishlistItem { UserId = userId, ProductSlug = slug };
        db.WishlistItems.Add(item);
        await db.SaveChangesAsync(ct);
        return new WishlistItemDto(item.ProductSlug, product.Name, product.Price, item.AddedAt);
    }

    public async Task RemoveAsync(int userId, string productSlug, CancellationToken ct = default)
    {
        var slug = productSlug.Trim().ToLowerInvariant();
        var item = await db.WishlistItems
            .FirstOrDefaultAsync(w => w.UserId == userId && w.ProductSlug == slug, ct);
        if (item is null)
            return;
        db.WishlistItems.Remove(item);
        await db.SaveChangesAsync(ct);
    }
}

public interface ISavedConfigurationService
{
    Task<IReadOnlyList<SavedConfigurationDto>> ListAsync(int userId, CancellationToken ct = default);
    Task<SavedConfigurationDto> CreateAsync(int userId, CreateSavedConfigurationDto dto, CancellationToken ct = default);
    Task DeleteAsync(int userId, int id, CancellationToken ct = default);
}

public class SavedConfigurationService(IAppDbContext db) : ISavedConfigurationService
{
    private static readonly string[] ValidKinds = { "brake-kit", "kit" };

    public async Task<IReadOnlyList<SavedConfigurationDto>> ListAsync(int userId, CancellationToken ct = default)
    {
        var items = await db.SavedConfigurations
            .Where(s => s.UserId == userId)
            .OrderByDescending(s => s.CreatedAt)
            .ToListAsync(ct);
        return items.Select(s => new SavedConfigurationDto(
            s.Id, s.Name, s.Kind, CartService.ParseConfig(s.PayloadJson) ?? default, s.CreatedAt)).ToList();
    }

    public async Task<SavedConfigurationDto> CreateAsync(int userId, CreateSavedConfigurationDto dto, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            throw new InvalidOperationException("A name is required.");
        if (!ValidKinds.Contains(dto.Kind, StringComparer.OrdinalIgnoreCase))
            throw new InvalidOperationException($"Kind must be one of: {string.Join(", ", ValidKinds)}.");

        var entity = new SavedConfiguration
        {
            UserId = userId,
            Name = dto.Name.Trim(),
            Kind = dto.Kind.Trim().ToLowerInvariant(),
            PayloadJson = System.Text.Json.JsonSerializer.Serialize(dto.Payload)
        };
        db.SavedConfigurations.Add(entity);
        await db.SaveChangesAsync(ct);
        return new SavedConfigurationDto(entity.Id, entity.Name, entity.Kind, dto.Payload, entity.CreatedAt);
    }

    public async Task DeleteAsync(int userId, int id, CancellationToken ct = default)
    {
        var entity = await db.SavedConfigurations
            .FirstOrDefaultAsync(s => s.Id == id && s.UserId == userId, ct)
            ?? throw new KeyNotFoundException($"Saved configuration {id} was not found.");
        db.SavedConfigurations.Remove(entity);
        await db.SaveChangesAsync(ct);
    }
}
