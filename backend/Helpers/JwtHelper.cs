// TODO: Implement JwtHelper
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.IdentityModel.Tokens;

namespace UniVerse.Api.Helpers;

public class JwtHelper
{
    private readonly string _secret;
    private readonly string _issuer;
    private readonly string _audience;
    private readonly int _expiryMinutes;
    private readonly int _refreshTokenExpiryDays;

    public JwtHelper(string secret, string issuer, string audience, int expiryMinutes, int refreshTokenExpiryDays)
    {
        _secret = secret;
        _issuer = issuer;
        _audience = audience;
        _expiryMinutes = expiryMinutes;
        _refreshTokenExpiryDays = refreshTokenExpiryDays;
    }

    public string GenerateAccessToken(int userId, string email, string userType, string role)
    {
        // TODO: Implement JWT token generation
        throw new NotImplementedException();
    }

    public string GenerateRefreshToken()
    {
        // TODO: Implement refresh token generation
        throw new NotImplementedException();
    }

    public ClaimsPrincipal? ValidateToken(string token)
    {
        // TODO: Implement token validation
        throw new NotImplementedException();
    }

    public DateTime GetRefreshTokenExpiry()
    {
        return DateTime.UtcNow.AddDays(_refreshTokenExpiryDays);
    }
}
