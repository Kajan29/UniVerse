using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.EventManagement;
using UniVerse.Api.DTOs.Notifications;
using UniVerse.Api.Models;
using UniVerse.Api.Services.EventManagement;
using UniVerse.Api.Services.Media;
using UniVerse.Api.Services.Notifications;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/event-management")]
public class EventManagementController : ControllerBase
{
    private readonly IEventManagementService _service;
    private readonly ICloudinaryMediaService _cloudinaryService;
    private readonly AppDbContext _context;
    private readonly INotificationService _notificationService;

    public EventManagementController(
        IEventManagementService service,
        ICloudinaryMediaService cloudinaryService,
        AppDbContext context,
        INotificationService notificationService)
    {
        _service = service;
        _cloudinaryService = cloudinaryService;
        _context = context;
        _notificationService = notificationService;
    }

    #region Public Endpoints (No Auth Required)

    [HttpGet("public/events")]
    [AllowAnonymous]
    public async Task<IActionResult> GetPublicEvents([FromQuery] string? category, [FromQuery] string? search)
    {
        var result = await _service.GetPublicEventsAsync(category, search);
        return Ok(result.Data);
    }

    [HttpGet("public/events/{id:int}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetPublicEvent(int id)
    {
        var result = await _service.GetPublicEventAsync(id);
        if (!result.Success)
            return NotFound(new { message = result.Message });
        return Ok(result.Data);
    }

    [HttpGet("public/featured")]
    [AllowAnonymous]
    public async Task<IActionResult> GetFeaturedEvents()
    {
        var result = await _service.GetFeaturedEventsAsync();
        return Ok(result.Data);
    }

    /// <summary>
    /// Get events that admin has marked to show on home page
    /// </summary>
    [HttpGet("public/homepage")]
    [AllowAnonymous]
    public async Task<IActionResult> GetHomePageEvents()
    {
        var now = DateTime.UtcNow;
        var events = await _context.EventFunctions
            .AsNoTracking()
            .Include(f => f.Registrations)
            .Where(f => f.ShowOnHomePage && f.IsPublic && f.EventDate >= now && f.Status != EventFunctionStatus.Cancelled)
            .OrderBy(f => f.EventDate)
            .Take(6)
            .Select(f => new
            {
                f.Id,
                f.Name,
                f.Description,
                f.EventDate,
                f.EndDate,
                f.Venue,
                f.Status,
                f.Category,
                f.ImageUrl,
                f.ThumbnailUrl,
                f.MaxAttendees,
                CurrentAttendees = f.Registrations.Count(r => r.Status == EventRegistrationStatus.Registered),
                AvailableSeats = f.MaxAttendees > 0 ? f.MaxAttendees - f.Registrations.Count(r => r.Status == EventRegistrationStatus.Registered) : -1,
                f.RegistrationRequired,
                RegistrationOpen =
                    f.RegistrationRequired &&
                    (f.Status == EventFunctionStatus.Open || f.Status == EventFunctionStatus.Planning) &&
                    (!f.RegistrationDeadline.HasValue || f.RegistrationDeadline.Value > now) &&
                    (f.MaxAttendees == 0 || f.Registrations.Count(r => r.Status == EventRegistrationStatus.Registered) < f.MaxAttendees),
                f.RegistrationDeadline,
                f.IsFeatured
            })
            .ToListAsync();

        return Ok(events);
    }

    [HttpGet("public/homepage-requests")]
    [AllowAnonymous]
    public async Task<IActionResult> GetHomePageRequests()
    {
        var now = DateTime.UtcNow;

        var volunteerRequests = await _context.EventVolunteerServices
            .AsNoTracking()
            .Where(service =>
                service.EventFunction != null &&
                service.EventFunction.ShowOnHomePage &&
                service.EventFunction.IsPublic &&
                service.EventFunction.EventDate >= now &&
                service.EventFunction.Status != EventFunctionStatus.Cancelled &&
                service.Status == EventVolunteerServiceStatus.Open &&
                service.VolunteersConfirmed < service.VolunteersNeeded)
            .OrderBy(service => service.StartTime ?? service.EventFunction!.EventDate)
            .Select(service => new HomePageRequestHighlightDto
            {
                Id = $"volunteer-{service.Id}",
                RequestType = "Volunteer",
                EventId = service.EventFunctionId,
                EventName = service.EventFunction!.Name,
                EventDate = service.EventFunction.EventDate,
                Venue = service.EventFunction.Venue,
                Category = service.EventFunction.Category,
                EventImageUrl = service.EventFunction.ThumbnailUrl ?? service.EventFunction.ImageUrl,
                Title = service.Title,
                Description = string.IsNullOrWhiteSpace(service.Description)
                    ? $"{service.ServiceType} team is looking for student volunteers."
                    : service.Description,
                StartsAt = service.StartTime ?? service.EventFunction.EventDate,
                EndsAt = service.EndTime ?? service.EventFunction.EndDate,
                AvailabilityCount = service.VolunteersNeeded - service.VolunteersConfirmed,
                AvailabilityLabel = $"{service.VolunteersNeeded - service.VolunteersConfirmed} volunteer slots open",
                CtaLabel = "Volunteer Now"
            })
            .Take(6)
            .ToListAsync();

        var activityRequests = await _context.EventActivities
            .AsNoTracking()
            .Where(activity =>
                activity.EventFunction != null &&
                activity.EventFunction.ShowOnHomePage &&
                activity.EventFunction.IsPublic &&
                activity.EventFunction.EventDate >= now &&
                activity.EventFunction.Status != EventFunctionStatus.Cancelled &&
                activity.EndTime >= now &&
                activity.Status != EventFunctionStatus.Completed &&
                activity.Status != EventFunctionStatus.Cancelled &&
                (activity.MaxParticipants == 0 || activity.Participants.Count(participant => participant.Status == "Joined") < activity.MaxParticipants))
            .OrderBy(activity => activity.StartTime)
            .Select(activity => new HomePageRequestHighlightDto
            {
                Id = $"activity-{activity.Id}",
                RequestType = "Activity",
                EventId = activity.EventFunctionId,
                EventName = activity.EventFunction!.Name,
                EventDate = activity.EventFunction.EventDate,
                Venue = activity.EventFunction.Venue,
                Category = activity.EventFunction.Category,
                EventImageUrl = activity.EventFunction.ThumbnailUrl ?? activity.EventFunction.ImageUrl,
                Title = activity.Name,
                Description = string.IsNullOrWhiteSpace(activity.Description)
                    ? $"{activity.Category} activity is open for student participation."
                    : activity.Description,
                StartsAt = activity.StartTime,
                EndsAt = activity.EndTime,
                AvailabilityCount = activity.MaxParticipants > 0
                    ? activity.MaxParticipants - activity.Participants.Count(participant => participant.Status == "Joined")
                    : null,
                AvailabilityLabel = activity.MaxParticipants > 0
                    ? $"{activity.MaxParticipants - activity.Participants.Count(participant => participant.Status == "Joined")} activity spots left"
                    : "Open activity participation",
                CtaLabel = "Join Activity"
            })
            .Take(6)
            .ToListAsync();

        var highlights = volunteerRequests
            .Concat(activityRequests)
            .OrderBy(item => item.StartsAt)
            .ThenBy(item => item.RequestType)
            .Take(6)
            .ToList();

        return Ok(highlights);
    }

    [HttpGet("public/past")]
    [AllowAnonymous]
    public async Task<IActionResult> GetPastEvents([FromQuery] int count = 10)
    {
        var result = await _service.GetPastEventsAsync(count);
        return Ok(result.Data);
    }

    [HttpGet("public/categories")]
    [AllowAnonymous]
    public async Task<IActionResult> GetCategories()
    {
        var result = await _service.GetCategoriesAsync();
        return Ok(new { categories = result.Data });
    }

    [HttpGet("public/events/{eventId:int}/volunteer-opportunities")]
    [AllowAnonymous]
    public async Task<IActionResult> GetPublicVolunteerOpportunities(int eventId)
    {
        var result = await _service.GetPublicVolunteerOpportunitiesAsync(eventId);
        if (!result.Success)
            return NotFound(new { message = result.Message });

        return Ok(result.Data);
    }

    [HttpGet("public/events/{eventId:int}/activities")]
    [AllowAnonymous]
    public async Task<IActionResult> GetPublicEventActivities(int eventId)
    {
        var eventExists = await _context.EventFunctions
            .AsNoTracking()
            .AnyAsync(f => f.Id == eventId && f.IsPublic && f.Status != EventFunctionStatus.Cancelled);

        if (!eventExists)
            return NotFound(new { message = "Event not found." });

        var result = await _service.GetActivitiesAsync(eventId);
        return Ok(result.Data);
    }

    #endregion

    #region Event Registration (Auth Required)

    [HttpPost("events/{eventId:int}/register")]
    [Authorize]
    public async Task<IActionResult> RegisterForEvent(int eventId, [FromBody] RegisterForEventDto? dto)
    {
        var userId = GetUserId();
        if (userId <= 0)
            return Unauthorized(new { message = "Invalid user context." });

        var result = await _service.RegisterForEventAsync(eventId, userId, dto?.Notes);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(result.Data);
    }

    [HttpDelete("events/{eventId:int}/register")]
    [Authorize]
    public async Task<IActionResult> CancelRegistration(int eventId)
    {
        var userId = GetUserId();
        if (userId <= 0)
            return Unauthorized(new { message = "Invalid user context." });

        var result = await _service.CancelRegistrationAsync(eventId, userId);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = result.Message });
    }

    [HttpGet("events/{eventId:int}/registration-status")]
    [Authorize]
    public async Task<IActionResult> CheckRegistrationStatus(int eventId)
    {
        var userId = GetUserId();
        if (userId <= 0)
            return Unauthorized(new { message = "Invalid user context." });

        var isRegistered = await _service.IsUserRegisteredAsync(eventId, userId);
        var status = await _context.EventRegistrations
            .AsNoTracking()
            .Where(r => r.EventFunctionId == eventId && r.UserId == userId)
            .Select(r => r.Status)
            .FirstOrDefaultAsync();

        return Ok(new
        {
            isRegistered = isRegistered.Data,
            hasPendingRequest = status == EventRegistrationStatus.Pending,
            status
        });
    }

    #endregion

    #region Self Join Request (Student-facing)

    [HttpPost("self-join-request")]
    [Authorize]
    public async Task<IActionResult> SelfJoinRequest([FromBody] SelfJoinRequestDto dto)
    {
        var userId = GetUserId();
        if (userId <= 0)
            return Unauthorized(new { message = "Invalid user context." });

        var result = await _service.SelfJoinRequestAsync(userId, dto.Reason);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        if (result.Data is not null)
        {
            await NotifyEventLeadersAndAdminsAsync(new NotificationMessageDto
            {
                Type = "event-member-request-submitted",
                Title = "New Event Management join request",
                Message = $"{result.Data.UserName} submitted a request to join Event Management.",
                Data = new { requestId = result.Data.Id, userId = result.Data.UserId }
            });
        }

        return Ok(result.Data);
    }

    [HttpGet("my-join-request")]
    [Authorize]
    public async Task<IActionResult> GetMyJoinRequestStatus()
    {
        var userId = GetUserId();
        if (userId <= 0)
            return Unauthorized(new { message = "Invalid user context." });

        var result = await _service.GetMyJoinRequestStatusAsync(userId);
        return Ok(result.Data);
    }

    #endregion

    #region Dashboard & Management (Event Mgmt Club + Admin)

    [HttpGet("dashboard")]
    [Authorize]
    public async Task<IActionResult> GetDashboard()
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.GetDashboardStatsAsync();
        return Ok(result.Data);
    }

    [HttpGet("functions")]
    [Authorize]
    public async Task<IActionResult> GetFunctions()
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.GetFunctionsAsync();
        return Ok(result.Data);
    }

    [HttpGet("functions/{id:int}")]
    [Authorize]
    public async Task<IActionResult> GetFunction(int id)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.GetFunctionAsync(id);
        if (!result.Success)
            return NotFound(new { message = result.Message });

        return Ok(result.Data);
    }

    [HttpPost("functions")]
    [Authorize]
    public async Task<IActionResult> CreateFunction([FromBody] CreateEventFunctionDto dto)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        if (!ModelState.IsValid)
            return BadRequest(new { message = "Invalid function data." });

        var userId = GetUserId();
        var result = await _service.CreateFunctionAsync(dto, userId);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(result.Data);
    }

    [HttpPut("functions/{id:int}")]
    [Authorize]
    public async Task<IActionResult> UpdateFunction(int id, [FromBody] UpdateEventFunctionDto dto)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var userId = GetUserId();
        var result = await _service.UpdateFunctionAsync(id, dto, userId);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(result.Data);
    }

    [HttpDelete("functions/{id:int}")]
    [Authorize]
    public async Task<IActionResult> DeleteFunction(int id)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var userId = GetUserId();
        var result = await _service.DeleteFunctionAsync(id, userId);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = result.Message });
    }

    [HttpPost("functions/{id:int}/image")]
    [Authorize]
    public async Task<IActionResult> UploadEventImage(int id, IFormFile file)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        if (file == null || file.Length == 0)
            return BadRequest(new { message = "No file provided." });

        var allowedTypes = new[] { "image/jpeg", "image/png", "image/webp", "image/gif" };
        if (!allowedTypes.Contains(file.ContentType.ToLowerInvariant()))
            return BadRequest(new { message = "Invalid file type. Only JPEG, PNG, WebP and GIF are allowed." });

        if (file.Length > 10 * 1024 * 1024) // 10MB
            return BadRequest(new { message = "File size exceeds 10MB limit." });

        try
        {
            // Get existing function to delete old image
            var existingFunction = await _context.EventFunctions.FindAsync(id);
            if (existingFunction == null)
                return NotFound(new { message = "Event not found." });

            // Delete old image if exists
            if (!string.IsNullOrEmpty(existingFunction.CloudinaryPublicId))
            {
                await _cloudinaryService.DeleteImageAsync(existingFunction.CloudinaryPublicId);
            }

            // Upload new image
            var uploadResult = await _cloudinaryService.UploadEventImageAsync(file, id);

            // Update function with image info
            var result = await _service.UpdateFunctionImageAsync(id, uploadResult.SecureUrl, uploadResult.ThumbnailUrl, uploadResult.PublicId);
            if (!result.Success)
                return BadRequest(new { message = result.Message });

            return Ok(result.Data);
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = $"Failed to upload image: {ex.Message}" });
        }
    }

    [HttpDelete("functions/{id:int}/image")]
    [Authorize]
    public async Task<IActionResult> DeleteEventImage(int id)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var function = await _context.EventFunctions.FindAsync(id);
        if (function == null)
            return NotFound(new { message = "Event not found." });

        if (!string.IsNullOrEmpty(function.CloudinaryPublicId))
        {
            await _cloudinaryService.DeleteImageAsync(function.CloudinaryPublicId);
        }

        function.ImageUrl = null;
        function.ThumbnailUrl = null;
        function.CloudinaryPublicId = null;
        function.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return Ok(new { message = "Image deleted successfully." });
    }

    [HttpGet("functions/{id:int}/registrations")]
    [Authorize]
    public async Task<IActionResult> GetEventRegistrations(int id)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.GetEventRegistrationsAsync(id);
        return Ok(result.Data);
    }

    [HttpGet("registration-requests")]
    [Authorize]
    public async Task<IActionResult> GetRegistrationRequests()
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.GetPendingRegistrationRequestsAsync();
        return Ok(result.Data);
    }

    [HttpPost("registrations/{registrationId:int}/review")]
    [Authorize]
    public async Task<IActionResult> ReviewRegistrationRequest(int registrationId, [FromBody] ReviewEventRegistrationRequestDto dto)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.ReviewRegistrationRequestAsync(registrationId, dto, GetUserId());
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = result.Message });
    }

    [HttpPost("registrations/{registrationId:int}/attendance")]
    [Authorize]
    public async Task<IActionResult> MarkAttendance(int registrationId, [FromBody] MarkAttendanceDto dto)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var userId = GetUserId();
        var result = await _service.MarkAttendanceAsync(registrationId, dto.Attended, userId);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = result.Message });
    }

    #endregion

    #region Members Management

    [HttpGet("members")]
    [Authorize]
    public async Task<IActionResult> GetMembers()
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.GetClubMembersAsync();
        return Ok(result.Data);
    }

    [HttpGet("users/search")]
    [Authorize]
    public async Task<IActionResult> SearchUsers([FromQuery] string? q)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.SearchUsersAsync(q ?? string.Empty);
        return Ok(result.Data);
    }

    [HttpGet("member-requests")]
    [Authorize]
    public async Task<IActionResult> GetPendingRequests()
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.GetPendingMemberRequestsAsync();
        return Ok(result.Data);
    }

    [HttpPost("member-requests")]
    [Authorize]
    public async Task<IActionResult> CreateRequest([FromBody] CreateEventMemberRequestDto dto)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        if (!ModelState.IsValid)
            return BadRequest(new { message = "Invalid member request data." });

        var result = await _service.CreateMemberRequestAsync(dto, GetUserId());
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        if (result.Data is not null)
        {
            await NotifyEventLeadersAndAdminsAsync(new NotificationMessageDto
            {
                Type = "event-member-request-submitted",
                Title = "New Event Management member request",
                Message = $"{result.Data.UserName} requested to join Event Management as {result.Data.RequestedPosition}.",
                Data = new { requestId = result.Data.Id, userId = result.Data.UserId }
            });
        }

        return Ok(result.Data);
    }

    [HttpPost("member-requests/{id:int}/review")]
    [Authorize]
    public async Task<IActionResult> ReviewRequest(int id, [FromBody] ReviewEventMemberRequestDto dto)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var request = await _context.EventMemberRequests
            .AsNoTracking()
            .Include(r => r.User)
            .FirstOrDefaultAsync(r => r.Id == id);

        var result = await _service.ReviewMemberRequestAsync(id, dto.Approve, GetUserId());
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        if (request is not null)
        {
            await _notificationService.NotifyUserAsync(request.UserId, new NotificationMessageDto
            {
                Type = dto.Approve ? "event-member-request-approved" : "event-member-request-rejected",
                Title = dto.Approve ? "Event Management request approved" : "Event Management request rejected",
                Message = dto.Approve
                    ? "You were added to Event Management club. Welcome to the team."
                    : "Your Event Management join request was reviewed and not approved.",
                Data = new { requestId = request.Id }
            });
        }

        return Ok(new { message = result.Message });
    }

    [HttpGet("members/summary")]
    [Authorize]
    public async Task<IActionResult> GetMemberSummary()
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.GetMemberSummaryAsync();
        return Ok(result.Data);
    }

    [HttpPut("members/{membershipId:int}/position")]
    [Authorize]
    public async Task<IActionResult> UpdateMemberPosition(int membershipId, [FromBody] UpdateEventMemberPositionDto dto)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        if (!ModelState.IsValid)
            return BadRequest(new { message = "Invalid request data." });

        var result = await _service.UpdateMemberPositionAsync(membershipId, dto.Position, GetUserId());
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = $"Position updated to {dto.Position}.", membership = result.Data });
    }

    [HttpDelete("members/{membershipId:int}")]
    [Authorize]
    public async Task<IActionResult> RemoveMember(int membershipId)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.RemoveMemberAsync(membershipId, GetUserId());
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = result.Message });
    }

    #endregion

    #region Activity Management

    [HttpGet("functions/{functionId:int}/activities")]
    [Authorize]
    public async Task<IActionResult> GetActivities(int functionId)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.GetActivitiesAsync(functionId);
        return Ok(result.Data);
    }

    [HttpGet("activities/{activityId:int}")]
    [Authorize]
    public async Task<IActionResult> GetActivity(int activityId)
    {
        var result = await _service.GetActivityAsync(activityId);
        if (!result.Success)
            return NotFound(new { message = result.Message });
        return Ok(result.Data);
    }

    [HttpPost("functions/{functionId:int}/activities")]
    [Authorize]
    public async Task<IActionResult> CreateActivity(int functionId, [FromBody] CreateEventActivityDto dto)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.CreateActivityAsync(functionId, dto);
        if (!result.Success)
            return BadRequest(new { message = result.Message });
        return Ok(result.Data);
    }

    [HttpPut("activities/{activityId:int}")]
    [Authorize]
    public async Task<IActionResult> UpdateActivity(int activityId, [FromBody] UpdateEventActivityDto dto)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.UpdateActivityAsync(activityId, dto);
        if (!result.Success)
            return BadRequest(new { message = result.Message });
        return Ok(result.Data);
    }

    [HttpDelete("activities/{activityId:int}")]
    [Authorize]
    public async Task<IActionResult> DeleteActivity(int activityId)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.DeleteActivityAsync(activityId);
        if (!result.Success)
            return BadRequest(new { message = result.Message });
        return Ok(new { message = result.Message });
    }

    #endregion

    #region Activity Participation

    [HttpPost("activities/{activityId:int}/join")]
    [Authorize]
    public async Task<IActionResult> JoinActivity(int activityId, [FromBody] JoinActivityDto? dto)
    {
        var userId = GetUserId();
        if (userId <= 0)
            return Unauthorized(new { message = "Invalid user context." });

        var result = await _service.JoinActivityAsync(activityId, userId, dto?.Notes);
        if (!result.Success)
            return BadRequest(new { message = result.Message });
        return Ok(result.Data);
    }

    [HttpDelete("activities/{activityId:int}/leave")]
    [Authorize]
    public async Task<IActionResult> LeaveActivity(int activityId)
    {
        var userId = GetUserId();
        if (userId <= 0)
            return Unauthorized(new { message = "Invalid user context." });

        var result = await _service.LeaveActivityAsync(activityId, userId);
        if (!result.Success)
            return BadRequest(new { message = result.Message });
        return Ok(new { message = result.Message });
    }

    [HttpGet("activities/{activityId:int}/participants")]
    [Authorize]
    public async Task<IActionResult> GetActivityParticipants(int activityId)
    {
        var result = await _service.GetActivityParticipantsAsync(activityId);
        return Ok(result.Data);
    }

    [HttpGet("activities/{activityId:int}/participation-status")]
    [Authorize]
    public async Task<IActionResult> CheckActivityParticipation(int activityId)
    {
        var userId = GetUserId();
        if (userId <= 0)
            return Unauthorized(new { message = "Invalid user context." });

        var result = await _service.GetActivityParticipationStatusAsync(activityId, userId);
        return Ok(result.Data);
    }

    [HttpPost("activities/{activityId:int}/participants/{participantId:int}/review")]
    [Authorize]
    public async Task<IActionResult> ReviewActivityParticipant(
        int activityId,
        int participantId,
        [FromBody] ReviewEventRegistrationRequestDto dto)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.ReviewActivityParticipantAsync(activityId, participantId, dto, GetUserId());
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = result.Message });
    }

    #endregion

    #region Volunteer Management

    [HttpGet("volunteers")]
    [Authorize]
    public async Task<IActionResult> GetAllVolunteers()
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.GetAllVolunteerOpportunitiesAsync();
        return Ok(result.Data);
    }

    [HttpPost("activities/{activityId:int}/volunteer-opportunities")]
    [Authorize]
    public async Task<IActionResult> AddVolunteerOpportunity(int activityId, [FromBody] CreateVolunteerOpportunityDto dto)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        if (!ModelState.IsValid)
            return BadRequest(new { message = "Invalid volunteer role data." });

        var result = await _service.AddVolunteerOpportunityAsync(activityId, dto);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(result.Data);
    }

    [HttpDelete("volunteer-opportunities/{opportunityId:int}")]
    [Authorize]
    public async Task<IActionResult> DeleteVolunteerOpportunity(int opportunityId)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.DeleteVolunteerOpportunityAsync(opportunityId);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = result.Message });
    }

    [HttpPost("volunteer-opportunities/{opportunityId:int}/apply")]
    [Authorize]
    public async Task<IActionResult> ApplyForVolunteer(int opportunityId, [FromBody] ApplyForVolunteerDto? dto)
    {
        var userId = GetUserId();
        if (userId <= 0)
            return Unauthorized(new { message = "Invalid user context." });

        var result = await _service.ApplyForVolunteerAsync(opportunityId, userId, dto?.Notes);
        if (!result.Success)
            return BadRequest(new { message = result.Message });
        return Ok(new { message = result.Message });
    }

    [HttpPost("volunteer-applications/{applicationId:int}/review")]
    [Authorize]
    public async Task<IActionResult> ReviewVolunteerApplication(int applicationId, [FromBody] ReviewVolunteerApplicationDto dto)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.ReviewVolunteerApplicationAsync(applicationId, dto, GetUserId());
        if (!result.Success)
            return BadRequest(new { message = result.Message });
        return Ok(new { message = result.Message });
    }

    [HttpGet("events/{eventId:int}/volunteer-services")]
    [Authorize]
    public async Task<IActionResult> GetEventVolunteerServices(int eventId)
    {
        var result = await _service.GetEventVolunteerServicesAsync(eventId);
        if (!result.Success)
            return BadRequest(new { message = result.Message });
        return Ok(result.Data);
    }

    [HttpPost("events/{eventId:int}/volunteer-services")]
    [Authorize]
    public async Task<IActionResult> CreateEventVolunteerService(int eventId, [FromBody] CreateEventVolunteerServiceDto dto)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        if (!ModelState.IsValid)
            return BadRequest(new { message = "Invalid volunteer service data." });

        var result = await _service.CreateEventVolunteerServiceAsync(eventId, dto, GetUserId());
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(result.Data);
    }

    [HttpDelete("volunteer-services/{serviceId:int}")]
    [Authorize]
    public async Task<IActionResult> DeleteEventVolunteerService(int serviceId)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.DeleteEventVolunteerServiceAsync(serviceId);
        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(new { message = result.Message });
    }

    [HttpPost("volunteer-services/{serviceId:int}/apply")]
    [Authorize]
    public async Task<IActionResult> ApplyForEventVolunteerService(int serviceId, [FromBody] ApplyForEventVolunteerServiceDto? dto)
    {
        var userId = GetUserId();
        if (userId <= 0)
            return Unauthorized(new { message = "Invalid user context." });

        var result = await _service.ApplyForEventVolunteerServiceAsync(serviceId, userId, dto?.Notes);
        if (!result.Success)
            return BadRequest(new { message = result.Message });
        return Ok(new { message = result.Message });
    }

    [HttpPost("volunteer-service-applications/{applicationId:int}/review")]
    [Authorize]
    public async Task<IActionResult> ReviewEventVolunteerServiceApplication(int applicationId, [FromBody] ReviewEventVolunteerServiceApplicationDto dto)
    {
        var allowed = await EnsureEventLeaderOrAdminAsync();
        if (allowed is not null) return allowed;

        var result = await _service.ReviewEventVolunteerServiceApplicationAsync(applicationId, dto, GetUserId());
        if (!result.Success)
            return BadRequest(new { message = result.Message });
        return Ok(new { message = result.Message });
    }

    #endregion

    #region Helpers

    private int GetUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier) ?? User.FindFirst("userId");
        return int.TryParse(claim?.Value, out var id) ? id : 0;
    }

    private bool IsAdminRole()
    {
        return User.IsInRole("admin") || User.IsInRole("superadmin");
    }

    private async Task<IActionResult?> EnsureEventLeaderOrAdminAsync()
    {
        if (IsAdminRole())
            return null;

        var userId = GetUserId();
        if (userId <= 0)
            return Unauthorized(new { message = "Invalid user context." });

        var canAccess = await _context.ClubMemberships.AnyAsync(m =>
            m.UserId == userId &&
            m.IsActive &&
            m.ClubType == Clubs.EventManagement &&
            (m.Position == ClubPositions.President ||
             m.Position == ClubPositions.VicePresident ||
             m.Position == ClubPositions.Secretary ||
             m.Position == ClubPositions.Treasurer));

        if (!canAccess)
            return Forbid();

        return null;
    }

    private async Task NotifyEventLeadersAndAdminsAsync(NotificationMessageDto notification)
    {
        await _notificationService.NotifyAdminsAsync(notification);

        var leaderIds = await _context.ClubMemberships
            .AsNoTracking()
            .Where(m => m.ClubType == Clubs.EventManagement
                && m.IsActive
                && (m.Position == ClubPositions.President
                    || m.Position == ClubPositions.VicePresident
                    || m.Position == ClubPositions.Secretary
                    || m.Position == ClubPositions.Treasurer))
            .Select(m => m.UserId)
            .Distinct()
            .ToListAsync();

        foreach (var leaderId in leaderIds)
        {
            await _notificationService.NotifyUserAsync(leaderId, notification);
        }
    }

    #endregion
}
