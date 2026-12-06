using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Veloce.Application.DTOs;
using Veloce.Application.Interfaces;
using Veloce.Domain.Entities;

namespace Veloce.Application.Services;

public interface IAuthService
{
    Task<AuthResponseDto> RegisterAsync(RegisterDto dto, CancellationToken ct = default);
    Task<AuthResponseDto> LoginAsync(LoginDto dto, CancellationToken ct = default);
    Task<RefreshResponseDto> RefreshAsync(string refreshToken, CancellationToken ct = default);
    Task RevokeAsync(string refreshToken, CancellationToken ct = default);
    Task<UserDto?> GetUserAsync(int userId, CancellationToken ct = default);
}

public class AuthService(
    IAppDbContext db,
    IPasswordHasher hasher,
    IJwtTokenService tokens) : IAuthService
{
    // Refresh tokens live 7 days; access tokens are short-lived (see Jwt:ExpiryMinutes).
    private static readonly TimeSpan RefreshTokenLifetime = TimeSpan.FromDays(7);

    public async Task<AuthResponseDto> RegisterAsync(RegisterDto dto, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            throw new InvalidOperationException("Name is required.");
        if (!IsStrongPassword(dto.Password))
            throw new InvalidOperationException("Password must be at least 8 characters and contain at least one letter and one digit.");

        var email = dto.Email.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(u => u.Email == email, ct))
            throw new InvalidOperationException($"An account with email '{dto.Email}' already exists.");

        var user = new User
        {
            Name = dto.Name.Trim(),
            Email = email,
            PasswordHash = hasher.Hash(dto.Password),
            Role = UserRole.Customer
        };

        db.Users.Add(user);
        await db.SaveChangesAsync(ct);

        return await BuildResponseAsync(user, ct);
    }

    public async Task<AuthResponseDto> LoginAsync(LoginDto dto, CancellationToken ct = default)
    {
        var email = dto.Email.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);

        if (user is null || !hasher.Verify(dto.Password, user.PasswordHash))
            throw new UnauthorizedAccessException("Invalid email or password.");

        return await BuildResponseAsync(user, ct);
    }

    /// <summary>
    /// Rotates a refresh token: the presented token is revoked and a new
    /// access + refresh token pair is returned. A revoked/expired token
    /// cannot be reused.
    /// </summary>
    public async Task<RefreshResponseDto> RefreshAsync(string refreshToken, CancellationToken ct = default)
    {
        var stored = await FindActiveTokenAsync(refreshToken, ct)
            ?? throw new UnauthorizedAccessException("Invalid or expired refresh token.");

        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == stored.UserId, ct)
            ?? throw new UnauthorizedAccessException("Invalid or expired refresh token.");

        var (raw, replacement) = CreateRefreshToken(user.Id);
        stored.RevokedAt = DateTime.UtcNow;
        stored.ReplacedByTokenHash = replacement.TokenHash;
        db.RefreshTokens.Add(replacement);
        await db.SaveChangesAsync(ct);

        return new RefreshResponseDto(tokens.CreateToken(user), raw, ToDto(user));
    }

    public async Task RevokeAsync(string refreshToken, CancellationToken ct = default)
    {
        var stored = await FindActiveTokenAsync(refreshToken, ct);
        if (stored is null)
            return; // revoking an unknown token is a no-op (do not leak info)

        stored.RevokedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    public async Task<UserDto?> GetUserAsync(int userId, CancellationToken ct = default)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);
        return user is null ? null : ToDto(user);
    }

    private async Task<AuthResponseDto> BuildResponseAsync(User user, CancellationToken ct)
    {
        var (raw, entity) = CreateRefreshToken(user.Id);
        db.RefreshTokens.Add(entity);
        await db.SaveChangesAsync(ct);

        return new AuthResponseDto(ToDto(user), tokens.CreateToken(user), raw);
    }

    private async Task<RefreshToken?> FindActiveTokenAsync(string rawToken, CancellationToken ct)
    {
        var hash = HashToken(rawToken);
        var stored = await db.RefreshTokens
            .FirstOrDefaultAsync(t => t.TokenHash == hash, ct);
        return stored is { IsActive: true } ? stored : null;
    }

    private (string Raw, RefreshToken Entity) CreateRefreshToken(int userId)
    {
        var raw = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
        var entity = new RefreshToken
        {
            UserId = userId,
            TokenHash = HashToken(raw),
            ExpiresAt = DateTime.UtcNow.Add(RefreshTokenLifetime)
        };
        return (raw, entity);
    }

    private static string HashToken(string rawToken)
        => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(rawToken)));

    internal static bool IsStrongPassword(string password)
        => password.Length >= 8
           && password.Any(char.IsLetter)
           && password.Any(char.IsDigit);

    internal static UserDto ToDto(User user)
        => new(user.Id, user.Name, user.Email, user.Role.ToString());
}
