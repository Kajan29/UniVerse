using Microsoft.EntityFrameworkCore;
using System.Text.RegularExpressions;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.TeamManagement;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Models.TeamManagement;

namespace UniVerse.Api.Services.TeamManagement;

public class JoinRequestService : IJoinRequestService
{
    private readonly AppDbContext _context;
    private readonly ITeamManagementAccessService _access;

    public JoinRequestService(AppDbContext context, ITeamManagementAccessService access)
    {
        _context = context;
        _access = access;
    }

    public async Task<JoinRequestResponseDto> CreateRequestAsync(CreateJoinRequestDto dto)
    {
        var team = await _context.TeamManagementTeams.FindAsync(dto.TeamId)
            ?? throw new InvalidOperationException("Team not found.");

        var normalizedName = dto.Name?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(normalizedName))
        {
            throw new InvalidOperationException("Applicant name is required.");
        }

        var normalizedPhone = NormalizePhone(dto.Phone);
        if (string.IsNullOrWhiteSpace(normalizedPhone))
        {
            throw new InvalidOperationException("Phone number is required.");
        }

        if (!Regex.IsMatch(normalizedPhone, "^[0-9]{10,15}$"))
        {
            throw new InvalidOperationException("Phone number must contain only digits and be 10 to 15 characters long.");
        }

        var resolvedSportType = string.IsNullOrWhiteSpace(dto.SportType) ? team.SportType : dto.SportType.Trim();
        if (NormalizeSportType(resolvedSportType) != NormalizeSportType(team.SportType))
        {
            throw new InvalidOperationException("Join request sport must match the selected team sport.");
        }

        var existingActive = await _context.JoinRequests.AnyAsync(r =>
            r.TeamId == dto.TeamId && r.Phone == normalizedPhone && r.Status == JoinRequestStatuses.Pending);

        if (existingActive)
        {
            throw new InvalidOperationException("One active request already exists for this team.");
        }

        var existingMembership = await _context.Users
            .Where(u => u.PhoneNumber == normalizedPhone)
            .Join(_context.TeamManagementMemberships.Where(m => m.TeamId == dto.TeamId && m.IsActive),
                u => u.Id,
                m => m.UserId,
                (u, m) => m)
            .AnyAsync();

        if (existingMembership)
        {
            throw new InvalidOperationException("Already a member of this team.");
        }

        var request = new JoinRequest
        {
            Name = normalizedName,
            Phone = normalizedPhone,
            SportType = resolvedSportType,
            TeamId = dto.TeamId,
            Message = dto.Message?.Trim(),
            Status = JoinRequestStatuses.Pending,
            CreatedAt = DateTime.UtcNow
        };

        _context.JoinRequests.Add(request);
        await _context.SaveChangesAsync();

        return Map(request);
    }

    public async Task<List<JoinRequestResponseDto>> GetTeamRequestsAsync(int teamId, int actorUserId)
    {
        var role = await _access.GetUserRoleInTeamAsync(actorUserId, teamId);
        var isSportsCouncilPresident = await IsSportsCouncilPresidentAsync(actorUserId);
        if (role != TeamManagementRoles.President && role != TeamManagementRoles.Secretary && role != TeamManagementRoles.Coach && !isSportsCouncilPresident)
        {
            throw new InvalidOperationException("Only president, secretary, or coach can view team requests.");
        }

        var teamSportType = await _context.TeamManagementTeams
            .AsNoTracking()
            .Where(t => t.Id == teamId)
            .Select(t => t.SportType)
            .FirstOrDefaultAsync();

        var normalizedTeamSport = NormalizeSportType(teamSportType);

        return await _context.JoinRequests
            .Where(r => r.TeamId == teamId)
            .Where(r => !string.IsNullOrWhiteSpace(r.Name) && !string.IsNullOrWhiteSpace(r.Phone))
            .Where(r => string.IsNullOrWhiteSpace(teamSportType) || (r.SportType != null && r.SportType.Trim().ToLower() == normalizedTeamSport))
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new JoinRequestResponseDto
            {
                Id = r.Id,
                Name = r.Name,
                Phone = r.Phone,
                SportType = r.SportType,
                TeamId = r.TeamId,
                Message = r.Message,
                Status = r.Status,
                CreatedAt = r.CreatedAt
            })
            .ToListAsync();
    }

    public async Task<List<JoinRequestResponseDto>> GetRequestsByPhoneAsync(string phone)
    {
        var normalizedPhone = phone.Trim();
        return await _context.JoinRequests
            .Where(r => r.Phone == normalizedPhone)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new JoinRequestResponseDto
            {
                Id = r.Id,
                Name = r.Name,
                Phone = r.Phone,
                SportType = r.SportType,
                TeamId = r.TeamId,
                Message = r.Message,
                Status = r.Status,
                CreatedAt = r.CreatedAt
            })
            .ToListAsync();
    }

    public async Task ApproveAsync(int requestId, int actorUserId)
    {
        var request = await _context.JoinRequests.FindAsync(requestId)
            ?? throw new InvalidOperationException("Request not found.");

        await EnsureJoinRequestApproverAsync(actorUserId, request.TeamId);

        if (request.Status != JoinRequestStatuses.Pending)
        {
            throw new InvalidOperationException("Only pending requests can be approved.");
        }

        var existingUser = await _context.Users.FirstOrDefaultAsync(u => u.PhoneNumber == request.Phone);
        User user;

        if (existingUser == null)
        {
            var slug = request.SportType.Replace(" ", string.Empty).ToLowerInvariant();
            var phoneSuffix = request.Phone.Length >= 4 ? request.Phone[^4..] : request.Phone;
            var generatedEmail = $"{request.Name.Replace(" ", ".").ToLowerInvariant()}.{phoneSuffix}@{slug}.local";

            user = new User
            {
                FirstName = request.Name,
                LastName = "Member",
                Email = generatedEmail,
                Username = generatedEmail.Split('@')[0],
                PhoneNumber = request.Phone,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("123456"),
                Role = "ClubMember",
                ApprovalStatus = "approved",
                EmailVerified = true,
                IsActive = true
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();
        }
        else
        {
            user = existingUser;
            user.Role = "ClubMember";
        }

        var membership = await _context.TeamManagementMemberships
            .FirstOrDefaultAsync(m => m.TeamId == request.TeamId && m.UserId == user.Id);

        if (membership == null)
        {
            _context.TeamManagementMemberships.Add(new TeamManagementMembership
            {
                TeamId = request.TeamId,
                UserId = user.Id,
                Role = TeamManagementRoles.Member,
                IsActive = true,
                JoinedAt = DateTime.UtcNow
            });
        }
        else
        {
            membership.IsActive = true;
            membership.Role = TeamManagementRoles.Member;
        }

        request.Status = JoinRequestStatuses.Approved;

        _context.TeamNotifications.Add(new TeamNotification
        {
            UserId = user.Id,
            Message = "Your request is approved.",
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        });

        await _context.SaveChangesAsync();
    }

    public async Task RejectAsync(int requestId, int actorUserId)
    {
        var request = await _context.JoinRequests.FindAsync(requestId)
            ?? throw new InvalidOperationException("Request not found.");

        await EnsureJoinRequestApproverAsync(actorUserId, request.TeamId);

        if (request.Status != JoinRequestStatuses.Pending)
        {
            throw new InvalidOperationException("Only pending requests can be rejected.");
        }

        request.Status = JoinRequestStatuses.Rejected;

        var candidate = await _context.Users.FirstOrDefaultAsync(u => u.PhoneNumber == request.Phone);
        if (candidate != null)
        {
            _context.TeamNotifications.Add(new TeamNotification
            {
                UserId = candidate.Id,
                Message = "Your request is rejected.",
                IsRead = false,
                CreatedAt = DateTime.UtcNow
            });
        }

        await _context.SaveChangesAsync();
    }

    private static JoinRequestResponseDto Map(JoinRequest request)
    {
        return new JoinRequestResponseDto
        {
            Id = request.Id,
            Name = request.Name,
            Phone = request.Phone,
            SportType = request.SportType,
            TeamId = request.TeamId,
            Message = request.Message,
            Status = request.Status,
            CreatedAt = request.CreatedAt
        };
    }

    private async Task EnsureJoinRequestApproverAsync(int actorUserId, int teamId)
    {
        var role = await _access.GetUserRoleInTeamAsync(actorUserId, teamId);
        var isSportsCouncilPresident = await IsSportsCouncilPresidentAsync(actorUserId);
        if (role != TeamManagementRoles.President && role != TeamManagementRoles.Secretary && !isSportsCouncilPresident)
        {
            throw new InvalidOperationException("Only president or secretary can approve or reject requests.");
        }
    }

    private async Task<bool> IsSportsCouncilPresidentAsync(int userId)
    {
        return await _context.ClubMemberships
            .AsNoTracking()
            .AnyAsync(m =>
                m.UserId == userId &&
                m.IsActive &&
                m.Position.ToLower().Replace(" ", string.Empty) == TeamManagementRoles.President.ToLower() &&
                (
                    (m.ClubType != null && m.ClubType.ToLower().Replace(" ", string.Empty).Contains("sports")) ||
                    (m.Club != null && m.Club.ClubType.ToLower().Replace(" ", string.Empty).Contains("sports")) ||
                    (m.Club != null && m.Club.Name.ToLower().Replace(" ", string.Empty).Contains("sports"))
                ));
    }

    private static string NormalizeSportType(string? value)
    {
        return (value ?? string.Empty).Trim().ToLowerInvariant();
    }

    private static string NormalizePhone(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return string.Empty;
        return value.Trim().Replace(" ", string.Empty).Replace("-", string.Empty);
    }
}
