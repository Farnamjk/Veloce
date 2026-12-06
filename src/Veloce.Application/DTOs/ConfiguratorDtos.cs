namespace Veloce.Application.DTOs;

public record ConfiguratorOptionDto(string Key, string Name, string Sub, int PriceDelta, string Code);

public record ConfiguratorGroupDto(string Key, string Label, IReadOnlyList<ConfiguratorOptionDto> Options);

public record BrakeKitDto(int BasePrice, string ProductSlug, IReadOnlyList<ConfiguratorGroupDto> Groups);

/// <summary>Option keys per group; missing = the group's default (first) option.</summary>
public record BrakeKitPriceRequest(
    string? Finish,
    string? Rotor,
    string? Pads,
    string? Lines,
    string? Service);

public record BrakeKitSelectionDto(string Group, string Option, string OptionName, int PriceDelta);

public record BrakeKitPriceDto(int BasePrice, IReadOnlyList<BrakeKitSelectionDto> Selections, int TotalPrice);

public record KitPriceItemRequest(string ProductSlug, string? Finish, int Qty = 1);

public record KitPriceRequest(IReadOnlyList<KitPriceItemRequest> Items);

public record KitPriceLineDto(string ProductSlug, string Name, string? Finish, int Qty, int UnitPrice, int LineTotal);

public record KitPriceDto(IReadOnlyList<KitPriceLineDto> Lines, int Subtotal, int Discount, int Total);

public record BrakeKitAddToCartRequest(
    string? Finish,
    string? Rotor,
    string? Pads,
    string? Lines,
    string? Service,
    int Qty = 1);
