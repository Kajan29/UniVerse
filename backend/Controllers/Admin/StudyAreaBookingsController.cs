using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.Notifications;
using UniVerse.Api.DTOs.StudyArea;
using UniVerse.Api.Models;
using UniVerse.Api.Services.Email;
using UniVerse.Api.Services.Notifications;

namespace UniVerse.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/study-area-bookings")]
[Authorize(Roles = "admin,superadmin")]
public class StudyAreaBookingsController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IEmailService _emailService;
    private readonly INotificationService _notificationService;
    private readonly ILogger<StudyAreaBookingsController> _logger;

    public StudyAreaBookingsController(
        AppDbContext context,
        IEmailService emailService,
        INotificationService notificationService,
        ILogger<StudyAreaBookingsController> logger)
    {
        _context = context;
        _emailService = emailService;
        _notificationService = notificationService;
        _logger = logger;
    }

    [HttpGet("summary")]
    public async Task<ActionResult<StudyAreaAdminBookingSummaryDto>> GetSummary()
    {
        var now = DateTime.UtcNow;

        var total = await _context.StudySeatBookings.CountAsync();
        var upcoming = await _context.StudySeatBookings.CountAsync(item =>
            item.Status == StudySeatBookingStatus.Confirmed && item.StartTimeUtc > now);
        var activeNow = await _context.StudySeatBookings.CountAsync(item =>
            item.Status == StudySeatBookingStatus.Confirmed && item.StartTimeUtc <= now && now < item.EndTimeUtc);
        var cancelled = await _context.StudySeatBookings.CountAsync(item => item.Status == StudySeatBookingStatus.Cancelled);
        var pendingReports = await _context.StudySeatBookingReports.CountAsync(item => item.Status == StudySeatBookingReportStatus.Pending);

        return Ok(new StudyAreaAdminBookingSummaryDto
        {
            TotalBookings = total,
            UpcomingBookings = upcoming,
            ActiveNowBookings = activeNow,
            CancelledBookings = cancelled,
            PendingReportsCount = pendingReports,
        });
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<StudySeatBookingDto>>> GetBookings()
    {
        var bookings = await _context.StudySeatBookings
            .AsNoTracking()
            .Include(item => item.StudyRoomLayout)
            .Include(item => item.BookedByUser)
            .OrderByDescending(item => item.StartTimeUtc)
            .Take(300)
            .ToListAsync();

        return Ok(bookings.Select(item => new StudySeatBookingDto
        {
            Id = item.Id,
            RoomId = item.StudyRoomLayoutId,
            RoomName = item.StudyRoomLayout?.Name ?? "Unknown Room",
            ChairId = item.ChairId,
            ChairLabel = item.ChairLabel,
            BookedByUserId = item.BookedByUserId,
            BookedByName = BuildUserName(item.BookedByUser?.FirstName, item.BookedByUser?.LastName),
            StartTimeUtc = item.StartTimeUtc,
            EndTimeUtc = item.EndTimeUtc,
            Status = item.Status,
            CreatedAtUtc = item.CreatedAtUtc,
        }));
    }

    [HttpPatch("{bookingId:int}/status")]
    public async Task<ActionResult<StudySeatBookingDto>> UpdateStatus(int bookingId, [FromBody] UpdateStudySeatBookingStatusDto dto)
    {
        var normalizedStatus = dto.Status.Trim().ToLowerInvariant();
        if (normalizedStatus != StudySeatBookingStatus.Confirmed && normalizedStatus != StudySeatBookingStatus.Cancelled)
        {
            return BadRequest(new { message = "Status must be either confirmed or cancelled." });
        }

        var booking = await _context.StudySeatBookings
            .Include(item => item.StudyRoomLayout)
            .Include(item => item.BookedByUser)
            .FirstOrDefaultAsync(item => item.Id == bookingId);

        if (booking == null)
        {
            return NotFound(new { message = "Booking not found." });
        }

        var previousStatus = booking.Status;
        if (string.Equals(previousStatus, normalizedStatus, StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { message = "Booking already has this status." });
        }

        if (string.Equals(previousStatus, StudySeatBookingStatus.Cancelled, StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { message = "Cancelled bookings cannot be modified." });
        }

        booking.Status = normalizedStatus;
        await _context.SaveChangesAsync();

        if (booking.BookedByUser != null)
        {
            if (string.Equals(normalizedStatus, StudySeatBookingStatus.Confirmed, StringComparison.OrdinalIgnoreCase))
            {
                await SendBookingConfirmedNotificationsAsync(booking);
            }
            else if (string.Equals(normalizedStatus, StudySeatBookingStatus.Cancelled, StringComparison.OrdinalIgnoreCase))
            {
                await SendBookingCancelledNotificationsAsync(booking);
            }
        }

        return Ok(new StudySeatBookingDto
        {
            Id = booking.Id,
            RoomId = booking.StudyRoomLayoutId,
            RoomName = booking.StudyRoomLayout?.Name ?? "Unknown Room",
            ChairId = booking.ChairId,
            ChairLabel = booking.ChairLabel,
            BookedByUserId = booking.BookedByUserId,
            BookedByName = BuildUserName(booking.BookedByUser?.FirstName, booking.BookedByUser?.LastName),
            StartTimeUtc = booking.StartTimeUtc,
            EndTimeUtc = booking.EndTimeUtc,
            Status = booking.Status,
            CreatedAtUtc = booking.CreatedAtUtc,
        });
    }

    [HttpGet("reports")]
    public async Task<ActionResult<IEnumerable<StudySeatBookingReportDto>>> GetReports([FromQuery] string? status = null)
    {
        var normalizedStatus = string.IsNullOrWhiteSpace(status) ? null : status.Trim().ToLowerInvariant();
        if (normalizedStatus != null
            && normalizedStatus != StudySeatBookingReportStatus.Pending
            && normalizedStatus != StudySeatBookingReportStatus.Reviewed)
        {
            return BadRequest(new { message = "Status must be pending or reviewed." });
        }

        var query = _context.StudySeatBookingReports
            .AsNoTracking()
            .Include(item => item.Booking)
                .ThenInclude(item => item!.StudyRoomLayout)
            .Include(item => item.Booking)
                .ThenInclude(item => item!.BookedByUser)
            .Include(item => item.ReportedByUser)
            .OrderByDescending(item => item.CreatedAtUtc)
            .Take(500)
            .AsQueryable();

        if (normalizedStatus != null)
        {
            query = query.Where(item => item.Status == normalizedStatus);
        }

        var reports = await query.ToListAsync();
        return Ok(reports.Select(MapReport));
    }

    [HttpPatch("reports/{reportId:int}/review")]
    public async Task<ActionResult<StudySeatBookingReportDto>> ReviewReport(int reportId, [FromBody] ReviewStudySeatBookingReportDto dto)
    {
        var action = dto.Action.Trim().ToLowerInvariant();
        if (action != StudySeatBookingReportAdminAction.Dismissed && action != StudySeatBookingReportAdminAction.UserRestricted)
        {
            return BadRequest(new { message = "Action must be dismissed or user-restricted." });
        }

        var report = await _context.StudySeatBookingReports
            .Include(item => item.Booking)
                .ThenInclude(item => item!.StudyRoomLayout)
            .Include(item => item.Booking)
                .ThenInclude(item => item!.BookedByUser)
            .Include(item => item.ReportedByUser)
            .FirstOrDefaultAsync(item => item.Id == reportId);

        if (report == null)
        {
            return NotFound(new { message = "Report not found." });
        }

        if (report.Status == StudySeatBookingReportStatus.Reviewed)
        {
            return Conflict(new { message = "This report has already been reviewed." });
        }

        if (report.Booking == null)
        {
            return BadRequest(new { message = "Report booking record not found." });
        }

        var nowUtc = DateTime.UtcNow;
        var adminId = GetAdminIdOrDefault();
        report.Status = StudySeatBookingReportStatus.Reviewed;
        report.AdminAction = action;
        report.AdminNotes = string.IsNullOrWhiteSpace(dto.AdminNotes) ? null : dto.AdminNotes.Trim();
        report.ReviewedByAdminId = adminId > 0 ? adminId : null;
        report.ReviewedAtUtc = nowUtc;

        if (action == StudySeatBookingReportAdminAction.UserRestricted)
        {
            var restrictHours = dto.RestrictHours ?? 24;
            var reportedUser = report.Booking.BookedByUser;
            if (reportedUser == null)
            {
                return BadRequest(new { message = "Reported user not found for this booking." });
            }

            var restrictionStart = reportedUser.StudyAreaBookingRestrictedUntilUtc.HasValue
                && reportedUser.StudyAreaBookingRestrictedUntilUtc.Value > nowUtc
                    ? reportedUser.StudyAreaBookingRestrictedUntilUtc.Value
                    : nowUtc;

            reportedUser.StudyAreaBookingRestrictedUntilUtc = restrictionStart.AddHours(restrictHours);
            reportedUser.StudyAreaBookingRestrictionReason = report.Reason;
            reportedUser.StudyAreaRestrictionUpdatedAtUtc = nowUtc;

            if (report.Booking.Status == StudySeatBookingStatus.Confirmed
                && report.Booking.StartTimeUtc <= nowUtc
                && nowUtc < report.Booking.EndTimeUtc)
            {
                report.Booking.Status = StudySeatBookingStatus.Cancelled;
            }
        }

        await _context.SaveChangesAsync();

        if (action == StudySeatBookingReportAdminAction.UserRestricted)
        {
            var reportedUser = report.Booking.BookedByUser;
            var durationHours = dto.RestrictHours ?? 24;

            // Send email notification
            if (!string.IsNullOrWhiteSpace(reportedUser?.Email)
                && reportedUser.StudyAreaBookingRestrictedUntilUtc.HasValue)
            {
                try
                {
                    await _emailService.SendStudyAreaRestrictionNotificationAsync(
                        reportedUser.Email,
                        reportedUser.FirstName,
                        report.Reason,
                        durationHours,
                        reportedUser.StudyAreaBookingRestrictedUntilUtc.Value,
                        report.AdminNotes);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to send study area restriction email to user {UserId}", reportedUser.Id);
                }
            }

            // Send real-time notification via SignalR
            if (reportedUser != null)
            {
                try
                {
                    var reasonText = report.Reason switch
                    {
                        StudySeatBookingReportReason.UserNotPresent => "Not present at booked seat",
                        StudySeatBookingReportReason.UserDisruptive => "Disruptive behaviour",
                        _ => "Booking policy violation",
                    };
                    var adminNotes = string.IsNullOrWhiteSpace(report.AdminNotes) ? "" : $" Admin notes: {report.AdminNotes}";
                    var untilText = reportedUser.StudyAreaBookingRestrictedUntilUtc.HasValue
                        ? reportedUser.StudyAreaBookingRestrictedUntilUtc.Value.ToString("MMM dd, yyyy h:mm tt")
                        : $"{durationHours} hours";

                    await _notificationService.NotifyUserAsync(reportedUser.Id, new NotificationMessageDto
                    {
                        Type = "study-area-blocked",
                        Title = "Study Area Booking Restricted",
                        Message = $"Your study area booking access has been restricted until {untilText}. Reason: {reasonText}.{adminNotes} If you believe this is a mistake, please visit the Contact Us page and raise a support ticket for further assistance.",
                        Data = new
                        {
                            restrictedUntilUtc = reportedUser.StudyAreaBookingRestrictedUntilUtc,
                            reason = report.Reason,
                            durationHours,
                        },
                    });
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to send study area restriction notification to user {UserId}", reportedUser.Id);
                }
            }
        }

        return Ok(MapReport(report));
    }

    // ── Restricted Users Management ───────────────────────────────────────

    [HttpGet("restricted-users")]
    public async Task<ActionResult<IEnumerable<RestrictedStudyAreaUserDto>>> GetRestrictedUsers()
    {
        var now = DateTime.UtcNow;

        var users = await _context.Users
            .AsNoTracking()
            .Where(u => u.StudyAreaBookingRestrictedUntilUtc != null && u.StudyAreaBookingRestrictedUntilUtc > now)
            .OrderByDescending(u => u.StudyAreaRestrictionUpdatedAtUtc)
            .Select(u => new RestrictedStudyAreaUserDto
            {
                UserId = u.Id,
                FullName = string.IsNullOrWhiteSpace(u.FirstName + " " + u.LastName)
                    ? "Student"
                    : ((u.FirstName ?? "") + " " + (u.LastName ?? "")).Trim(),
                Email = u.Email,
                StudentId = u.StudentId,
                RestrictionReason = u.StudyAreaBookingRestrictionReason,
                RestrictedUntilUtc = u.StudyAreaBookingRestrictedUntilUtc,
                RestrictionUpdatedAtUtc = u.StudyAreaRestrictionUpdatedAtUtc,
            })
            .ToListAsync();

        return Ok(users);
    }

    [HttpPatch("restricted-users/{userId:int}/unrestrict")]
    public async Task<IActionResult> UnrestrictUser(int userId, [FromBody] UnrestrictStudyAreaUserDto dto)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
        if (user == null)
        {
            return NotFound(new { message = "User not found." });
        }

        if (user.StudyAreaBookingRestrictedUntilUtc == null
            || user.StudyAreaBookingRestrictedUntilUtc <= DateTime.UtcNow)
        {
            return BadRequest(new { message = "This user is not currently restricted." });
        }

        user.StudyAreaBookingRestrictedUntilUtc = null;
        user.StudyAreaBookingRestrictionReason = null;
        user.StudyAreaRestrictionUpdatedAtUtc = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        // Send email notification
        if (!string.IsNullOrWhiteSpace(user.Email))
        {
            try
            {
                await _emailService.SendStudyAreaUnrestrictNotificationAsync(
                    user.Email,
                    user.FirstName ?? "Student",
                    dto.AdminNotes);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to send study area unrestriction email to user {UserId}", user.Id);
            }
        }

        // Send real-time notification via SignalR
        try
        {
            var adminNotes = string.IsNullOrWhiteSpace(dto.AdminNotes) ? "" : $" Note: {dto.AdminNotes}";
            await _notificationService.NotifyUserAsync(user.Id, new NotificationMessageDto
            {
                Type = "study-area-unblocked",
                Title = "Study Area Access Restored",
                Message = $"Your study area booking restriction has been lifted. You can now book study seats again.{adminNotes}",
                Data = new { userId = user.Id },
            });
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to send study area unrestriction notification to user {UserId}", user.Id);
        }

        return Ok(new { message = "User has been unrestricted successfully." });
    }

    private static string BuildUserName(string? firstName, string? lastName)
    {
        var fullName = string.Join(' ', new[] { firstName, lastName }.Where(value => !string.IsNullOrWhiteSpace(value)));
        return string.IsNullOrWhiteSpace(fullName) ? "Student" : fullName;
    }

    private static StudySeatBookingReportDto MapReport(StudySeatBookingReport report)
    {
        var booking = report.Booking;

        return new StudySeatBookingReportDto
        {
            Id = report.Id,
            BookingId = report.BookingId,
            ReportedByUserId = report.ReportedByUserId,
            ReportedByName = BuildUserName(report.ReportedByUser?.FirstName, report.ReportedByUser?.LastName),
            ReportedUserId = booking?.BookedByUserId ?? 0,
            ReportedUserName = BuildUserName(booking?.BookedByUser?.FirstName, booking?.BookedByUser?.LastName),
            RoomId = booking?.StudyRoomLayoutId ?? 0,
            RoomName = booking?.StudyRoomLayout?.Name ?? "Unknown Room",
            ChairId = booking?.ChairId ?? string.Empty,
            ChairLabel = booking?.ChairLabel ?? string.Empty,
            Reason = report.Reason,
            Details = report.Details,
            Status = report.Status,
            AdminAction = report.AdminAction,
            AdminNotes = report.AdminNotes,
            ReviewedByAdminId = report.ReviewedByAdminId,
            ReviewedAtUtc = report.ReviewedAtUtc,
            CreatedAtUtc = report.CreatedAtUtc,
        };
    }

    private int GetAdminIdOrDefault()
    {
        var sub = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? User.FindFirst("sub")?.Value
            ?? User.FindFirst("userId")?.Value;

        return int.TryParse(sub, out var adminId) ? adminId : 0;
    }

    private async Task SendBookingConfirmedNotificationsAsync(StudySeatBooking booking)
    {
        var user = booking.BookedByUser;
        if (user == null)
        {
            return;
        }

        try
        {
            await _notificationService.NotifyUserAsync(user.Id, new NotificationMessageDto
            {
                Type = "study-area-booking-confirmed",
                Title = "Booking Confirmed",
                Message = $"Your booking for {booking.ChairLabel} in {booking.StudyRoomLayout?.Name ?? "study room"} is confirmed.",
                Data = new
                {
                    bookingId = booking.Id,
                    roomName = booking.StudyRoomLayout?.Name,
                    chairLabel = booking.ChairLabel,
                    startTimeUtc = booking.StartTimeUtc,
                    endTimeUtc = booking.EndTimeUtc,
                    status = booking.Status,
                },
            });
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to send study area booking confirmation notification to user {UserId}", user.Id);
        }

        if (string.IsNullOrWhiteSpace(user.Email))
        {
            return;
        }

        try
        {
            var roomName = booking.StudyRoomLayout?.Name ?? "Study Room";
            var startText = booking.StartTimeUtc.ToString("MMMM dd, yyyy 'at' HH:mm 'UTC'");
            var endText = booking.EndTimeUtc.ToString("HH:mm 'UTC'");
            var firstName = string.IsNullOrWhiteSpace(user.FirstName) ? "Student" : user.FirstName;

            var body = $@"
                <p>Hello <strong>{firstName}</strong>,</p>
                <p>Your study area booking has been <strong>confirmed</strong> by the admin team.</p>
                <p>
                    <strong>Room:</strong> {roomName}<br/>
                    <strong>Chair:</strong> {booking.ChairLabel}<br/>
                    <strong>Date & Time:</strong> {startText} - {endText}
                </p>
                <p>Thank you for using UniVerse.</p>";

            await _emailService.SendNotificationEmailAsync(
                user.Email,
                "UniVerse - Your Booking Is Confirmed",
                body);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to send study area booking confirmation email to user {UserId}", user.Id);
        }
    }

    private async Task SendBookingCancelledNotificationsAsync(StudySeatBooking booking)
    {
        var user = booking.BookedByUser;
        if (user == null)
        {
            return;
        }

        try
        {
            await _notificationService.NotifyUserAsync(user.Id, new NotificationMessageDto
            {
                Type = "study-area-booking-cancelled",
                Title = "Booking Cancelled",
                Message = $"Your booking for {booking.ChairLabel} in {booking.StudyRoomLayout?.Name ?? "study room"} was cancelled by admin.",
                Data = new
                {
                    bookingId = booking.Id,
                    roomName = booking.StudyRoomLayout?.Name,
                    chairLabel = booking.ChairLabel,
                    startTimeUtc = booking.StartTimeUtc,
                    endTimeUtc = booking.EndTimeUtc,
                    status = booking.Status,
                },
            });
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to send study area booking cancellation notification to user {UserId}", user.Id);
        }
    }
}
