using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Storage;
using Veloce.Domain.Entities;

namespace Veloce.Application.Interfaces;

/// <summary>
/// Abstraction over the EF Core DbContext so the Application layer
/// never depends on Infrastructure directly (clean architecture).
/// </summary>
public interface IAppDbContext
{
    DbSet<User> Users { get; }
    DbSet<RefreshToken> RefreshTokens { get; }
    DbSet<Category> Categories { get; }
    DbSet<Vehicle> Vehicles { get; }
    DbSet<Product> Products { get; }
    DbSet<ProductFinish> ProductFinishes { get; }
    DbSet<ConfiguratorGroup> ConfiguratorGroups { get; }
    DbSet<ConfiguratorOption> ConfiguratorOptions { get; }
    DbSet<Cart> Carts { get; }
    DbSet<CartItem> CartItems { get; }
    DbSet<Order> Orders { get; }
    DbSet<OrderItem> OrderItems { get; }
    DbSet<WishlistItem> WishlistItems { get; }
    DbSet<SavedConfiguration> SavedConfigurations { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);

    /// <summary>Starts an explicit database transaction (checkout is atomic).</summary>
    Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default);

    EntityEntry<TEntity> Entry<TEntity>(TEntity entity) where TEntity : class;
}
