using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Storage;
using Veloce.Application.Interfaces;
using Veloce.Domain.Entities;

namespace Veloce.Infrastructure.Persistence;

public class AppDbContext(DbContextOptions<AppDbContext> options)
    : DbContext(options), IAppDbContext
{
    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Vehicle> Vehicles => Set<Vehicle>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<ProductFinish> ProductFinishes => Set<ProductFinish>();
    public DbSet<ConfiguratorGroup> ConfiguratorGroups => Set<ConfiguratorGroup>();
    public DbSet<ConfiguratorOption> ConfiguratorOptions => Set<ConfiguratorOption>();
    public DbSet<Cart> Carts => Set<Cart>();
    public DbSet<CartItem> CartItems => Set<CartItem>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<WishlistItem> WishlistItems => Set<WishlistItem>();
    public DbSet<SavedConfiguration> SavedConfigurations => Set<SavedConfiguration>();

    public Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken ct = default)
        => Database.BeginTransactionAsync(ct);

    public override EntityEntry<TEntity> Entry<TEntity>(TEntity entity) where TEntity : class
        => base.Entry(entity);

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(e =>
        {
            e.HasIndex(u => u.Email).IsUnique();
            e.Property(u => u.Role).HasConversion<string>();
        });

        modelBuilder.Entity<RefreshToken>(e =>
        {
            e.HasIndex(t => t.TokenHash);
            e.HasOne(t => t.User)
                .WithMany()
                .HasForeignKey(t => t.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Category>(e =>
        {
            e.HasIndex(c => c.Slug).IsUnique();
        });

        modelBuilder.Entity<Vehicle>(e =>
        {
            e.HasIndex(v => v.Slug).IsUnique();
        });

        modelBuilder.Entity<Product>(e =>
        {
            e.HasIndex(p => p.Slug).IsUnique();
            e.HasIndex(p => p.Sku).IsUnique();
            e.HasIndex(p => p.CategorySlug);
            e.HasOne(p => p.Category)
                .WithMany()
                .HasForeignKey(p => p.CategorySlug)
                .HasPrincipalKey(c => c.Slug)
                .OnDelete(DeleteBehavior.Restrict);
            e.HasMany(p => p.Finishes)
                .WithOne(f => f.Product)
                .HasForeignKey(f => f.ProductId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ProductFinish>(e =>
        {
            e.HasIndex(f => new { f.ProductId, f.Key }).IsUnique();
        });

        modelBuilder.Entity<ConfiguratorGroup>(e =>
        {
            e.HasIndex(g => g.Key).IsUnique();
            e.HasMany(g => g.Options)
                .WithOne(o => o.Group)
                .HasForeignKey(o => o.GroupId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ConfiguratorOption>(e =>
        {
            e.HasIndex(o => new { o.GroupId, o.Key }).IsUnique();
        });

        modelBuilder.Entity<Cart>(e =>
        {
            e.HasIndex(c => c.UserId).IsUnique();
            e.HasIndex(c => c.GuestToken).IsUnique();
            e.HasMany(c => c.Items)
                .WithOne(i => i.Cart)
                .HasForeignKey(i => i.CartId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Order>(e =>
        {
            e.HasIndex(o => o.Number).IsUnique();
            e.HasIndex(o => o.UserId);
            e.Property(o => o.Status).HasConversion<string>();
            e.HasMany(o => o.Items)
                .WithOne(i => i.Order)
                .HasForeignKey(i => i.OrderId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<WishlistItem>(e =>
        {
            e.HasKey(w => new { w.UserId, w.ProductSlug });
        });
    }
}
