using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.Models;

namespace UniVerse.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/events")]
[Authorize(Roles = "admin,superadmin")]
public class AdminEventManagementController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly ILogger<AdminEventManagementController> _logger;

    public AdminEventManagementController(AppDbContext context, ILogger<AdminEventManagementController> logger)
    {
        _context = context;
        _logger = logger;
    }

    /// <summary>
    /// Get dashboard summary for admin event management
    /// </summary>
    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary()
    {
        var now = DateTime.UtcNow;

        var totalEvents = await _context.EventFunctions.CountAsync();
        var publicEvents = await _context.EventFunctions.CountAsync(e => e.IsPublic);
        var restrictedEvents = await _context.EventFunctions.CountAsync(e => !e.IsPublic);
        var featuredEvents = await _context.EventFunctions.CountAsync(e => e.IsFeatured);
        var homePageEvents = await _context.EventFunctions.CountAsync(e => e.ShowOnHomePage);
        var upcomingEvents = await _context.EventFunctions.CountAsync(e => e.EventDate > now);
        var openRegistration = await _context.EventFunctions.CountAsync(e =>
            e.Status == EventFunctionStatus.Open && e.RegistrationRequired);
        var totalRegistrations = await _context.EventRegistrations.CountAsync();

        return Ok(new
        {
            totalEvents,
            publicEvents,
            restrictedEvents,
            featuredEvents,
            homePageEvents,
            upcomingEvents,
            openRegistration,
            totalRegistrations
        });
    }

    /// <summary>
    /// Get all events for admin (including non-public)
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetAllEvents(
        [FromQuery] string? status,
        [FromQuery] string? category,
        [FromQuery] bool? isPublic,
        [FromQuery] string? search)
    {
        var query = _context.EventFunctions
            .Include(e => e.CreatedByUser)
            .Include(e => e.Registrations)
            .AsQueryable();

        if (!string.IsNullOrEmpty(status))
            query = query.Where(e => e.Status == status);

        if (!string.IsNullOrEmpty(category))
            query = query.Where(e => e.Category == category);

        if (isPublic.HasValue)
            query = query.Where(e => e.IsPublic == isPublic.Value);

        if (!string.IsNullOrEmpty(search))
            query = query.Where(e =>
                e.Name.Contains(search) ||
                e.Description.Contains(search) ||
                e.Venue.Contains(search));

        var events = await query
            .OrderByDescending(e => e.EventDate)
            .Select(e => new
            {
                e.Id,
                e.Name,
                e.Description,
                e.EventDate,
                e.EndDate,
                e.Venue,
                e.Status,
                e.Category,
                e.ImageUrl,
                e.ThumbnailUrl,
                e.MaxAttendees,
                CurrentAttendees = e.Registrations.Count(r => r.Status != "Cancelled"),
                e.RegistrationRequired,
                e.RegistrationDeadline,
                e.IsFeatured,
                e.IsPublic,
                e.ShowOnHomePage,
                e.CreatedAt,
                e.UpdatedAt,
                CreatedBy = e.CreatedByUser != null ? $"{e.CreatedByUser.FirstName} {e.CreatedByUser.LastName}" : null
            })
            .ToListAsync();

        return Ok(events);
    }

    /// <summary>
    /// Get single event details
    /// </summary>
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetEvent(int id)
    {
        var eventFunc = await _context.EventFunctions
            .Include(e => e.CreatedByUser)
            .Include(e => e.Registrations)
                .ThenInclude(r => r.User)
            .Include(e => e.Activities)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (eventFunc == null)
            return NotFound(new { message = "Event not found." });

        return Ok(new
        {
            eventFunc.Id,
            eventFunc.Name,
            eventFunc.Description,
            eventFunc.EventDate,
            eventFunc.EndDate,
            eventFunc.Venue,
            eventFunc.Status,
            eventFunc.Category,
            eventFunc.ImageUrl,
            eventFunc.ThumbnailUrl,
            eventFunc.MaxAttendees,
            CurrentAttendees = eventFunc.Registrations.Count(r => r.Status != "Cancelled"),
            eventFunc.RegistrationRequired,
            eventFunc.RegistrationDeadline,
            eventFunc.IsFeatured,
            eventFunc.IsPublic,
            eventFunc.CreatedAt,
            eventFunc.UpdatedAt,
            CreatedBy = eventFunc.CreatedByUser != null
                ? $"{eventFunc.CreatedByUser.FirstName} {eventFunc.CreatedByUser.LastName}"
                : null,
            ActivitiesCount = eventFunc.Activities.Count,
            Registrations = eventFunc.Registrations.Select(r => new
            {
                r.Id,
                r.UserId,
                UserName = r.User != null ? $"{r.User.FirstName} {r.User.LastName}" : "Unknown",
                UserEmail = r.User?.Email,
                r.RegisteredAt,
                r.Status,
                r.AttendedAt
            })
        });
    }

    /// <summary>
    /// Toggle event visibility (public/restricted)
    /// </summary>
    [HttpPatch("{id:int}/visibility")]
    public async Task<IActionResult> ToggleVisibility(int id, [FromBody] ToggleVisibilityDto dto)
    {
        var eventFunc = await _context.EventFunctions.FindAsync(id);
        if (eventFunc == null)
            return NotFound(new { message = "Event not found." });

        eventFunc.IsPublic = dto.IsPublic;
        eventFunc.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Event {EventId} visibility set to {IsPublic} by admin", id, dto.IsPublic);

        return Ok(new
        {
            message = dto.IsPublic ? "Event is now public." : "Event is now restricted.",
            eventFunc.Id,
            eventFunc.IsPublic
        });
    }

    /// <summary>
    /// Toggle event featured status
    /// </summary>
    [HttpPatch("{id:int}/featured")]
    public async Task<IActionResult> ToggleFeatured(int id, [FromBody] ToggleFeaturedDto dto)
    {
        var eventFunc = await _context.EventFunctions.FindAsync(id);
        if (eventFunc == null)
            return NotFound(new { message = "Event not found." });

        eventFunc.IsFeatured = dto.IsFeatured;
        eventFunc.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Event {EventId} featured status set to {IsFeatured} by admin", id, dto.IsFeatured);

        return Ok(new
        {
            message = dto.IsFeatured ? "Event is now featured." : "Event is no longer featured.",
            eventFunc.Id,
            eventFunc.IsFeatured
        });
    }

    /// <summary>
    /// Toggle event home page display
    /// </summary>
    [HttpPatch("{id:int}/homepage")]
    public async Task<IActionResult> ToggleHomePage(int id, [FromBody] ToggleHomePageDto dto)
    {
        var eventFunc = await _context.EventFunctions.FindAsync(id);
        if (eventFunc == null)
            return NotFound(new { message = "Event not found." });

        eventFunc.ShowOnHomePage = dto.ShowOnHomePage;
        eventFunc.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Event {EventId} home page display set to {ShowOnHomePage} by admin", id, dto.ShowOnHomePage);

        return Ok(new
        {
            message = dto.ShowOnHomePage ? "Event will now appear on home page." : "Event removed from home page.",
            eventFunc.Id,
            eventFunc.ShowOnHomePage
        });
    }

    /// <summary>
    /// Update event status
    /// </summary>
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateStatusDto dto)
    {
        if (!EventFunctionStatus.All.Contains(dto.Status))
            return BadRequest(new { message = "Invalid status." });

        var eventFunc = await _context.EventFunctions.FindAsync(id);
        if (eventFunc == null)
            return NotFound(new { message = "Event not found." });

        eventFunc.Status = dto.Status;
        eventFunc.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Event {EventId} status updated to {Status} by admin", id, dto.Status);

        return Ok(new
        {
            message = $"Event status updated to {dto.Status}.",
            eventFunc.Id,
            eventFunc.Status
        });
    }

    /// <summary>
    /// Delete an event (admin only)
    /// </summary>
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteEvent(int id)
    {
        var eventFunc = await _context.EventFunctions
            .Include(e => e.Registrations)
            .Include(e => e.Activities)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (eventFunc == null)
            return NotFound(new { message = "Event not found." });

        // Check if event has registrations
        if (eventFunc.Registrations.Any(r => r.Status != "Cancelled"))
        {
            return BadRequest(new { message = "Cannot delete event with active registrations. Cancel all registrations first." });
        }

        _context.EventFunctions.Remove(eventFunc);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Event {EventId} deleted by admin", id);

        return Ok(new { message = "Event deleted successfully." });
    }

    /// <summary>
    /// Get available event statuses
    /// </summary>
    [HttpGet("statuses")]
    public IActionResult GetStatuses()
    {
        return Ok(EventFunctionStatus.All);
    }

    /// <summary>
    /// Get available event categories
    /// </summary>
    [HttpGet("categories")]
    public IActionResult GetCategories()
    {
        return Ok(EventCategory.All);
    }

    #region Activities Management

    /// <summary>
    /// Get all activities across all events
    /// </summary>
    [HttpGet("activities")]
    public async Task<IActionResult> GetAllActivities([FromQuery] int? eventId, [FromQuery] string? status)
    {
        var query = _context.EventActivities
            .Include(a => a.EventFunction)
            .Include(a => a.Participants)
            .Include(a => a.VolunteerOpportunities)
            .AsQueryable();

        if (eventId.HasValue)
            query = query.Where(a => a.EventFunctionId == eventId.Value);

        if (!string.IsNullOrEmpty(status))
            query = query.Where(a => a.Status == status);

        var activities = await query
            .OrderByDescending(a => a.StartTime)
            .Select(a => new
            {
                a.Id,
                a.EventFunctionId,
                EventName = a.EventFunction != null ? a.EventFunction.Name : "Unknown",
                EventDate = a.EventFunction != null ? a.EventFunction.EventDate : (DateTime?)null,
                a.Name,
                a.Category,
                a.Description,
                a.StartTime,
                a.EndTime,
                a.Status,
                a.ActivityType,
                a.MaxParticipants,
                CurrentParticipants = a.Participants.Count(p => p.Status != "Cancelled"),
                VolunteerRolesCount = a.VolunteerOpportunities.Count,
                TotalVolunteersNeeded = a.VolunteerOpportunities.Sum(v => v.NeededCount),
                TotalVolunteersConfirmed = a.VolunteerOpportunities.Sum(v => v.ConfirmedCount)
            })
            .ToListAsync();

        return Ok(activities);
    }

    /// <summary>
    /// Get activity details with participants
    /// </summary>
    [HttpGet("activities/{id:int}")]
    public async Task<IActionResult> GetActivity(int id)
    {
        var activity = await _context.EventActivities
            .Include(a => a.EventFunction)
            .Include(a => a.Participants)
                .ThenInclude(p => p.User)
            .Include(a => a.VolunteerOpportunities)
            .FirstOrDefaultAsync(a => a.Id == id);

        if (activity == null)
            return NotFound(new { message = "Activity not found." });

        return Ok(new
        {
            activity.Id,
            activity.EventFunctionId,
            EventName = activity.EventFunction?.Name,
            activity.Name,
            activity.Category,
            activity.Description,
            activity.StartTime,
            activity.EndTime,
            activity.Status,
            activity.ActivityType,
            activity.MaxParticipants,
            CurrentParticipants = activity.Participants.Count(p => p.Status != "Cancelled"),
            Participants = activity.Participants.Select(p => new
            {
                p.Id,
                p.UserId,
                UserName = p.User != null ? $"{p.User.FirstName} {p.User.LastName}" : "Unknown",
                UserEmail = p.User?.Email,
                StudentId = p.User?.StudentId,
                p.JoinedAt,
                p.Status,
                p.Notes
            }),
            VolunteerOpportunities = activity.VolunteerOpportunities.Select(v => new
            {
                v.Id,
                v.RoleName,
                v.Notes,
                v.NeededCount,
                v.ConfirmedCount,
                v.Status
            })
        });
    }

    /// <summary>
    /// Update activity status
    /// </summary>
    [HttpPatch("activities/{id:int}/status")]
    public async Task<IActionResult> UpdateActivityStatus(int id, [FromBody] UpdateStatusDto dto)
    {
        var activity = await _context.EventActivities.FindAsync(id);
        if (activity == null)
            return NotFound(new { message = "Activity not found." });

        activity.Status = dto.Status;
        await _context.SaveChangesAsync();

        return Ok(new { message = $"Activity status updated to {dto.Status}.", activity.Id, activity.Status });
    }

    /// <summary>
    /// Delete an activity
    /// </summary>
    [HttpDelete("activities/{id:int}")]
    public async Task<IActionResult> DeleteActivity(int id)
    {
        var activity = await _context.EventActivities
            .Include(a => a.Participants)
            .Include(a => a.VolunteerOpportunities)
            .FirstOrDefaultAsync(a => a.Id == id);

        if (activity == null)
            return NotFound(new { message = "Activity not found." });

        _context.EventActivities.Remove(activity);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Activity {ActivityId} deleted by admin", id);
        return Ok(new { message = "Activity deleted successfully." });
    }

    #endregion

    #region Volunteer Management

    /// <summary>
    /// Get all volunteer opportunities across all events
    /// </summary>
    [HttpGet("volunteers")]
    public async Task<IActionResult> GetAllVolunteerOpportunities([FromQuery] string? status)
    {
        var query = _context.EventVolunteerOpportunities
            .Include(v => v.EventActivity)
                .ThenInclude(a => a!.EventFunction)
            .AsQueryable();

        if (!string.IsNullOrEmpty(status))
            query = query.Where(v => v.Status == status);

        var volunteers = await query
            .OrderByDescending(v => v.CreatedAt)
            .Select(v => new
            {
                v.Id,
                v.EventActivityId,
                ActivityName = v.EventActivity != null ? v.EventActivity.Name : "Unknown",
                EventId = v.EventActivity != null ? v.EventActivity.EventFunctionId : 0,
                EventName = v.EventActivity != null && v.EventActivity.EventFunction != null
                    ? v.EventActivity.EventFunction.Name : "Unknown",
                EventDate = v.EventActivity != null && v.EventActivity.EventFunction != null
                    ? v.EventActivity.EventFunction.EventDate : (DateTime?)null,
                v.RoleName,
                v.Notes,
                v.NeededCount,
                v.ConfirmedCount,
                v.Status,
                v.CreatedAt,
                AvailableSlots = v.NeededCount - v.ConfirmedCount
            })
            .ToListAsync();

        return Ok(volunteers);
    }

    /// <summary>
    /// Update volunteer opportunity status
    /// </summary>
    [HttpPatch("volunteers/{id:int}/status")]
    public async Task<IActionResult> UpdateVolunteerStatus(int id, [FromBody] UpdateVolunteerStatusDto dto)
    {
        var opportunity = await _context.EventVolunteerOpportunities.FindAsync(id);
        if (opportunity == null)
            return NotFound(new { message = "Volunteer opportunity not found." });

        opportunity.Status = dto.Status;
        await _context.SaveChangesAsync();

        return Ok(new { message = $"Volunteer opportunity status updated to {dto.Status}." });
    }

    /// <summary>
    /// Update volunteer opportunity counts
    /// </summary>
    [HttpPatch("volunteers/{id:int}")]
    public async Task<IActionResult> UpdateVolunteerOpportunity(int id, [FromBody] UpdateVolunteerDto dto)
    {
        var opportunity = await _context.EventVolunteerOpportunities.FindAsync(id);
        if (opportunity == null)
            return NotFound(new { message = "Volunteer opportunity not found." });

        if (dto.NeededCount.HasValue)
            opportunity.NeededCount = dto.NeededCount.Value;
        if (dto.ConfirmedCount.HasValue)
            opportunity.ConfirmedCount = dto.ConfirmedCount.Value;
        if (!string.IsNullOrEmpty(dto.Status))
            opportunity.Status = dto.Status;

        await _context.SaveChangesAsync();

        return Ok(new { message = "Volunteer opportunity updated.", opportunity.Id });
    }

    /// <summary>
    /// Delete a volunteer opportunity
    /// </summary>
    [HttpDelete("volunteers/{id:int}")]
    public async Task<IActionResult> DeleteVolunteerOpportunity(int id)
    {
        var opportunity = await _context.EventVolunteerOpportunities.FindAsync(id);
        if (opportunity == null)
            return NotFound(new { message = "Volunteer opportunity not found." });

        _context.EventVolunteerOpportunities.Remove(opportunity);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Volunteer opportunity {OpportunityId} deleted by admin", id);
        return Ok(new { message = "Volunteer opportunity deleted successfully." });
    }

    /// <summary>
    /// Get volunteer summary stats
    /// </summary>
    [HttpGet("volunteers/summary")]
    public async Task<IActionResult> GetVolunteerSummary()
    {
        var totalOpportunities = await _context.EventVolunteerOpportunities.CountAsync();
        var openOpportunities = await _context.EventVolunteerOpportunities
            .CountAsync(v => v.Status == VolunteerOpportunityStatus.Open);
        var totalNeeded = await _context.EventVolunteerOpportunities.SumAsync(v => v.NeededCount);
        var totalConfirmed = await _context.EventVolunteerOpportunities.SumAsync(v => v.ConfirmedCount);

        return Ok(new
        {
            totalOpportunities,
            openOpportunities,
            totalNeeded,
            totalConfirmed,
            fillRate = totalNeeded > 0 ? Math.Round((double)totalConfirmed / totalNeeded * 100, 1) : 0
        });
    }

    #endregion
}

public class ToggleVisibilityDto
{
    public bool IsPublic { get; set; }
}

public class ToggleFeaturedDto
{
    public bool IsFeatured { get; set; }
}

public class ToggleHomePageDto
{
    public bool ShowOnHomePage { get; set; }
}

public class UpdateStatusDto
{
    public string Status { get; set; } = string.Empty;
}

public class UpdateVolunteerStatusDto
{
    public string Status { get; set; } = string.Empty;
}

public class UpdateVolunteerDto
{
    public int? NeededCount { get; set; }
    public int? ConfirmedCount { get; set; }
    public string? Status { get; set; }
}
