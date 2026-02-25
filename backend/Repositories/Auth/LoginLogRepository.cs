using Microsoft.EntityFrameworkCore;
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

    public async Task<LoginLog> CreateAsync(LoginLog log)
    {
        _context.LoginLogs.Add(log);
        await _context.SaveChangesAsync();
        return log;
    }

    public async Task<List<LoginLog>> GetByUserAsync(int userId, string userType)
        => await _context.LoginLogs
            .Where(l => l.UserId == userId && l.UserType == userType)
            .OrderByDescending(l => l.CreatedAt)
            .Take(50)
            .ToListAsync();
}
