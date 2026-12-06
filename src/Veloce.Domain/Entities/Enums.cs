namespace Veloce.Domain.Entities;

public enum UserRole
{
    Admin,
    Customer
}

/// <summary>
/// Order status flow: OrderPlaced → InProduction → QualityCheck → Shipped → Delivered.
/// Stored as enum strings in the database; display labels are "Order placed" etc.
/// </summary>
public enum OrderStatus
{
    OrderPlaced,
    InProduction,
    QualityCheck,
    Shipped,
    Delivered
}

public static class OrderStatusLabels
{
    public static string Label(this OrderStatus status) => status switch
    {
        OrderStatus.OrderPlaced => "Order placed",
        OrderStatus.InProduction => "In production",
        OrderStatus.QualityCheck => "Quality check",
        OrderStatus.Shipped => "Shipped",
        OrderStatus.Delivered => "Delivered",
        _ => status.ToString()
    };

    /// <summary>Parses either the enum name ("OrderPlaced") or the display label ("Order placed").</summary>
    public static bool TryParse(string? value, out OrderStatus status)
    {
        status = default;
        if (string.IsNullOrWhiteSpace(value))
            return false;
        if (Enum.TryParse<OrderStatus>(value, ignoreCase: true, out status))
            return true;
        foreach (var candidate in Enum.GetValues<OrderStatus>())
        {
            if (string.Equals(candidate.Label(), value, StringComparison.OrdinalIgnoreCase))
            {
                status = candidate;
                return true;
            }
        }
        return false;
    }

    public static IReadOnlyList<OrderStatus> Flow { get; } = new[]
    {
        OrderStatus.OrderPlaced,
        OrderStatus.InProduction,
        OrderStatus.QualityCheck,
        OrderStatus.Shipped,
        OrderStatus.Delivered
    };
}
