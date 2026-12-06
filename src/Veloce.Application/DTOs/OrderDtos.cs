using System.Text.Json;

namespace Veloce.Application.DTOs;

public record ShippingDto(
    string FullName,
    string? Email,
    string AddressLine1,
    string? AddressLine2,
    string City,
    string PostalCode,
    string Country);

/// <summary>
/// Sandbox payment. Only the last 4 digits and a token string are ever
/// sent; full card numbers are never logged or stored.
/// </summary>
public record PaymentDto(
    string Method,
    string CardLast4,
    string CardholderName,
    string? CardToken);

public record CheckoutDto(ShippingDto Shipping, PaymentDto Payment, string? GuestToken);

public record OrderItemDto(
    string ProductSlug,
    string Name,
    string? Finish,
    int UnitPrice,
    int Qty,
    int LineTotal,
    JsonElement? Configuration);

public record PaymentResultDto(string Status, string TransactionId);

public record CheckoutResultDto(
    int Id,
    string Number,
    string Status,
    int Total,
    IReadOnlyList<OrderItemDto> Items,
    DateTime CreatedAt,
    PaymentResultDto Payment);

public record OrderSummaryDto(int Id, string Number, string Status, int Total, int ItemCount, DateTime CreatedAt);

public record TimelineStepDto(string Step, string Label, DateTime? At, bool Done);

public record OrderDetailDto(
    int Id,
    string Number,
    string Status,
    int Total,
    IReadOnlyList<OrderItemDto> Items,
    DateTime CreatedAt,
    ShippingDto Shipping,
    PaymentResultDto Payment,
    IReadOnlyList<TimelineStepDto> Timeline);

public record TrackOrderDto(string Number, string Status, IReadOnlyList<TimelineStepDto> Timeline);

public record UpdateOrderStatusDto(string Status);
