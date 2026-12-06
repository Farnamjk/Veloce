using Microsoft.EntityFrameworkCore;
using Veloce.Application.Common;
using Veloce.Application.DTOs;
using Veloce.Application.Interfaces;

namespace Veloce.Application.Services;

public interface IConfiguratorService
{
    Task<BrakeKitDto> GetBrakeKitAsync(CancellationToken ct = default);
    Task<BrakeKitPriceDto> PriceBrakeKitAsync(BrakeKitPriceRequest request, CancellationToken ct = default);
    Task<KitPriceDto> PriceKitAsync(KitPriceRequest request, CancellationToken ct = default);
}

public class ConfiguratorService(IAppDbContext db) : IConfiguratorService
{
    public const string BrakeKitProductSlug = "ccb-x";
    public const int BrakeKitBasePrice = 8490;

    /// <summary>The five products the full-kit builder covers, in display order.</summary>
    public static readonly IReadOnlyList<string> KitProductSlugs =
        new[] { "ccb-x", "vf-1", "ti-race", "aero-gt", "cs-1" };

    public async Task<BrakeKitDto> GetBrakeKitAsync(CancellationToken ct = default)
    {
        var groups = await LoadGroupsAsync(ct);
        return new BrakeKitDto(BrakeKitBasePrice, BrakeKitProductSlug,
            groups.Select(g => new ConfiguratorGroupDto(g.Key, g.Label,
                g.Options.OrderBy(o => o.SortOrder)
                    .Select(o => new ConfiguratorOptionDto(o.Key, o.Name, o.Sub, o.PriceDelta, o.Code))
                    .ToList())).ToList());
    }

    public async Task<BrakeKitPriceDto> PriceBrakeKitAsync(BrakeKitPriceRequest request, CancellationToken ct = default)
    {
        var groups = await LoadGroupsAsync(ct);
        var picks = new Dictionary<string, string?>
        {
            ["finish"] = request.Finish,
            ["rotor"] = request.Rotor,
            ["pads"] = request.Pads,
            ["lines"] = request.Lines,
            ["service"] = request.Service
        };

        var selections = new List<BrakeKitSelectionDto>();
        var total = BrakeKitBasePrice;
        foreach (var group in groups)
        {
            var options = group.Options.OrderBy(o => o.SortOrder).ToList();
            var picked = picks.TryGetValue(group.Key, out var key) && !string.IsNullOrWhiteSpace(key)
                ? options.FirstOrDefault(o => o.Key.Equals(key.Trim(), StringComparison.OrdinalIgnoreCase))
                    ?? throw new InvalidOperationException($"Unknown option '{key}' for group '{group.Key}'.")
                : options.First(); // missing = default first option
            selections.Add(new BrakeKitSelectionDto(group.Key, picked.Key, picked.Name, picked.PriceDelta));
            total += picked.PriceDelta;
        }

        return new BrakeKitPriceDto(BrakeKitBasePrice, selections, total);
    }

    public async Task<KitPriceDto> PriceKitAsync(KitPriceRequest request, CancellationToken ct = default)
    {
        if (request.Items is null || request.Items.Count == 0)
            throw new InvalidOperationException("The kit must contain at least one item.");

        var lines = new List<KitPriceLineDto>();
        var subtotal = 0;
        foreach (var item in request.Items)
        {
            if (!KitProductSlugs.Contains(item.ProductSlug, StringComparer.OrdinalIgnoreCase))
                throw new InvalidOperationException($"Product '{item.ProductSlug}' is not part of the full kit.");
            if (item.Qty < 1)
                throw new InvalidOperationException("Quantity must be at least 1.");

            var product = await db.Products
                .Include(p => p.Finishes)
                .FirstOrDefaultAsync(p => p.Slug == item.ProductSlug.ToLowerInvariant() && !p.IsDeleted, ct)
                ?? throw new KeyNotFoundException($"Product '{item.ProductSlug}' was not found.");

            var delta = ResolveFinishDelta(product, item.Finish);
            var unitPrice = product.Price + delta;
            var lineTotal = unitPrice * item.Qty;
            subtotal += lineTotal;
            lines.Add(new KitPriceLineDto(product.Slug, product.Name, item.Finish, item.Qty, unitPrice, lineTotal));
        }

        // 5% bundle discount when all five kit products are present (qty ≥ 1 each).
        var present = lines.Select(l => l.ProductSlug).Distinct(StringComparer.OrdinalIgnoreCase).ToHashSet(StringComparer.OrdinalIgnoreCase);
        var discount = KitProductSlugs.All(s => present.Contains(s))
            ? (int)Math.Round(subtotal * 0.05, MidpointRounding.AwayFromZero)
            : 0;

        return new KitPriceDto(lines, subtotal, discount, subtotal - discount);
    }

    /// <summary>Returns the price delta for a finish name/key; null finish = default (first) finish.</summary>
    internal static int ResolveFinishDelta(Domain.Entities.Product product, string? finish)
    {
        if (string.IsNullOrWhiteSpace(finish))
            return product.Finishes.OrderBy(f => f.SortOrder).FirstOrDefault()?.Delta ?? 0;
        var match = product.Finishes.FirstOrDefault(f =>
            f.Key.Equals(finish.Trim(), StringComparison.OrdinalIgnoreCase)
            || f.Name.Equals(finish.Trim(), StringComparison.OrdinalIgnoreCase))
            ?? throw new InvalidOperationException($"Finish '{finish}' is not available for product '{product.Slug}'.");
        return match.Delta;
    }

    private async Task<List<Domain.Entities.ConfiguratorGroup>> LoadGroupsAsync(CancellationToken ct)
        => await db.ConfiguratorGroups
            .Include(g => g.Options)
            .OrderBy(g => g.SortOrder)
            .ToListAsync(ct);
}
