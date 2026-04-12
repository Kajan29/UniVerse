using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.TeamManagement;
using UniVerse.Api.Models.TeamManagement;

namespace UniVerse.Api.Services.TeamManagement;

public class PointsService : IPointsService
{
    private readonly AppDbContext _context;
    private readonly ITeamManagementAccessService _access;

    public PointsService(AppDbContext context, ITeamManagementAccessService access)
    {
        _context = context;
        _access = access;
    }

    public async Task AssignPointsAsync(AssignPointsDto dto)
    {
        await _access.EnsureCoachAsync(dto.ActorUserId, dto.TeamId);

        if (dto.Points < 0)
        {
            throw new InvalidOperationException("Points cannot be negative.");
        }

        var targetMembership = await _context.TeamManagementMemberships
            .FirstOrDefaultAsync(m => m.TeamId == dto.TeamId && m.UserId == dto.UserId && m.IsActive);

        if (targetMembership == null)
        {
            throw new InvalidOperationException("Target user is not a team member.");
        }

        if (!string.IsNullOrWhiteSpace(targetMembership.Role) && targetMembership.Role.Trim().ToLower() == TeamManagementRoles.Coach.ToLower())
        {
            throw new InvalidOperationException("Coach does not participate in player performance points.");
        }

        var points = await _context.TeamPoints
            .FirstOrDefaultAsync(p => p.TeamId == dto.TeamId && p.UserId == dto.UserId);

        if (points == null)
        {
            points = new TeamPoint
            {
                TeamId = dto.TeamId,
                UserId = dto.UserId,
                Points = dto.Points,
                UpdatedByUserId = dto.ActorUserId,
                UpdatedAt = DateTime.UtcNow
            };
            _context.TeamPoints.Add(points);
        }
        else
        {
            points.Points = dto.Points;
            points.UpdatedByUserId = dto.ActorUserId;
            points.UpdatedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
    }

    public async Task<List<LeaderboardItemDto>> GetLeaderboardAsync(int teamId, int actorUserId)
    {
        await _access.EnsureTeamMemberAsync(actorUserId, teamId);

        var rows = await _context.TeamManagementMemberships
            .Where(m => m.TeamId == teamId && m.IsActive && (m.Role == null || m.Role.Trim().ToLower() != TeamManagementRoles.Coach.ToLower()))
            .Join(_context.Users,
                m => m.UserId,
                u => u.Id,
                (m, u) => new { m.UserId, Name = (u.FirstName + " " + u.LastName).Trim() })
            .GroupJoin(_context.TeamPoints.Where(p => p.TeamId == teamId),
                member => member.UserId,
                point => point.UserId,
                (member, pointGroup) => new
                {
                    member.UserId,
                    member.Name,
                    Points = pointGroup.Select(p => (int?)p.Points).FirstOrDefault() ?? 0
                })
            .OrderByDescending(x => x.Points)
            .ThenBy(x => x.Name)
            .ToListAsync();

        var rank = 1;
        return rows.Select(x => new LeaderboardItemDto
        {
            UserId = x.UserId,
            Name = x.Name,
            Points = x.Points,
            Rank = rank++
        }).ToList();
    }
}
