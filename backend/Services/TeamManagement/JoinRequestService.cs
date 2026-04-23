using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.TeamManagement;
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

    public async Task<JoinRequestResponseDto> SubmitRequestAsync(int studentUserId, SubmitJoinRequestDto dto)
    {
        var team = await _context.TeamManagementTeams.FindAsync(dto.TeamId)
            ?? throw new InvalidOperationException("Team not found.");

        var student = await _context.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == studentUserId)
            ?? throw new InvalidOperationException("Student account not found.");

        var normalizedName = dto.StudentName?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(normalizedName) || normalizedName.Length > 120)
        {
            throw new InvalidOperationException("Student name is required and must be 120 characters or fewer.");
        }

        var normalizedStudentNumber = dto.StudentNumber?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(normalizedStudentNumber) || normalizedStudentNumber.Length > 50)
        {
            throw new InvalidOperationException("Student ID is required and must be 50 characters or fewer.");
        }

        var additionalInfo = string.IsNullOrWhiteSpace(dto.AdditionalInfo) ? null : dto.AdditionalInfo.Trim();
        if (additionalInfo != null && additionalInfo.Length > 1000)
        {
            throw new InvalidOperationException("Additional info must be 1000 characters or fewer.");
        }

        try
        {
            var existingPending = await _context.JoinRequests
                .AsNoTracking()
                .AnyAsync(r =>
                    r.StudentId == studentUserId &&
                    r.Status == JoinRequestStatuses.Pending);

            if (existingPending)
            {
                throw new InvalidOperationException("You already have a pending join request. Wait for President review before submitting another request.");
            }

            var existingMembership = await _context.TeamManagementMemberships
                .AnyAsync(m => m.TeamId == dto.TeamId && m.UserId == studentUserId && m.IsActive);

            if (existingMembership)
            {
                throw new InvalidOperationException("Already a member of this team.");
            }

            var request = new JoinRequest
            {
                StudentId = studentUserId,
                TeamId = dto.TeamId,
                StudentName = normalizedName,
                StudentNumber = normalizedStudentNumber,
                AdditionalInfo = additionalInfo,
                Status = JoinRequestStatuses.Pending,
                CreatedAt = DateTime.UtcNow
            };

            _context.JoinRequests.Add(request);
            await _context.SaveChangesAsync();

            return Map(request);
        }
        catch (InvalidOperationException)
        {
            throw;
        }
        catch (Exception ex)
        {
            throw new InvalidOperationException("Join request module is temporarily unavailable. Please refresh and try again.", ex);
        }
    }

    public async Task<List<JoinRequestResponseDto>> GetPendingRequestsForPresidentAsync(int presidentUserId, int teamId)
    {
        await _access.EnsurePresidentAsync(presidentUserId, teamId);

        return await _context.JoinRequests
            .AsNoTracking()
            .Where(r => r.TeamId == teamId && r.Status == JoinRequestStatuses.Pending)
            .Join(_context.TeamManagementTeams.AsNoTracking(),
                r => r.TeamId,
                t => t.Id,
                (r, t) => new JoinRequestResponseDto
                {
                    Id = r.Id,
                    StudentId = r.StudentId,
                    TeamId = r.TeamId,
                    TeamName = t.Name,
                    StudentName = r.StudentName,
                    StudentNumber = r.StudentNumber,
                    AdditionalInfo = r.AdditionalInfo,
                    Status = r.Status,
                    CreatedAt = r.CreatedAt,
                    ReviewedAt = r.ReviewedAt
                })
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();
    }

    public async Task<List<JoinRequestResponseDto>> GetMyRequestsAsync(int studentUserId)
    {
        try
        {
            return await _context.JoinRequests
                .AsNoTracking()
                .Where(r => r.StudentId == studentUserId)
                .Join(_context.TeamManagementTeams.AsNoTracking(),
                    r => r.TeamId,
                    t => t.Id,
                    (r, t) => new JoinRequestResponseDto
                    {
                        Id = r.Id,
                        StudentId = r.StudentId,
                        TeamId = r.TeamId,
                        TeamName = t.Name,
                        StudentName = r.StudentName,
                        StudentNumber = r.StudentNumber,
                        AdditionalInfo = r.AdditionalInfo,
                        Status = r.Status,
                        CreatedAt = r.CreatedAt,
                        ReviewedAt = r.ReviewedAt
                    })
                .OrderByDescending(r => r.CreatedAt)
                .ToListAsync();
        }
        catch
        {
            // Keep Join Team page usable even when request history cannot be loaded.
            return new List<JoinRequestResponseDto>();
        }
    }

    public async Task ApproveAsync(int requestId, int presidentUserId)
    {
        var request = await _context.JoinRequests.FindAsync(requestId)
            ?? throw new InvalidOperationException("Request not found.");

        await _access.EnsurePresidentAsync(presidentUserId, request.TeamId);

        if (request.Status != JoinRequestStatuses.Pending)
        {
            throw new InvalidOperationException("Only pending requests can be approved.");
        }

        var membership = await _context.TeamManagementMemberships
            .FirstOrDefaultAsync(m => m.TeamId == request.TeamId && m.UserId == request.StudentId);

        if (membership == null)
        {
            _context.TeamManagementMemberships.Add(new TeamManagementMembership
            {
                TeamId = request.TeamId,
                UserId = request.StudentId,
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
        request.ReviewedByUserId = presidentUserId;
        request.ReviewedAt = DateTime.UtcNow;

        _context.TeamNotifications.Add(new TeamNotification
        {
            UserId = request.StudentId,
            Message = "Your request is approved.",
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        });

        await _context.SaveChangesAsync();
    }

    public async Task RejectAsync(int requestId, int presidentUserId, string? reason)
    {
        var request = await _context.JoinRequests.FindAsync(requestId)
            ?? throw new InvalidOperationException("Request not found.");

        await _access.EnsurePresidentAsync(presidentUserId, request.TeamId);

        if (request.Status != JoinRequestStatuses.Pending)
        {
            throw new InvalidOperationException("Only pending requests can be rejected.");
        }

        request.Status = JoinRequestStatuses.Rejected;
        request.ReviewedByUserId = presidentUserId;
        request.ReviewedAt = DateTime.UtcNow;

        var rejectionMessage = string.IsNullOrWhiteSpace(reason)
            ? "Your request is rejected."
            : $"Your request is rejected. Reason: {reason.Trim()}";

        _context.TeamNotifications.Add(new TeamNotification
        {
            UserId = request.StudentId,
            Message = rejectionMessage,
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        });

        await _context.SaveChangesAsync();
    }

    private static JoinRequestResponseDto Map(JoinRequest request)
    {
        return new JoinRequestResponseDto
        {
            Id = request.Id,
            StudentId = request.StudentId,
            TeamId = request.TeamId,
            TeamName = string.Empty,
            StudentName = request.StudentName,
            StudentNumber = request.StudentNumber,
            AdditionalInfo = request.AdditionalInfo,
            Status = request.Status,
            CreatedAt = request.CreatedAt,
            ReviewedAt = request.ReviewedAt
        };
    }
}
