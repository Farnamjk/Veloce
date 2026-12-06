namespace Veloce.Domain.Entities;

public class Category
{
    public int Id { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int SortOrder { get; set; }
}

public class Vehicle
{
    public int Id { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int SortOrder { get; set; }
}

/// <summary>
/// A catalog product. Prices are integer whole dollars (USD).
/// Finishes live on <see cref="ProductFinish"/>; spec stat is stored flat.
/// </summary>
public class Product
{
    public int Id { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Short { get; set; } = string.Empty;
    public string CategorySlug { get; set; } = string.Empty;
    public string System { get; set; } = string.Empty;
    public int Price { get; set; }
    public string Unit { get; set; } = string.Empty;
    public string Material { get; set; } = string.Empty;
    public double WeightKg { get; set; }
    public int Stock { get; set; }
    public string Desc { get; set; } = string.Empty;
    public string Overview { get; set; } = string.Empty;
    public string CompareAgainst { get; set; } = string.Empty;
    public string SpecStatValue { get; set; } = string.Empty;
    public string SpecStatUnit { get; set; } = string.Empty;
    public string SpecStatLabel { get; set; } = string.Empty;
    /// <summary>3D viewer model type: brake | wheel | exhaust | turbo | wing | seat.</summary>
    public string ModelType { get; set; } = string.Empty;
    public bool IsDeleted { get; set; }
    public int SortOrder { get; set; }

    public Category? Category { get; set; }
    public List<ProductFinish> Finishes { get; set; } = new();
}

/// <summary>A caliper/finish option for a product. <see cref="Key"/> is the stable slug used by filters and the configurator.</summary>
public class ProductFinish
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string Key { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Color { get; set; } = string.Empty;
    public int Delta { get; set; }
    public int SortOrder { get; set; }

    public Product? Product { get; set; }
}
