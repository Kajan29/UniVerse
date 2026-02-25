// TODO: Implement RefreshTokenRepository
using UniVerse.Api.Data;
using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Repositories.Auth;

public class RefreshTokenRepository
{
    private readonly AppDbContext _context;

    public RefreshTokenRepository(AppDbContext context)
    {
        _context = context;
    }

    // TODO: Implement operations for RefreshToken
    public async Task<RefreshToken?> GetByTokenAsync(string token) => throw new NotImplementedException();
    public async Task<RefreshToken> CreateAsync(RefreshToken token) => throw new NotImplementedException();
    public async Task UpdateAsync(RefreshToken token) => throw new NotImplementedException();
    public async Task RevokeAllUserTokensAsync(int userId, string userType) => throw new NotImplementedException();
}
