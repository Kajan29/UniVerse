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
            .OrderByDescending(l => l.LoginAt)
            .Take(50)
            .ToListAsync();

    public async Task<List<LoginLog>> GetLogsByUserAsync(string email, int userId, string userType)
        => await _context.LoginLogs
            .Where(l => (l.Email == email || (l.UserId == userId && l.UserType == userType)))
            .OrderByDescending(l => l.LoginAt)
            .Take(50)
            .ToListAsync();

    public async Task<List<LoginLog>> GetRecentLogsAsync(int count = 50)
        => await _context.LoginLogs
            .OrderByDescending(l => l.LoginAt)
            .Take(count)
            .ToListAsync();

    public async Task<int> GetFailedAttemptsInLast24HoursAsync(string email)
        => await _context.LoginLogs
            .CountAsync(l => l.Email == email && !l.Success && l.LoginAt >= DateTime.UtcNow.AddHours(-24));

    public async Task<Dictionary<string, int>> GetLoginStatsAsync(DateTime from, DateTime to)
    {
        var logs = await _context.LoginLogs
            .Where(l => l.LoginAt >= from && l.LoginAt <= to)
            .ToListAsync();

        return new Dictionary<string, int>
        {
            ["totalLogins"] = logs.Count,
            ["successfulLogins"] = logs.Count(l => l.Success),
            ["failedLogins"] = logs.Count(l => !l.Success),
            ["uniqueUsers"] = logs.Select(l => l.Email).Distinct().Count()
        };
    }
}
