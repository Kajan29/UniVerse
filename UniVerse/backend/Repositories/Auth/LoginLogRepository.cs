// TODO: Implement LoginLogRepository
using UniVerse.Api.Data;
using UniVerse.Api.Models.Authentication;

namespace UniVerse.Api.Repositories.Auth;

public class LoginLogRepository
{
    private readonly AppDbContext _context;

    public LoginLogRepository(AppDbContext context)
    {
        _context = context;
    }

    // TODO: Implement operations for LoginLog
    public async Task<LoginLog> CreateAsync(LoginLog log) => throw new NotImplementedException();
    public async Task<List<LoginLog>> GetByUserAsync(int userId, string userType) => throw new NotImplementedException();
}
