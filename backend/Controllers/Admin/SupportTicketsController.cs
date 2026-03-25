using System.Net;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.Notifications;
using UniVerse.Api.DTOs.SupportTickets;
using UniVerse.Api.Models;
using UniVerse.Api.Services.Email;
using UniVerse.Api.Services.Notifications;
using UniVerse.Api.Services.SupportTickets;

namespace UniVerse.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/support-tickets")]
[Authorize(Roles = "admin,superadmin")]
public class SupportTicketsController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IEmailService _emailService;
    private readonly IAiSupportTicketResponseService _aiSupportTicketResponseService;
    private readonly INotificationService _notificationService;
    private readonly ILogger<SupportTicketsController> _logger;

    public SupportTicketsController(
        AppDbContext context,
        IEmailService emailService,
        IAiSupportTicketResponseService aiSupportTicketResponseService,
        INotificationService notificationService,
        ILogger<SupportTicketsController> logger)
    {
        _context = context;
        _emailService = emailService;
        _aiSupportTicketResponseService = aiSupportTicketResponseService;
        _notificationService = notificationService;
        _logger = logger;
    }

    [HttpPost("{ticketId:int}/generate-response")]
    public async Task<ActionResult<SupportTicketAiResponseDto>> GenerateAiResponse(
        int ticketId,
        [FromBody] GenerateSupportTicketResponseDto? dto,
        CancellationToken cancellationToken)
    {
        var ticket = await _context.SupportTickets
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.Id == ticketId, cancellationToken);

        if (ticket == null)
        {
            return NotFound(new { message = "Support ticket not found." });
        }

        try
        {
            var suggestedResponse = await _aiSupportTicketResponseService.GenerateReplyAsync(
                ticket,
                dto?.Tone,
                dto?.ExtraContext,
                cancellationToken);

            return Ok(new SupportTicketAiResponseDto
            {
                SuggestedResponse = suggestedResponse,
                Model = "gemini-1.5-flash"
            });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to generate AI support response for ticket {TicketId}", ticketId);
            return StatusCode(StatusCodes.Status500InternalServerError, new { message = "Failed to generate AI response." });
        }
    }

    [HttpGet("summary")]
    public async Task<ActionResult<SupportTicketAdminSummaryDto>> GetSummary()
    {
        return Ok(new SupportTicketAdminSummaryDto
        {
            TotalTickets = await _context.SupportTickets.CountAsync(),
            OpenTickets = await _context.SupportTickets.CountAsync(item => item.Status == SupportTicketStatuses.Open),
            InProgressTickets = await _context.SupportTickets.CountAsync(item => item.Status == SupportTicketStatuses.InProgress),
            ResolvedTickets = await _context.SupportTickets.CountAsync(item => item.Status == SupportTicketStatuses.Resolved),
            ClosedTickets = await _context.SupportTickets.CountAsync(item => item.Status == SupportTicketStatuses.Closed),
            UrgentTickets = await _context.SupportTickets.CountAsync(item => item.Priority == SupportTicketPriorities.Urgent),
            UnassignedTickets = await _context.SupportTickets.CountAsync(item => item.AssignedAdminId == null),
        });
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<SupportTicketDto>>> GetTickets(
        [FromQuery] string? status = null,
        [FromQuery] string? priority = null,
        [FromQuery] string? category = null,
        [FromQuery] string? search = null)
    {
        var query = _context.SupportTickets
            .AsNoTracking()
            .Include(item => item.AssignedAdmin)
            .Include(item => item.UpdatedByAdmin)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status))
        {
            var normalizedStatus = NormalizeStatus(status);
            if (normalizedStatus == null)
            {
                return BadRequest(new { message = "Invalid ticket status filter." });
            }

            query = query.Where(item => item.Status == normalizedStatus);
        }

        if (!string.IsNullOrWhiteSpace(priority))
        {
            var normalizedPriority = NormalizePriority(priority);
            if (normalizedPriority == null)
            {
                return BadRequest(new { message = "Invalid ticket priority filter." });
            }

            query = query.Where(item => item.Priority == normalizedPriority);
        }

        if (!string.IsNullOrWhiteSpace(category))
        {
            var normalizedCategory = NormalizeCategory(category);
            if (normalizedCategory == null)
            {
                return BadRequest(new { message = "Invalid ticket category filter." });
            }

            query = query.Where(item => item.Category == normalizedCategory);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(item =>
                item.TicketCode.Contains(term) ||
                item.Subject.Contains(term) ||
                item.RequesterName.Contains(term) ||
                item.RequesterEmail.Contains(term));
        }

        var tickets = await query
            .OrderByDescending(item => item.UpdatedAtUtc)
            .Take(250)
            .ToListAsync();
        return Ok(tickets.Select(MapTicket));
    }

    [HttpPatch("{ticketId:int}")]
    public async Task<ActionResult<SupportTicketDto>> UpdateTicket(int ticketId, [FromBody] UpdateSupportTicketAdminDto dto)
    {
        var ticket = await _context.SupportTickets
            .Include(item => item.AssignedAdmin)
            .Include(item => item.UpdatedByAdmin)
            .FirstOrDefaultAsync(item => item.Id == ticketId);

        if (ticket == null)
        {
            return NotFound(new { message = "Support ticket not found." });
        }

        var nextStatus = string.IsNullOrWhiteSpace(dto.Status) ? ticket.Status : NormalizeStatus(dto.Status);
        if (nextStatus == null)
        {
            return BadRequest(new { message = "Invalid ticket status." });
        }

        var nextPriority = string.IsNullOrWhiteSpace(dto.Priority) ? ticket.Priority : NormalizePriority(dto.Priority);
        if (nextPriority == null)
        {
            return BadRequest(new { message = "Invalid ticket priority." });
        }

        var adminResponse = string.IsNullOrWhiteSpace(dto.AdminResponse) ? null : dto.AdminResponse.Trim();
        var resolutionSummary = string.IsNullOrWhiteSpace(dto.ResolutionSummary) ? null : dto.ResolutionSummary.Trim();

        if ((nextStatus == SupportTicketStatuses.Resolved || nextStatus == SupportTicketStatuses.Closed)
            && string.IsNullOrWhiteSpace(resolutionSummary)
            && string.IsNullOrWhiteSpace(ticket.ResolutionSummary))
        {
            return BadRequest(new { message = "Please add a resolution summary before resolving or closing the ticket." });
        }

        var adminId = GetAdminIdOrDefault();
        var admin = adminId > 0
            ? await _context.Admins.AsNoTracking().FirstOrDefaultAsync(item => item.Id == adminId)
            : null;

        var nowUtc = DateTime.UtcNow;
        var hadAdminResponse = !string.IsNullOrWhiteSpace(ticket.AdminResponse);
        var statusChanged = !string.Equals(ticket.Status, nextStatus, StringComparison.OrdinalIgnoreCase);
        var responseChanged = !string.Equals(ticket.AdminResponse ?? string.Empty, adminResponse ?? string.Empty, StringComparison.Ordinal);
        var resolutionChanged = !string.Equals(ticket.ResolutionSummary ?? string.Empty, resolutionSummary ?? string.Empty, StringComparison.Ordinal);

        ticket.Status = nextStatus;
        ticket.Priority = nextPriority;
        ticket.AdminResponse = adminResponse ?? ticket.AdminResponse;
        ticket.ResolutionSummary = resolutionSummary ?? ticket.ResolutionSummary;
        ticket.UpdatedByAdminId = adminId > 0 ? adminId : null;
        ticket.UpdatedAtUtc = nowUtc;

        if ((dto.AssignToMe || responseChanged || statusChanged || resolutionChanged) && adminId > 0 && ticket.AssignedAdminId == null)
        {
            ticket.AssignedAdminId = adminId;
            ticket.AssignedAtUtc = nowUtc;
        }

        if (!hadAdminResponse && !string.IsNullOrWhiteSpace(ticket.AdminResponse))
        {
            ticket.FirstRespondedAtUtc = nowUtc;
        }

        if (ticket.Status == SupportTicketStatuses.Resolved)
        {
            ticket.ResolvedAtUtc ??= nowUtc;
            ticket.ClosedAtUtc = null;
        }
        else if (ticket.Status == SupportTicketStatuses.Closed)
        {
            ticket.ResolvedAtUtc ??= nowUtc;
            ticket.ClosedAtUtc ??= nowUtc;
        }
        else
        {
            ticket.ResolvedAtUtc = null;
            ticket.ClosedAtUtc = null;
        }

        await _context.SaveChangesAsync();

        ticket.AssignedAdmin = ticket.AssignedAdminId.HasValue
            ? await _context.Admins.AsNoTracking().FirstOrDefaultAsync(item => item.Id == ticket.AssignedAdminId.Value)
            : null;
        ticket.UpdatedByAdmin = admin;

        if (statusChanged || responseChanged || resolutionChanged)
        {
            await NotifyRequesterUpdatedAsync(ticket, admin);
            await PublishTicketUpdatedNotificationAsync(ticket, admin);
        }

        return Ok(MapTicket(ticket));
    }

    private async Task PublishTicketUpdatedNotificationAsync(SupportTicket ticket, Models.Authentication.Admin? admin)
    {
        try
        {
            var adminName = admin == null ? "UniVerse support team" : BuildUserName(admin.FirstName, admin.LastName);

            await _notificationService.NotifyAdminsAsync(new NotificationMessageDto
            {
                Type = "support-ticket-updated-admin",
                Title = "Support ticket updated",
                Message = $"{ticket.TicketCode} is now {FormatLabel(ticket.Status)}",
                Data = new
                {
                    ticket.Id,
                    ticket.TicketCode,
                    ticket.Status,
                    ticket.Priority,
                    ticket.UpdatedAtUtc,
                    UpdatedBy = adminName
                }
            });

            if (ticket.UserId.HasValue)
            {
                await _notificationService.NotifyUserAsync(ticket.UserId.Value, new NotificationMessageDto
                {
                    Type = "support-ticket-updated",
                    Title = "Support ticket updated",
                    Message = $"{ticket.TicketCode} updated: {FormatLabel(ticket.Status)}",
                    Data = new
                    {
                        ticket.Id,
                        ticket.TicketCode,
                        ticket.Status,
                        ticket.Priority,
                        ticket.AdminResponse,
                        ticket.ResolutionSummary,
                        ticket.UpdatedAtUtc,
                        UpdatedBy = adminName
                    }
                });
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to publish support ticket update notifications for {TicketCode}", ticket.TicketCode);
        }
    }

    private async Task NotifyRequesterUpdatedAsync(SupportTicket ticket, Models.Authentication.Admin? admin)
    {
        try
        {
            var adminName = admin == null ? "UniVerse support team" : BuildUserName(admin.FirstName, admin.LastName);
            var body = $@"
                <p>Hi {WebUtility.HtmlEncode(ticket.RequesterName)},</p>
                <p>Your support ticket <strong>{WebUtility.HtmlEncode(ticket.TicketCode)}</strong> has been updated by {WebUtility.HtmlEncode(adminName)}.</p>
                <p><strong>Status:</strong> {WebUtility.HtmlEncode(FormatLabel(ticket.Status))}<br/>
                <strong>Priority:</strong> {WebUtility.HtmlEncode(FormatLabel(ticket.Priority))}</p>
                {(string.IsNullOrWhiteSpace(ticket.AdminResponse) ? "" : $"<p><strong>Admin response:</strong><br/>{WebUtility.HtmlEncode(ticket.AdminResponse).Replace("\n", "<br/>")}</p>")}
                {(string.IsNullOrWhiteSpace(ticket.ResolutionSummary) ? "" : $"<p><strong>Resolution summary:</strong><br/>{WebUtility.HtmlEncode(ticket.ResolutionSummary).Replace("\n", "<br/>")}</p>")}
                <p>You can log in to UniVerse to review the latest ticket progress.</p>";

            await _emailService.SendNotificationEmailAsync(
                ticket.RequesterEmail,
                $"UniVerse Support Ticket Update: {ticket.TicketCode}",
                body);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send support ticket update email for {TicketCode}", ticket.TicketCode);
        }
    }

    private static string? NormalizeStatus(string value)
    {
        var normalized = value.Trim().ToLowerInvariant();
        return SupportTicketStatuses.IsValid(normalized) ? normalized : null;
    }

    private static string? NormalizePriority(string value)
    {
        var normalized = value.Trim().ToLowerInvariant();
        return SupportTicketPriorities.IsValid(normalized) ? normalized : null;
    }

    private static string? NormalizeCategory(string value)
    {
        var normalized = value.Trim().ToLowerInvariant();
        return SupportTicketCategories.IsValid(normalized) ? normalized : null;
    }

    private int GetAdminIdOrDefault()
    {
        var sub = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? User.FindFirst("sub")?.Value
            ?? User.FindFirst("userId")?.Value;

        return int.TryParse(sub, out var adminId) ? adminId : 0;
    }

    private static string BuildUserName(string? firstName, string? lastName)
    {
        var fullName = string.Join(' ', new[] { firstName, lastName }.Where(value => !string.IsNullOrWhiteSpace(value)));
        return string.IsNullOrWhiteSpace(fullName) ? string.Empty : fullName;
    }

    private static string FormatLabel(string value)
    {
        return string.Join(' ', value
            .Split('-', StringSplitOptions.RemoveEmptyEntries)
            .Select(part => char.ToUpperInvariant(part[0]) + part[1..]));
    }

    private static SupportTicketDto MapTicket(SupportTicket ticket)
    {
        return new SupportTicketDto
        {
            Id = ticket.Id,
            TicketCode = ticket.TicketCode,
            UserId = ticket.UserId,
            RequesterName = ticket.RequesterName,
            RequesterEmail = ticket.RequesterEmail,
            RequesterPhoneNumber = ticket.RequesterPhoneNumber,
            Subject = ticket.Subject,
            Category = ticket.Category,
            Priority = ticket.Priority,
            Description = ticket.Description,
            Status = ticket.Status,
            Source = ticket.Source,
            AdminResponse = ticket.AdminResponse,
            ResolutionSummary = ticket.ResolutionSummary,
            AssignedAdminId = ticket.AssignedAdminId,
            AssignedAdminName = BuildUserName(ticket.AssignedAdmin?.FirstName, ticket.AssignedAdmin?.LastName),
            UpdatedByAdminId = ticket.UpdatedByAdminId,
            UpdatedByAdminName = BuildUserName(ticket.UpdatedByAdmin?.FirstName, ticket.UpdatedByAdmin?.LastName),
            AssignedAtUtc = ticket.AssignedAtUtc,
            FirstRespondedAtUtc = ticket.FirstRespondedAtUtc,
            ResolvedAtUtc = ticket.ResolvedAtUtc,
            ClosedAtUtc = ticket.ClosedAtUtc,
            CreatedAtUtc = ticket.CreatedAtUtc,
            UpdatedAtUtc = ticket.UpdatedAtUtc,
        };
    }
}
