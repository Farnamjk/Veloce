using Microsoft.EntityFrameworkCore;
using Veloce.Application.Common;
using Veloce.Application.DTOs;
using Veloce.Application.Interfaces;
using Veloce.Domain.Entities;

namespace Veloce.Application.Services;

public interface ICatalogService
{
    Task<PagedResult<ProductSummaryDto>> ListProductsAsync(ProductQuery query, CancellationToken ct = default);
    Task<ProductDetailDto> GetProductAsync(string slug, CancellationToken ct = default);
    Task<IReadOnlyList<CategoryDto>> ListCategoriesAsync(CancellationToken ct = default);
    Task<IReadOnlyList<VehicleDto>> ListVehiclesAsync(CancellationToken ct = default);
}

public class CatalogService(IAppDbContext db) : ICatalogService
{
    public async Task<PagedResult<ProductSummaryDto>> ListProductsAsync(ProductQuery query, CancellationToken ct = default)
    {
        var page = query.Page < 1 ? 1 : query.Page;
        var pageSize = query.PageSize < 1 ? 12 : Math.Min(query.PageSize, 100);

        var q = db.Products
            .Include(p => p.Finishes)
            .Where(p => !p.IsDeleted);

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim().ToLowerInvariant();
            q = q.Where(p => p.Name.ToLower().Contains(term)
                || p.Short.ToLower().Contains(term)
                || p.Desc.ToLower().Contains(term)
                || p.Material.ToLower().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(query.Category))
            q = q.Where(p => p.CategorySlug == query.Category.Trim().ToLowerInvariant());

        if (query.MinPrice.HasValue)
            q = q.Where(p => p.Price >= query.MinPrice.Value);
        if (query.MaxPrice.HasValue)
            q = q.Where(p => p.Price <= query.MaxPrice.Value);

        if (!string.IsNullOrWhiteSpace(query.Finish))
        {
            var finish = query.Finish.Trim().ToLowerInvariant();
            q = q.Where(p => p.Finishes.Any(f => f.Key.ToLower() == finish || f.Name.ToLower() == finish));
        }

        q = (query.Sort?.Trim().ToLowerInvariant()) switch
        {
            "price-asc" => q.OrderBy(p => p.Price).ThenBy(p => p.SortOrder),
            "price-desc" => q.OrderByDescending(p => p.Price).ThenBy(p => p.SortOrder),
            "name" => q.OrderBy(p => p.Name),
            _ => q.OrderBy(p => p.SortOrder)
        };

        var total = await q.CountAsync(ct);
        var items = await q.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        var categories = await db.Categories.ToDictionaryAsync(c => c.Slug, c => c.Name, ct);

        return new PagedResult<ProductSummaryDto>
        {
            Items = items.Select(p => CatalogMapper.ToSummary(p, categories)).ToList(),
            Total = total,
            Page = page,
            PageSize = pageSize
        };
    }

    public async Task<ProductDetailDto> GetProductAsync(string slug, CancellationToken ct = default)
    {
        var product = await db.Products
            .Include(p => p.Finishes)
            .FirstOrDefaultAsync(p => p.Slug == slug.ToLowerInvariant() && !p.IsDeleted, ct)
            ?? throw new KeyNotFoundException($"Product '{slug}' was not found.");

        var categories = await db.Categories.ToDictionaryAsync(c => c.Slug, c => c.Name, ct);
        var vehicles = await db.Vehicles.OrderBy(v => v.SortOrder).Select(v => v.Slug).ToListAsync(ct);
        return CatalogMapper.ToDetail(product, categories, vehicles);
    }

    public async Task<IReadOnlyList<CategoryDto>> ListCategoriesAsync(CancellationToken ct = default)
    {
        var categories = await db.Categories.OrderBy(c => c.SortOrder).ToListAsync(ct);
        var counts = await db.Products
            .Where(p => !p.IsDeleted)
            .GroupBy(p => p.CategorySlug)
            .ToDictionaryAsync(g => g.Key, g => g.Count(), ct);
        return categories
            .Select(c => new CategoryDto(c.Slug, c.Name, counts.TryGetValue(c.Slug, out var n) ? n : 0))
            .ToList();
    }

    public async Task<IReadOnlyList<VehicleDto>> ListVehiclesAsync(CancellationToken ct = default)
        => await db.Vehicles.OrderBy(v => v.SortOrder)
            .Select(v => new VehicleDto(v.Slug, v.Name))
            .ToListAsync(ct);
}

/// <summary>Shared product → DTO mapping (also used by the cart and admin services).</summary>
public static class CatalogMapper
{
    public static ProductSummaryDto ToSummary(Product p, IReadOnlyDictionary<string, string> categories)
        => new(
            p.Id, p.Slug, p.Sku, p.Name, p.Short,
            p.CategorySlug,
            categories.TryGetValue(p.CategorySlug, out var label) ? label : p.CategorySlug,
            p.System, p.Price, p.Unit, p.Material, p.Material,
            p.WeightKg, p.Stock,
            p.Finishes.OrderBy(f => f.SortOrder).Select(f => new FinishDto(f.Key, f.Name, f.Color, f.Delta)).ToList(),
            new SpecStatDto(p.SpecStatValue, p.SpecStatUnit, p.SpecStatLabel));

    public static ProductDetailDto ToDetail(Product p, IReadOnlyDictionary<string, string> categories, IReadOnlyList<string> vehicles)
    {
        var summary = ToSummary(p, categories);
        return new ProductDetailDto(
            summary.Id, summary.Slug, summary.Sku, summary.Name, summary.Short,
            summary.Category, summary.CategoryLabel, summary.System, summary.Price,
            summary.Unit, summary.Material, summary.MaterialLabel, summary.WeightKg,
            summary.Stock, summary.Finishes, summary.SpecStat,
            p.Desc, p.Overview, p.CompareAgainst, vehicles);
    }
}
