using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.Media;
using UniVerse.Api.Models;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.Media;

public class MediaMemberService : IMediaMemberService
{
    private readonly AppDbContext _context;

    public MediaMemberService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<ServiceResult<List<MediaClubMemberDto>>> GetClubMembersAsync()
    {
        var members = await _context.ClubMemberships
            .AsNoTracking()
            .Include(m => m.User)
            .Where(m => m.IsActive && m.ClubType == Clubs.MediaClub)
            .OrderBy(m => m.Position == ClubPositions.President ? 0 : m.Position == ClubPositions.VicePresident ? 1 : m.Position == ClubPositions.Secretary ? 2 : m.Position == ClubPositions.Treasurer ? 3 : 4)
            .ThenBy(m => m.JoinedAt)
            .Select(m => new MediaClubMemberDto
            {
                MembershipId = m.Id,
                UserId = m.UserId,
                FullName = (m.User!.FirstName + " " + m.User.LastName).Trim(),
                Email = m.User!.Email,
                StudentId = m.User.StudentId,
                Department = m.User.Department,
                Position = m.Position,
                PositionDisplayName = ClubPositions.GetDisplayName(m.Position),
                IsLeadership = m.Position == ClubPositions.President || m.Position == ClubPositions.VicePresident || m.Position == ClubPositions.Secretary || m.Position == ClubPositions.Treasurer,
                JoinedAt = m.JoinedAt,
                PositionUpdatedAt = m.PositionUpdatedAt
            })
            .ToListAsync();

        return ServiceResult<List<MediaClubMemberDto>>.Ok(members);
    }

    public async Task<ServiceResult<List<MediaUserSearchItemDto>>> SearchUsersAsync(string query)
    {
        var normalized = query?.Trim() ?? string.Empty;
        var usersQuery = _context.Users.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(normalized))
        {
            usersQuery = usersQuery.Where(u =>
                u.FirstName.Contains(normalized) || u.LastName.Contains(normalized) ||
                u.Email.Contains(normalized) || (u.Username != null && u.Username.Contains(normalized)) ||
                (u.StudentId != null && u.StudentId.Contains(normalized)));
        }

        var users = await usersQuery.OrderBy(u => u.FirstName).ThenBy(u => u.LastName).Take(30).ToListAsync();
        var userIds = users.Select(u => u.Id).ToList();

        var activeMemberIds = await _context.ClubMemberships.AsNoTracking()
            .Where(m => m.ClubType == Clubs.MediaClub && m.IsActive && userIds.Contains(m.UserId))
            .Select(m => m.UserId).Distinct().ToListAsync();

        var pendingIds = await _context.MediaMemberRequests.AsNoTracking()
            .Where(r => r.Status == MediaMemberRequestStatus.Pending && userIds.Contains(r.UserId))
            .Select(r => r.UserId).Distinct().ToListAsync();

        var result = users.Select(u => new MediaUserSearchItemDto
        {
            UserId = u.Id,
            FullName = (u.FirstName + " " + u.LastName).Trim(),
            Email = u.Email,
            StudentId = u.StudentId,
            Department = u.Department,
            AlreadyMember = activeMemberIds.Contains(u.Id),
            HasPendingRequest = pendingIds.Contains(u.Id)
        }).ToList();

        return ServiceResult<List<MediaUserSearchItemDto>>.Ok(result);
    }

    public async Task<ServiceResult<List<MediaMemberRequestItemDto>>> GetPendingMemberRequestsAsync()
    {
        var requests = await _context.MediaMemberRequests
            .AsNoTracking()
            .Include(r => r.User)
            .Where(r => r.Status == MediaMemberRequestStatus.Pending)
            .OrderByDescending(r => r.RequestedAt)
            .Select(r => new MediaMemberRequestItemDto
            {
                Id = r.Id,
                UserId = r.UserId,
                UserName = (r.User!.FirstName + " " + r.User.LastName).Trim(),
                UserEmail = r.User!.Email,
                RequestedPosition = r.RequestedPosition,
                Reason = r.Reason,
                Status = r.Status,
                RequestedAt = r.RequestedAt
            })
            .ToListAsync();

        return ServiceResult<List<MediaMemberRequestItemDto>>.Ok(requests);
    }

    public async Task<ServiceResult<MediaMemberRequestItemDto>> CreateMemberRequestAsync(CreateMediaMemberRequestDto dto, int requestedByUserId)
    {
        if (!ClubPositions.IsValidClubPosition(dto.RequestedPosition))
            return ServiceResult<MediaMemberRequestItemDto>.Fail("Invalid requested position.");

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == dto.UserId);
        if (user == null)
            return ServiceResult<MediaMemberRequestItemDto>.Fail("User not found.");

        var alreadyMember = await _context.ClubMemberships.AnyAsync(m => m.UserId == dto.UserId && m.ClubType == Clubs.MediaClub && m.IsActive);
        if (alreadyMember)
            return ServiceResult<MediaMemberRequestItemDto>.Fail("User is already a Media Club member.");

        var existingPending = await _context.MediaMemberRequests.AnyAsync(r => r.UserId == dto.UserId && r.Status == MediaMemberRequestStatus.Pending);
        if (existingPending)
            return ServiceResult<MediaMemberRequestItemDto>.Fail("This user already has a pending request.");

        var request = new MediaMemberRequest
        {
            UserId = dto.UserId,
            RequestedPosition = dto.RequestedPosition,
            Reason = dto.Reason?.Trim() ?? string.Empty,
            Status = MediaMemberRequestStatus.Pending,
            RequestedByUserId = requestedByUserId,
            RequestedAt = DateTime.UtcNow
        };

        _context.MediaMemberRequests.Add(request);
        await _context.SaveChangesAsync();

        return ServiceResult<MediaMemberRequestItemDto>.Ok(new MediaMemberRequestItemDto
        {
            Id = request.Id,
            UserId = user.Id,
            UserName = (user.FirstName + " " + user.LastName).Trim(),
            UserEmail = user.Email,
            RequestedPosition = request.RequestedPosition,
            Reason = request.Reason,
            Status = request.Status,
            RequestedAt = request.RequestedAt
        });
    }

    public async Task<ServiceResult> ReviewMemberRequestAsync(int requestId, bool approve, int reviewedByUserId)
    {
        var request = await _context.MediaMemberRequests.FirstOrDefaultAsync(r => r.Id == requestId);
        if (request == null)
            return ServiceResult.Fail("Request not found.");

        if (request.Status != MediaMemberRequestStatus.Pending)
            return ServiceResult.Fail("Only pending requests can be reviewed.");

        request.Status = approve ? MediaMemberRequestStatus.Approved : MediaMemberRequestStatus.Rejected;
        request.ReviewedByUserId = reviewedByUserId;
        request.ReviewedAt = DateTime.UtcNow;

        if (approve)
        {
            var existingMembership = await _context.ClubMemberships.FirstOrDefaultAsync(m => m.UserId == request.UserId && m.ClubType == Clubs.MediaClub);

            if (existingMembership == null)
            {
                _context.ClubMemberships.Add(new ClubMembership
                {
                    UserId = request.UserId,
                    ClubType = Clubs.MediaClub,
                    Position = request.RequestedPosition,
                    JoinedAt = DateTime.UtcNow,
                    PositionUpdatedAt = DateTime.UtcNow,
                    IsActive = true
                });
            }
            else
            {
                existingMembership.IsActive = true;
                existingMembership.Position = request.RequestedPosition;
                existingMembership.PositionUpdatedAt = DateTime.UtcNow;
            }

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == request.UserId);
            if (user != null) user.Role = UserRoles.ClubMember;
        }

        await _context.SaveChangesAsync();
        return ServiceResult.Ok(approve ? "Member request approved." : "Member request rejected.");
    }

    public async Task<ServiceResult<MediaMemberSummaryDto>> GetMemberSummaryAsync()
    {
        var memberships = await _context.ClubMemberships.AsNoTracking().Include(m => m.User)
            .Where(m => m.IsActive && m.ClubType == Clubs.MediaClub).ToListAsync();

        var president = memberships.FirstOrDefault(m => m.Position == ClubPositions.President);
        var vicePresident = memberships.FirstOrDefault(m => m.Position == ClubPositions.VicePresident);
        var secretary = memberships.FirstOrDefault(m => m.Position == ClubPositions.Secretary);
        var treasurer = memberships.FirstOrDefault(m => m.Position == ClubPositions.Treasurer);

        var pendingCount = await _context.MediaMemberRequests.CountAsync(r => r.Status == MediaMemberRequestStatus.Pending);

        return ServiceResult<MediaMemberSummaryDto>.Ok(new MediaMemberSummaryDto
        {
            TotalMembers = memberships.Count,
            LeadershipCount = memberships.Count(m => ClubPositions.IsLeadershipPosition(m.Position)),
            RegularMemberCount = memberships.Count(m => m.Position == ClubPositions.Member),
            PendingRequests = pendingCount,
            President = MapToMemberDto(president),
            VicePresident = MapToMemberDto(vicePresident),
            Secretary = MapToMemberDto(secretary),
            Treasurer = MapToMemberDto(treasurer),
            PresidentAvailable = president == null,
            VicePresidentAvailable = vicePresident == null,
            SecretaryAvailable = secretary == null,
            TreasurerAvailable = treasurer == null
        });
    }

    public async Task<ServiceResult<MediaClubMemberDto>> UpdateMemberPositionAsync(int membershipId, string newPosition, int updatedByUserId)
    {
        if (!ClubPositions.IsValidClubPosition(newPosition))
            return ServiceResult<MediaClubMemberDto>.Fail($"Invalid position. Must be one of: {string.Join(", ", ClubPositions.ClubOnlyPositions)}");

        var membership = await _context.ClubMemberships.Include(m => m.User)
            .FirstOrDefaultAsync(m => m.Id == membershipId && m.ClubType == Clubs.MediaClub && m.IsActive);

        if (membership == null)
            return ServiceResult<MediaClubMemberDto>.Fail("Membership not found.");

        if (ClubPositions.IsLeadershipPosition(newPosition))
        {
            var currentHolder = await _context.ClubMemberships.Include(m => m.User)
                .FirstOrDefaultAsync(m => m.Id != membershipId && m.ClubType == Clubs.MediaClub && m.Position == newPosition && m.IsActive);

            if (currentHolder != null)
            {
                currentHolder.Position = ClubPositions.Member;
                currentHolder.PositionUpdatedAt = DateTime.UtcNow;
            }

            var hasLeadershipElsewhere = await _context.ClubMemberships.AnyAsync(m =>
                m.UserId == membership.UserId && m.IsActive && m.Id != membershipId && m.ClubType != Clubs.MediaClub &&
                (m.Position == ClubPositions.President || m.Position == ClubPositions.VicePresident ||
                 m.Position == ClubPositions.Secretary || m.Position == ClubPositions.Treasurer));

            if (hasLeadershipElsewhere)
                return ServiceResult<MediaClubMemberDto>.Fail("This user already holds a leadership position in another club.");
        }

        membership.Position = newPosition;
        membership.PositionUpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return ServiceResult<MediaClubMemberDto>.Ok(MapToMemberDto(membership)!);
    }

    public async Task<ServiceResult> RemoveMemberAsync(int membershipId, int removedByUserId)
    {
        var membership = await _context.ClubMemberships.Include(m => m.User).ThenInclude(u => u!.ClubMemberships)
            .FirstOrDefaultAsync(m => m.Id == membershipId && m.ClubType == Clubs.MediaClub && m.IsActive);

        if (membership == null)
            return ServiceResult.Fail("Membership not found.");

        var userName = $"{membership.User?.FirstName} {membership.User?.LastName}".Trim();
        membership.IsActive = false;

        var hasOtherMemberships = membership.User!.ClubMemberships.Any(m => m.IsActive && m.Id != membershipId);
        if (!hasOtherMemberships) membership.User.Role = UserRoles.NormalStudent;

        await _context.SaveChangesAsync();
        return ServiceResult.Ok($"Successfully removed {userName} from Media Club.");
    }

    public async Task<ServiceResult<MediaMemberRequestItemDto>> StudentRequestToJoinAsync(int userId, string reason)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
        if (user == null)
            return ServiceResult<MediaMemberRequestItemDto>.Fail("User not found.");

        var alreadyMember = await _context.ClubMemberships.AnyAsync(m => m.UserId == userId && m.ClubType == Clubs.MediaClub && m.IsActive);
        if (alreadyMember)
            return ServiceResult<MediaMemberRequestItemDto>.Fail("You are already a Media Club member.");

        var existingPending = await _context.MediaMemberRequests.AnyAsync(r => r.UserId == userId && r.Status == MediaMemberRequestStatus.Pending);
        if (existingPending)
            return ServiceResult<MediaMemberRequestItemDto>.Fail("You already have a pending request to join the Media Club.");

        var request = new MediaMemberRequest
        {
            UserId = userId,
            RequestedPosition = ClubPositions.Member,
            Reason = reason?.Trim() ?? string.Empty,
            Status = MediaMemberRequestStatus.Pending,
            RequestedByUserId = userId,
            RequestedAt = DateTime.UtcNow
        };

        _context.MediaMemberRequests.Add(request);
        await _context.SaveChangesAsync();

        return ServiceResult<MediaMemberRequestItemDto>.Ok(new MediaMemberRequestItemDto
        {
            Id = request.Id,
            UserId = user.Id,
            UserName = (user.FirstName + " " + user.LastName).Trim(),
            UserEmail = user.Email,
            RequestedPosition = request.RequestedPosition,
            Reason = request.Reason,
            Status = request.Status,
            RequestedAt = request.RequestedAt
        });
    }

    private static MediaClubMemberDto? MapToMemberDto(ClubMembership? m)
    {
        if (m?.User == null) return null;
        return new MediaClubMemberDto
        {
            MembershipId = m.Id,
            UserId = m.UserId,
            FullName = $"{m.User.FirstName} {m.User.LastName}".Trim(),
            Email = m.User.Email,
            StudentId = m.User.StudentId,
            Department = m.User.Department,
            Position = m.Position,
            PositionDisplayName = ClubPositions.GetDisplayName(m.Position),
            IsLeadership = ClubPositions.IsLeadershipPosition(m.Position),
            JoinedAt = m.JoinedAt,
            PositionUpdatedAt = m.PositionUpdatedAt
        };
    }
}
