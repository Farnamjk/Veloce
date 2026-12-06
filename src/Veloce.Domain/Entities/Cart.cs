namespace Veloce.Domain.Entities;

/// <summary>
/// A cart belongs either to a signed-in user (UserId) or to a guest
/// (GuestToken — a client-generated GUID sent in the X-Guest-Token header).
/// </summary>
public class Cart
{
    public int Id { get; set; }
    public int? UserId { get; set; }
    public string? GuestToken { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<CartItem> Items { get; set; } = new();
}

public class CartItem
{
    public int Id { get; set; }
    public int CartId { get; set; }
    public string ProductSlug { get; set; } = string.Empty;
    /// <summary>Chosen finish name (null = product default finish).</summary>
    public string? Finish { get; set; }
    /// <summary>Unit price at add time: product price + finish delta.</summary>
    public int UnitPrice { get; set; }
    public int Qty { get; set; }
    /// <summary>Optional JSON describing a configurator selection (brake-kit options, kit info).</summary>
    public string? ConfigurationJson { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Cart? Cart { get; set; }
}
