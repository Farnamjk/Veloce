using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Veloce.Application.Common;
using Veloce.Application.DTOs;
using Veloce.Application.Interfaces;
using Veloce.Domain.Entities;

namespace Veloce.Application.Services;

public interface IOrderService
{
    Task<CheckoutResultDto> CheckoutAsync(int? userId, string? userEmail, CheckoutDto dto, CancellationToken ct = default);
    Task<IReadOnlyList<OrderSummaryDto>> ListMyOrdersAsync(int userId, CancellationToken ct = default);
    Task<OrderDetailDto> GetOrderAsync(int id, int? userId, bool isAdmin, CancellationToken ct = default);
    Task<TrackOrderDto> TrackOrderAsync(string number, string email, CancellationToken ct = default);
}

public class OrderService(IAppDbContext db, ICartService carts) : IOrderService
{
    public async Task<CheckoutResultDto> CheckoutAsync(int? userId, string? userEmail, CheckoutDto dto, CancellationToken ct = default)
    {
        if (dto.Payment.Method != "sandbox-card")
            throw new InvalidOperationException("Only the sandbox-card payment method is supported.");
        if (string.IsNullOrWhiteSpace(dto.Payment.CardLast4) || dto.Payment.CardLast4.Trim().Length != 4)
            throw new InvalidOperationException("CardLast4 must be the last 4 digits of the card.");
        if (string.IsNullOrWhiteSpace(dto.Shipping.FullName)
            || string.IsNullOrWhiteSpace(dto.Shipping.AddressLine1)
            || string.IsNullOrWhiteSpace(dto.Shipping.City)
            || string.IsNullOrWhiteSpace(dto.Shipping.PostalCode)
            || string.IsNullOrWhiteSpace(dto.Shipping.Country))
            throw new InvalidOperationException("A complete shipping address is required.");

        // Guest checkout needs an email in the shipping form (used for tracking).
        var shippingEmail = userEmail ?? dto.Shipping.Email?.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(shippingEmail))
            throw new InvalidOperationException("An email address is required for guest checkout.");

        var cart = await carts.GetCartAsync(userId, dto.GuestToken, ct);
        if (cart.Items.Count == 0)
            throw new InvalidOperationException("The cart is empty.");

        // Payment sandbox: approve always, EXCEPT card ending 0002 → decline.
        // Only the last 4 digits / token are ever examined; full numbers are
        // never sent, logged or stored.
        if (dto.Payment.CardLast4.Trim() == "0002" || dto.Payment.CardToken == "tok_visa_0002")
            throw new PaymentDeclinedException("The sandbox card was declined (card ending 0002).");

        var transactionId = "SANDBOX-" + Guid.NewGuid().ToString("N")[..12].ToUpperInvariant();
        var now = DateTime.UtcNow;

        await using var tx = await db.BeginTransactionAsync(ct);
        try
        {
            // Re-validate stock inside the transaction and decrement atomically.
            var slugs = cart.Items.Select(i => i.ProductSlug).Distinct().ToList();
            var products = await db.Products.Where(p => slugs.Contains(p.Slug)).ToDictionaryAsync(p => p.Slug, ct);
            foreach (var item in cart.Items)
            {
                if (!products.TryGetValue(item.ProductSlug, out var product))
                    throw new KeyNotFoundException($"Product '{item.ProductSlug}' was not found.");
                if (product.Stock < item.Qty)
                    throw new InsufficientStockException(
                        $"Only {product.Stock} unit(s) of '{product.Name}' are in stock; {item.Qty} requested.");
            }
            foreach (var item in cart.Items)
                products[item.ProductSlug].Stock -= item.Qty;

            var year = now.Year;
            var prefix = $"VLC-{year}-";
            var existingCount = await db.Orders.CountAsync(o => o.Number.StartsWith(prefix), ct);
            var number = $"{prefix}{(existingCount + 1):D4}";

            var order = new Order
            {
                Number = number,
                UserId = userId,
                Status = OrderStatus.OrderPlaced,
                Total = cart.Subtotal,
                ShippingFullName = dto.Shipping.FullName.Trim(),
                ShippingEmail = shippingEmail,
                AddressLine1 = dto.Shipping.AddressLine1.Trim(),
                AddressLine2 = dto.Shipping.AddressLine2?.Trim(),
                City = dto.Shipping.City.Trim(),
                PostalCode = dto.Shipping.PostalCode.Trim(),
                Country = dto.Shipping.Country.Trim(),
                PaymentStatus = "SandboxApproved",
                PaymentTransactionId = transactionId,
                CardLast4 = dto.Payment.CardLast4.Trim(),
                CreatedAt = now,
                UpdatedAt = now,
                PlacedAt = now,
                Items = cart.Items.Select(i => new OrderItem
                {
                    ProductSlug = i.ProductSlug,
                    Name = i.Name,
                    Finish = i.Finish,
                    UnitPrice = i.UnitPrice,
                    Qty = i.Qty,
                    LineTotal = i.LineTotal,
                    ConfigurationJson = i.Configuration is null ? null : JsonSerializer.Serialize(i.Configuration.Value)
                }).ToList()
            };
            db.Orders.Add(order);
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);

            // Cart cleared after a successful order.
            await carts.ClearCartAsync(userId, dto.GuestToken, ct);

            return new CheckoutResultDto(
                order.Id, order.Number, order.Status.Label(), order.Total,
                order.Items.Select(ToItemDto).ToList(),
                order.CreatedAt,
                new PaymentResultDto(order.PaymentStatus, order.PaymentTransactionId));
        }
        catch
        {
            await tx.RollbackAsync(ct);
            throw;
        }
    }

    public async Task<IReadOnlyList<OrderSummaryDto>> ListMyOrdersAsync(int userId, CancellationToken ct = default)
    {
        var orders = await db.Orders
            .Include(o => o.Items)
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync(ct);
        return orders.Select(o => new OrderSummaryDto(
            o.Id, o.Number, o.Status.Label(), o.Total, o.Items.Sum(i => i.Qty), o.CreatedAt)).ToList();
    }

    public async Task<OrderDetailDto> GetOrderAsync(int id, int? userId, bool isAdmin, CancellationToken ct = default)
    {
        var order = await db.Orders.Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == id, ct)
            ?? throw new KeyNotFoundException($"Order {id} was not found.");
        if (!isAdmin && order.UserId != userId)
            throw new KeyNotFoundException($"Order {id} was not found.");
        return ToDetailDto(order);
    }

    public async Task<TrackOrderDto> TrackOrderAsync(string number, string email, CancellationToken ct = default)
    {
        var order = await db.Orders
            .FirstOrDefaultAsync(o => o.Number == number.Trim().ToUpperInvariant(), ct);
        // Wrong email and unknown number both read as "not found" (no leaking).
        if (order is null || string.IsNullOrWhiteSpace(email)
            || !string.Equals(order.ShippingEmail, email.Trim(), StringComparison.OrdinalIgnoreCase))
            throw new KeyNotFoundException($"Order '{number}' was not found.");

        return new TrackOrderDto(order.Number, order.Status.Label(), BuildTimeline(order));
    }

    internal static OrderDetailDto ToDetailDto(Order order)
        => new(
            order.Id, order.Number, order.Status.Label(), order.Total,
            order.Items.Select(ToItemDto).ToList(),
            order.CreatedAt,
            new ShippingDto(order.ShippingFullName, order.ShippingEmail, order.AddressLine1,
                order.AddressLine2, order.City, order.PostalCode, order.Country),
            new PaymentResultDto(order.PaymentStatus, order.PaymentTransactionId),
            BuildTimeline(order));

    internal static OrderItemDto ToItemDto(OrderItem item)
        => new(item.ProductSlug, item.Name, item.Finish, item.UnitPrice, item.Qty,
            item.LineTotal, CartService.ParseConfig(item.ConfigurationJson));

    internal static IReadOnlyList<TimelineStepDto> BuildTimeline(Order order)
        => OrderStatusLabels.Flow.Select(step => new TimelineStepDto(
            step.ToString(),
            step.Label(),
            step switch
            {
                OrderStatus.OrderPlaced => order.PlacedAt,
                OrderStatus.InProduction => order.InProductionAt,
                OrderStatus.QualityCheck => order.QualityCheckAt,
                OrderStatus.Shipped => order.ShippedAt,
                OrderStatus.Delivered => order.DeliveredAt,
                _ => null
            },
            step switch
            {
                OrderStatus.OrderPlaced => order.PlacedAt is not null,
                OrderStatus.InProduction => order.InProductionAt is not null,
                OrderStatus.QualityCheck => order.QualityCheckAt is not null,
                OrderStatus.Shipped => order.ShippedAt is not null,
                OrderStatus.Delivered => order.DeliveredAt is not null,
                _ => false
            })).ToList();
}
