using System.Text.Json;

namespace Veloce.Application.DTOs;

public record WishlistItemDto(string ProductSlug, string Name, int Price, DateTime AddedAt);

public record AddWishlistDto(string ProductSlug);

public record SavedConfigurationDto(int Id, string Name, string Kind, JsonElement Payload, DateTime CreatedAt);

public record CreateSavedConfigurationDto(string Name, string Kind, JsonElement Payload);

public record AdminStatsDto(int TotalRevenue, int OrderCount, int ProductCount, IReadOnlyList<LowStockDto> LowStock);

public record LowStockDto(string Slug, string Name, int Stock);

public record CategoryWriteDto(string Slug, string Name);

public record CategoryRenameDto(string Name);
