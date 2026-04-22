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
using UniVerse.Api.Services.Media;
using UniVerse.Api.Services.Notifications;
using UniVerse.Api.Services.SupportTickets;

namespace UniVerse.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/support-tickets")]
[Authorize(Roles = "admin,superadmin,support-agent")]
public class SupportTicketsController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IEmailService _emailService;
    private readonly IAiSupportTicketResponseService _aiSupportTicketResponseService;
    private readonly INotificationService _notificationService;
    private readonly ILogger<SupportTicketsController> _logger;
    private readonly ICloudinaryMediaService _cloudinaryMediaService;

    private const long MaxAttachmentBytes = 10 * 1024 * 1024;
    private static readonly string[] AllowedAttachmentExtensions = [".jpg", ".jpeg", ".png", ".webp", ".gif"];
    private static readonly string[] AllowedAttachmentContentTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];

    public SupportTicketsController(
        AppDbContext context,
        IEmailService emailService,
        IAiSupportTicketResponseService aiSupportTicketResponseService,
        ICloudinaryMediaService cloudinaryMediaService,
        INotificationService notificationService,
        ILogger<SupportTicketsController> logger)
    {
        _context = context;
        _emailService = emailService;
        _aiSupportTicketResponseService = aiSupportTicketResponseService;
        _cloudinaryMediaService = cloudinaryMediaService;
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
        await EscalateOverdueTicketsAsync();

        return Ok(new SupportTicketAdminSummaryDto
        {
            TotalTickets = await _context.SupportTickets.CountAsync(),
            OpenTickets = await _context.SupportTickets.CountAsync(item => item.Status == SupportTicketStatuses.Open),
            InProgressTickets = await _context.SupportTickets.CountAsync(item => item.Status == SupportTicketStatuses.InProgress),
            ResolvedTickets = await _context.SupportTickets.CountAsync(item => item.Status == SupportTicketStatuses.Resolved),
            ClosedTickets = await _context.SupportTickets.CountAsync(item => item.Status == SupportTicketStatuses.Closed),
            UrgentTickets = await _context.SupportTickets.CountAsync(item => item.Priority == SupportTicketPriorities.Urgent),
            UnassignedTickets = await _context.SupportTickets.CountAsync(item => item.AssignedAdminId == null),
            EscalatedTickets = await _context.SupportTickets.CountAsync(item => item.IsEscalated || item.Status == SupportTicketStatuses.Escalated),
            PendingTickets = await _context.SupportTickets.CountAsync(item => item.Status == SupportTicketStatuses.Open
                || item.Status == SupportTicketStatuses.InProgress
                || item.Status == SupportTicketStatuses.Escalated),
        });
    }

    [HttpGet("analytics")]
    public async Task<ActionResult<SupportTicketAnalyticsDto>> GetAnalytics()
    {
        var todayUtc = DateTime.UtcNow.Date;
        var tomorrowUtc = todayUtc.AddDays(1);

        var common = await _context.SupportTickets
            .AsNoTracking()
            .Where(item => item.CreatedAtUtc >= todayUtc)
            .GroupBy(item => item.Category)
            .Select(group => new SupportTicketAnalyticsItemDto
            {
                Category = group.Key,
                Count = group.Count()
            })
            .OrderByDescending(item => item.Count)
            .Take(5)
            .ToListAsync();

        return Ok(new SupportTicketAnalyticsDto
        {
            TotalToday = await _context.SupportTickets.CountAsync(item => item.CreatedAtUtc >= todayUtc && item.CreatedAtUtc < tomorrowUtc),
            ResolvedToday = await _context.SupportTickets.CountAsync(item => item.ResolvedAtUtc.HasValue
                && item.ResolvedAtUtc.Value >= todayUtc
                && item.ResolvedAtUtc.Value < tomorrowUtc),
            PendingNow = await _context.SupportTickets.CountAsync(item => item.Status == SupportTicketStatuses.Open
                || item.Status == SupportTicketStatuses.InProgress
                || item.Status == SupportTicketStatuses.Escalated),
            CommonIssueTypes = common,
        });
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<SupportTicketDto>>> GetTickets(
        [FromQuery] string? status = null,
        [FromQuery] string? priority = null,
        [FromQuery] string? category = null,
        [FromQuery] string? search = null,
        [FromQuery] string? tag = null)
    {
        await EscalateOverdueTicketsAsync();

        var query = _context.SupportTickets
            .AsNoTracking()
            .Include(item => item.AssignedAdmin)
            .Include(item => item.UpdatedByAdmin)
            .Include(item => item.Messages.OrderBy(m => m.CreatedAtUtc))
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

        if (!string.IsNullOrWhiteSpace(tag))
        {
            var normalizedTag = tag.Trim().ToLowerInvariant();
            query = query.Where(item => item.TagsCsv != null && item.TagsCsv.ToLower().Contains(normalizedTag));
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

        return Ok(tickets.Select(item => MapTicket(item, includeInternalMessages: true)));
    }

    [HttpGet("{ticketId:int}/messages")]
    public async Task<ActionResult<IEnumerable<SupportTicketMessageDto>>> GetMessages(int ticketId)
    {
        var messages = await _context.SupportTicketMessages
            .AsNoTracking()
            .Where(item => item.TicketId == ticketId)
            .OrderBy(item => item.CreatedAtUtc)
            .Select(item => MapMessage(item))
            .ToListAsync();

        return Ok(messages);
    }

    [HttpPost("{ticketId:int}/messages")]
    [Consumes("application/json")]
    public async Task<ActionResult<SupportTicketMessageDto>> AddAdminMessage(int ticketId, [FromBody] AddSupportTicketMessageDto dto)
    {
        return await AddAdminMessageCoreAsync(ticketId, dto.Message, dto.IsInternalNote, null, CancellationToken.None);
    }

    [HttpPost("{ticketId:int}/messages")]
    [Consumes("multipart/form-data")]
    public async Task<ActionResult<SupportTicketMessageDto>> AddAdminMessageWithAttachment(int ticketId, [FromForm] AddSupportTicketMessageFormDto dto, CancellationToken cancellationToken)
    {
        return await AddAdminMessageCoreAsync(ticketId, dto.Message, dto.IsInternalNote, dto.Attachment, cancellationToken);
    }

    private async Task<ActionResult<SupportTicketMessageDto>> AddAdminMessageCoreAsync(int ticketId, string messageText, bool isInternalNote, IFormFile? attachment, CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(new { message = "Validation failed" });
        }

        if (attachment != null)
        {
            var attachmentValidationError = ValidateImageAttachment(attachment);
            if (attachmentValidationError != null)
            {
                return BadRequest(new { message = attachmentValidationError });
            }
        }

        var ticket = await _context.SupportTickets.FirstOrDefaultAsync(item => item.Id == ticketId, cancellationToken);
        if (ticket == null)
        {
            return NotFound(new { message = "Support ticket not found." });
        }

        string? attachmentImageUrl = null;
        string? attachmentImagePublicId = null;

        if (attachment != null)
        {
            try
            {
                var uploadResult = await _cloudinaryMediaService.UploadSupportTicketImageAsync(attachment, cancellationToken);
                attachmentImageUrl = uploadResult.SecureUrl;
                attachmentImagePublicId = uploadResult.PublicId;
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        var adminId = GetAdminIdOrDefault();
        var admin = adminId > 0
            ? await _context.Admins.AsNoTracking().FirstOrDefaultAsync(item => item.Id == adminId, cancellationToken)
            : null;

        var senderName = admin == null ? "Support Team" : BuildUserName(admin.FirstName, admin.LastName);
        var nowUtc = DateTime.UtcNow;

        var message = new SupportTicketMessage
        {
            TicketId = ticket.Id,
            AdminId = adminId > 0 ? adminId : null,
            SenderType = SupportTicketMessageSenders.Admin,
            SenderName = string.IsNullOrWhiteSpace(senderName) ? "Support Team" : senderName,
            Message = messageText.Trim(),
            AttachmentImageUrl = attachmentImageUrl,
            AttachmentImagePublicId = attachmentImagePublicId,
            IsInternalNote = isInternalNote,
            CreatedAtUtc = nowUtc,
        };

        ticket.UpdatedAtUtc = nowUtc;
        if (!isInternalNote && ticket.Status == SupportTicketStatuses.Open)
        {
            ticket.Status = SupportTicketStatuses.InProgress;
        }

        _context.SupportTicketMessages.Add(message);
        await _context.SaveChangesAsync(cancellationToken);

        if (!isInternalNote)
        {
            await PublishTicketUpdatedNotificationAsync(ticket, admin, "Admin replied in ticket chat.");
            await NotifyRequesterUpdatedAsync(ticket, admin);
        }

        return Ok(MapMessage(message));
    }

    [HttpPatch("{ticketId:int}")]
    public async Task<ActionResult<SupportTicketDto>> UpdateTicket(int ticketId, [FromBody] UpdateSupportTicketAdminDto dto)
    {
        var ticket = await _context.SupportTickets
            .Include(item => item.AssignedAdmin)
            .Include(item => item.UpdatedByAdmin)
            .Include(item => item.Messages.OrderBy(m => m.CreatedAtUtc))
            .FirstOrDefaultAsync(item => item.Id == ticketId);

        if (ticket == null)
        {
            return NotFound(new { message = "Support ticket not found." });
        }

        var role = User.FindFirst(ClaimTypes.Role)?.Value?.ToLowerInvariant() ?? string.Empty;
        var isSuperAdmin = role == "superadmin";
        var isSupportAgent = role == "support-agent";

        var nextStatus = string.IsNullOrWhiteSpace(dto.Status) ? ticket.Status : NormalizeStatus(dto.Status);
        if (nextStatus == null)
        {
            return BadRequest(new { message = "Invalid ticket status." });
        }

        var nextPriority = ticket.Priority;
        if (!string.IsNullOrWhiteSpace(dto.Priority))
        {
            if (isSupportAgent)
            {
                return StatusCode(StatusCodes.Status403Forbidden, new { message = "Support agents cannot change ticket priority." });
            }

            nextPriority = NormalizePriority(dto.Priority) ?? string.Empty;
            if (string.IsNullOrWhiteSpace(nextPriority))
            {
                return BadRequest(new { message = "Invalid ticket priority." });
            }
        }

        if (!string.IsNullOrWhiteSpace(dto.TagsCsv) && isSupportAgent)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Support agents cannot modify ticket tags." });
        }

        if (dto.AssignToMe && isSupportAgent)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Support agents cannot self-assign tickets." });
        }

        var adminResponse = string.IsNullOrWhiteSpace(dto.AdminResponse) ? null : dto.AdminResponse.Trim();
        var resolutionSummary = string.IsNullOrWhiteSpace(dto.ResolutionSummary) ? null : dto.ResolutionSummary.Trim();

        if ((nextStatus == SupportTicketStatuses.Resolved || nextStatus == SupportTicketStatuses.Closed)
            && string.IsNullOrWhiteSpace(resolutionSummary)
            && string.IsNullOrWhiteSpace(ticket.ResolutionSummary)
            && !isSupportAgent)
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
        var tagsChanged = false;

        ticket.Status = nextStatus;
        ticket.Priority = nextPriority;

        if (adminResponse != null)
        {
            ticket.AdminResponse = adminResponse;
        }

        if (resolutionSummary != null)
        {
            ticket.ResolutionSummary = resolutionSummary;
        }

        if (!string.IsNullOrWhiteSpace(dto.TagsCsv) && !isSupportAgent)
        {
            ticket.TagsCsv = string.Join(',', ParseTags(dto.TagsCsv));
            tagsChanged = true;
        }

        ticket.UpdatedByAdminId = adminId > 0 ? adminId : null;
        ticket.UpdatedAtUtc = nowUtc;

        if ((dto.AssignToMe || responseChanged || statusChanged || resolutionChanged) && adminId > 0 && ticket.AssignedAdminId == null && !isSupportAgent)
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
            ticket.IsEscalated = false;
            ticket.EscalatedAtUtc = null;
        }
        else if (ticket.Status == SupportTicketStatuses.Closed)
        {
            ticket.ResolvedAtUtc ??= nowUtc;
            ticket.ClosedAtUtc ??= nowUtc;
            ticket.IsEscalated = false;
            ticket.EscalatedAtUtc = null;
        }
        else if (ticket.Status == SupportTicketStatuses.Escalated)
        {
            ticket.IsEscalated = true;
            ticket.EscalatedAtUtc ??= nowUtc;
        }
        else
        {
            ticket.ResolvedAtUtc = null;
            ticket.ClosedAtUtc = null;
        }

        ticket.SlaDueAtUtc = ticket.SlaDueAtUtc ?? nowUtc.Add(GetSlaDuration(ticket.Priority));

        if (!string.IsNullOrWhiteSpace(adminResponse))
        {
            _context.SupportTicketMessages.Add(new SupportTicketMessage
            {
                TicketId = ticket.Id,
                AdminId = adminId > 0 ? adminId : null,
                SenderType = SupportTicketMessageSenders.Admin,
                SenderName = admin == null ? "Support Team" : BuildUserName(admin.FirstName, admin.LastName),
                Message = adminResponse,
                IsInternalNote = false,
                CreatedAtUtc = nowUtc,
            });
        }

        await _context.SaveChangesAsync();

        ticket.AssignedAdmin = ticket.AssignedAdminId.HasValue
            ? await _context.Admins.AsNoTracking().FirstOrDefaultAsync(item => item.Id == ticket.AssignedAdminId.Value)
            : null;
        ticket.UpdatedByAdmin = admin;

        if (statusChanged || responseChanged || resolutionChanged || tagsChanged)
        {
            await NotifyRequesterUpdatedAsync(ticket, admin);
            await PublishTicketUpdatedNotificationAsync(ticket, admin, "Ticket state was updated.");
        }

        return Ok(MapTicket(ticket, includeInternalMessages: true));
    }

    private async Task EscalateOverdueTicketsAsync()
    {
        var nowUtc = DateTime.UtcNow;
        var overdue = await _context.SupportTickets
            .Where(item => !item.IsEscalated
                && item.SlaDueAtUtc.HasValue
                && item.SlaDueAtUtc.Value < nowUtc
                && item.Status != SupportTicketStatuses.Resolved
                && item.Status != SupportTicketStatuses.Closed)
            .ToListAsync();

        if (overdue.Count == 0)
        {
            return;
        }

        foreach (var ticket in overdue)
        {
            ticket.IsEscalated = true;
            ticket.EscalatedAtUtc = nowUtc;
            ticket.Status = SupportTicketStatuses.Escalated;
            ticket.UpdatedAtUtc = nowUtc;

            _context.SupportTicketMessages.Add(new SupportTicketMessage
            {
                TicketId = ticket.Id,
                SenderType = SupportTicketMessageSenders.System,
                SenderName = "System",
                Message = "Ticket escalated automatically after SLA due time.",
                IsInternalNote = true,
                CreatedAtUtc = nowUtc,
            });
        }

        await _context.SaveChangesAsync();
    }

    private async Task PublishTicketUpdatedNotificationAsync(SupportTicket ticket, Models.Authentication.Admin? admin, string updateText)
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
                    ticket.IsEscalated,
                    ticket.SlaDueAtUtc,
                    ticket.UpdatedAtUtc,
                    UpdatedBy = adminName,
                    UpdateText = updateText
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
                        ticket.IsEscalated,
                        ticket.AdminResponse,
                        ticket.ResolutionSummary,
                        ticket.SlaDueAtUtc,
                        ticket.UpdatedAtUtc,
                        UpdatedBy = adminName,
                        UpdateText = updateText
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
                <strong>Priority:</strong> {WebUtility.HtmlEncode(FormatLabel(ticket.Priority))}<br/>
                <strong>SLA Due:</strong> {WebUtility.HtmlEncode(ticket.SlaDueAtUtc?.ToString("u") ?? "N/A")}</p>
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

    private static string[] ParseTags(string? tagsCsv)
    {
        if (string.IsNullOrWhiteSpace(tagsCsv))
        {
            return [];
        }

        return tagsCsv
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Where(item => !string.IsNullOrWhiteSpace(item))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(12)
            .ToArray();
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

    private static SupportTicketMessageDto MapMessage(SupportTicketMessage message)
    {
        return new SupportTicketMessageDto
        {
            Id = message.Id,
            TicketId = message.TicketId,
            SenderType = message.SenderType,
            SenderName = message.SenderName,
            Message = message.Message,
            AttachmentImageUrl = message.AttachmentImageUrl,
            IsInternalNote = message.IsInternalNote,
            CreatedAtUtc = message.CreatedAtUtc,
        };
    }

    private static TimeSpan GetSlaDuration(string priority)
    {
        return priority switch
        {
            SupportTicketPriorities.High => TimeSpan.FromHours(2),
            SupportTicketPriorities.Medium => TimeSpan.FromHours(6),
            SupportTicketPriorities.Low => TimeSpan.FromHours(24),
            SupportTicketPriorities.Urgent => TimeSpan.FromHours(1),
            _ => TimeSpan.FromHours(6)
        };
    }

    private static SupportTicketDto MapTicket(SupportTicket ticket, bool includeInternalMessages)
    {
        var messages = ticket.Messages ?? [];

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
            AttachmentImageUrl = ticket.AttachmentImageUrl,
            Status = ticket.Status,
            Source = ticket.Source,
            TriageReason = ticket.TriageReason,
            SlaDueAtUtc = ticket.SlaDueAtUtc,
            IsEscalated = ticket.IsEscalated,
            EscalatedAtUtc = ticket.EscalatedAtUtc,
            Tags = ParseTags(ticket.TagsCsv),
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
            ReopenedAtUtc = ticket.ReopenedAtUtc,
            CreatedAtUtc = ticket.CreatedAtUtc,
            UpdatedAtUtc = ticket.UpdatedAtUtc,
            Messages = messages
                .Where(item => includeInternalMessages || !item.IsInternalNote)
                .OrderBy(item => item.CreatedAtUtc)
                .Select(MapMessage)
                .ToList(),
        };
    }

    private static string? ValidateImageAttachment(IFormFile attachment)
    {
        if (attachment.Length <= 0)
        {
            return "Please upload a valid image file.";
        }

        if (attachment.Length > MaxAttachmentBytes)
        {
            return "Image size must be less than or equal to 10MB.";
        }

        var extension = Path.GetExtension(attachment.FileName).ToLowerInvariant();
        if (!AllowedAttachmentExtensions.Contains(extension))
        {
            return "Only JPG, PNG, WEBP and GIF images are allowed.";
        }

        var contentType = attachment.ContentType?.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(contentType) || !AllowedAttachmentContentTypes.Contains(contentType))
        {
            return "Only image attachments are allowed.";
        }

        return null;
    }
}
