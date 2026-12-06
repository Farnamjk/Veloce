using Microsoft.EntityFrameworkCore;
using Veloce.Application.Common;
using Veloce.Application.DTOs;
using Veloce.Application.Interfaces;
using Veloce.Domain.Entities;

namespace Veloce.Application.Services;

public interface IAdminService
{
    Task<PagedResult<ProductSummaryDto>> ListProductsAsync(int page, int pageSize, string? search, CancellationToken ct = default);
    Task<ProductDetailDto> CreateProductAsync(AdminProductDto dto, CancellationToken ct = default);
    Task<ProductDetailDto> UpdateProductAsync(int id, AdminProductDto dto, CancellationToken ct = default);
    Task DeleteProductAsync(int id, CancellationToken ct = default);

    Task<CategoryDto> CreateCategoryAsync(CategoryWriteDto dto, CancellationToken ct = default);
    Task<CategoryDto> RenameCategoryAsync(string slug, CategoryRenameDto dto, CancellationToken ct = default);
    Task DeleteCategoryAsync(string slug, CancellationToken ct = default);

    Task<PagedResult<OrderSummaryDto>> ListOrdersAsync(int page, int pageSize, string? status, CancellationToken ct = default);
    Task<OrderDetailDto> GetOrderAsync(int id, CancellationToken ct = default);
    Task<OrderDetailDto> UpdateOrderStatusAsync(int id, string status, CancellationToken ct = default);

    Task<AdminStatsDto> GetStatsAsync(CancellationToken ct = default);
}

public class AdminService(IAppDbContext db) : IAdminService
{
    /// <summary>Stock at or below this is reported as low stock.</summary>
    public const int LowStockThreshold = 10;

    public async Task<PagedResult<ProductSummaryDto>> ListProductsAsync(int page, int pageSize, string? search, CancellationToken ct = default)
    {
        page = page < 1 ? 1 : page;
        pageSize = pageSize < 1 ? 20 : Math.Min(pageSize, 100);
        var q = db.Products.Include(p => p.Finishes).Where(p => !p.IsDeleted);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            q = q.Where(p => p.Name.ToLower().Contains(term) || p.Slug.ToLower().Contains(term) || p.Sku.ToLower().Contains(term));
        }
        var total = await q.CountAsync(ct);
        var items = await q.OrderBy(p => p.SortOrder).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        var categories = await db.Categories.ToDictionaryAsync(c => c.Slug, c => c.Name, ct);
        return new PagedResult<ProductSummaryDto>
        {
            Items = items.Select(p => CatalogMapper.ToSummary(p, categories)).ToList(),
            Total = total,
            Page = page,
            PageSize = pageSize
        };
    }

    public async Task<ProductDetailDto> CreateProductAsync(AdminProductDto dto, CancellationToken ct = default)
    {
        var slug = dto.Slug.Trim().ToLowerInvariant();
        if (await db.Products.AnyAsync(p => p.Slug == slug, ct))
            throw new InvalidOperationException($"A product with slug '{slug}' already exists.");
        if (!await db.Categories.AnyAsync(c => c.Slug == dto.Category.Trim().ToLowerInvariant(), ct))
            throw new InvalidOperationException($"Category '{dto.Category}' does not exist.");

        var product = FromDto(dto, slug);
        product.SortOrder = (await db.Products.MaxAsync(p => (int?)p.SortOrder, ct) ?? 0) + 1;
        db.Products.Add(product);
        await db.SaveChangesAsync(ct);
        return await GetDetailAsync(product.Id, ct);
    }

    public async Task<ProductDetailDto> UpdateProductAsync(int id, AdminProductDto dto, CancellationToken ct = default)
    {
        var product = await db.Products.Include(p => p.Finishes)
            .FirstOrDefaultAsync(p => p.Id == id && !p.IsDeleted, ct)
            ?? throw new KeyNotFoundException($"Product {id} was not found.");

        var slug = dto.Slug.Trim().ToLowerInvariant();
        if (slug != product.Slug && await db.Products.AnyAsync(p => p.Slug == slug, ct))
            throw new InvalidOperationException($"A product with slug '{slug}' already exists.");
        if (!await db.Categories.AnyAsync(c => c.Slug == dto.Category.Trim().ToLowerInvariant(), ct))
            throw new InvalidOperationException($"Category '{dto.Category}' does not exist.");

        ApplyDto(product, dto, slug);
        await db.SaveChangesAsync(ct);
        return await GetDetailAsync(product.Id, ct);
    }

    public async Task DeleteProductAsync(int id, CancellationToken ct = default)
    {
        var product = await db.Products.FirstOrDefaultAsync(p => p.Id == id && !p.IsDeleted, ct)
            ?? throw new KeyNotFoundException($"Product {id} was not found.");
        if (await db.OrderItems.AnyAsync(i => i.ProductSlug == product.Slug, ct))
            throw new InvalidOperationException(
                $"Product '{product.Slug}' cannot be deleted because existing orders reference it.");
        // Soft-delete: keeps order history intact and the slug reserved.
        product.IsDeleted = true;
        await db.SaveChangesAsync(ct);
    }

    public async Task<CategoryDto> CreateCategoryAsync(CategoryWriteDto dto, CancellationToken ct = default)
    {
        var slug = dto.Slug.Trim().ToLowerInvariant();
        if (await db.Categories.AnyAsync(c => c.Slug == slug, ct))
            throw new InvalidOperationException($"A category with slug '{slug}' already exists.");
        var category = new Category
        {
            Slug = slug,
            Name = dto.Name.Trim(),
            SortOrder = (await db.Categories.MaxAsync(c => (int?)c.SortOrder, ct) ?? 0) + 1
        };
        db.Categories.Add(category);
        await db.SaveChangesAsync(ct);
        return new CategoryDto(category.Slug, category.Name, 0);
    }

    public async Task<CategoryDto> RenameCategoryAsync(string slug, CategoryRenameDto dto, CancellationToken ct = default)
    {
        var category = await db.Categories.FirstOrDefaultAsync(c => c.Slug == slug.ToLowerInvariant(), ct)
            ?? throw new KeyNotFoundException($"Category '{slug}' was not found.");
        category.Name = dto.Name.Trim();
        await db.SaveChangesAsync(ct);
        var count = await db.Products.CountAsync(p => p.CategorySlug == category.Slug && !p.IsDeleted, ct);
        return new CategoryDto(category.Slug, category.Name, count);
    }

    public async Task DeleteCategoryAsync(string slug, CancellationToken ct = default)
    {
        var category = await db.Categories.FirstOrDefaultAsync(c => c.Slug == slug.ToLowerInvariant(), ct)
            ?? throw new KeyNotFoundException($"Category '{slug}' was not found.");
        if (await db.Products.AnyAsync(p => p.CategorySlug == category.Slug && !p.IsDeleted, ct))
            throw new InvalidOperationException($"Category '{slug}' cannot be deleted because products use it.");
        db.Categories.Remove(category);
        await db.SaveChangesAsync(ct);
    }

    public async Task<PagedResult<OrderSummaryDto>> ListOrdersAsync(int page, int pageSize, string? status, CancellationToken ct = default)
    {
        page = page < 1 ? 1 : page;
        pageSize = pageSize < 1 ? 20 : Math.Min(pageSize, 100);
        var q = db.Orders.Include(o => o.Items).AsQueryable();
        if (!string.IsNullOrWhiteSpace(status))
        {
            if (!OrderStatusLabels.TryParse(status, out var parsed))
                throw new InvalidOperationException($"Unknown order status '{status}'.");
            q = q.Where(o => o.Status == parsed);
        }
        var total = await q.CountAsync(ct);
        var items = await q.OrderByDescending(o => o.CreatedAt).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        return new PagedResult<OrderSummaryDto>
        {
            Items = items.Select(o => new OrderSummaryDto(
                o.Id, o.Number, o.Status.Label(), o.Total, o.Items.Sum(i => i.Qty), o.CreatedAt)).ToList(),
            Total = total,
            Page = page,
            PageSize = pageSize
        };
    }

    public async Task<OrderDetailDto> GetOrderAsync(int id, CancellationToken ct = default)
    {
        var order = await db.Orders.Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == id, ct)
            ?? throw new KeyNotFoundException($"Order {id} was not found.");
        return OrderService.ToDetailDto(order);
    }

    public async Task<OrderDetailDto> UpdateOrderStatusAsync(int id, string status, CancellationToken ct = default)
    {
        if (!OrderStatusLabels.TryParse(status, out var parsed))
            throw new InvalidOperationException($"Unknown order status '{status}'.");
        var order = await db.Orders.Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == id, ct)
            ?? throw new KeyNotFoundException($"Order {id} was not found.");

        order.Status = parsed;
        order.UpdatedAt = DateTime.UtcNow;
        var now = DateTime.UtcNow;
        // Stamp every step up to the new status, so the timeline stays consistent
        // even when an admin jumps ahead (e.g. straight to Shipped).
        foreach (var step in OrderStatusLabels.Flow)
        {
            switch (step)
            {
                case OrderStatus.OrderPlaced: order.PlacedAt ??= now; break;
                case OrderStatus.InProduction: order.InProductionAt ??= now; break;
                case OrderStatus.QualityCheck: order.QualityCheckAt ??= now; break;
                case OrderStatus.Shipped: order.ShippedAt ??= now; break;
                case OrderStatus.Delivered: order.DeliveredAt ??= now; break;
            }
            if (step == parsed)
                break;
        }
        await db.SaveChangesAsync(ct);
        return OrderService.ToDetailDto(order);
    }

    public async Task<AdminStatsDto> GetStatsAsync(CancellationToken ct = default)
    {
        var totalRevenue = await db.Orders.SumAsync(o => (int?)o.Total, ct) ?? 0;
        var orderCount = await db.Orders.CountAsync(ct);
        var productCount = await db.Products.CountAsync(p => !p.IsDeleted, ct);
        var lowStock = await db.Products
            .Where(p => !p.IsDeleted && p.Stock < LowStockThreshold)
            .OrderBy(p => p.Stock)
            .Select(p => new LowStockDto(p.Slug, p.Name, p.Stock))
            .ToListAsync(ct);
        return new AdminStatsDto(totalRevenue, orderCount, productCount, lowStock);
    }

    private async Task<ProductDetailDto> GetDetailAsync(int id, CancellationToken ct)
    {
        var product = await db.Products.Include(p => p.Finishes)
            .FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new KeyNotFoundException($"Product {id} was not found.");
        var categories = await db.Categories.ToDictionaryAsync(c => c.Slug, c => c.Name, ct);
        var vehicles = await db.Vehicles.OrderBy(v => v.SortOrder).Select(v => v.Slug).ToListAsync(ct);
        return CatalogMapper.ToDetail(product, categories, vehicles);
    }

    private static Product FromDto(AdminProductDto dto, string slug)
    {
        var product = new Product();
        ApplyDto(product, dto, slug);
        return product;
    }

    private static void ApplyDto(Product product, AdminProductDto dto, string slug)
    {
        product.Slug = slug;
        product.Sku = dto.Sku.Trim();
        product.Name = dto.Name.Trim();
        product.Short = dto.Short.Trim();
        product.CategorySlug = dto.Category.Trim().ToLowerInvariant();
        product.System = dto.System.Trim();
        product.Price = dto.Price;
        product.Unit = dto.Unit.Trim();
        product.Material = dto.Material.Trim();
        product.WeightKg = dto.WeightKg;
        product.Stock = dto.Stock;
        product.Desc = dto.Desc.Trim();
        product.Overview = dto.Overview.Trim();
        product.CompareAgainst = dto.CompareAgainst.Trim();
        product.SpecStatValue = dto.SpecStatValue.Trim();
        product.SpecStatUnit = dto.SpecStatUnit.Trim();
        product.SpecStatLabel = dto.SpecStatLabel.Trim();
        product.ModelType = dto.ModelType.Trim();

        if (dto.Finishes is not null)
        {
            product.Finishes.Clear();
            var order = 0;
            foreach (var f in dto.Finishes)
            {
                product.Finishes.Add(new ProductFinish
                {
                    Key = string.IsNullOrWhiteSpace(f.Key)
                        ? f.Name.Trim().ToLowerInvariant().Replace(" ", "-")
                        : f.Key.Trim().ToLowerInvariant(),
                    Name = f.Name.Trim(),
                    Color = f.Color.Trim(),
                    Delta = f.Delta,
                    SortOrder = order++
                });
            }
        }
    }
}
