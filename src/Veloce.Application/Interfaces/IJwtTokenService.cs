using Veloce.Domain.Entities;

namespace Veloce.Application.Interfaces;

public interface IJwtTokenService
{
    string CreateToken(User user);
    DateTime GetAccessTokenExpiry();
}
