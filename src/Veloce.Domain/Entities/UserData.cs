namespace Veloce.Domain.Entities;

public class WishlistItem
{
    public int UserId { get; set; }
    public string ProductSlug { get; set; } = string.Empty;
    public DateTime AddedAt { get; set; } = DateTime.UtcNow;

    public User? User { get; set; }
}

/// <summary>A saved configurator result: kind "brake-kit" or "kit", payload is the raw JSON the client sent.</summary>
public class SavedConfiguration
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Kind { get; set; } = string.Empty;
    public string PayloadJson { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public User? User { get; set; }
}
