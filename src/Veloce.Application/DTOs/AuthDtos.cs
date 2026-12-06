using System.ComponentModel.DataAnnotations;

namespace Veloce.Application.DTOs;

public record RegisterDto(
    [Required, StringLength(150)] string Name,
    [Required, EmailAddress, StringLength(150)] string Email,
    [Required, StringLength(100, MinimumLength = 8)] string Password);

public record LoginDto(
    [Required, EmailAddress] string Email,
    [Required] string Password);

public record RefreshTokenRequestDto(
    [Required] string RefreshToken);

public record RevokeTokenRequestDto(
    [Required] string RefreshToken);

public record UserDto(int Id, string Name, string Email, string Role);

/// <summary>Returned by login/register. Access token is short-lived (15 min); use the refresh token to renew it.</summary>
public record AuthResponseDto(UserDto User, string Token, string RefreshToken);

/// <summary>Returned by refresh: a fresh access token plus a rotated refresh token.</summary>
public record RefreshResponseDto(string Token, string RefreshToken, UserDto User);
