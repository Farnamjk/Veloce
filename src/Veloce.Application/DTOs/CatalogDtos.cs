namespace Veloce.Application.DTOs;

public record FinishDto(string Key, string Name, string Color, int Delta);

public record SpecStatDto(string Value, string Unit, string Label);

public record ProductSummaryDto(
    int Id,
    string Slug,
    string Sku,
    string Name,
    string Short,
    string Category,
    string CategoryLabel,
    string System,
    int Price,
    string Unit,
    string Material,
    string MaterialLabel,
    double WeightKg,
    int Stock,
    IReadOnlyList<FinishDto> Finishes,
    SpecStatDto SpecStat);

public record ProductDetailDto(
    int Id,
    string Slug,
    string Sku,
    string Name,
    string Short,
    string Category,
    string CategoryLabel,
    string System,
    int Price,
    string Unit,
    string Material,
    string MaterialLabel,
    double WeightKg,
    int Stock,
    IReadOnlyList<FinishDto> Finishes,
    SpecStatDto SpecStat,
    string Desc,
    string Overview,
    string CompareAgainst,
    IReadOnlyList<string> Vehicles);

public record CategoryDto(string Slug, string Name, int ProductCount);

public record VehicleDto(string Slug, string Name);

public record ProductQuery(
    string? Search,
    string? Category,
    int? MinPrice,
    int? MaxPrice,
    string? Finish,
    string? Sort,
    int Page = 1,
    int PageSize = 12);

/// <summary>Admin write model for a product (create/update). Finishes replace the existing set.</summary>
public record AdminProductDto(
    string Slug,
    string Sku,
    string Name,
    string Short,
    string Category,
    string System,
    int Price,
    string Unit,
    string Material,
    double WeightKg,
    int Stock,
    string Desc,
    string Overview,
    string CompareAgainst,
    string SpecStatValue,
    string SpecStatUnit,
    string SpecStatLabel,
    string ModelType,
    IReadOnlyList<FinishDto>? Finishes);
