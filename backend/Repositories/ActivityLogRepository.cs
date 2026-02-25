using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.Models;

namespace UniVerse.Api.Repositories;

public class ActivityLogRepository
{
    private readonly AppDbContext _context;

    public ActivityLogRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<ActivityLog> CreateAsync(ActivityLog log)
    {
        _context.ActivityLogs.Add(log);
        await _context.SaveChangesAsync();
        return log;
    }

    public async Task<List<ActivityLog>> GetRecentAsync(int count = 50)
        => await _context.ActivityLogs.OrderByDescending(a => a.CreatedAt).Take(count).ToListAsync();

    public async Task<List<ActivityLog>> GetByEntityAsync(string entityType, int entityId)
        => await _context.ActivityLogs
            .Where(a => a.EntityType == entityType && a.EntityId == entityId)
            .OrderByDescending(a => a.CreatedAt)
            .ToListAsync();
}
