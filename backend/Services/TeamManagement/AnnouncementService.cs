using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.TeamManagement;
using UniVerse.Api.Models.TeamManagement;

namespace UniVerse.Api.Services.TeamManagement;

public class AnnouncementService : IAnnouncementService
{
    private readonly AppDbContext _context;
    private readonly ITeamManagementAccessService _access;

    public AnnouncementService(AppDbContext context, ITeamManagementAccessService access)
    {
        _context = context;
        _access = access;
    }

    public async Task<AnnouncementResponseDto> CreateAsync(CreateAnnouncementDto dto)
    {
        await _access.EnsureCaptainOrCoachAsync(dto.ActorUserId, dto.TeamId);

        var item = new TeamAnnouncement
        {
            TeamId = dto.TeamId,
            Message = dto.Message,
            CreatedByUserId = dto.ActorUserId,
            CreatedAt = DateTime.UtcNow
        };

        _context.TeamAnnouncements.Add(item);
        await _context.SaveChangesAsync();

        var author = await _context.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == dto.ActorUserId);

        var authorRole = await _context.TeamManagementMemberships
            .AsNoTracking()
            .Where(m => m.TeamId == dto.TeamId && m.UserId == dto.ActorUserId && m.IsActive)
            .Select(m => m.Role)
            .FirstOrDefaultAsync() ?? string.Empty;

        var targetUserIds = await _context.TeamManagementMemberships
            .Where(m => m.TeamId == dto.TeamId && m.IsActive && m.UserId != dto.ActorUserId)
            .Select(m => m.UserId)
            .ToListAsync();

        if (targetUserIds.Count > 0)
        {
            var notifications = targetUserIds.Select(userId => new TeamNotification
            {
                UserId = userId,
                Message = "New team announcement posted.",
                IsRead = false,
                CreatedAt = DateTime.UtcNow
            });

            _context.TeamNotifications.AddRange(notifications);
            await _context.SaveChangesAsync();
        }

        return new AnnouncementResponseDto
        {
            Id = item.Id,
            TeamId = item.TeamId,
            Message = item.Message,
            CreatedByUserId = item.CreatedByUserId,
            CreatedByName = author == null ? "Team Management" : (author.FirstName + " " + author.LastName).Trim(),
            CreatedByRole = authorRole,
            CreatedAt = item.CreatedAt
        };
    }

    public async Task<List<AnnouncementResponseDto>> GetTeamAnnouncementsAsync(int teamId, int actorUserId)
    {
        await _access.EnsureTeamMemberAsync(actorUserId, teamId);

        return await _context.TeamAnnouncements
            .Where(a => a.TeamId == teamId)
            .Join(_context.Users,
                a => a.CreatedByUserId,
                u => u.Id,
                (a, u) => new { Announcement = a, Author = u })
            .GroupJoin(_context.TeamManagementMemberships.Where(m => m.TeamId == teamId && m.IsActive),
                row => row.Announcement.CreatedByUserId,
                m => m.UserId,
                (row, memberships) => new { row.Announcement, row.Author, Role = memberships.Select(m => m.Role).FirstOrDefault() })
            .OrderByDescending(a => a.Announcement.CreatedAt)
            .Select(a => new AnnouncementResponseDto
            {
                Id = a.Announcement.Id,
                TeamId = a.Announcement.TeamId,
                Message = a.Announcement.Message,
                CreatedByUserId = a.Announcement.CreatedByUserId,
                CreatedByName = (a.Author.FirstName + " " + a.Author.LastName).Trim(),
                CreatedByRole = a.Role ?? string.Empty,
                CreatedAt = a.Announcement.CreatedAt
            })
            .ToListAsync();
    }
}
