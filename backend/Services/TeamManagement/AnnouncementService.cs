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
        await _access.EnsureCaptainAsync(dto.ActorUserId, dto.TeamId);

        var item = new TeamAnnouncement
        {
            TeamId = dto.TeamId,
            Message = dto.Message,
            CreatedByUserId = dto.ActorUserId,
            CreatedAt = DateTime.UtcNow
        };

        _context.TeamAnnouncements.Add(item);
        await _context.SaveChangesAsync();

        var targetUserIds = await _context.TeamManagementMemberships
            .Where(m => m.TeamId == dto.TeamId && m.IsActive && m.UserId != dto.ActorUserId)
            .Select(m => m.UserId)
            .ToListAsync();

        if (targetUserIds.Count > 0)
        {
            var notifications = targetUserIds.Select(userId => new TeamNotification
            {
                UserId = userId,
                Message = "New team announcement posted by captain.",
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
            CreatedAt = item.CreatedAt
        };
    }

    public async Task<List<AnnouncementResponseDto>> GetTeamAnnouncementsAsync(int teamId, int actorUserId)
    {
        await _access.EnsureTeamMemberAsync(actorUserId, teamId);

        return await _context.TeamAnnouncements
            .Where(a => a.TeamId == teamId)
            .OrderByDescending(a => a.CreatedAt)
            .Select(a => new AnnouncementResponseDto
            {
                Id = a.Id,
                TeamId = a.TeamId,
                Message = a.Message,
                CreatedAt = a.CreatedAt
            })
            .ToListAsync();
    }
}
