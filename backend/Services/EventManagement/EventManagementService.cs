using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.EventManagement;
using UniVerse.Api.DTOs.Notifications;
using UniVerse.Api.Models;
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Services.Auth;
using UniVerse.Api.Services.Email;
using UniVerse.Api.Services.Notifications;

namespace UniVerse.Api.Services.EventManagement;

public class EventManagementService : IEventManagementService
{
    private readonly AppDbContext _context;
    private readonly INotificationService _notificationService;
    private readonly IEmailService _emailService;

    public EventManagementService(AppDbContext context, INotificationService notificationService, IEmailService emailService)
    {
        _context = context;
        _notificationService = notificationService;
        _emailService = emailService;
    }

    #region Dashboard

    public async Task<ServiceResult<EventDashboardStatsDto>> GetDashboardStatsAsync()
    {
        var now = DateTime.UtcNow;

        var stats = new EventDashboardStatsDto
        {
            TotalFunctions = await _context.EventFunctions.CountAsync(),
            UpcomingFunctions = await _context.EventFunctions.CountAsync(e => e.EventDate >= now && e.Status != EventFunctionStatus.Cancelled),
            TotalActivities = await _context.EventActivities.CountAsync(),
            OpenVolunteerRoles = await _context.EventVolunteerOpportunities.CountAsync(v => v.Status == VolunteerOpportunityStatus.Open),
            PendingMemberRequests = await _context.EventMemberRequests.CountAsync(r => r.Status == EventMemberRequestStatus.Pending),
            TotalRegistrations = await _context.EventRegistrations.CountAsync(r => r.Status == EventRegistrationStatus.Registered),
            FeaturedEvents = await _context.EventFunctions.CountAsync(e => e.IsFeatured && e.EventDate >= now)
        };

        return ServiceResult<EventDashboardStatsDto>.Ok(stats);
    }

    #endregion

    #region Event Functions (Admin/Club)

    public async Task<ServiceResult<List<EventFunctionListItemDto>>> GetFunctionsAsync()
    {
        var functions = await _context.EventFunctions
            .AsNoTracking()
            .Include(f => f.Activities)
            .Include(f => f.Registrations)
            .OrderByDescending(f => f.EventDate)
            .Select(f => new EventFunctionListItemDto
            {
                Id = f.Id,
                Name = f.Name,
                Description = f.Description,
                EventDate = f.EventDate,
                EndDate = f.EndDate,
                Venue = f.Venue,
                Status = f.Status,
                Category = f.Category,
                ImageUrl = f.ImageUrl,
                ThumbnailUrl = f.ThumbnailUrl,
                MaxAttendees = f.MaxAttendees,
                CurrentAttendees = f.Registrations.Count(r => r.Status == EventRegistrationStatus.Registered),
                RegistrationRequired = f.RegistrationRequired,
                RegistrationDeadline = f.RegistrationDeadline,
                IsFeatured = f.IsFeatured,
                IsPublic = f.IsPublic,
                ShowOnHomePage = f.ShowOnHomePage,
                ActivitiesCount = f.Activities.Count
            })
            .ToListAsync();

        return ServiceResult<List<EventFunctionListItemDto>>.Ok(functions);
    }

    public async Task<ServiceResult<EventFunctionDetailDto>> GetFunctionAsync(int functionId)
    {
        var function = await _context.EventFunctions
            .AsNoTracking()
            .Include(f => f.Activities).ThenInclude(a => a.VolunteerOpportunities)
            .Include(f => f.Activities).ThenInclude(a => a.Participants).ThenInclude(p => p.User)
            .Include(f => f.Registrations).ThenInclude(r => r.User)
            .FirstOrDefaultAsync(f => f.Id == functionId);

        if (function == null)
            return ServiceResult<EventFunctionDetailDto>.Fail("Event not found.");

        return ServiceResult<EventFunctionDetailDto>.Ok(MapFunctionDetail(function));
    }

    public async Task<ServiceResult<EventFunctionDetailDto>> CreateFunctionAsync(CreateEventFunctionDto dto, int createdByUserId)
    {
        var normalizedCategory = EventCategory.All.Contains(dto.Category) ? dto.Category : EventCategory.Other;

        var functionValidation = ValidateFunctionFields(
            dto.Name,
            dto.Venue,
            dto.EventDate,
            dto.EndDate,
            dto.RegistrationRequired,
            dto.RegistrationDeadline,
            dto.MaxAttendees
        );
        if (functionValidation != null)
            return ServiceResult<EventFunctionDetailDto>.Fail(functionValidation);

        var activityValidation = ValidateActivities(dto.Activities, dto.EventDate, dto.EndDate);
        if (activityValidation != null)
            return ServiceResult<EventFunctionDetailDto>.Fail(activityValidation);

        var normalizedDeadline = dto.RegistrationRequired ? dto.RegistrationDeadline : null;

        var function = new EventFunction
        {
            Name = dto.Name.Trim(),
            Description = dto.Description?.Trim() ?? string.Empty,
            EventDate = dto.EventDate,
            EndDate = dto.EndDate,
            Venue = dto.Venue.Trim(),
            Category = normalizedCategory,
            Status = EventFunctionStatus.Planning,
            MaxAttendees = dto.MaxAttendees,
            RegistrationRequired = dto.RegistrationRequired,
            RegistrationDeadline = normalizedDeadline,
            IsFeatured = dto.IsFeatured,
            IsPublic = dto.IsPublic,
            ShowOnHomePage = dto.IsPublic && dto.ShowOnHomePage,
            CreatedByUserId = createdByUserId,
            CreatedAt = DateTime.UtcNow,
            Activities = dto.Activities.Select(a => new EventActivity
            {
                Name = a.Name.Trim(),
                Category = a.Category.Trim(),
                Description = a.Description?.Trim() ?? string.Empty,
                StartTime = a.StartTime,
                EndTime = a.EndTime,
                Status = "Planning",
                ActivityType = string.IsNullOrWhiteSpace(a.ActivityType) ? Models.ActivityType.Group : a.ActivityType,
                MaxParticipants = a.MaxParticipants,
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
            .Include(f => f.Activities).ThenInclude(a => a.VolunteerOpportunities)
            .Include(f => f.Registrations)
            .FirstAsync(f => f.Id == function.Id);

        return ServiceResult<EventFunctionDetailDto>.Ok(MapFunctionDetail(created));
    }

    public async Task<ServiceResult<EventFunctionDetailDto>> UpdateFunctionAsync(int functionId, UpdateEventFunctionDto dto, int updatedByUserId)
    {
        var function = await _context.EventFunctions
            .Include(f => f.Activities).ThenInclude(a => a.VolunteerOpportunities)
            .Include(f => f.Registrations).ThenInclude(r => r.User)
            .FirstOrDefaultAsync(f => f.Id == functionId);

        if (function == null)
            return ServiceResult<EventFunctionDetailDto>.Fail("Event not found.");

        var nextName = dto.Name ?? function.Name;
        var nextVenue = dto.Venue ?? function.Venue;
        var nextEventDate = dto.EventDate ?? function.EventDate;
        var nextEndDate = dto.EndDate.HasValue ? dto.EndDate.Value : function.EndDate;
        var nextRegistrationRequired = dto.RegistrationRequired ?? function.RegistrationRequired;
        var nextRegistrationDeadline = dto.RegistrationDeadline.HasValue ? dto.RegistrationDeadline.Value : function.RegistrationDeadline;
        var nextMaxAttendees = dto.MaxAttendees ?? function.MaxAttendees;

        var functionValidation = ValidateFunctionFields(
            nextName,
            nextVenue,
            nextEventDate,
            nextEndDate,
            nextRegistrationRequired,
            nextRegistrationDeadline,
            nextMaxAttendees
        );
        if (functionValidation != null)
            return ServiceResult<EventFunctionDetailDto>.Fail(functionValidation);

        if (dto.Name != null) function.Name = dto.Name.Trim();
        if (dto.Description != null) function.Description = dto.Description.Trim();
        if (dto.EventDate.HasValue) function.EventDate = dto.EventDate.Value;
        if (dto.EndDate.HasValue) function.EndDate = dto.EndDate.Value;
        if (dto.Venue != null) function.Venue = dto.Venue.Trim();
        if (dto.Category != null && EventCategory.All.Contains(dto.Category)) function.Category = dto.Category;
        if (dto.Status != null && EventFunctionStatus.All.Contains(dto.Status)) function.Status = dto.Status;
        if (dto.MaxAttendees.HasValue) function.MaxAttendees = dto.MaxAttendees.Value;
        if (dto.RegistrationRequired.HasValue) function.RegistrationRequired = dto.RegistrationRequired.Value;
        if (dto.RegistrationDeadline.HasValue) function.RegistrationDeadline = dto.RegistrationDeadline.Value;
        if (!function.RegistrationRequired) function.RegistrationDeadline = null;
        if (dto.IsFeatured.HasValue) function.IsFeatured = dto.IsFeatured.Value;
        if (dto.IsPublic.HasValue) function.IsPublic = dto.IsPublic.Value;
        if (dto.ShowOnHomePage.HasValue) function.ShowOnHomePage = dto.ShowOnHomePage.Value;
        if (!function.IsPublic) function.ShowOnHomePage = false;

        function.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return ServiceResult<EventFunctionDetailDto>.Ok(MapFunctionDetail(function));
    }

    public async Task<ServiceResult> DeleteFunctionAsync(int functionId, int deletedByUserId)
    {
        var function = await _context.EventFunctions.FindAsync(functionId);
        if (function == null)
            return ServiceResult.Fail("Event not found.");

        _context.EventFunctions.Remove(function);
        await _context.SaveChangesAsync();

        return ServiceResult.Ok("Event deleted successfully.");
    }

    public async Task<ServiceResult<EventFunctionDetailDto>> UpdateFunctionImageAsync(int functionId, string imageUrl, string? thumbnailUrl, string publicId)
    {
        var function = await _context.EventFunctions
            .Include(f => f.Activities).ThenInclude(a => a.VolunteerOpportunities)
            .Include(f => f.Registrations).ThenInclude(r => r.User)
            .FirstOrDefaultAsync(f => f.Id == functionId);

        if (function == null)
            return ServiceResult<EventFunctionDetailDto>.Fail("Event not found.");

        function.ImageUrl = imageUrl;
        function.ThumbnailUrl = thumbnailUrl;
        function.CloudinaryPublicId = publicId;
        function.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return ServiceResult<EventFunctionDetailDto>.Ok(MapFunctionDetail(function));
    }

    #endregion

    #region Public Events (Landing Page)

    public async Task<ServiceResult<List<PublicEventDto>>> GetPublicEventsAsync(string? category = null, string? search = null)
    {
        var now = DateTime.UtcNow;
        var query = _context.EventFunctions
            .AsNoTracking()
            .Include(f => f.Registrations)
            .Where(f => f.IsPublic && f.EventDate >= now && f.Status != EventFunctionStatus.Cancelled);

        if (!string.IsNullOrWhiteSpace(category) && category != "All")
            query = query.Where(f => f.Category == category);

        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(f => f.Name.Contains(search) || f.Description.Contains(search));

        var events = await query
            .OrderBy(f => f.EventDate)
            .Select(f => MapToPublicEvent(f, now))
            .ToListAsync();

        return ServiceResult<List<PublicEventDto>>.Ok(events);
    }

    public async Task<ServiceResult<PublicEventDto>> GetPublicEventAsync(int eventId)
    {
        var now = DateTime.UtcNow;
        var function = await _context.EventFunctions
            .AsNoTracking()
            .Include(f => f.Registrations)
            .FirstOrDefaultAsync(f => f.Id == eventId && f.IsPublic);

        if (function == null)
            return ServiceResult<PublicEventDto>.Fail("Event not found.");

        return ServiceResult<PublicEventDto>.Ok(MapToPublicEvent(function, now));
    }

    public async Task<ServiceResult<List<PublicEventDto>>> GetFeaturedEventsAsync()
    {
        var now = DateTime.UtcNow;
        var events = await _context.EventFunctions
            .AsNoTracking()
            .Include(f => f.Registrations)
            .Where(f => f.IsPublic && f.IsFeatured && f.EventDate >= now && f.Status != EventFunctionStatus.Cancelled)
            .OrderBy(f => f.EventDate)
            .Take(5)
            .Select(f => MapToPublicEvent(f, now))
            .ToListAsync();

        return ServiceResult<List<PublicEventDto>>.Ok(events);
    }

    public async Task<ServiceResult<List<PublicEventDto>>> GetPastEventsAsync(int count = 10)
    {
        var now = DateTime.UtcNow;
        var events = await _context.EventFunctions
            .AsNoTracking()
            .Include(f => f.Registrations)
            .Where(f => f.IsPublic && f.EventDate < now)
            .OrderByDescending(f => f.EventDate)
            .Take(count)
            .Select(f => MapToPublicEvent(f, now))
            .ToListAsync();

        return ServiceResult<List<PublicEventDto>>.Ok(events);
    }

    public Task<ServiceResult<List<string>>> GetCategoriesAsync()
    {
        return Task.FromResult(ServiceResult<List<string>>.Ok(EventCategory.All.ToList()));
    }

    #endregion

    #region Event Registration

    public async Task<ServiceResult<EventRegistrationResponseDto>> RegisterForEventAsync(int eventId, int userId, string? notes = null)
    {
        var now = DateTime.UtcNow;
        var function = await _context.EventFunctions.Include(f => f.Registrations).FirstOrDefaultAsync(f => f.Id == eventId);

        if (function == null)
            return ServiceResult<EventRegistrationResponseDto>.Fail("Event not found.");

        if (!function.IsPublic)
            return ServiceResult<EventRegistrationResponseDto>.Fail("This event is not open for public registration.");

        if (function.Status != EventFunctionStatus.Open && function.Status != EventFunctionStatus.Planning)
            return ServiceResult<EventRegistrationResponseDto>.Fail("Registration is not available for this event.");

        if (function.RegistrationDeadline.HasValue && now > function.RegistrationDeadline.Value)
            return ServiceResult<EventRegistrationResponseDto>.Fail("Registration deadline has passed.");

        if (function.MaxAttendees > 0 && function.Registrations.Count(r => r.Status == EventRegistrationStatus.Registered) >= function.MaxAttendees)
            return ServiceResult<EventRegistrationResponseDto>.Fail("This event is full.");

        var existingReg = await _context.EventRegistrations.FirstOrDefaultAsync(r => r.EventFunctionId == eventId && r.UserId == userId);
        if (existingReg != null)
        {
            if (existingReg.Status == EventRegistrationStatus.Pending)
                return ServiceResult<EventRegistrationResponseDto>.Fail("You already have a pending request for this event.");

            if (existingReg.Status == EventRegistrationStatus.Registered || existingReg.Status == EventRegistrationStatus.Attended)
                return ServiceResult<EventRegistrationResponseDto>.Fail("You are already approved for this event.");

            existingReg.Status = EventRegistrationStatus.Pending;
            existingReg.RegisteredAt = now;
            existingReg.Notes = notes;
            existingReg.AttendedAt = null;
        }
        else
        {
            existingReg = new EventRegistration
            {
                EventFunctionId = eventId,
                UserId = userId,
                RegisteredAt = now,
                Status = EventRegistrationStatus.Pending,
                Notes = notes
            };
            _context.EventRegistrations.Add(existingReg);
        }

        await _context.SaveChangesAsync();

        var user = await _context.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user != null)
        {
            await NotifyEventLeadershipAsync(new NotificationMessageDto
            {
                Type = "event-registration-request-submitted",
                Title = "New event registration request",
                Message = $"{FormatUserName(user)} requested to join {function.Name}.",
                Data = new
                {
                    registrationId = existingReg.Id,
                    eventId = function.Id,
                    eventName = function.Name,
                    userId = user.Id,
                    requestType = "registration"
                }
            });
        }

        return ServiceResult<EventRegistrationResponseDto>.Ok(new EventRegistrationResponseDto
        {
            RegistrationId = existingReg.Id,
            EventId = eventId,
            EventName = function.Name,
            Status = EventRegistrationStatus.Pending,
            RegisteredAt = existingReg.RegisteredAt
        });
    }

    public async Task<ServiceResult> CancelRegistrationAsync(int eventId, int userId)
    {
        var registration = await _context.EventRegistrations.FirstOrDefaultAsync(r => r.EventFunctionId == eventId && r.UserId == userId);
        if (registration == null)
            return ServiceResult.Fail("Registration not found.");

        if (registration.Status == EventRegistrationStatus.Cancelled)
            return ServiceResult.Fail("Registration is already cancelled.");

        registration.Status = EventRegistrationStatus.Cancelled;
        registration.AttendedAt = null;
        await _context.SaveChangesAsync();

        return ServiceResult.Ok("Registration cancelled successfully.");
    }

    public async Task<ServiceResult<bool>> IsUserRegisteredAsync(int eventId, int userId)
    {
        var isRegistered = await _context.EventRegistrations.AnyAsync(r =>
            r.EventFunctionId == eventId &&
            r.UserId == userId &&
            r.Status == EventRegistrationStatus.Registered);
        return ServiceResult<bool>.Ok(isRegistered);
    }

    public async Task<ServiceResult<List<EventRegistrationRequestItemDto>>> GetPendingRegistrationRequestsAsync()
    {
        var requests = await _context.EventRegistrations
            .AsNoTracking()
            .Include(r => r.EventFunction)
            .Include(r => r.User)
            .Where(r => r.Status == EventRegistrationStatus.Pending)
            .OrderByDescending(r => r.RegisteredAt)
            .Select(r => new EventRegistrationRequestItemDto
            {
                RegistrationId = r.Id,
                EventId = r.EventFunctionId,
                EventName = r.EventFunction != null ? r.EventFunction.Name : "Unknown Event",
                UserId = r.UserId,
                UserName = r.User != null ? $"{r.User.FirstName} {r.User.LastName}".Trim() : "Unknown",
                UserEmail = r.User != null ? r.User.Email : string.Empty,
                StudentId = r.User != null ? r.User.StudentId : null,
                Notes = r.Notes,
                RequestedAt = r.RegisteredAt,
                Status = r.Status
            })
            .ToListAsync();

        return ServiceResult<List<EventRegistrationRequestItemDto>>.Ok(requests);
    }

    public async Task<ServiceResult> ReviewRegistrationRequestAsync(int registrationId, ReviewEventRegistrationRequestDto dto, int reviewedByUserId)
    {
        var registration = await _context.EventRegistrations
            .Include(r => r.EventFunction)
            .Include(r => r.User)
            .FirstOrDefaultAsync(r => r.Id == registrationId);

        if (registration == null)
            return ServiceResult.Fail("Registration request not found.");

        if (registration.Status != EventRegistrationStatus.Pending)
            return ServiceResult.Fail("Only pending registration requests can be reviewed.");

        var eventFunction = registration.EventFunction;
        if (eventFunction == null)
            return ServiceResult.Fail("Event not found for this request.");

        if (dto.Approve)
        {
            if (eventFunction.MaxAttendees > 0)
            {
                var confirmedCount = await _context.EventRegistrations.CountAsync(r =>
                    r.EventFunctionId == eventFunction.Id && r.Status == EventRegistrationStatus.Registered);

                if (confirmedCount >= eventFunction.MaxAttendees)
                    return ServiceResult.Fail("Cannot approve. Event has reached max attendee limit.");
            }

            registration.Status = EventRegistrationStatus.Registered;
        }
        else
        {
            registration.Status = EventRegistrationStatus.Rejected;
        }

        registration.AttendedAt = null;
        await _context.SaveChangesAsync();

        if (registration.User != null)
        {
            await _notificationService.NotifyUserAsync(registration.UserId, new NotificationMessageDto
            {
                Type = dto.Approve ? "event-registration-approved" : "event-registration-rejected",
                Title = dto.Approve ? "Event registration approved" : "Event registration rejected",
                Message = BuildReviewNotificationMessage(
                    dto.Approve,
                    $"{eventFunction.Name} registration",
                    dto.MeetingTime,
                    dto.MeetingLocation,
                    dto.ReviewMessage),
                Data = new
                {
                    registrationId = registration.Id,
                    eventId = eventFunction.Id,
                    eventName = eventFunction.Name,
                    approved = dto.Approve,
                    meetingTime = dto.MeetingTime,
                    meetingLocation = dto.MeetingLocation,
                    reviewMessage = dto.ReviewMessage
                }
            });

            if (!string.IsNullOrWhiteSpace(registration.User.Email))
            {
                await _emailService.SendEventRequestReviewEmailAsync(
                    registration.User.Email,
                    registration.User.FirstName,
                    eventFunction.Name,
                    "event registration",
                    dto.Approve,
                    dto.ReviewMessage,
                    dto.MeetingTime,
                    dto.MeetingLocation,
                    dto.MeetingNotes,
                    dto.ArrivalInstructions);
            }
        }

        return ServiceResult.Ok(dto.Approve ? "Event request approved." : "Event request rejected.");
    }

    public async Task<ServiceResult<List<EventRegistrationDto>>> GetEventRegistrationsAsync(int eventId)
    {
        var registrations = await _context.EventRegistrations
            .AsNoTracking()
            .Include(r => r.EventFunction)
            .Include(r => r.User)
            .Where(r => r.EventFunctionId == eventId)
            .OrderByDescending(r => r.RegisteredAt)
            .Select(r => new EventRegistrationDto
            {
                Id = r.Id,
                EventId = r.EventFunctionId,
                EventName = r.EventFunction != null ? r.EventFunction.Name : string.Empty,
                UserId = r.UserId,
                UserName = (r.User!.FirstName + " " + r.User.LastName).Trim(),
                UserEmail = r.User!.Email,
                StudentId = r.User.StudentId,
                Notes = r.Notes,
                RegisteredAt = r.RegisteredAt,
                Status = r.Status,
                AttendedAt = r.AttendedAt
            })
            .ToListAsync();

        return ServiceResult<List<EventRegistrationDto>>.Ok(registrations);
    }

    public async Task<ServiceResult> MarkAttendanceAsync(int registrationId, bool attended, int markedByUserId)
    {
        var registration = await _context.EventRegistrations.FindAsync(registrationId);
        if (registration == null)
            return ServiceResult.Fail("Registration not found.");

        if (registration.Status != EventRegistrationStatus.Registered && registration.Status != EventRegistrationStatus.Attended)
            return ServiceResult.Fail("Only approved registrations can be marked for attendance.");

        registration.Status = attended ? EventRegistrationStatus.Attended : EventRegistrationStatus.NoShow;
        registration.AttendedAt = attended ? DateTime.UtcNow : null;

        await _context.SaveChangesAsync();
        return ServiceResult.Ok($"Attendance marked as {registration.Status}.");
    }

    #endregion

    #region Member Requests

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

        var alreadyMember = await _context.ClubMemberships.AnyAsync(m => m.UserId == dto.UserId && m.ClubType == Clubs.EventManagement && m.IsActive);
        if (alreadyMember)
            return ServiceResult<EventMemberRequestItemDto>.Fail("User is already an Event Management member.");

        var existingPending = await _context.EventMemberRequests.AnyAsync(r => r.UserId == dto.UserId && r.Status == EventMemberRequestStatus.Pending);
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

    public async Task<ServiceResult<EventMemberRequestItemDto>> SelfJoinRequestAsync(int userId, string reason)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
        if (user == null)
            return ServiceResult<EventMemberRequestItemDto>.Fail("User not found.");

        var alreadyMember = await _context.ClubMemberships.AnyAsync(m => m.UserId == userId && m.ClubType == Clubs.EventManagement && m.IsActive);
        if (alreadyMember)
            return ServiceResult<EventMemberRequestItemDto>.Fail("You are already an Event Management member.");

        var existingPending = await _context.EventMemberRequests.AnyAsync(r => r.UserId == userId && r.Status == EventMemberRequestStatus.Pending);
        if (existingPending)
            return ServiceResult<EventMemberRequestItemDto>.Fail("You already have a pending request.");

        var request = new EventMemberRequest
        {
            UserId = userId,
            RequestedPosition = ClubPositions.Member,
            Reason = reason?.Trim() ?? string.Empty,
            Status = EventMemberRequestStatus.Pending,
            RequestedByUserId = userId,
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

    public async Task<ServiceResult<MyJoinRequestStatusDto>> GetMyJoinRequestStatusAsync(int userId)
    {
        var isAlreadyMember = await _context.ClubMemberships.AnyAsync(m => m.UserId == userId && m.ClubType == Clubs.EventManagement && m.IsActive);

        var latestRequest = await _context.EventMemberRequests
            .Where(r => r.UserId == userId)
            .OrderByDescending(r => r.RequestedAt)
            .FirstOrDefaultAsync();

        return ServiceResult<MyJoinRequestStatusDto>.Ok(new MyJoinRequestStatusDto
        {
            HasPendingRequest = latestRequest?.Status == EventMemberRequestStatus.Pending,
            IsAlreadyMember = isAlreadyMember,
            RequestStatus = latestRequest?.Status,
            RequestedAt = latestRequest?.RequestedAt,
            Reason = latestRequest?.Reason
        });
    }

    public async Task<ServiceResult> ReviewMemberRequestAsync(int requestId, bool approve, int reviewedByUserId)
    {
        var request = await _context.EventMemberRequests.FirstOrDefaultAsync(r => r.Id == requestId);
        if (request == null)
            return ServiceResult.Fail("Request not found.");

        if (request.Status != EventMemberRequestStatus.Pending)
            return ServiceResult.Fail("Only pending requests can be reviewed.");

        request.Status = approve ? EventMemberRequestStatus.Approved : EventMemberRequestStatus.Rejected;
        request.ReviewedByUserId = reviewedByUserId;
        request.ReviewedAt = DateTime.UtcNow;

        if (approve)
        {
            var existingMembership = await _context.ClubMemberships.FirstOrDefaultAsync(m => m.UserId == request.UserId && m.ClubType == Clubs.EventManagement);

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
            if (user != null) user.Role = UserRoles.ClubMember;
        }

        await _context.SaveChangesAsync();
        return ServiceResult.Ok(approve ? "Member request approved." : "Member request rejected.");
    }

    #endregion

    #region Club Members

    public async Task<ServiceResult<List<EventClubMemberDto>>> GetClubMembersAsync()
    {
        var members = await _context.ClubMemberships
            .AsNoTracking()
            .Include(m => m.User)
            .Where(m => m.IsActive && m.ClubType == Clubs.EventManagement)
            .OrderBy(m => m.Position == ClubPositions.President ? 0 : m.Position == ClubPositions.VicePresident ? 1 : m.Position == ClubPositions.Secretary ? 2 : m.Position == ClubPositions.Treasurer ? 3 : 4)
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
                IsLeadership = m.Position == ClubPositions.President || m.Position == ClubPositions.VicePresident || m.Position == ClubPositions.Secretary || m.Position == ClubPositions.Treasurer,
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
                u.FirstName.Contains(normalized) || u.LastName.Contains(normalized) ||
                u.Email.Contains(normalized) || (u.Username != null && u.Username.Contains(normalized)) ||
                (u.StudentId != null && u.StudentId.Contains(normalized)));
        }

        var users = await usersQuery.OrderBy(u => u.FirstName).ThenBy(u => u.LastName).Take(30).ToListAsync();
        var userIds = users.Select(u => u.Id).ToList();

        var activeMemberIds = await _context.ClubMemberships.AsNoTracking()
            .Where(m => m.ClubType == Clubs.EventManagement && m.IsActive && userIds.Contains(m.UserId))
            .Select(m => m.UserId).Distinct().ToListAsync();

        var pendingIds = await _context.EventMemberRequests.AsNoTracking()
            .Where(r => r.Status == EventMemberRequestStatus.Pending && userIds.Contains(r.UserId))
            .Select(r => r.UserId).Distinct().ToListAsync();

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

    #endregion

    #region Member Management

    public async Task<ServiceResult<EventMemberSummaryDto>> GetMemberSummaryAsync()
    {
        var memberships = await _context.ClubMemberships.AsNoTracking().Include(m => m.User)
            .Where(m => m.IsActive && m.ClubType == Clubs.EventManagement).ToListAsync();

        var president = memberships.FirstOrDefault(m => m.Position == ClubPositions.President);
        var vicePresident = memberships.FirstOrDefault(m => m.Position == ClubPositions.VicePresident);
        var secretary = memberships.FirstOrDefault(m => m.Position == ClubPositions.Secretary);
        var treasurer = memberships.FirstOrDefault(m => m.Position == ClubPositions.Treasurer);

        var pendingCount = await _context.EventMemberRequests.CountAsync(r => r.Status == EventMemberRequestStatus.Pending);

        return ServiceResult<EventMemberSummaryDto>.Ok(new EventMemberSummaryDto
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

    public async Task<ServiceResult<EventClubMemberDto>> UpdateMemberPositionAsync(int membershipId, string newPosition, int updatedByUserId)
    {
        if (!ClubPositions.IsValidClubPosition(newPosition))
            return ServiceResult<EventClubMemberDto>.Fail($"Invalid position. Must be one of: {string.Join(", ", ClubPositions.ClubOnlyPositions)}");

        var membership = await _context.ClubMemberships.Include(m => m.User)
            .FirstOrDefaultAsync(m => m.Id == membershipId && m.ClubType == Clubs.EventManagement && m.IsActive);

        if (membership == null)
            return ServiceResult<EventClubMemberDto>.Fail("Membership not found.");

        if (ClubPositions.IsLeadershipPosition(newPosition))
        {
            var currentHolder = await _context.ClubMemberships.Include(m => m.User)
                .FirstOrDefaultAsync(m => m.Id != membershipId && m.ClubType == Clubs.EventManagement && m.Position == newPosition && m.IsActive);

            if (currentHolder != null)
            {
                currentHolder.Position = ClubPositions.Member;
                currentHolder.PositionUpdatedAt = DateTime.UtcNow;
            }

            var hasLeadershipElsewhere = await _context.ClubMemberships.AnyAsync(m =>
                m.UserId == membership.UserId && m.IsActive && m.Id != membershipId && m.ClubType != Clubs.EventManagement &&
                (m.Position == ClubPositions.President || m.Position == ClubPositions.VicePresident ||
                 m.Position == ClubPositions.Secretary || m.Position == ClubPositions.Treasurer));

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
        var membership = await _context.ClubMemberships.Include(m => m.User).ThenInclude(u => u!.ClubMemberships)
            .FirstOrDefaultAsync(m => m.Id == membershipId && m.ClubType == Clubs.EventManagement && m.IsActive);

        if (membership == null)
            return ServiceResult.Fail("Membership not found.");

        var userName = $"{membership.User?.FirstName} {membership.User?.LastName}".Trim();
        membership.IsActive = false;

        var hasOtherMemberships = membership.User!.ClubMemberships.Any(m => m.IsActive && m.Id != membershipId);
        if (!hasOtherMemberships) membership.User.Role = UserRoles.NormalStudent;

        await _context.SaveChangesAsync();
        return ServiceResult.Ok($"Successfully removed {userName} from Event Management.");
    }

    #endregion

    #region Activity Management

    public async Task<ServiceResult<List<EventActivityDto>>> GetActivitiesAsync(int functionId)
    {
        var activities = await _context.EventActivities
            .AsNoTracking()
            .Include(a => a.VolunteerOpportunities)
            .Include(a => a.Participants).ThenInclude(p => p.User)
            .Where(a => a.EventFunctionId == functionId)
            .OrderBy(a => a.StartTime)
            .ToListAsync();

        var result = activities.Select(MapActivityDto).ToList();
        return ServiceResult<List<EventActivityDto>>.Ok(result);
    }

    public async Task<ServiceResult<EventActivityDto>> GetActivityAsync(int activityId)
    {
        var activity = await _context.EventActivities
            .AsNoTracking()
            .Include(a => a.VolunteerOpportunities)
            .Include(a => a.Participants).ThenInclude(p => p.User)
            .FirstOrDefaultAsync(a => a.Id == activityId);

        if (activity == null)
            return ServiceResult<EventActivityDto>.Fail("Activity not found.");

        return ServiceResult<EventActivityDto>.Ok(MapActivityDto(activity));
    }

    public async Task<ServiceResult<EventActivityDto>> CreateActivityAsync(int functionId, CreateEventActivityDto dto)
    {
        var function = await _context.EventFunctions.FindAsync(functionId);
        if (function == null)
            return ServiceResult<EventActivityDto>.Fail("Event not found.");

        var normalizedCategory = string.IsNullOrWhiteSpace(dto.Category)
            ? EventCategory.Other
            : dto.Category.Trim();

        var normalizedStartTime = dto.StartTime == default
            ? function.EventDate
            : dto.StartTime;

        var normalizedEndTime = dto.EndTime == default
            ? (function.EndDate.HasValue && function.EndDate.Value > function.EventDate
                ? function.EndDate.Value
                : function.EventDate.AddHours(1))
            : dto.EndTime;

        // Handle common frontend timezone serialization drift without rejecting a valid activity.
        if (normalizedStartTime < function.EventDate && function.EventDate - normalizedStartTime <= TimeSpan.FromHours(18))
        {
            normalizedStartTime = function.EventDate;
        }

        if (function.EndDate.HasValue && normalizedEndTime > function.EndDate.Value && normalizedEndTime - function.EndDate.Value <= TimeSpan.FromHours(18))
        {
            normalizedEndTime = function.EndDate.Value;
        }

        if (normalizedEndTime <= normalizedStartTime)
        {
            normalizedEndTime = function.EndDate.HasValue && function.EndDate.Value > normalizedStartTime
                ? function.EndDate.Value
                : normalizedStartTime.AddHours(1);
        }

        var activityValidation = ValidateActivity(
            dto.Name,
            normalizedCategory,
            normalizedStartTime,
            normalizedEndTime,
            dto.ActivityType,
            dto.MaxParticipants,
            dto.VolunteerOpportunities,
            function.EventDate,
            function.EndDate,
            null
        );
        if (activityValidation != null)
            return ServiceResult<EventActivityDto>.Fail(activityValidation);

        var activity = new EventActivity
        {
            EventFunctionId = functionId,
            Name = dto.Name.Trim(),
            Category = normalizedCategory,
            Description = dto.Description?.Trim() ?? string.Empty,
            StartTime = normalizedStartTime,
            EndTime = normalizedEndTime,
            ActivityType = dto.ActivityType ?? Models.ActivityType.Group,
            MaxParticipants = dto.MaxParticipants,
            Status = "Planning",
            VolunteerOpportunities = dto.VolunteerOpportunities?.Select(v => new EventVolunteerOpportunity
            {
                RoleName = v.RoleName.Trim(),
                Notes = v.Notes?.Trim() ?? string.Empty,
                NeededCount = v.NeededCount,
                ConfirmedCount = 0,
                Status = VolunteerOpportunityStatus.Open
            }).ToList() ?? new()
        };

        _context.EventActivities.Add(activity);
        await _context.SaveChangesAsync();

        return ServiceResult<EventActivityDto>.Ok(MapActivityDto(activity));
    }

    public async Task<ServiceResult<EventActivityDto>> UpdateActivityAsync(int activityId, UpdateEventActivityDto dto)
    {
        var activity = await _context.EventActivities
            .Include(a => a.VolunteerOpportunities)
            .Include(a => a.Participants).ThenInclude(p => p.User)
            .FirstOrDefaultAsync(a => a.Id == activityId);

        if (activity == null)
            return ServiceResult<EventActivityDto>.Fail("Activity not found.");

        var function = await _context.EventFunctions.FindAsync(activity.EventFunctionId);
        if (function == null)
            return ServiceResult<EventActivityDto>.Fail("Event not found.");

        var nextName = dto.Name ?? activity.Name;
        var nextCategory = dto.Category ?? activity.Category;
        var nextStartTime = dto.StartTime ?? activity.StartTime;
        var nextEndTime = dto.EndTime ?? activity.EndTime;
        var nextActivityType = dto.ActivityType ?? activity.ActivityType;
        var nextMaxParticipants = dto.MaxParticipants ?? activity.MaxParticipants;

        var activityValidation = ValidateActivity(
            nextName,
            nextCategory,
            nextStartTime,
            nextEndTime,
            nextActivityType,
            nextMaxParticipants,
            null,
            function.EventDate,
            function.EndDate,
            null
        );
        if (activityValidation != null)
            return ServiceResult<EventActivityDto>.Fail(activityValidation);

        if (dto.Name != null) activity.Name = dto.Name.Trim();
        if (dto.Category != null) activity.Category = dto.Category.Trim();
        if (dto.Description != null) activity.Description = dto.Description.Trim();
        if (dto.StartTime.HasValue) activity.StartTime = dto.StartTime.Value;
        if (dto.EndTime.HasValue) activity.EndTime = dto.EndTime.Value;
        if (dto.ActivityType != null) activity.ActivityType = dto.ActivityType;
        if (dto.MaxParticipants.HasValue) activity.MaxParticipants = dto.MaxParticipants.Value;
        if (dto.Status != null) activity.Status = dto.Status;

        await _context.SaveChangesAsync();
        return ServiceResult<EventActivityDto>.Ok(MapActivityDto(activity));
    }

    public async Task<ServiceResult> DeleteActivityAsync(int activityId)
    {
        var activity = await _context.EventActivities.FindAsync(activityId);
        if (activity == null)
            return ServiceResult.Fail("Activity not found.");

        _context.EventActivities.Remove(activity);
        await _context.SaveChangesAsync();
        return ServiceResult.Ok("Activity deleted successfully.");
    }

    #endregion

    #region Activity Participation

    public async Task<ServiceResult<ActivityParticipantDto>> JoinActivityAsync(int activityId, int userId, string? notes = null)
    {
        var activity = await _context.EventActivities
            .Include(a => a.Participants)
            .Include(a => a.EventFunction)
            .FirstOrDefaultAsync(a => a.Id == activityId);

        if (activity == null)
            return ServiceResult<ActivityParticipantDto>.Fail("Activity not found.");

        var existingParticipant = activity.Participants
            .FirstOrDefault(p => p.UserId == userId && p.Status != "Cancelled");
        if (existingParticipant != null)
        {
            if (existingParticipant.Status == "Joined")
                return ServiceResult<ActivityParticipantDto>.Fail("You are already participating in this activity.");

            if (existingParticipant.Status == ActivityRequestStatus.Pending)
                return ServiceResult<ActivityParticipantDto>.Fail("Your activity join request is already pending review.");
        }

        if (activity.MaxParticipants > 0 && activity.Participants.Count(p => p.Status == "Joined") >= activity.MaxParticipants)
            return ServiceResult<ActivityParticipantDto>.Fail("This activity is full.");

        var user = await _context.Users.FindAsync(userId);
        if (user == null)
            return ServiceResult<ActivityParticipantDto>.Fail("User not found.");

        ActivityParticipant participant;

        if (existingParticipant != null)
        {
            existingParticipant.JoinedAt = DateTime.UtcNow;
            existingParticipant.Notes = notes?.Trim();
            existingParticipant.Status = ActivityRequestStatus.Pending;
            participant = existingParticipant;
        }
        else
        {
            participant = new ActivityParticipant
            {
                EventActivityId = activityId,
                UserId = userId,
                Notes = notes?.Trim(),
                Status = ActivityRequestStatus.Pending
            };

            _context.ActivityParticipants.Add(participant);
        }

        await _context.SaveChangesAsync();

        await NotifyEventLeadershipAsync(new NotificationMessageDto
        {
            Type = "activity-join-request-submitted",
            Title = "New activity join request",
            Message = $"{FormatUserName(user)} requested to join {activity.Name} in {activity.EventFunction?.Name ?? "an event"}.",
            Data = new
            {
                participantId = participant.Id,
                activityId = activity.Id,
                activityName = activity.Name,
                eventId = activity.EventFunctionId,
                eventName = activity.EventFunction?.Name,
                userId = user.Id,
                requestType = "activity-participation"
            }
        });

        return ServiceResult<ActivityParticipantDto>.Ok(new ActivityParticipantDto
        {
            Id = participant.Id,
            ActivityId = activityId,
            UserId = userId,
            UserName = $"{user.FirstName} {user.LastName}".Trim(),
            UserEmail = user.Email,
            StudentId = user.StudentId,
            JoinedAt = participant.JoinedAt,
            Status = participant.Status,
            Notes = participant.Notes
        });
    }

    public async Task<ServiceResult> LeaveActivityAsync(int activityId, int userId)
    {
        var participant = await _context.ActivityParticipants
            .FirstOrDefaultAsync(p =>
                p.EventActivityId == activityId &&
                p.UserId == userId &&
                (p.Status == "Joined" || p.Status == ActivityRequestStatus.Pending));

        if (participant == null)
            return ServiceResult.Fail("You do not have an active activity request.");

        participant.Status = "Cancelled";
        await _context.SaveChangesAsync();
        return ServiceResult.Ok("Activity request cancelled successfully.");
    }

    public async Task<ServiceResult<List<ActivityParticipantDto>>> GetActivityParticipantsAsync(int activityId)
    {
        var participants = await _context.ActivityParticipants
            .AsNoTracking()
            .Include(p => p.User)
            .Where(p => p.EventActivityId == activityId && p.Status != "Cancelled")
            .OrderBy(p => p.Status == ActivityRequestStatus.Pending ? 0 : p.Status == "Joined" ? 1 : 2)
            .ThenBy(p => p.JoinedAt)
            .Select(p => new ActivityParticipantDto
            {
                Id = p.Id,
                ActivityId = p.EventActivityId,
                UserId = p.UserId,
                UserName = p.User != null ? $"{p.User.FirstName} {p.User.LastName}".Trim() : "Unknown",
                UserEmail = p.User != null ? p.User.Email : "",
                StudentId = p.User != null ? p.User.StudentId : null,
                JoinedAt = p.JoinedAt,
                Status = p.Status,
                Notes = p.Notes
            })
            .ToListAsync();

        return ServiceResult<List<ActivityParticipantDto>>.Ok(participants);
    }

    public async Task<ServiceResult<bool>> IsUserParticipantAsync(int activityId, int userId)
    {
        var isParticipant = await _context.ActivityParticipants
            .AnyAsync(p => p.EventActivityId == activityId && p.UserId == userId && p.Status == "Joined");
        return ServiceResult<bool>.Ok(isParticipant);
    }

    public async Task<ServiceResult<ActivityParticipationStatusDto>> GetActivityParticipationStatusAsync(int activityId, int userId)
    {
        var participant = await _context.ActivityParticipants
            .AsNoTracking()
            .Where(p => p.EventActivityId == activityId && p.UserId == userId && p.Status != "Cancelled")
            .OrderByDescending(p => p.JoinedAt)
            .FirstOrDefaultAsync();

        var status = participant?.Status;
        return ServiceResult<ActivityParticipationStatusDto>.Ok(new ActivityParticipationStatusDto
        {
            IsParticipant = status == "Joined",
            HasPendingRequest = status == ActivityRequestStatus.Pending,
            Status = status
        });
    }

    public async Task<ServiceResult> ReviewActivityParticipantAsync(
        int activityId,
        int participantId,
        ReviewEventRegistrationRequestDto dto,
        int reviewedByUserId)
    {
        var participant = await _context.ActivityParticipants
            .Include(p => p.EventActivity)
                .ThenInclude(a => a!.EventFunction)
            .Include(p => p.User)
            .FirstOrDefaultAsync(p => p.Id == participantId && p.EventActivityId == activityId);

        if (participant == null)
            return ServiceResult.Fail("Activity participation request not found.");

        if (participant.Status != ActivityRequestStatus.Pending)
            return ServiceResult.Fail("Only pending activity requests can be reviewed.");

        var activity = participant.EventActivity;
        if (activity == null)
            return ServiceResult.Fail("Activity not found.");

        if (dto.Approve)
        {
            if (activity.MaxParticipants > 0)
            {
                var confirmedCount = await _context.ActivityParticipants.CountAsync(p =>
                    p.EventActivityId == activityId && p.Status == "Joined");

                if (confirmedCount >= activity.MaxParticipants)
                    return ServiceResult.Fail("Cannot approve request. Activity has reached max participant limit.");
            }

            participant.Status = "Joined";
        }
        else
        {
            participant.Status = ActivityRequestStatus.Rejected;
        }

        await _context.SaveChangesAsync();

        if (participant.User != null)
        {
            var eventName = activity.EventFunction?.Name ?? "the event";
            var requestLabel = $"{activity.Name} activity request";

            await _notificationService.NotifyUserAsync(participant.UserId, new NotificationMessageDto
            {
                Type = dto.Approve ? "activity-join-request-approved" : "activity-join-request-rejected",
                Title = dto.Approve ? "Activity join request approved" : "Activity join request rejected",
                Message = BuildReviewNotificationMessage(
                    dto.Approve,
                    requestLabel,
                    dto.MeetingTime,
                    dto.MeetingLocation,
                    dto.ReviewMessage),
                Data = new
                {
                    participantId = participant.Id,
                    activityId = activity.Id,
                    activityName = activity.Name,
                    eventId = activity.EventFunctionId,
                    eventName,
                    approved = dto.Approve,
                    meetingTime = dto.MeetingTime,
                    meetingLocation = dto.MeetingLocation,
                    reviewMessage = dto.ReviewMessage
                }
            });

            if (!string.IsNullOrWhiteSpace(participant.User.Email))
            {
                await _emailService.SendEventRequestReviewEmailAsync(
                    participant.User.Email,
                    participant.User.FirstName,
                    eventName,
                    requestLabel,
                    dto.Approve,
                    dto.ReviewMessage,
                    dto.MeetingTime,
                    dto.MeetingLocation,
                    dto.MeetingNotes,
                    dto.ArrivalInstructions);
            }
        }

        return ServiceResult.Ok(dto.Approve ? "Activity request approved." : "Activity request rejected.");
    }

    #endregion

    #region Volunteer Management

    public async Task<ServiceResult<List<VolunteerOpportunityListDto>>> GetAllVolunteerOpportunitiesAsync()
    {
        var opportunities = await _context.EventVolunteerOpportunities
            .AsNoTracking()
            .Include(v => v.EventActivity).ThenInclude(a => a!.EventFunction)
            .Include(v => v.Applications).ThenInclude(a => a.User)
            .OrderByDescending(v => v.EventActivity!.EventFunction!.EventDate)
            .ThenBy(v => v.EventActivity!.StartTime)
            .ToListAsync();

        var result = opportunities.Select(v => new VolunteerOpportunityListDto
        {
            Id = v.Id,
            EventId = v.EventActivity?.EventFunctionId ?? 0,
            EventName = v.EventActivity?.EventFunction?.Name ?? "Unknown",
            ActivityId = v.EventActivityId,
            ActivityName = v.EventActivity?.Name ?? "Unknown",
            RoleName = v.RoleName,
            Notes = v.Notes,
            NeededCount = v.NeededCount,
            ConfirmedCount = v.ConfirmedCount,
            Status = v.Status,
            Applications = v.Applications
                .OrderByDescending(a => a.AppliedAt)
                .Select(a => new VolunteerApplicationDto
                {
                    Id = a.Id,
                    UserId = a.UserId,
                    UserName = a.User != null ? $"{a.User.FirstName} {a.User.LastName}".Trim() : "Unknown",
                    UserEmail = a.User != null ? a.User.Email : string.Empty,
                    StudentId = a.User?.StudentId,
                    Notes = a.Notes,
                    AppliedAt = a.AppliedAt,
                    Status = a.Status
                })
                .ToList()
        }).ToList();

        return ServiceResult<List<VolunteerOpportunityListDto>>.Ok(result);
    }

    public async Task<ServiceResult<EventVolunteerOpportunityDto>> AddVolunteerOpportunityAsync(int activityId, CreateVolunteerOpportunityDto dto)
    {
        var activity = await _context.EventActivities
            .Include(a => a.VolunteerOpportunities)
            .FirstOrDefaultAsync(a => a.Id == activityId);

        if (activity == null)
            return ServiceResult<EventVolunteerOpportunityDto>.Fail("Activity not found.");

        if (string.IsNullOrWhiteSpace(dto.RoleName))
            return ServiceResult<EventVolunteerOpportunityDto>.Fail("Volunteer role name is required.");

        if (dto.NeededCount < 1 || dto.NeededCount > 200)
            return ServiceResult<EventVolunteerOpportunityDto>.Fail("Needed count must be between 1 and 200.");

        var exists = activity.VolunteerOpportunities.Any(v =>
            v.RoleName.ToLower() == dto.RoleName.Trim().ToLower() &&
            v.Status != VolunteerOpportunityStatus.Closed);

        if (exists)
            return ServiceResult<EventVolunteerOpportunityDto>.Fail("A similar open volunteer role already exists for this activity.");

        var opportunity = new EventVolunteerOpportunity
        {
            EventActivityId = activityId,
            RoleName = dto.RoleName.Trim(),
            Notes = dto.Notes?.Trim() ?? string.Empty,
            NeededCount = dto.NeededCount,
            ConfirmedCount = 0,
            Status = VolunteerOpportunityStatus.Open
        };

        _context.EventVolunteerOpportunities.Add(opportunity);
        await _context.SaveChangesAsync();

        return ServiceResult<EventVolunteerOpportunityDto>.Ok(new EventVolunteerOpportunityDto
        {
            Id = opportunity.Id,
            RoleName = opportunity.RoleName,
            Notes = opportunity.Notes,
            NeededCount = opportunity.NeededCount,
            ConfirmedCount = opportunity.ConfirmedCount,
            Status = opportunity.Status
        });
    }

    public async Task<ServiceResult> DeleteVolunteerOpportunityAsync(int opportunityId)
    {
        var opportunity = await _context.EventVolunteerOpportunities
            .FirstOrDefaultAsync(v => v.Id == opportunityId);

        if (opportunity == null)
            return ServiceResult.Fail("Volunteer opportunity not found.");

        _context.EventVolunteerOpportunities.Remove(opportunity);
        await _context.SaveChangesAsync();
        return ServiceResult.Ok("Volunteer role deleted successfully.");
    }

    public async Task<ServiceResult<List<PublicVolunteerOpportunityDto>>> GetPublicVolunteerOpportunitiesAsync(int eventId)
    {
        var eventExists = await _context.EventFunctions
            .AsNoTracking()
            .AnyAsync(f => f.Id == eventId && f.IsPublic && f.Status != EventFunctionStatus.Cancelled);

        if (!eventExists)
            return ServiceResult<List<PublicVolunteerOpportunityDto>>.Fail("Event not found.");

        var opportunities = await _context.EventVolunteerOpportunities
            .AsNoTracking()
            .Include(v => v.EventActivity)
            .Where(v =>
                v.EventActivity != null &&
                v.EventActivity.EventFunctionId == eventId &&
                v.Status == VolunteerOpportunityStatus.Open &&
                v.ConfirmedCount < v.NeededCount)
            .OrderBy(v => v.EventActivity!.StartTime)
            .ThenBy(v => v.RoleName)
            .Select(v => new PublicVolunteerOpportunityDto
            {
                Id = v.Id,
                ActivityId = v.EventActivityId,
                ActivityName = v.EventActivity != null ? v.EventActivity.Name : "Activity",
                RoleName = v.RoleName,
                Notes = v.Notes,
                NeededCount = v.NeededCount,
                ConfirmedCount = v.ConfirmedCount,
                AvailableSlots = Math.Max(0, v.NeededCount - v.ConfirmedCount),
                Status = v.Status
            })
            .ToListAsync();

        return ServiceResult<List<PublicVolunteerOpportunityDto>>.Ok(opportunities);
    }

    public async Task<ServiceResult> ApplyForVolunteerAsync(int opportunityId, int userId, string? notes = null)
    {
        var opportunity = await _context.EventVolunteerOpportunities
            .Include(v => v.Applications)
            .Include(v => v.EventActivity)
                .ThenInclude(a => a!.EventFunction)
            .FirstOrDefaultAsync(v => v.Id == opportunityId);

        if (opportunity == null)
            return ServiceResult.Fail("Volunteer opportunity not found.");

        if (opportunity.Status != VolunteerOpportunityStatus.Open)
            return ServiceResult.Fail("This volunteer opportunity is no longer open.");

        if (opportunity.ConfirmedCount >= opportunity.NeededCount)
            return ServiceResult.Fail("This volunteer opportunity is full.");

        var existingApplication = opportunity.Applications.FirstOrDefault(a => a.UserId == userId);

        if (existingApplication != null)
        {
            if (existingApplication.Status == EventVolunteerApplicationStatus.Pending)
                return ServiceResult.Fail("You already have a pending volunteer request for this role.");

            if (existingApplication.Status == EventVolunteerApplicationStatus.Approved)
                return ServiceResult.Fail("You are already approved for this volunteer role.");

            existingApplication.Status = EventVolunteerApplicationStatus.Pending;
            existingApplication.Notes = notes?.Trim();
            existingApplication.AppliedAt = DateTime.UtcNow;
            existingApplication.ReviewedByUserId = null;
            existingApplication.ReviewedAt = null;
        }
        else
        {
            var application = new EventVolunteerApplication
            {
                EventVolunteerOpportunityId = opportunityId,
                UserId = userId,
                Notes = notes?.Trim(),
                Status = EventVolunteerApplicationStatus.Pending,
                AppliedAt = DateTime.UtcNow
            };
            _context.EventVolunteerApplications.Add(application);
        }

        if (opportunity.ConfirmedCount < opportunity.NeededCount)
            opportunity.Status = VolunteerOpportunityStatus.Open;

        await _context.SaveChangesAsync();

        var user = await _context.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user != null)
        {
            await NotifyEventLeadershipAsync(new NotificationMessageDto
            {
                Type = "event-volunteer-request-submitted",
                Title = "New volunteer application",
                Message = $"{FormatUserName(user)} applied for {opportunity.RoleName} in {opportunity.EventActivity?.Name ?? "an activity"}.",
                Data = new
                {
                    opportunityId = opportunity.Id,
                    activityId = opportunity.EventActivityId,
                    eventId = opportunity.EventActivity?.EventFunctionId,
                    requestType = "activity-volunteer",
                    userId = user.Id
                }
            });
        }

        return ServiceResult.Ok("Volunteer request submitted successfully. Awaiting review.");
    }

    public async Task<ServiceResult> ReviewVolunteerApplicationAsync(int applicationId, ReviewVolunteerApplicationDto dto, int reviewedByUserId)
    {
        var application = await _context.EventVolunteerApplications
            .Include(a => a.EventVolunteerOpportunity)
                .ThenInclude(v => v!.EventActivity)
                    .ThenInclude(a => a!.EventFunction)
            .Include(a => a.User)
            .FirstOrDefaultAsync(a => a.Id == applicationId);

        if (application == null)
            return ServiceResult.Fail("Volunteer request not found.");

        if (application.Status != EventVolunteerApplicationStatus.Pending)
            return ServiceResult.Fail("Only pending volunteer requests can be reviewed.");

        var opportunity = application.EventVolunteerOpportunity;
        if (opportunity == null)
            return ServiceResult.Fail("Volunteer role not found.");

        if (dto.Approve)
        {
            if (opportunity.ConfirmedCount >= opportunity.NeededCount)
                return ServiceResult.Fail("Cannot approve request. Volunteer role is already full.");

            application.Status = EventVolunteerApplicationStatus.Approved;
            opportunity.ConfirmedCount++;
            if (opportunity.ConfirmedCount >= opportunity.NeededCount)
            {
                opportunity.Status = VolunteerOpportunityStatus.Closed;
            }
        }
        else
        {
            application.Status = EventVolunteerApplicationStatus.Rejected;
        }

        application.ReviewedByUserId = reviewedByUserId;
        application.ReviewedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        if (application.User != null)
        {
            var eventName = opportunity.EventActivity?.EventFunction?.Name ?? "the event";
            var requestLabel = $"{opportunity.RoleName} volunteer role";

            await _notificationService.NotifyUserAsync(application.UserId, new NotificationMessageDto
            {
                Type = dto.Approve ? "activity-volunteer-approved" : "activity-volunteer-rejected",
                Title = dto.Approve ? "Volunteer request approved" : "Volunteer request rejected",
                Message = BuildReviewNotificationMessage(
                    dto.Approve,
                    requestLabel,
                    dto.MeetingTime,
                    dto.MeetingLocation,
                    dto.ReviewMessage),
                Data = new
                {
                    applicationId = application.Id,
                    eventId = opportunity.EventActivity?.EventFunctionId,
                    eventName,
                    activityId = opportunity.EventActivityId,
                    activityName = opportunity.EventActivity?.Name,
                    roleName = opportunity.RoleName,
                    approved = dto.Approve,
                    meetingTime = dto.MeetingTime,
                    meetingLocation = dto.MeetingLocation,
                    reviewMessage = dto.ReviewMessage
                }
            });

            if (!string.IsNullOrWhiteSpace(application.User.Email))
            {
                await _emailService.SendEventRequestReviewEmailAsync(
                    application.User.Email,
                    application.User.FirstName,
                    eventName,
                    requestLabel,
                    dto.Approve,
                    dto.ReviewMessage,
                    dto.MeetingTime,
                    dto.MeetingLocation,
                    dto.MeetingNotes,
                    dto.ArrivalInstructions);
            }
        }

        return ServiceResult.Ok(dto.Approve ? "Volunteer request approved." : "Volunteer request rejected.");
    }

    public async Task<ServiceResult<List<EventVolunteerServiceDetailDto>>> GetEventVolunteerServicesAsync(int eventId)
    {
        var eventExists = await _context.EventFunctions
            .AsNoTracking()
            .AnyAsync(e => e.Id == eventId);

        if (!eventExists)
            return ServiceResult<List<EventVolunteerServiceDetailDto>>.Fail("Event not found.");

        var services = await _context.EventVolunteerServices
            .AsNoTracking()
            .Include(s => s.Applications)
                .ThenInclude(a => a.User)
            .Where(s => s.EventFunctionId == eventId)
            .OrderBy(s => s.StartTime ?? DateTime.MaxValue)
            .ThenByDescending(s => s.CreatedAt)
            .Select(s => new EventVolunteerServiceDetailDto
            {
                Id = s.Id,
                EventFunctionId = s.EventFunctionId,
                ServiceType = s.ServiceType,
                Title = s.Title,
                Description = s.Description,
                VolunteersNeeded = s.VolunteersNeeded,
                VolunteersConfirmed = s.VolunteersConfirmed,
                Status = s.Status,
                StartTime = s.StartTime,
                EndTime = s.EndTime,
                EstimatedHours = s.EstimatedHours,
                SpecialRequirements = s.SpecialRequirements,
                CreatedAt = s.CreatedAt,
                CreatedByUserId = s.CreatedByUserId,
                Applications = s.Applications
                    .OrderByDescending(a => a.AppliedAt)
                    .Select(a => new EventVolunteerServiceApplicationDto
                    {
                        Id = a.Id,
                        EventVolunteerServiceId = a.EventVolunteerServiceId,
                        UserId = a.UserId,
                        UserName = a.User != null ? $"{a.User.FirstName} {a.User.LastName}".Trim() : "Unknown",
                        UserEmail = a.User != null ? a.User.Email : string.Empty,
                        StudentId = a.User != null ? a.User.StudentId : null,
                        Notes = a.Notes,
                        Status = a.Status,
                        AppliedAt = a.AppliedAt,
                        ReviewedByUserId = a.ReviewedByUserId,
                        ReviewedAt = a.ReviewedAt
                    })
                    .ToList()
            })
            .ToListAsync();

        return ServiceResult<List<EventVolunteerServiceDetailDto>>.Ok(services);
    }

    public async Task<ServiceResult<EventVolunteerServiceDetailDto>> CreateEventVolunteerServiceAsync(int eventId, CreateEventVolunteerServiceDto dto, int createdByUserId)
    {
        var eventFunction = await _context.EventFunctions
            .FirstOrDefaultAsync(e => e.Id == eventId);

        if (eventFunction == null)
            return ServiceResult<EventVolunteerServiceDetailDto>.Fail("Event not found.");

        if (string.IsNullOrWhiteSpace(dto.Title))
            return ServiceResult<EventVolunteerServiceDetailDto>.Fail("Service title is required.");

        if (dto.VolunteersNeeded < 1)
            return ServiceResult<EventVolunteerServiceDetailDto>.Fail("Volunteers needed must be at least 1.");

        var service = new EventVolunteerService
        {
            EventFunctionId = eventId,
            ServiceType = string.IsNullOrWhiteSpace(dto.ServiceType) ? EventVolunteerServiceType.Other : dto.ServiceType.Trim(),
            Title = dto.Title.Trim(),
            Description = dto.Description?.Trim() ?? string.Empty,
            VolunteersNeeded = dto.VolunteersNeeded,
            VolunteersConfirmed = 0,
            Status = EventVolunteerServiceStatus.Open,
            StartTime = dto.StartTime,
            EndTime = dto.EndTime,
            EstimatedHours = dto.EstimatedHours,
            SpecialRequirements = dto.SpecialRequirements?.Trim(),
            CreatedByUserId = createdByUserId,
            CreatedAt = DateTime.UtcNow
        };

        _context.EventVolunteerServices.Add(service);
        await _context.SaveChangesAsync();

        return ServiceResult<EventVolunteerServiceDetailDto>.Ok(new EventVolunteerServiceDetailDto
        {
            Id = service.Id,
            EventFunctionId = service.EventFunctionId,
            ServiceType = service.ServiceType,
            Title = service.Title,
            Description = service.Description,
            VolunteersNeeded = service.VolunteersNeeded,
            VolunteersConfirmed = service.VolunteersConfirmed,
            Status = service.Status,
            StartTime = service.StartTime,
            EndTime = service.EndTime,
            EstimatedHours = service.EstimatedHours,
            SpecialRequirements = service.SpecialRequirements,
            CreatedAt = service.CreatedAt,
            CreatedByUserId = service.CreatedByUserId,
            Applications = new List<EventVolunteerServiceApplicationDto>()
        });
    }

    public async Task<ServiceResult> DeleteEventVolunteerServiceAsync(int serviceId)
    {
        var service = await _context.EventVolunteerServices
            .FirstOrDefaultAsync(s => s.Id == serviceId);

        if (service == null)
            return ServiceResult.Fail("Volunteer service not found.");

        _context.EventVolunteerServices.Remove(service);
        await _context.SaveChangesAsync();
        return ServiceResult.Ok("Volunteer service deleted successfully.");
    }

    public async Task<ServiceResult> ApplyForEventVolunteerServiceAsync(int serviceId, int userId, string? notes = null)
    {
        var service = await _context.EventVolunteerServices
            .Include(s => s.Applications)
            .Include(s => s.EventFunction)
            .FirstOrDefaultAsync(s => s.Id == serviceId);

        if (service == null)
            return ServiceResult.Fail("Volunteer service not found.");

        if (service.Status != EventVolunteerServiceStatus.Open)
            return ServiceResult.Fail("This volunteer service is no longer open.");

        if (service.VolunteersConfirmed >= service.VolunteersNeeded)
            return ServiceResult.Fail("This volunteer service is full.");

        var existingApplication = service.Applications.FirstOrDefault(a => a.UserId == userId);

        if (existingApplication != null)
        {
            if (existingApplication.Status == EventVolunteerApplicationStatus.Pending)
                return ServiceResult.Fail("You already have a pending request for this service.");

            if (existingApplication.Status == EventVolunteerApplicationStatus.Approved)
                return ServiceResult.Fail("You are already approved for this service.");

            existingApplication.Status = EventVolunteerApplicationStatus.Pending;
            existingApplication.Notes = notes?.Trim();
            existingApplication.AppliedAt = DateTime.UtcNow;
            existingApplication.ReviewedByUserId = null;
            existingApplication.ReviewedAt = null;
        }
        else
        {
            _context.EventVolunteerServiceApplications.Add(new EventVolunteerServiceApplication
            {
                EventVolunteerServiceId = serviceId,
                UserId = userId,
                Notes = notes?.Trim(),
                Status = EventVolunteerApplicationStatus.Pending,
                AppliedAt = DateTime.UtcNow
            });
        }

        await _context.SaveChangesAsync();

        var user = await _context.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user != null)
        {
            await NotifyEventLeadershipAsync(new NotificationMessageDto
            {
                Type = "event-service-request-submitted",
                Title = "New volunteer service request",
                Message = $"{FormatUserName(user)} applied for {service.Title} in {service.EventFunction?.Name ?? "an event"}.",
                Data = new
                {
                    serviceId = service.Id,
                    eventId = service.EventFunctionId,
                    eventName = service.EventFunction?.Name,
                    requestType = "event-volunteer-service",
                    userId = user.Id
                }
            });
        }

        return ServiceResult.Ok("Volunteer service request submitted successfully. Awaiting review.");
    }

    public async Task<ServiceResult> ReviewEventVolunteerServiceApplicationAsync(int applicationId, ReviewEventVolunteerServiceApplicationDto dto, int reviewedByUserId)
    {
        var application = await _context.EventVolunteerServiceApplications
            .Include(a => a.EventVolunteerService)
                .ThenInclude(s => s!.EventFunction)
            .Include(a => a.User)
            .FirstOrDefaultAsync(a => a.Id == applicationId);

        if (application == null)
            return ServiceResult.Fail("Volunteer service request not found.");

        if (application.Status != EventVolunteerApplicationStatus.Pending)
            return ServiceResult.Fail("Only pending volunteer service requests can be reviewed.");

        var service = application.EventVolunteerService;
        if (service == null)
            return ServiceResult.Fail("Volunteer service not found.");

        if (dto.Approve)
        {
            if (service.VolunteersConfirmed >= service.VolunteersNeeded)
                return ServiceResult.Fail("Cannot approve request. Volunteer service is already full.");

            application.Status = EventVolunteerApplicationStatus.Approved;
            service.VolunteersConfirmed++;
            if (service.VolunteersConfirmed >= service.VolunteersNeeded)
            {
                service.Status = EventVolunteerServiceStatus.Filled;
            }
        }
        else
        {
            application.Status = EventVolunteerApplicationStatus.Rejected;
        }

        application.ReviewedByUserId = reviewedByUserId;
        application.ReviewedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        if (application.User != null)
        {
            var eventName = service.EventFunction?.Name ?? "the event";

            await _notificationService.NotifyUserAsync(application.UserId, new NotificationMessageDto
            {
                Type = dto.Approve ? "event-service-request-approved" : "event-service-request-rejected",
                Title = dto.Approve ? "Volunteer service request approved" : "Volunteer service request rejected",
                Message = BuildReviewNotificationMessage(
                    dto.Approve,
                    service.Title,
                    dto.MeetingTime,
                    dto.MeetingLocation,
                    dto.ReviewMessage),
                Data = new
                {
                    applicationId = application.Id,
                    serviceId = service.Id,
                    eventId = service.EventFunctionId,
                    eventName,
                    serviceTitle = service.Title,
                    approved = dto.Approve,
                    meetingTime = dto.MeetingTime,
                    meetingLocation = dto.MeetingLocation,
                    reviewMessage = dto.ReviewMessage
                }
            });

            if (!string.IsNullOrWhiteSpace(application.User.Email))
            {
                await _emailService.SendEventRequestReviewEmailAsync(
                    application.User.Email,
                    application.User.FirstName,
                    eventName,
                    service.Title,
                    dto.Approve,
                    dto.ReviewMessage,
                    dto.MeetingTime,
                    dto.MeetingLocation,
                    dto.MeetingNotes,
                    dto.ArrivalInstructions);
            }
        }

        return ServiceResult.Ok(dto.Approve ? "Volunteer service request approved." : "Volunteer service request rejected.");
    }

    #endregion

    #region Helpers

    private async Task NotifyEventLeadershipAsync(NotificationMessageDto notification)
    {
        var leadershipUserIds = await _context.ClubMemberships
            .AsNoTracking()
            .Where(m =>
                m.ClubType == Clubs.EventManagement &&
                m.IsActive &&
                (m.Position == ClubPositions.President ||
                 m.Position == ClubPositions.VicePresident ||
                 m.Position == ClubPositions.Secretary ||
                 m.Position == ClubPositions.Treasurer))
            .Select(m => m.UserId)
            .Distinct()
            .ToListAsync();

        foreach (var userId in leadershipUserIds)
        {
            await _notificationService.NotifyUserAsync(userId, notification);
        }
    }

    private static string FormatUserName(User user)
    {
        var fullName = $"{user.FirstName} {user.LastName}".Trim();
        return string.IsNullOrWhiteSpace(fullName) ? user.Email : fullName;
    }

    private static string BuildReviewNotificationMessage(
        bool approved,
        string requestLabel,
        DateTime? meetingTime,
        string? meetingLocation,
        string? reviewMessage)
    {
        var statusLead = approved
            ? $"Your {requestLabel} was approved."
            : $"Your {requestLabel} was rejected.";

        var details = new List<string>();

        if (approved && meetingTime.HasValue)
        {
            details.Add($"Meeting: {meetingTime.Value:MMMM dd, yyyy 'at' HH:mm} UTC");
        }

        if (approved && !string.IsNullOrWhiteSpace(meetingLocation))
        {
            details.Add($"Location: {meetingLocation.Trim()}");
        }

        if (!string.IsNullOrWhiteSpace(reviewMessage))
        {
            details.Add(reviewMessage.Trim());
        }

        return details.Count == 0
            ? statusLead
            : $"{statusLead} {string.Join(" ", details)}";
    }

    private static string? ValidateFunctionFields(
        string? name,
        string? venue,
        DateTime eventDate,
        DateTime? endDate,
        bool registrationRequired,
        DateTime? registrationDeadline,
        int maxAttendees)
    {
        if (string.IsNullOrWhiteSpace(name))
            return "Event name is required.";

        if (string.IsNullOrWhiteSpace(venue))
            return "Event venue is required.";

        if (eventDate == default)
            return "Event date is required.";

        if (eventDate < DateTime.UtcNow)
            return "Event date cannot be in the past.";

        if (endDate.HasValue && endDate.Value <= eventDate)
            return "Event end date must be after the event start date.";

        if (maxAttendees < 0 || maxAttendees > 10000)
            return "Max attendees must be between 0 and 10000.";

        if (registrationDeadline.HasValue)
        {
            if (registrationDeadline.Value >= eventDate)
                return "Registration deadline must be earlier than the event start date.";

            if (registrationRequired && registrationDeadline.Value < DateTime.UtcNow)
                return "Registration deadline cannot be in the past.";
        }

        return null;
    }

    private static string? ValidateActivities(List<CreateEventActivityDto>? activities, DateTime eventStart, DateTime? eventEnd)
    {
        if (activities == null)
            return null;

        for (var i = 0; i < activities.Count; i++)
        {
            var activity = activities[i];
            var validation = ValidateActivity(
                activity.Name,
                activity.Category,
                activity.StartTime,
                activity.EndTime,
                activity.ActivityType,
                activity.MaxParticipants,
                activity.VolunteerOpportunities,
                eventStart,
                eventEnd,
                i + 1
            );

            if (validation != null)
                return validation;
        }

        return null;
    }

    private static string? ValidateActivity(
        string? name,
        string? category,
        DateTime startTime,
        DateTime endTime,
        string? activityType,
        int maxParticipants,
        List<CreateVolunteerOpportunityDto>? volunteerOpportunities,
        DateTime eventStart,
        DateTime? eventEnd,
        int? activityIndex)
    {
        var activityLabel = activityIndex.HasValue ? $"Activity {activityIndex.Value}" : "Activity";

        if (string.IsNullOrWhiteSpace(name))
            return $"{activityLabel} name is required.";

        if (string.IsNullOrWhiteSpace(category))
            return $"{activityLabel} category is required.";

        if (startTime == default || endTime == default)
            return $"{activityLabel} start and end times are required.";

        if (endTime <= startTime)
            return $"{activityLabel} end time must be after start time.";

        if (startTime < eventStart)
            return $"{activityLabel} cannot start before event start time.";

        if (eventEnd.HasValue && endTime > eventEnd.Value)
            return $"{activityLabel} cannot end after event end time.";

        if (!string.IsNullOrWhiteSpace(activityType) && !Models.ActivityType.All.Contains(activityType))
            return $"{activityLabel} type is invalid.";

        if (maxParticipants < 0 || maxParticipants > 1000)
            return $"{activityLabel} max participants must be between 0 and 1000.";

        if (volunteerOpportunities == null)
            return null;

        for (var i = 0; i < volunteerOpportunities.Count; i++)
        {
            var volunteer = volunteerOpportunities[i];
            if (string.IsNullOrWhiteSpace(volunteer.RoleName))
                return $"{activityLabel} volunteer role {i + 1} name is required.";

            if (volunteer.NeededCount < 1 || volunteer.NeededCount > 200)
                return $"{activityLabel} volunteer role {i + 1} needed count must be between 1 and 200.";
        }

        return null;
    }

    private static EventActivityDto MapActivityDto(EventActivity a)
    {
        return new EventActivityDto
        {
            Id = a.Id,
            EventFunctionId = a.EventFunctionId,
            Name = a.Name,
            Category = a.Category,
            Description = a.Description,
            StartTime = a.StartTime,
            EndTime = a.EndTime,
            Status = a.Status,
            ActivityType = a.ActivityType,
            MaxParticipants = a.MaxParticipants,
            CurrentParticipants = a.Participants?.Count(p => p.Status == "Joined") ?? 0,
            VolunteerOpportunities = a.VolunteerOpportunities?.Select(v => new EventVolunteerOpportunityDto
            {
                Id = v.Id,
                RoleName = v.RoleName,
                Notes = v.Notes,
                NeededCount = v.NeededCount,
                ConfirmedCount = v.ConfirmedCount,
                Status = v.Status
            }).ToList() ?? new(),
            Participants = a.Participants?.Where(p => p.Status == "Joined").Select(p => new ActivityParticipantDto
            {
                Id = p.Id,
                ActivityId = p.EventActivityId,
                UserId = p.UserId,
                UserName = p.User != null ? $"{p.User.FirstName} {p.User.LastName}".Trim() : "Unknown",
                UserEmail = p.User?.Email ?? "",
                StudentId = p.User?.StudentId,
                JoinedAt = p.JoinedAt,
                Status = p.Status
            }).ToList() ?? new()
        };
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

    private static PublicEventDto MapToPublicEvent(EventFunction f, DateTime now)
    {
        var currentAttendees = f.Registrations?.Count(r => r.Status == EventRegistrationStatus.Registered) ?? 0;
        var registrationOpen = f.Status == EventFunctionStatus.Open ||
            (f.Status == EventFunctionStatus.Planning && f.RegistrationRequired &&
             (!f.RegistrationDeadline.HasValue || f.RegistrationDeadline.Value > now) &&
             (f.MaxAttendees == 0 || currentAttendees < f.MaxAttendees));

        return new PublicEventDto
        {
            Id = f.Id,
            Name = f.Name,
            Description = f.Description,
            EventDate = f.EventDate,
            EndDate = f.EndDate,
            Venue = f.Venue,
            Status = f.Status,
            Category = f.Category,
            ImageUrl = f.ImageUrl,
            ThumbnailUrl = f.ThumbnailUrl,
            MaxAttendees = f.MaxAttendees,
            CurrentAttendees = currentAttendees,
            RegistrationRequired = f.RegistrationRequired,
            RegistrationOpen = registrationOpen,
            RegistrationDeadline = f.RegistrationDeadline,
            IsFeatured = f.IsFeatured
        };
    }

    private static EventFunctionDetailDto MapFunctionDetail(EventFunction function)
    {
        return new EventFunctionDetailDto
        {
            Id = function.Id,
            Name = function.Name,
            Description = function.Description,
            EventDate = function.EventDate,
            EndDate = function.EndDate,
            Venue = function.Venue,
            Status = function.Status,
            Category = function.Category,
            ImageUrl = function.ImageUrl,
            ThumbnailUrl = function.ThumbnailUrl,
            CloudinaryPublicId = function.CloudinaryPublicId,
            MaxAttendees = function.MaxAttendees,
            CurrentAttendees = function.Registrations?.Count(r => r.Status == EventRegistrationStatus.Registered) ?? 0,
            RegistrationRequired = function.RegistrationRequired,
            RegistrationDeadline = function.RegistrationDeadline,
            IsFeatured = function.IsFeatured,
            IsPublic = function.IsPublic,
            ShowOnHomePage = function.ShowOnHomePage,
            CreatedAt = function.CreatedAt,
            UpdatedAt = function.UpdatedAt,
            Activities = function.Activities.OrderBy(a => a.StartTime).Select(a => new EventActivityDto
            {
                Id = a.Id,
                EventFunctionId = a.EventFunctionId,
                Name = a.Name,
                Category = a.Category,
                Description = a.Description,
                StartTime = a.StartTime,
                EndTime = a.EndTime,
                Status = a.Status,
                ActivityType = a.ActivityType,
                MaxParticipants = a.MaxParticipants,
                CurrentParticipants = a.Participants?.Count(p => p.Status == "Joined") ?? 0,
                VolunteerOpportunities = a.VolunteerOpportunities.Select(v => new EventVolunteerOpportunityDto
                {
                    Id = v.Id,
                    RoleName = v.RoleName,
                    Notes = v.Notes,
                    NeededCount = v.NeededCount,
                    ConfirmedCount = v.ConfirmedCount,
                    Status = v.Status
                }).ToList(),
                Participants = a.Participants?.Where(p => p.Status == "Joined").Select(p => new ActivityParticipantDto
                {
                    Id = p.Id,
                    ActivityId = p.EventActivityId,
                    UserId = p.UserId,
                    UserName = p.User != null ? $"{p.User.FirstName} {p.User.LastName}".Trim() : "Unknown",
                    UserEmail = p.User?.Email ?? "",
                    StudentId = p.User?.StudentId,
                    JoinedAt = p.JoinedAt,
                    Status = p.Status
                }).ToList() ?? new()
            }).ToList(),
            Registrations = function.Registrations?.OrderByDescending(r => r.RegisteredAt).Select(r => new EventRegistrationDto
            {
                Id = r.Id,
                EventId = function.Id,
                EventName = function.Name,
                UserId = r.UserId,
                UserName = r.User != null ? $"{r.User.FirstName} {r.User.LastName}".Trim() : "Unknown",
                UserEmail = r.User?.Email ?? "",
                StudentId = r.User?.StudentId,
                Notes = r.Notes,
                RegisteredAt = r.RegisteredAt,
                Status = r.Status,
                AttendedAt = r.AttendedAt
            }).ToList() ?? new()
        };
    }

    #endregion
}
