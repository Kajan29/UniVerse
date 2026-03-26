using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.TeamManagement;
using UniVerse.Api.Models.TeamManagement;

namespace UniVerse.Api.Services.TeamManagement;

public class BookingService : IBookingService
{
    private readonly AppDbContext _context;
    private readonly ITeamManagementAccessService _access;

    public BookingService(AppDbContext context, ITeamManagementAccessService access)
    {
        _context = context;
        _access = access;
    }

    public async Task<BookingResponseDto> RequestBookingAsync(BookingRequestDto dto)
    {
        var facility = await _context.Facilities
            .AsNoTracking()
            .FirstOrDefaultAsync(f => f.Id == dto.FacilityId && f.IsActive)
            ?? throw new InvalidOperationException("Facility not found.");

        if (dto.EndTime <= dto.StartTime)
        {
            throw new InvalidOperationException("End time must be after start time.");
        }

        if (dto.TeamId.HasValue)
        {
            var roleInTeam = await _access.GetUserRoleInTeamAsync(dto.ActorUserId, dto.TeamId.Value);
            if (roleInTeam == TeamManagementRoles.Captain)
            {
                return await RequestCaptainBookingAsync(dto, facility);
            }
        }

        return await RequestNormalStudentBookingAsync(dto, facility);
    }

    public async Task<BookingResponseDto> UpdatePendingBookingAsync(int bookingId, UpdatePendingBookingDto dto)
    {
        var booking = await _context.TeamFacilityBookings.FirstOrDefaultAsync(b => b.Id == bookingId)
            ?? throw new InvalidOperationException("Booking request not found.");

        if (booking.Status != TeamFacilityBookingStatuses.Pending)
        {
            throw new InvalidOperationException("Only pending captain booking requests can be updated.");
        }

        if (!booking.MatchId.HasValue)
        {
            throw new InvalidOperationException("Booking is missing linked match context.");
        }

        var match = await _context.TeamMatches.FirstOrDefaultAsync(m => m.Id == booking.MatchId.Value)
            ?? throw new InvalidOperationException("Match not found for this booking request.");

        var roleInTeam = await _access.GetUserRoleInTeamAsync(dto.ActorUserId, match.TeamId);
        var isLegacyCaptainRow = booking.Role == TeamManagementRoles.NormalStudent && booking.UserId == 0;

        if (isLegacyCaptainRow && roleInTeam == TeamManagementRoles.Captain && match.CreatedByUserId == dto.ActorUserId)
        {
            var team = await _context.TeamManagementTeams.FindAsync(match.TeamId)
                ?? throw new InvalidOperationException("Team not found.");

            // Normalize legacy rows created before role/user fields were introduced.
            booking.Role = TeamManagementRoles.Captain;
            booking.UserId = dto.ActorUserId;
            if (string.IsNullOrWhiteSpace(booking.SportType))
            {
                booking.SportType = team.SportType;
            }
        }

        if (booking.Role != TeamManagementRoles.Captain)
        {
            throw new InvalidOperationException("Only pending captain booking requests can be updated.");
        }

        if (booking.UserId != dto.ActorUserId)
        {
            throw new InvalidOperationException("You can only update your own pending booking request.");
        }

        if (dto.EndTime <= dto.StartTime)
        {
            throw new InvalidOperationException("End time must be after start time.");
        }

        await _access.EnsureCaptainAsync(dto.ActorUserId, match.TeamId);

        var facility = await _context.Facilities
            .AsNoTracking()
            .FirstOrDefaultAsync(f => f.Id == dto.FacilityId && f.IsActive)
            ?? throw new InvalidOperationException("Facility not found.");

        if (!string.Equals(booking.SportType, facility.SportType, StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("Captain can only book facilities for the team's sport.");
        }

        var hasConflict = await _context.TeamFacilityBookings.AnyAsync(b =>
            b.Id != booking.Id &&
            b.FacilityId == dto.FacilityId &&
            b.Date.Date == dto.Date.Date &&
            (b.Status == TeamFacilityBookingStatuses.Approved || b.Status == TeamFacilityBookingStatuses.Pending) &&
            b.StartTime < dto.EndTime &&
            dto.StartTime < b.EndTime);

        if (hasConflict)
        {
            throw new InvalidOperationException("This slot is unavailable due to an existing booking request or approved booking.");
        }

        var duplicateByCaptain = await _context.TeamFacilityBookings.AnyAsync(b =>
            b.Id != booking.Id &&
            b.UserId == dto.ActorUserId &&
            b.Date.Date == dto.Date.Date &&
            b.StartTime < dto.EndTime &&
            dto.StartTime < b.EndTime &&
            (b.Status == TeamFacilityBookingStatuses.Pending || b.Status == TeamFacilityBookingStatuses.Approved));

        if (duplicateByCaptain)
        {
            throw new InvalidOperationException("You already have a pending or approved booking in this time range.");
        }

        booking.FacilityId = dto.FacilityId;
        booking.Date = dto.Date.Date;
        booking.StartTime = dto.StartTime;
        booking.EndTime = dto.EndTime;
        booking.RequestedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return await BuildBookingResponseAsync(booking.Id);
    }

    public async Task<BookingResponseDto> ApproveOrRejectAsync(BookingApprovalDto dto)
    {
        if (dto.Decision != TeamFacilityBookingStatuses.Approved && dto.Decision != TeamFacilityBookingStatuses.Rejected)
        {
            throw new InvalidOperationException("Decision must be either Approved or Rejected.");
        }

        var booking = await _context.TeamFacilityBookings.FirstOrDefaultAsync(b => b.Id == dto.BookingId)
            ?? throw new InvalidOperationException("Booking request not found.");

        if (booking.Role != TeamManagementRoles.Captain)
        {
            throw new InvalidOperationException("Only captain booking requests require approval.");
        }

        if (!booking.MatchId.HasValue)
        {
            throw new InvalidOperationException("Booking is missing linked match context.");
        }

        var match = await _context.TeamMatches.FirstOrDefaultAsync(m => m.Id == booking.MatchId.Value)
            ?? throw new InvalidOperationException("Match not found for this booking request.");

        await _access.EnsurePresidentAsync(dto.ActorUserId, match.TeamId);

        if (booking.Status != TeamFacilityBookingStatuses.Pending)
        {
            throw new InvalidOperationException("Only pending booking requests can be reviewed.");
        }

        if (dto.Decision == TeamFacilityBookingStatuses.Approved)
        {
            var hasConflict = await _context.TeamFacilityBookings.AnyAsync(b =>
                b.Id != booking.Id &&
                b.FacilityId == booking.FacilityId &&
                b.Date.Date == booking.Date.Date &&
                b.Status == TeamFacilityBookingStatuses.Approved &&
                b.StartTime < booking.EndTime &&
                booking.StartTime < b.EndTime);

            if (hasConflict)
            {
                throw new InvalidOperationException("Cannot approve because the time slot already has an approved booking.");
            }

            booking.Status = TeamFacilityBookingStatuses.Approved;
            booking.ApprovedBy = dto.ActorUserId;
            booking.ApprovedAt = DateTime.UtcNow;
            booking.RejectionReason = null;

            match.BookingId = booking.Id;
            match.Status = TeamMatchStatuses.Scheduled;

            _context.TeamNotifications.Add(new TeamNotification
            {
                UserId = booking.UserId,
                Message = $"Your facility booking for {match.MatchTitle} has been approved.",
                IsRead = false,
                CreatedAt = DateTime.UtcNow
            });
        }
        else
        {
            booking.Status = TeamFacilityBookingStatuses.Rejected;
            booking.ApprovedBy = dto.ActorUserId;
            booking.ApprovedAt = DateTime.UtcNow;
            booking.RejectionReason = string.IsNullOrWhiteSpace(dto.RejectionReason) ? null : dto.RejectionReason.Trim();

            _context.TeamNotifications.Add(new TeamNotification
            {
                UserId = booking.UserId,
                Message = $"Your facility booking for {match.MatchTitle} was rejected.",
                IsRead = false,
                CreatedAt = DateTime.UtcNow
            });
        }

        await _context.SaveChangesAsync();
        return await BuildBookingResponseAsync(booking.Id);
    }

    public async Task<List<BookingResponseDto>> GetTeamBookingsAsync(int teamId, int actorUserId)
    {
        await _access.EnsureTeamMemberAsync(actorUserId, teamId);

        return await _context.TeamFacilityBookings
            .Join(_context.TeamMatches,
                booking => booking.MatchId!.Value,
                match => match.Id,
                (booking, match) => new { booking, match })
            .Join(_context.Facilities,
                pair => pair.booking.FacilityId,
                facility => facility.Id,
                (pair, facility) => new { pair.booking, pair.match, facility })
            .Where(x => x.match.TeamId == teamId)
            .OrderByDescending(x => x.booking.Date)
            .Select(x => new BookingResponseDto
            {
                Id = x.booking.Id,
                FacilityId = x.booking.FacilityId,
                FacilityName = x.facility.Name,
                MatchId = x.booking.MatchId,
                MatchTitle = x.match.MatchTitle,
                    RequestedByUserId = x.booking.UserId,
                    Role = x.booking.Role,
                    SportType = x.booking.SportType,
                    RequestedAt = x.booking.RequestedAt,
                    ApprovedBy = x.booking.ApprovedBy,
                    ApprovedAt = x.booking.ApprovedAt,
                    RejectionReason = x.booking.RejectionReason,
                Date = x.booking.Date,
                StartTime = x.booking.StartTime,
                EndTime = x.booking.EndTime,
                Status = x.booking.Status
            })
            .ToListAsync();
    }

    public async Task<List<BookingResponseDto>> GetBookingsForUserAsync(int actorUserId)
    {
        return await _context.TeamFacilityBookings
            .Where(b => b.UserId == actorUserId)
            .Join(_context.Facilities,
                booking => booking.FacilityId,
                facility => facility.Id,
                (booking, facility) => new { booking, facility })
            .GroupJoin(_context.TeamMatches,
                pair => pair.booking.MatchId,
                match => match.Id,
                (pair, matches) => new { pair.booking, pair.facility, match = matches.FirstOrDefault() })
            .OrderByDescending(x => x.booking.RequestedAt)
            .Select(x => new BookingResponseDto
            {
                Id = x.booking.Id,
                FacilityId = x.booking.FacilityId,
                FacilityName = x.facility.Name,
                MatchId = x.booking.MatchId,
                MatchTitle = x.match != null ? x.match.MatchTitle : string.Empty,
                RequestedByUserId = x.booking.UserId,
                Role = x.booking.Role,
                SportType = x.booking.SportType,
                RequestedAt = x.booking.RequestedAt,
                ApprovedBy = x.booking.ApprovedBy,
                ApprovedAt = x.booking.ApprovedAt,
                RejectionReason = x.booking.RejectionReason,
                Date = x.booking.Date,
                StartTime = x.booking.StartTime,
                EndTime = x.booking.EndTime,
                Status = x.booking.Status
            })
            .ToListAsync();
    }

    public async Task<List<BookingResponseDto>> GetPendingApprovalsAsync(int teamId, int actorUserId)
    {
        await _access.EnsureBookingApproverAsync(actorUserId, teamId);

        return await _context.TeamFacilityBookings
            .Join(_context.TeamMatches,
                booking => booking.MatchId!.Value,
                match => match.Id,
                (booking, match) => new { booking, match })
            .Join(_context.Facilities,
                pair => pair.booking.FacilityId,
                facility => facility.Id,
                (pair, facility) => new { pair.booking, pair.match, facility })
            .Where(x => x.match.TeamId == teamId && x.booking.Status == TeamFacilityBookingStatuses.Pending && x.booking.Role == TeamManagementRoles.Captain)
            .OrderByDescending(x => x.booking.CreatedAt)
            .Select(x => new BookingResponseDto
            {
                Id = x.booking.Id,
                FacilityId = x.booking.FacilityId,
                FacilityName = x.facility.Name,
                MatchId = x.booking.MatchId,
                MatchTitle = x.match.MatchTitle,
                RequestedByUserId = x.booking.UserId,
                Role = x.booking.Role,
                SportType = x.booking.SportType,
                RequestedAt = x.booking.RequestedAt,
                ApprovedBy = x.booking.ApprovedBy,
                ApprovedAt = x.booking.ApprovedAt,
                RejectionReason = x.booking.RejectionReason,
                Date = x.booking.Date,
                StartTime = x.booking.StartTime,
                EndTime = x.booking.EndTime,
                Status = x.booking.Status
            })
            .ToListAsync();
    }

    public async Task<FacilityAvailabilityDto> GetFacilityAvailabilityAsync(int facilityId, DateTime date, int actorUserId, int? teamId)
    {
        var shouldHideCaptainPending = true;
        if (teamId.HasValue)
        {
            var role = await _access.GetUserRoleInTeamAsync(actorUserId, teamId.Value);
            if (role == TeamManagementRoles.Captain)
            {
                shouldHideCaptainPending = false;
            }
        }

        var query = _context.TeamFacilityBookings
            .AsNoTracking()
            .Where(b => b.FacilityId == facilityId && b.Date.Date == date.Date)
            .Where(b => b.Status == TeamFacilityBookingStatuses.Approved || (shouldHideCaptainPending && b.Status == TeamFacilityBookingStatuses.Pending && b.Role == TeamManagementRoles.Captain));

        var blocked = await query
            .OrderBy(b => b.StartTime)
            .Select(b => new BlockedSlotDto
            {
                StartTime = b.StartTime,
                EndTime = b.EndTime,
                Status = b.Status,
                BlockReason = b.Status == TeamFacilityBookingStatuses.Pending ? "Unavailable due to Captain booking" : "Unavailable due to approved booking"
            })
            .ToListAsync();

        return new FacilityAvailabilityDto
        {
            FacilityId = facilityId,
            Date = date.Date,
            BlockedSlots = blocked
        };
    }

    public async Task<List<FacilityOptionDto>> GetFacilityCatalogAsync(string? sportType)
    {
        var query = _context.Facilities.AsNoTracking().Where(f => f.IsActive);
        if (!string.IsNullOrWhiteSpace(sportType))
        {
            var s = sportType.Trim().ToLower();
            query = query.Where(f => f.SportType.ToLower() == s);
        }

        return await query
            .OrderBy(f => f.SportType)
            .ThenBy(f => f.Name)
            .Select(f => new FacilityOptionDto
            {
                Id = f.Id,
                Name = f.Name,
                SportType = f.SportType,
                Location = f.Location
            })
            .ToListAsync();
    }

    public async Task<List<FacilityOptionDto>> GetFacilitiesForCaptainAsync(int teamId, int actorUserId)
    {
        await _access.EnsureCaptainAsync(actorUserId, teamId);

        var team = await _context.TeamManagementTeams.FindAsync(teamId)
            ?? throw new InvalidOperationException("Team not found.");

        return await _context.Facilities
            .AsNoTracking()
            .Where(f => f.IsActive && f.SportType.ToLower() == team.SportType.ToLower())
            .OrderBy(f => f.Name)
            .Select(f => new FacilityOptionDto
            {
                Id = f.Id,
                Name = f.Name,
                SportType = f.SportType,
                Location = f.Location
            })
            .ToListAsync();
    }

    private async Task<BookingResponseDto> RequestCaptainBookingAsync(BookingRequestDto dto, UniVerse.Api.Models.SportsBooking.Facility facility)
    {
        if (!dto.TeamId.HasValue)
        {
            throw new InvalidOperationException("Team is required for captain booking.");
        }

        if (!dto.MatchId.HasValue)
        {
            throw new InvalidOperationException("Match is required for captain booking.");
        }

        var team = await _context.TeamManagementTeams.FindAsync(dto.TeamId.Value)
            ?? throw new InvalidOperationException("Team not found.");

        await _access.EnsureCaptainAsync(dto.ActorUserId, dto.TeamId.Value);

        if (!string.Equals(facility.SportType, team.SportType, StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("Captain can only book facilities for the team's sport.");
        }

        var match = await _context.TeamMatches.FindAsync(dto.MatchId.Value)
            ?? throw new InvalidOperationException("Match not found.");

        if (match.TeamId != dto.TeamId.Value)
        {
            throw new InvalidOperationException("Match does not belong to selected team.");
        }

        if (match.CreatedByUserId != dto.ActorUserId)
        {
            throw new InvalidOperationException("Captain can request bookings only for matches they created.");
        }

        if (match.Status != TeamMatchStatuses.PendingBooking)
        {
            throw new InvalidOperationException("Only matches with Pending Booking status can be booked.");
        }

        ValidateCaptainBookingWindow(dto.StartTime, dto.EndTime);

        var hasConflict = await _context.TeamFacilityBookings.AnyAsync(b =>
            b.FacilityId == dto.FacilityId &&
            b.Date.Date == dto.Date.Date &&
            (b.Status == TeamFacilityBookingStatuses.Approved || b.Status == TeamFacilityBookingStatuses.Pending) &&
            b.StartTime < dto.EndTime &&
            dto.StartTime < b.EndTime);

        if (hasConflict)
        {
            throw new InvalidOperationException("This slot is unavailable due to an existing booking request or approved booking.");
        }

        var duplicateByCaptain = await _context.TeamFacilityBookings.AnyAsync(b =>
            b.UserId == dto.ActorUserId &&
            b.Date.Date == dto.Date.Date &&
            b.StartTime < dto.EndTime &&
            dto.StartTime < b.EndTime &&
            (b.Status == TeamFacilityBookingStatuses.Pending || b.Status == TeamFacilityBookingStatuses.Approved));

        if (duplicateByCaptain)
        {
            throw new InvalidOperationException("You already have a pending or approved booking in this time range.");
        }

        var booking = new TeamFacilityBooking
        {
            MatchId = dto.MatchId,
            FacilityId = dto.FacilityId,
            SportType = team.SportType,
            UserId = dto.ActorUserId,
            Role = TeamManagementRoles.Captain,
            Date = dto.Date.Date,
            StartTime = dto.StartTime,
            EndTime = dto.EndTime,
            Status = TeamFacilityBookingStatuses.Pending,
            RequestedAt = DateTime.UtcNow,
            CreatedByUserId = dto.ActorUserId,
            CreatedAt = DateTime.UtcNow
        };

        _context.TeamFacilityBookings.Add(booking);

        var president = await _context.TeamManagementMemberships
            .AsNoTracking()
            .Where(x => x.TeamId == dto.TeamId.Value && x.Role == TeamManagementRoles.President && x.IsActive)
            .Select(x => (int?)x.UserId)
            .FirstOrDefaultAsync();

        if (president.HasValue)
        {
            _context.TeamNotifications.Add(new TeamNotification
            {
                UserId = president.Value,
                Message = $"New captain facility booking request pending approval for match {match.MatchTitle}.",
                IsRead = false,
                CreatedAt = DateTime.UtcNow
            });
        }

        await _context.SaveChangesAsync();
        return await BuildBookingResponseAsync(booking.Id);
    }

    private async Task<BookingResponseDto> RequestNormalStudentBookingAsync(BookingRequestDto dto, UniVerse.Api.Models.SportsBooking.Facility facility)
    {
        var requestedSport = string.IsNullOrWhiteSpace(dto.SportType) ? facility.SportType : dto.SportType.Trim();
        if (!string.Equals(facility.SportType, requestedSport, StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("Selected facility does not match the requested sport type.");
        }

        var hasConflict = await _context.TeamFacilityBookings.AnyAsync(b =>
            b.FacilityId == dto.FacilityId &&
            b.Date.Date == dto.Date.Date &&
            (b.Status == TeamFacilityBookingStatuses.Approved || (b.Status == TeamFacilityBookingStatuses.Pending && b.Role == TeamManagementRoles.Captain)) &&
            b.StartTime < dto.EndTime &&
            dto.StartTime < b.EndTime);

        if (hasConflict)
        {
            throw new InvalidOperationException("Unavailable due to Captain booking or an approved booking.");
        }

        var booking = new TeamFacilityBooking
        {
            MatchId = dto.MatchId,
            FacilityId = dto.FacilityId,
            SportType = requestedSport,
            UserId = dto.ActorUserId,
            Role = TeamManagementRoles.NormalStudent,
            Date = dto.Date.Date,
            StartTime = dto.StartTime,
            EndTime = dto.EndTime,
            Status = TeamFacilityBookingStatuses.Approved,
            RequestedAt = DateTime.UtcNow,
            ApprovedBy = dto.ActorUserId,
            ApprovedAt = DateTime.UtcNow,
            CreatedByUserId = dto.ActorUserId,
            CreatedAt = DateTime.UtcNow
        };

        _context.TeamFacilityBookings.Add(booking);
        await _context.SaveChangesAsync();
        return await BuildBookingResponseAsync(booking.Id);
    }

    private async Task<BookingResponseDto> BuildBookingResponseAsync(int bookingId)
    {
        return await _context.TeamFacilityBookings
            .Where(b => b.Id == bookingId)
            .Join(_context.Facilities,
                booking => booking.FacilityId,
                facility => facility.Id,
                (booking, facility) => new { booking, facility })
            .GroupJoin(_context.TeamMatches,
                pair => pair.booking.MatchId,
                match => match.Id,
                (pair, matches) => new { pair.booking, pair.facility, match = matches.FirstOrDefault() })
            .Select(x => new BookingResponseDto
            {
                Id = x.booking.Id,
                FacilityId = x.booking.FacilityId,
                FacilityName = x.facility.Name,
                MatchId = x.booking.MatchId,
                MatchTitle = x.match != null ? x.match.MatchTitle : string.Empty,
                RequestedByUserId = x.booking.UserId,
                Role = x.booking.Role,
                SportType = x.booking.SportType,
                RequestedAt = x.booking.RequestedAt,
                ApprovedBy = x.booking.ApprovedBy,
                ApprovedAt = x.booking.ApprovedAt,
                RejectionReason = x.booking.RejectionReason,
                Date = x.booking.Date,
                StartTime = x.booking.StartTime,
                EndTime = x.booking.EndTime,
                Status = x.booking.Status
            })
            .FirstAsync();
    }

    private static void ValidateCaptainBookingWindow(TimeSpan startTime, TimeSpan endTime)
    {
        if (startTime.Minutes != 0 || endTime.Minutes != 0 || startTime.Seconds != 0 || endTime.Seconds != 0)
        {
            throw new InvalidOperationException("Captain bookings must use full-hour slots (HH:00).");
        }

        var duration = endTime - startTime;
        if (duration < TimeSpan.FromHours(1) || duration > TimeSpan.FromHours(4))
        {
            throw new InvalidOperationException("Captain booking duration must be between 1 and 4 hours.");
        }
    }
}
