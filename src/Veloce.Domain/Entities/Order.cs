namespace Veloce.Domain.Entities;

/// <summary>
/// An order. <see cref="Number"/> is the public VLC-YYYY-NNNN number.
/// Step timestamps drive the tracking timeline; a step is "done" once its
/// timestamp is set. Guest orders have no UserId; their tracking email is
/// <see cref="ShippingEmail"/>.
/// </summary>
public class Order
{
    public int Id { get; set; }
    public string Number { get; set; } = string.Empty;
    public int? UserId { get; set; }
    public OrderStatus Status { get; set; } = OrderStatus.OrderPlaced;
    public int Total { get; set; }

    public string ShippingFullName { get; set; } = string.Empty;
    public string ShippingEmail { get; set; } = string.Empty;
    public string AddressLine1 { get; set; } = string.Empty;
    public string? AddressLine2 { get; set; }
    public string City { get; set; } = string.Empty;
    public string PostalCode { get; set; } = string.Empty;
    public string Country { get; set; } = string.Empty;

    /// <summary>Sandbox only — never a real payment. "SandboxApproved" on success.</summary>
    public string PaymentStatus { get; set; } = string.Empty;
    public string PaymentTransactionId { get; set; } = string.Empty;
    /// <summary>Last 4 digits only. Full card numbers are never stored or logged.</summary>
    public string CardLast4 { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? PlacedAt { get; set; }
    public DateTime? InProductionAt { get; set; }
    public DateTime? QualityCheckAt { get; set; }
    public DateTime? ShippedAt { get; set; }
    public DateTime? DeliveredAt { get; set; }

    public User? User { get; set; }
    public List<OrderItem> Items { get; set; } = new();
}

public class OrderItem
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public string ProductSlug { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Finish { get; set; }
    public int UnitPrice { get; set; }
    public int Qty { get; set; }
    public int LineTotal { get; set; }
    public string? ConfigurationJson { get; set; }

    public Order? Order { get; set; }
}
