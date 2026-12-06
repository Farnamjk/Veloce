namespace Veloce.Application.Common;

/// <summary>Thrown when the sandbox payment declines a card. Mapped to HTTP 402.</summary>
public class PaymentDeclinedException : Exception
{
    public PaymentDeclinedException(string message) : base(message) { }
}

/// <summary>Thrown when a requested quantity exceeds available stock. Mapped to HTTP 400.</summary>
public class InsufficientStockException : Exception
{
    public InsufficientStockException(string message) : base(message) { }
}
