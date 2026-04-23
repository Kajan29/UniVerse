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
    private static readonly string PresidentPositionNormalized = ClubPositions.President.ToLower().Replace(" ", string.Empty);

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
        var coachRole = TeamManagementRoles.Coach.ToLower();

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
                MemberCount = _context.TeamManagementMemberships.Count(m =>
                    m.TeamId == t.Id &&
                    m.IsActive &&
                    m.Role.ToLower() != coachRole)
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
                    m.Position.ToLower().Replace(" ", string.Empty) == PresidentPositionNormalized);

            if (isSportsCouncilPresident)
            {
                teamIds = await _context.TeamManagementTeams
                    .AsNoTracking()
                    .Select(t => t.Id)
                    .ToListAsync();
            }
        }

        var coachRole = TeamManagementRoles.Coach.ToLower();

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
                MemberCount = _context.TeamManagementMemberships.Count(m =>
                    m.TeamId == t.Id &&
                    m.IsActive &&
                    m.Role.ToLower() != coachRole)
            })
            .ToListAsync();
    }

    public async Task<TeamResponseDto?> GetTeamByIdAsync(int teamId, int actorUserId)
    {
        await _access.EnsureTeamMemberAsync(actorUserId, teamId);

        var coachRole = TeamManagementRoles.Coach.ToLower();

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
                MemberCount = _context.TeamManagementMemberships.Count(m =>
                    m.TeamId == t.Id &&
                    m.IsActive &&
                    m.Role.ToLower() != coachRole)
            })
            .FirstOrDefaultAsync();
    }

    public async Task<List<TeamMemberResponseDto>> GetTeamMembersAsync(int teamId, int actorUserId)
    {
        await _access.EnsureTeamMemberAsync(actorUserId, teamId);
        var coachRole = TeamManagementRoles.Coach.ToLower();

        var members = await _context.TeamManagementMemberships
            .Where(m =>
                m.TeamId == teamId &&
                m.IsActive &&
                m.Role.ToLower() != coachRole)
            .Join(
                _context.Users,
                m => m.UserId,
                u => u.Id,
                (m, u) => new { Membership = m, User = u }
            )
            .Join(
                _context.TeamManagementTeams,
                row => row.Membership.TeamId,
                t => t.Id,
                (row, team) => new { row.Membership, row.User, Team = team }
            )
            .GroupJoin(
                _context.TeamPoints.Where(p => p.TeamId == teamId),
                row => row.User.Id,
                point => point.UserId,
                (row, points) => new { row.Membership, row.User, row.Team, Points = points }
            )
            .Select(row => new
            {
                UserId = row.User.Id,
                TeamId = row.Team.Id,
                TeamName = row.Team.Name,
                FirstName = row.User.FirstName,
                LastName = row.User.LastName,
                Username = row.User.Username,
                StudentId = row.User.StudentId,
                Phone = row.User.PhoneNumber,
                IsCaptain = row.User.Id == row.Team.CaptainUserId,
                Points = row.Points.Select(p => (int?)p.Points).FirstOrDefault() ?? 0
            })
            .ToListAsync();

        return members
            .Select(row =>
            {
                var fullName = (row.FirstName + " " + row.LastName).Trim();
                return new TeamMemberResponseDto
                {
                    UserId = row.UserId,
                    TeamId = row.TeamId,
                    TeamName = row.TeamName,
                    Name = !string.IsNullOrWhiteSpace(fullName)
                        ? fullName
                        : (!string.IsNullOrWhiteSpace(row.Username) ? row.Username : $"User #{row.UserId}"),
                    StudentNumber = string.IsNullOrWhiteSpace(row.StudentId) ? null : row.StudentId,
                    Phone = row.Phone,
                    Role = row.IsCaptain ? TeamManagementRoles.Captain : TeamManagementRoles.Member,
                    Points = row.Points
                };
            })
            .OrderByDescending(m => m.Points)
            .ThenBy(m => m.Name)
            .ToList();
    }

    public async Task AddMemberAsync(int teamId, AddMemberDto dto)
    {
        await _access.EnsureCaptainOrCoachAsync(dto.ActorUserId, teamId);

        var user = await _context.Users.FindAsync(dto.UserId) ?? throw new InvalidOperationException("User not found.");

        var otherActiveMemberships = await _context.TeamManagementMemberships
            .Where(m => m.UserId == dto.UserId && m.IsActive && m.TeamId != teamId)
            .ToListAsync();

        foreach (var other in otherActiveMemberships)
        {
            other.IsActive = false;
        }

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

        var team = await _context.TeamManagementTeams
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Id == teamId)
            ?? throw new InvalidOperationException("Team not found.");

        var membership = await _context.TeamManagementMemberships
            .FirstOrDefaultAsync(m => m.TeamId == teamId && m.UserId == userId && m.IsActive)
            ?? throw new InvalidOperationException("Member not found.");

        if (membership.Role == TeamManagementRoles.Coach)
        {
            throw new InvalidOperationException("Cannot remove coach from this endpoint.");
        }

        if (membership.Role == TeamManagementRoles.Captain && team.CaptainUserId == userId)
        {
            throw new InvalidOperationException("Cannot remove current captain from this endpoint.");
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
