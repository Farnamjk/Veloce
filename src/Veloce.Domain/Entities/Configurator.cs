namespace Veloce.Domain.Entities;

/// <summary>One option group of the CCB-X brake-kit configurator (finish, rotor, pads, lines, service).</summary>
public class ConfiguratorGroup
{
    public int Id { get; set; }
    public string Key { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public int SortOrder { get; set; }

    public List<ConfiguratorOption> Options { get; set; } = new();
}

public class ConfiguratorOption
{
    public int Id { get; set; }
    public int GroupId { get; set; }
    public string Key { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Sub { get; set; } = string.Empty;
    public int PriceDelta { get; set; }
    /// <summary>Short code for the option (same as the key unless seeded otherwise).</summary>
    public string Code { get; set; } = string.Empty;
    public int SortOrder { get; set; }

    public ConfiguratorGroup? Group { get; set; }
}
