using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.TeamManagement;
using UniVerse.Api.Models.TeamManagement;

namespace UniVerse.Api.Services.TeamManagement;

public class MatchService : IMatchService
{
    private readonly AppDbContext _context;
    private readonly ITeamManagementAccessService _access;

    public MatchService(AppDbContext context, ITeamManagementAccessService access)
    {
        _context = context;
        _access = access;
    }

    public async Task<MatchResponseDto> CreateMatchAsync(CreateMatchDto dto)
    {
        await _access.EnsureCaptainAsync(dto.ActorUserId, dto.TeamId);

        if (dto.MatchDate <= DateTime.UtcNow)
        {
            throw new InvalidOperationException("Match date must be in the future.");
        }

        var team = await _context.TeamManagementTeams.FindAsync(dto.TeamId)
            ?? throw new InvalidOperationException("Team not found.");

        var match = new TeamMatch
        {
            TeamId = dto.TeamId,
            SportType = team.SportType,
            MatchTitle = dto.MatchTitle.Trim(),
            Purpose = dto.Purpose.Trim(),
            Opponent = dto.Opponent,
            MatchDate = dto.MatchDate,
            Notes = dto.Notes,
            Status = TeamMatchStatuses.PendingBooking,
            CreatedByUserId = dto.ActorUserId,
            CreatedAt = DateTime.UtcNow
        };

        _context.TeamMatches.Add(match);

        var coachId = await _access.GetCoachUserIdAsync(dto.TeamId);
        if (coachId.HasValue)
        {
            _context.TeamNotifications.Add(new TeamNotification
            {
                UserId = coachId.Value,
                Message = $"New match scheduled vs {dto.Opponent} on {dto.MatchDate:yyyy-MM-dd HH:mm}.",
                IsRead = false,
                CreatedAt = DateTime.UtcNow
            });
        }

        await _context.SaveChangesAsync();

        return new MatchResponseDto
        {
            Id = match.Id,
            TeamId = match.TeamId,
            SportType = match.SportType,
            MatchTitle = match.MatchTitle,
            Purpose = match.Purpose,
            Opponent = match.Opponent,
            MatchDate = match.MatchDate,
            Notes = match.Notes,
            Status = match.Status,
            BookingId = match.BookingId,
            CreatedByUserId = match.CreatedByUserId
        };
    }

    public async Task<List<MatchResponseDto>> GetTeamMatchesAsync(int teamId, int actorUserId)
    {
        await _access.EnsureTeamMemberAsync(actorUserId, teamId);

        return await _context.TeamMatches
            .Where(m => m.TeamId == teamId)
            .OrderByDescending(m => m.MatchDate)
            .Select(m => new MatchResponseDto
            {
                Id = m.Id,
                TeamId = m.TeamId,
                SportType = m.SportType,
                MatchTitle = m.MatchTitle,
                Purpose = m.Purpose,
                Opponent = m.Opponent,
                MatchDate = m.MatchDate,
                Notes = m.Notes,
                Status = m.Status,
                BookingId = m.BookingId,
                CreatedByUserId = m.CreatedByUserId
            })
            .ToListAsync();
    }
}
