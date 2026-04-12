using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.TeamManagement;
using UniVerse.Api.Models;
using UniVerse.Api.Models.TeamManagement;

namespace UniVerse.Api.Services.TeamManagement;

public class TeamService : ITeamService
{
    private readonly AppDbContext _context;
    private readonly ITeamManagementAccessService _access;

    public TeamService(AppDbContext context, ITeamManagementAccessService access)
    {
        _context = context;
        _access = access;
    }

    public async Task<TeamResponseDto> CreateTeamAsync(CreateTeamDto dto)
    {
        var captain = await _context.Users.FindAsync(dto.CaptainUserId) ?? throw new InvalidOperationException("Captain user not found.");
        var coach = await _context.Users.FindAsync(dto.CoachUserId) ?? throw new InvalidOperationException("Coach user not found.");

        var team = new TeamManagementTeam
        {
            Name = dto.Name,
            SportType = dto.SportType,
            CaptainUserId = dto.CaptainUserId,
            CoachUserId = dto.CoachUserId,
            CreatedAt = DateTime.UtcNow
        };

        _context.TeamManagementTeams.Add(team);
        await _context.SaveChangesAsync();

        _context.TeamManagementMemberships.AddRange(
            new TeamManagementMembership { TeamId = team.Id, UserId = dto.CaptainUserId, Role = TeamManagementRoles.Captain, IsActive = true },
            new TeamManagementMembership { TeamId = team.Id, UserId = dto.CoachUserId, Role = TeamManagementRoles.Coach, IsActive = true });

        _context.TeamNotifications.Add(new TeamNotification
        {
            UserId = dto.CoachUserId,
            Message = $"You are assigned as coach for {team.Name}.",
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        });

        captain.Role = "ClubMember";
        coach.Role = "ClubMember";

        await _context.SaveChangesAsync();

        return new TeamResponseDto
        {
            Id = team.Id,
            Name = team.Name,
            SportType = team.SportType,
            CaptainUserId = team.CaptainUserId,
            CoachUserId = team.CoachUserId,
            CaptainName = (captain.FirstName + " " + captain.LastName).Trim(),
            CoachName = (coach.FirstName + " " + coach.LastName).Trim(),
            MemberCount = 2
        };
    }

    public async Task<List<TeamResponseDto>> GetAllTeamsAsync()
    {
        return await _context.TeamManagementTeams
            .OrderBy(t => t.SportType)
            .ThenBy(t => t.Name)
            .Select(t => new TeamResponseDto
            {
                Id = t.Id,
                Name = t.Name,
                SportType = t.SportType,
                CaptainUserId = t.CaptainUserId,
                CoachUserId = t.CoachUserId,
                CaptainName = _context.Users
                    .Where(u => u.Id == t.CaptainUserId)
                    .Select(u => (u.FirstName + " " + u.LastName).Trim())
                    .FirstOrDefault(),
                CoachName = _context.Users
                    .Where(u => u.Id == t.CoachUserId)
                    .Select(u => (u.FirstName + " " + u.LastName).Trim())
                    .FirstOrDefault(),
                MemberCount = _context.TeamManagementMemberships.Count(m => m.TeamId == t.Id && m.IsActive)
            })
            .ToListAsync();
    }

    public async Task<List<TeamResponseDto>> GetTeamsForUserAsync(int actorUserId)
    {
        var teamIds = await _context.TeamManagementMemberships
            .Where(m => m.UserId == actorUserId && m.IsActive)
            .Select(m => m.TeamId)
            .ToListAsync();

        if (teamIds.Count == 0)
        {
            var isSportsCouncilPresident = await _context.ClubMemberships
                .AsNoTracking()
                .AnyAsync(m =>
                    m.UserId == actorUserId &&
                    m.IsActive &&
                    (
                        (m.ClubType != null && m.ClubType.ToLower().Replace(" ", string.Empty) == "sportsclub") ||
                        (m.Club != null && m.Club.ClubType.ToLower().Replace(" ", string.Empty) == "sportsclub") ||
                        (m.Club != null && m.Club.Name.ToLower().Replace(" ", string.Empty).Contains("sports"))
                    ) &&
                    m.Position == ClubPositions.President);

            if (isSportsCouncilPresident)
            {
                teamIds = await _context.TeamManagementTeams
                    .AsNoTracking()
                    .Select(t => t.Id)
                    .ToListAsync();
            }
        }

        return await _context.TeamManagementTeams
            .Where(t => teamIds.Contains(t.Id))
            .Select(t => new TeamResponseDto
            {
                Id = t.Id,
                Name = t.Name,
                SportType = t.SportType,
                CaptainUserId = t.CaptainUserId,
                CoachUserId = t.CoachUserId,
                CaptainName = _context.Users
                    .Where(u => u.Id == t.CaptainUserId)
                    .Select(u => (u.FirstName + " " + u.LastName).Trim())
                    .FirstOrDefault(),
                CoachName = _context.Users
                    .Where(u => u.Id == t.CoachUserId)
                    .Select(u => (u.FirstName + " " + u.LastName).Trim())
                    .FirstOrDefault(),
                MemberCount = _context.TeamManagementMemberships.Count(m => m.TeamId == t.Id && m.IsActive)
            })
            .ToListAsync();
    }

    public async Task<TeamResponseDto?> GetTeamByIdAsync(int teamId, int actorUserId)
    {
        await _access.EnsureTeamMemberAsync(actorUserId, teamId);

        return await _context.TeamManagementTeams
            .Where(t => t.Id == teamId)
            .Select(t => new TeamResponseDto
            {
                Id = t.Id,
                Name = t.Name,
                SportType = t.SportType,
                CaptainUserId = t.CaptainUserId,
                CoachUserId = t.CoachUserId,
                CaptainName = _context.Users
                    .Where(u => u.Id == t.CaptainUserId)
                    .Select(u => (u.FirstName + " " + u.LastName).Trim())
                    .FirstOrDefault(),
                CoachName = _context.Users
                    .Where(u => u.Id == t.CoachUserId)
                    .Select(u => (u.FirstName + " " + u.LastName).Trim())
                    .FirstOrDefault(),
                MemberCount = _context.TeamManagementMemberships.Count(m => m.TeamId == t.Id && m.IsActive)
            })
            .FirstOrDefaultAsync();
    }

    public async Task<List<TeamMemberResponseDto>> GetTeamMembersAsync(int teamId, int actorUserId)
    {
        await _access.EnsureTeamMemberAsync(actorUserId, teamId);

        return await _context.TeamManagementMemberships
            .Where(m => m.TeamId == teamId && m.IsActive)
            .Join(
                _context.Users,
                m => m.UserId,
                u => u.Id,
                (m, u) => new
                {
                    Membership = m,
                    User = u
                }
            )
            .GroupJoin(
                _context.TeamPoints.Where(p => p.TeamId == teamId),
                row => row.User.Id,
                point => point.UserId,
                (row, points) => new TeamMemberResponseDto
                {
                    UserId = row.User.Id,
                    Name = (row.User.FirstName + " " + row.User.LastName).Trim(),
                    Phone = row.User.PhoneNumber,
                    Role = row.Membership.Role,
                    Points = points.Select(p => (int?)p.Points).FirstOrDefault() ?? 0
                }
            )
            .OrderByDescending(m => m.Points)
            .ThenBy(m => m.Name)
            .ToListAsync();
    }

    public async Task AddMemberAsync(int teamId, AddMemberDto dto)
    {
        await _access.EnsureCaptainOrCoachAsync(dto.ActorUserId, teamId);

        var user = await _context.Users.FindAsync(dto.UserId) ?? throw new InvalidOperationException("User not found.");

        var existing = await _context.TeamManagementMemberships
            .FirstOrDefaultAsync(m => m.TeamId == teamId && m.UserId == dto.UserId);

        if (existing != null)
        {
            existing.IsActive = true;
            existing.Role = TeamManagementRoles.Member;
            existing.JoinedAt = DateTime.UtcNow;
        }
        else
        {
            _context.TeamManagementMemberships.Add(new TeamManagementMembership
            {
                TeamId = teamId,
                UserId = dto.UserId,
                Role = TeamManagementRoles.Member,
                IsActive = true,
                JoinedAt = DateTime.UtcNow
            });
        }

        user.Role = "ClubMember";
        await _context.SaveChangesAsync();
    }

    public async Task RemoveMemberAsync(int teamId, int userId, int actorUserId)
    {
        await _access.EnsureCaptainOrCoachAsync(actorUserId, teamId);

        var membership = await _context.TeamManagementMemberships
            .FirstOrDefaultAsync(m => m.TeamId == teamId && m.UserId == userId && m.IsActive)
            ?? throw new InvalidOperationException("Member not found.");

        if (membership.Role is TeamManagementRoles.Captain or TeamManagementRoles.Coach)
        {
            throw new InvalidOperationException("Cannot remove captain or coach from this endpoint.");
        }

        membership.IsActive = false;
        await _context.SaveChangesAsync();
    }

    public async Task AssignCaptainAsync(int teamId, AssignTeamRoleDto dto)
    {
        await _access.EnsureCaptainOrCoachAsync(dto.ActorUserId, teamId);

        var currentCaptain = await _context.TeamManagementMemberships
            .FirstOrDefaultAsync(m => m.TeamId == teamId && m.Role == TeamManagementRoles.Captain && m.IsActive);
        if (currentCaptain != null)
        {
            currentCaptain.Role = TeamManagementRoles.Member;
        }

        var target = await _context.TeamManagementMemberships
            .FirstOrDefaultAsync(m => m.TeamId == teamId && m.UserId == dto.UserId)
            ?? throw new InvalidOperationException("Target user must belong to team.");

        target.IsActive = true;
        target.Role = TeamManagementRoles.Captain;

        var team = await _context.TeamManagementTeams.FindAsync(teamId);
        if (team != null)
        {
            team.CaptainUserId = dto.UserId;
        }

        await _context.SaveChangesAsync();
    }

    public async Task AssignCoachAsync(int teamId, AssignTeamRoleDto dto)
    {
        await _access.EnsureCaptainAsync(dto.ActorUserId, teamId);

        var currentCoach = await _context.TeamManagementMemberships
            .FirstOrDefaultAsync(m => m.TeamId == teamId && m.Role == TeamManagementRoles.Coach && m.IsActive);
        if (currentCoach != null)
        {
            currentCoach.Role = TeamManagementRoles.Member;
        }

        var target = await _context.TeamManagementMemberships
            .FirstOrDefaultAsync(m => m.TeamId == teamId && m.UserId == dto.UserId)
            ?? throw new InvalidOperationException("Target user must belong to team.");

        target.IsActive = true;
        target.Role = TeamManagementRoles.Coach;

        var team = await _context.TeamManagementTeams.FindAsync(teamId);
        if (team != null)
        {
            team.CoachUserId = dto.UserId;
        }

        _context.TeamNotifications.Add(new TeamNotification
        {
            UserId = dto.UserId,
            Message = "You are assigned as coach.",
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        });

        await _context.SaveChangesAsync();
    }
}
