using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.EventManagement;
using UniVerse.Api.Models;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Services.Auth;

namespace UniVerse.Api.Services.EventManagement;

public class EventManagementService : IEventManagementService
{
    private readonly AppDbContext _context;

    public EventManagementService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<ServiceResult<EventDashboardStatsDto>> GetDashboardStatsAsync()
    {
        var now = DateTime.UtcNow;

        var stats = new EventDashboardStatsDto
        {
            TotalFunctions = await _context.EventFunctions.CountAsync(),
            UpcomingFunctions = await _context.EventFunctions.CountAsync(e => e.EventDate >= now),
            TotalActivities = await _context.EventActivities.CountAsync(),
            OpenVolunteerRoles = await _context.EventVolunteerOpportunities
                .CountAsync(v => v.Status == VolunteerOpportunityStatus.Open),
            PendingMemberRequests = await _context.EventMemberRequests
                .CountAsync(r => r.Status == EventMemberRequestStatus.Pending)
        };

        return ServiceResult<EventDashboardStatsDto>.Ok(stats);
    }

    public async Task<ServiceResult<List<EventFunctionListItemDto>>> GetFunctionsAsync()
    {
        var functions = await _context.EventFunctions
            .AsNoTracking()
            .Include(f => f.Activities)
            .OrderBy(f => f.EventDate)
            .Select(f => new EventFunctionListItemDto
            {
                Id = f.Id,
                Name = f.Name,
                Description = f.Description,
                EventDate = f.EventDate,
                Venue = f.Venue,
                Status = f.Status,
                ActivitiesCount = f.Activities.Count
            })
            .ToListAsync();

        return ServiceResult<List<EventFunctionListItemDto>>.Ok(functions);
    }

    public async Task<ServiceResult<EventFunctionDetailDto>> GetFunctionAsync(int functionId)
    {
        var function = await _context.EventFunctions
            .AsNoTracking()
            .Include(f => f.Activities)
                .ThenInclude(a => a.VolunteerOpportunities)
            .FirstOrDefaultAsync(f => f.Id == functionId);

        if (function == null)
            return ServiceResult<EventFunctionDetailDto>.Fail("Function not found.");

        return ServiceResult<EventFunctionDetailDto>.Ok(MapFunction(function));
    }

    public async Task<ServiceResult<EventFunctionDetailDto>> CreateFunctionAsync(CreateEventFunctionDto dto, int createdByUserId)
    {
        if (dto.EventDate < DateTime.UtcNow.Date)
            return ServiceResult<EventFunctionDetailDto>.Fail("Event date cannot be in the past.");

        var function = new EventFunction
        {
            Name = dto.Name.Trim(),
            Description = dto.Description?.Trim() ?? string.Empty,
            EventDate = dto.EventDate,
            Venue = dto.Venue.Trim(),
            Status = "Planning",
            CreatedByUserId = createdByUserId,
            Activities = dto.Activities.Select(a => new EventActivity
            {
                Name = a.Name.Trim(),
                Category = a.Category.Trim(),
                Description = a.Description?.Trim() ?? string.Empty,
                StartTime = a.StartTime,
                EndTime = a.EndTime,
                Status = "Planning",
                VolunteerOpportunities = a.VolunteerOpportunities.Select(v => new EventVolunteerOpportunity
                {
                    RoleName = v.RoleName.Trim(),
                    Notes = v.Notes?.Trim() ?? string.Empty,
                    NeededCount = v.NeededCount,
                    ConfirmedCount = 0,
                    Status = VolunteerOpportunityStatus.Open
                }).ToList()
            }).ToList()
        };

        _context.EventFunctions.Add(function);
        await _context.SaveChangesAsync();

        var created = await _context.EventFunctions
            .AsNoTracking()
            .Include(f => f.Activities)
                .ThenInclude(a => a.VolunteerOpportunities)
            .FirstAsync(f => f.Id == function.Id);

        return ServiceResult<EventFunctionDetailDto>.Ok(MapFunction(created));
    }

    public async Task<ServiceResult<List<EventMemberRequestItemDto>>> GetPendingMemberRequestsAsync()
    {
        var requests = await _context.EventMemberRequests
            .AsNoTracking()
            .Include(r => r.User)
            .Where(r => r.Status == EventMemberRequestStatus.Pending)
            .OrderByDescending(r => r.RequestedAt)
            .Select(r => new EventMemberRequestItemDto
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

        return ServiceResult<List<EventMemberRequestItemDto>>.Ok(requests);
    }

    public async Task<ServiceResult<EventMemberRequestItemDto>> CreateMemberRequestAsync(CreateEventMemberRequestDto dto, int requestedByUserId)
    {
        if (!ClubPositions.IsValidClubPosition(dto.RequestedPosition))
            return ServiceResult<EventMemberRequestItemDto>.Fail("Invalid requested position.");

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == dto.UserId);
        if (user == null)
            return ServiceResult<EventMemberRequestItemDto>.Fail("User not found.");

        var alreadyMember = await _context.ClubMemberships.AnyAsync(m =>
            m.UserId == dto.UserId &&
            m.ClubType == Clubs.EventManagement &&
            m.IsActive);

        if (alreadyMember)
            return ServiceResult<EventMemberRequestItemDto>.Fail("User is already an Event Management member.");

        var existingPending = await _context.EventMemberRequests.AnyAsync(r =>
            r.UserId == dto.UserId &&
            r.Status == EventMemberRequestStatus.Pending);

        if (existingPending)
            return ServiceResult<EventMemberRequestItemDto>.Fail("This user already has a pending request.");

        var request = new EventMemberRequest
        {
            UserId = dto.UserId,
            RequestedPosition = dto.RequestedPosition,
            Reason = dto.Reason?.Trim() ?? string.Empty,
            Status = EventMemberRequestStatus.Pending,
            RequestedByUserId = requestedByUserId,
            RequestedAt = DateTime.UtcNow
        };

        _context.EventMemberRequests.Add(request);
        await _context.SaveChangesAsync();

        return ServiceResult<EventMemberRequestItemDto>.Ok(new EventMemberRequestItemDto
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
        var request = await _context.EventMemberRequests
            .FirstOrDefaultAsync(r => r.Id == requestId);

        if (request == null)
            return ServiceResult.Fail("Request not found.");

        if (request.Status != EventMemberRequestStatus.Pending)
            return ServiceResult.Fail("Only pending requests can be reviewed.");

        request.Status = approve ? EventMemberRequestStatus.Approved : EventMemberRequestStatus.Rejected;
        request.ReviewedByUserId = reviewedByUserId;
        request.ReviewedAt = DateTime.UtcNow;

        if (approve)
        {
            var existingMembership = await _context.ClubMemberships
                .FirstOrDefaultAsync(m => m.UserId == request.UserId && m.ClubType == Clubs.EventManagement);

            if (existingMembership == null)
            {
                _context.ClubMemberships.Add(new ClubMembership
                {
                    UserId = request.UserId,
                    ClubType = Clubs.EventManagement,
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
            if (user != null)
            {
                user.Role = UserRoles.ClubMember;
            }
        }

        await _context.SaveChangesAsync();
        return ServiceResult.Ok(approve ? "Member request approved." : "Member request rejected.");
    }

    public async Task<ServiceResult<List<EventClubMemberDto>>> GetClubMembersAsync()
    {
        var members = await _context.ClubMemberships
            .AsNoTracking()
            .Include(m => m.User)
            .Where(m => m.IsActive && m.ClubType == Clubs.EventManagement)
            .OrderBy(m => m.Position == ClubPositions.President ? 0 :
                         m.Position == ClubPositions.VicePresident ? 1 :
                         m.Position == ClubPositions.Secretary ? 2 :
                         m.Position == ClubPositions.Treasurer ? 3 : 4)
            .ThenBy(m => m.JoinedAt)
            .Select(m => new EventClubMemberDto
            {
                MembershipId = m.Id,
                UserId = m.UserId,
                FullName = (m.User!.FirstName + " " + m.User.LastName).Trim(),
                Email = m.User!.Email,
                StudentId = m.User.StudentId,
                Department = m.User.Department,
                Position = m.Position,
                PositionDisplayName = ClubPositions.GetDisplayName(m.Position),
                IsLeadership = m.Position == ClubPositions.President ||
                               m.Position == ClubPositions.VicePresident ||
                               m.Position == ClubPositions.Secretary ||
                               m.Position == ClubPositions.Treasurer,
                JoinedAt = m.JoinedAt,
                PositionUpdatedAt = m.PositionUpdatedAt
            })
            .ToListAsync();

        return ServiceResult<List<EventClubMemberDto>>.Ok(members);
    }

    public async Task<ServiceResult<List<EventUserSearchItemDto>>> SearchUsersAsync(string query)
    {
        var normalized = query?.Trim() ?? string.Empty;

        var usersQuery = _context.Users.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(normalized))
        {
            usersQuery = usersQuery.Where(u =>
                u.FirstName.Contains(normalized) ||
                u.LastName.Contains(normalized) ||
                u.Email.Contains(normalized) ||
                (u.Username != null && u.Username.Contains(normalized)) ||
                (u.StudentId != null && u.StudentId.Contains(normalized)));
        }

        var users = await usersQuery
            .OrderBy(u => u.FirstName)
            .ThenBy(u => u.LastName)
            .Take(30)
            .ToListAsync();

        var userIds = users.Select(u => u.Id).ToList();

        var activeMemberIds = await _context.ClubMemberships
            .AsNoTracking()
            .Where(m => m.ClubType == Clubs.EventManagement && m.IsActive && userIds.Contains(m.UserId))
            .Select(m => m.UserId)
            .Distinct()
            .ToListAsync();

        var pendingIds = await _context.EventMemberRequests
            .AsNoTracking()
            .Where(r => r.Status == EventMemberRequestStatus.Pending && userIds.Contains(r.UserId))
            .Select(r => r.UserId)
            .Distinct()
            .ToListAsync();

        var result = users.Select(u => new EventUserSearchItemDto
        {
            UserId = u.Id,
            FullName = (u.FirstName + " " + u.LastName).Trim(),
            Email = u.Email,
            StudentId = u.StudentId,
            Department = u.Department,
            AlreadyMember = activeMemberIds.Contains(u.Id),
            HasPendingRequest = pendingIds.Contains(u.Id)
        }).ToList();

        return ServiceResult<List<EventUserSearchItemDto>>.Ok(result);
    }

    public async Task<ServiceResult<EventMemberSummaryDto>> GetMemberSummaryAsync()
    {
        var memberships = await _context.ClubMemberships
            .AsNoTracking()
            .Include(m => m.User)
            .Where(m => m.IsActive && m.ClubType == Clubs.EventManagement)
            .ToListAsync();

        var president = memberships.FirstOrDefault(m => m.Position == ClubPositions.President);
        var vicePresident = memberships.FirstOrDefault(m => m.Position == ClubPositions.VicePresident);
        var secretary = memberships.FirstOrDefault(m => m.Position == ClubPositions.Secretary);
        var treasurer = memberships.FirstOrDefault(m => m.Position == ClubPositions.Treasurer);

        var pendingCount = await _context.EventMemberRequests
            .CountAsync(r => r.Status == EventMemberRequestStatus.Pending);

        var summary = new EventMemberSummaryDto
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
        };

        return ServiceResult<EventMemberSummaryDto>.Ok(summary);
    }

    public async Task<ServiceResult<EventClubMemberDto>> UpdateMemberPositionAsync(int membershipId, string newPosition, int updatedByUserId)
    {
        if (!ClubPositions.IsValidClubPosition(newPosition))
            return ServiceResult<EventClubMemberDto>.Fail($"Invalid position. Must be one of: {string.Join(", ", ClubPositions.ClubOnlyPositions)}");

        var membership = await _context.ClubMemberships
            .Include(m => m.User)
            .FirstOrDefaultAsync(m => m.Id == membershipId && m.ClubType == Clubs.EventManagement && m.IsActive);

        if (membership == null)
            return ServiceResult<EventClubMemberDto>.Fail("Membership not found.");

        // If assigning a leadership position, check if it's already taken
        if (ClubPositions.IsLeadershipPosition(newPosition))
        {
            var currentHolder = await _context.ClubMemberships
                .Include(m => m.User)
                .FirstOrDefaultAsync(m => m.Id != membershipId &&
                    m.ClubType == Clubs.EventManagement &&
                    m.Position == newPosition &&
                    m.IsActive);

            if (currentHolder != null)
            {
                // Demote current holder to Member
                currentHolder.Position = ClubPositions.Member;
                currentHolder.PositionUpdatedAt = DateTime.UtcNow;
            }

            // Check if user has leadership in another club
            var hasLeadershipElsewhere = await _context.ClubMemberships
                .AnyAsync(m => m.UserId == membership.UserId &&
                    m.IsActive &&
                    m.Id != membershipId &&
                    m.ClubType != Clubs.EventManagement &&
                    (m.Position == ClubPositions.President ||
                     m.Position == ClubPositions.VicePresident ||
                     m.Position == ClubPositions.Secretary ||
                     m.Position == ClubPositions.Treasurer));

            if (hasLeadershipElsewhere)
                return ServiceResult<EventClubMemberDto>.Fail("This user already holds a leadership position in another club.");
        }

        membership.Position = newPosition;
        membership.PositionUpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return ServiceResult<EventClubMemberDto>.Ok(MapToMemberDto(membership)!);
    }

    public async Task<ServiceResult> RemoveMemberAsync(int membershipId, int removedByUserId)
    {
        var membership = await _context.ClubMemberships
            .Include(m => m.User)
            .ThenInclude(u => u!.ClubMemberships)
            .FirstOrDefaultAsync(m => m.Id == membershipId && m.ClubType == Clubs.EventManagement && m.IsActive);

        if (membership == null)
            return ServiceResult.Fail("Membership not found.");

        var userName = $"{membership.User?.FirstName} {membership.User?.LastName}".Trim();

        membership.IsActive = false;

        // Check if user has any other active memberships
        var hasOtherMemberships = membership.User!.ClubMemberships
            .Any(m => m.IsActive && m.Id != membershipId);

        if (!hasOtherMemberships)
        {
            membership.User.Role = UserRoles.NormalStudent;
        }

        await _context.SaveChangesAsync();

        return ServiceResult.Ok($"Successfully removed {userName} from Event Management.");
    }

    private static EventClubMemberDto? MapToMemberDto(ClubMembership? m)
    {
        if (m?.User == null) return null;
        return new EventClubMemberDto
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

    private static EventFunctionDetailDto MapFunction(EventFunction function)
    {
        return new EventFunctionDetailDto
        {
            Id = function.Id,
            Name = function.Name,
            Description = function.Description,
            EventDate = function.EventDate,
            Venue = function.Venue,
            Status = function.Status,
            Activities = function.Activities
                .OrderBy(a => a.StartTime)
                .Select(a => new EventActivityDto
                {
                    Id = a.Id,
                    Name = a.Name,
                    Category = a.Category,
                    Description = a.Description,
                    StartTime = a.StartTime,
                    EndTime = a.EndTime,
                    Status = a.Status,
                    VolunteerOpportunities = a.VolunteerOpportunities
                        .Select(v => new EventVolunteerOpportunityDto
                        {
                            Id = v.Id,
                            RoleName = v.RoleName,
                            Notes = v.Notes,
                            NeededCount = v.NeededCount,
                            ConfirmedCount = v.ConfirmedCount,
                            Status = v.Status
                        })
                        .ToList()
                })
                .ToList()
        };
    }
}
