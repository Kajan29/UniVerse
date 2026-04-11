using System.Linq;
using System.Net;
using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using UniVerse.Api.Data;
using UniVerse.Api.DTOs.Notifications;
using UniVerse.Api.DTOs.SupportTickets;
using UniVerse.Api.Models;
using UniVerse.Api.Services.Email;
using UniVerse.Api.Services.Notifications;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/support-tickets")]
public class SupportTicketsController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IEmailService _emailService;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<SupportTicketsController> _logger;
    private readonly INotificationService _notificationService;

    public SupportTicketsController(
        AppDbContext context,
        IEmailService emailService,
        INotificationService notificationService,
        IServiceScopeFactory scopeFactory,
        IConfiguration configuration,
        ILogger<SupportTicketsController> logger)
    {
        _context = context;
        _emailService = emailService;
        _notificationService = notificationService;
        _scopeFactory = scopeFactory;
        _configuration = configuration;
        _logger = logger;
    }

    [HttpPost]
    public async Task<ActionResult<SupportTicketDto>> CreateTicket([FromBody] CreateSupportTicketDto dto)
    {
        if (!ModelState.IsValid)
        {
            var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
            return BadRequest(new { message = "Validation failed", errors });
        }

        if (string.IsNullOrWhiteSpace(dto.Subject) || dto.Subject.Trim().Length < 5)
        {
            return BadRequest(new { message = "Subject must be at least 5 characters long." });
        }

        if (string.IsNullOrWhiteSpace(dto.Description) || dto.Description.Trim().Length < 10)
        {
            return BadRequest(new { message = "Description must be at least 10 characters long." });
        }

        var category = NormalizeCategory(dto.Category);
        if (category == null)
        {
            return BadRequest(new { message = $"Invalid category '{dto.Category}'. Valid categories: {string.Join(", ", SupportTicketCategories.All)}" });
        }

        var priority = NormalizePriority(dto.Priority);
        if (priority == null)
        {
            return BadRequest(new { message = $"Invalid priority '{dto.Priority}'. Valid priorities: {string.Join(", ", SupportTicketPriorities.All)}" });
        }

        var currentUserId = GetUserIdOrDefault();
        var currentUserType = GetUserType();
        var isStudentUser = currentUserId > 0
            && string.Equals(currentUserType, "User", StringComparison.OrdinalIgnoreCase);
        var linkedUser = isStudentUser
            ? await _context.Users.AsNoTracking().FirstOrDefaultAsync(item => item.Id == currentUserId)
            : null;

        var requesterName = !string.IsNullOrWhiteSpace(dto.Name)
            ? dto.Name.Trim()
            : BuildUserName(linkedUser?.FirstName, linkedUser?.LastName);
        var requesterEmail = !string.IsNullOrWhiteSpace(dto.Email)
            ? dto.Email.Trim()
            : linkedUser?.Email?.Trim();

        if (string.IsNullOrWhiteSpace(requesterName))
        {
            return BadRequest(new { message = "Please provide your name." });
        }

        if (string.IsNullOrWhiteSpace(requesterEmail))
        {
            return BadRequest(new { message = "Please provide your email address." });
        }

        var ticket = new SupportTicket
        {
            TicketCode = GenerateTicketCode(),
            UserId = linkedUser?.Id,
            RequesterName = requesterName,
            RequesterEmail = requesterEmail,
            RequesterPhoneNumber = string.IsNullOrWhiteSpace(dto.PhoneNumber) ? null : dto.PhoneNumber.Trim(),
            Subject = dto.Subject.Trim(),
            Category = category,
            Priority = priority,
            Description = dto.Description.Trim(),
            Status = SupportTicketStatuses.Open,
            Source = string.IsNullOrWhiteSpace(dto.Source) ? "contact-page" : dto.Source.Trim().ToLowerInvariant(),
            CreatedAtUtc = DateTime.UtcNow,
            UpdatedAtUtc = DateTime.UtcNow,
        };

        _context.SupportTickets.Add(ticket);
        await _context.SaveChangesAsync();

        await PublishTicketCreatedNotificationAsync(ticket);

        // Queue notifications so ticket creation is not delayed by SMTP latency.
        QueueTicketNotifications(ticket);

        return Ok(MapTicket(ticket));
    }

    private void QueueTicketNotifications(SupportTicket ticket)
    {
        var snapshot = new SupportTicket
        {
            TicketCode = ticket.TicketCode,
            RequesterName = ticket.RequesterName,
            RequesterEmail = ticket.RequesterEmail,
            Subject = ticket.Subject,
            Priority = ticket.Priority,
            Category = ticket.Category,
            Description = ticket.Description,
        };

        _ = Task.Run(async () =>
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var emailService = scope.ServiceProvider.GetRequiredService<IEmailService>();

                await Task.WhenAll(
                    NotifyRequesterCreatedAsync(snapshot, emailService),
                    NotifySupportTeamAsync(snapshot, emailService));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to queue support ticket notifications for {TicketCode}", snapshot.TicketCode);
            }
        });
    }

    private async Task PublishTicketCreatedNotificationAsync(SupportTicket ticket)
    {
        try
        {
            await _notificationService.NotifyAdminsAsync(new NotificationMessageDto
            {
                Type = "support-ticket-created",
                Title = "New support ticket",
                Message = $"{ticket.TicketCode}: {ticket.Subject}",
                Data = new
                {
                    ticket.Id,
                    ticket.TicketCode,
                    ticket.Subject,
                    ticket.Status,
                    ticket.Priority,
                    ticket.Category,
                    ticket.CreatedAtUtc
                }
            });

            if (ticket.UserId.HasValue)
            {
                await _notificationService.NotifyUserAsync(ticket.UserId.Value, new NotificationMessageDto
                {
                    Type = "support-ticket-received",
                    Title = "Support request received",
                    Message = $"Your ticket {ticket.TicketCode} has been received.",
                    Data = new
                    {
                        ticket.Id,
                        ticket.TicketCode,
                        ticket.Status,
                        ticket.CreatedAtUtc
                    }
                });
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to publish support ticket create notifications for {TicketCode}", ticket.TicketCode);
        }
    }

    [Authorize]
    [HttpGet("my")]
    public async Task<ActionResult<IEnumerable<SupportTicketDto>>> GetMyTickets()
    {
        if (!string.Equals(GetUserType(), "User", StringComparison.OrdinalIgnoreCase))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Only student accounts can view personal support tickets." });
        }

        var userId = GetUserIdOrDefault();
        var userEmail = userId > 0
            ? await _context.Users
                .AsNoTracking()
                .Where(item => item.Id == userId)
                .Select(item => item.Email)
                .FirstOrDefaultAsync()
            : null;

        userEmail ??= GetUserEmailOrDefault();

        if (userId <= 0 && string.IsNullOrWhiteSpace(userEmail))
        {
            return Unauthorized(new { message = "Invalid user token." });
        }

        var normalizedUserEmail = userEmail.Trim().ToLowerInvariant();

        var tickets = await _context.SupportTickets
            .AsNoTracking()
            .Include(item => item.AssignedAdmin)
            .Include(item => item.UpdatedByAdmin)
            .Where(item => (userId > 0 && item.UserId == userId)
                || ((item.UserId == null || item.UserId == 0)
                    && item.RequesterEmail != null
                    && item.RequesterEmail.Trim().ToLower() == normalizedUserEmail))
            .OrderByDescending(item => item.CreatedAtUtc)
            .Take(100)
            .ToListAsync();

        return Ok(tickets.Select(MapTicket));
    }

    private static string GenerateTicketCode()
    {
        return $"SUP-{DateTime.UtcNow:yyyyMMddHHmmss}-{RandomNumberGenerator.GetInt32(1000, 9999)}";
    }

    private async Task NotifyRequesterCreatedAsync(SupportTicket ticket, IEmailService? emailService = null)
    {
        try
        {
            var subject = $"UniVerse Support Ticket Received: {ticket.TicketCode}";
            var body = $@"
                <p>Hi {WebUtility.HtmlEncode(ticket.RequesterName)},</p>
                <p>We received your support request and our admin team can now review it.</p>
                <p><strong>Ticket:</strong> {WebUtility.HtmlEncode(ticket.TicketCode)}<br/>
                <strong>Subject:</strong> {WebUtility.HtmlEncode(ticket.Subject)}<br/>
                <strong>Priority:</strong> {WebUtility.HtmlEncode(FormatLabel(ticket.Priority))}<br/>
                <strong>Status:</strong> Open</p>
                <p>We will update you again when an admin responds or resolves the issue.</p>";

            await (emailService ?? _emailService).SendNotificationEmailAsync(ticket.RequesterEmail, subject, body);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send support ticket confirmation for {TicketCode}", ticket.TicketCode);
        }
    }

    private async Task NotifySupportTeamAsync(SupportTicket ticket, IEmailService? emailService = null)
    {
        var supportEmail = Environment.GetEnvironmentVariable("SUPPORT_TEAM_EMAIL")
            ?? _configuration["Support:TeamEmail"];

        if (string.IsNullOrWhiteSpace(supportEmail))
        {
            return;
        }

        try
        {
            var subject = $"New UniVerse support ticket: {ticket.TicketCode}";
            var body = $@"
                <p>A new support ticket was submitted.</p>
                <p><strong>Ticket:</strong> {WebUtility.HtmlEncode(ticket.TicketCode)}<br/>
                <strong>Requester:</strong> {WebUtility.HtmlEncode(ticket.RequesterName)} ({WebUtility.HtmlEncode(ticket.RequesterEmail)})<br/>
                <strong>Category:</strong> {WebUtility.HtmlEncode(FormatLabel(ticket.Category))}<br/>
                <strong>Priority:</strong> {WebUtility.HtmlEncode(FormatLabel(ticket.Priority))}</p>
                <p><strong>Issue:</strong><br/>{WebUtility.HtmlEncode(ticket.Description).Replace("\n", "<br/>")}</p>";

            await (emailService ?? _emailService).SendNotificationEmailAsync(supportEmail, subject, body);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to notify support team for ticket {TicketCode}", ticket.TicketCode);
        }
    }

    private static string? NormalizeCategory(string value)
    {
        var normalized = value.Trim().ToLowerInvariant();
        return SupportTicketCategories.IsValid(normalized) ? normalized : null;
    }

    private static string? NormalizePriority(string value)
    {
        var normalized = value.Trim().ToLowerInvariant();
        return SupportTicketPriorities.IsValid(normalized) ? normalized : null;
    }

    private int GetUserIdOrDefault()
    {
        var sub = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? User.FindFirst("sub")?.Value
            ?? User.FindFirst("userId")?.Value;

        return int.TryParse(sub, out var userId) ? userId : 0;
    }

    private string GetUserType()
    {
        return User.FindFirst("userType")?.Value ?? string.Empty;
    }

    private string GetUserEmailOrDefault()
    {
        return User.FindFirst(ClaimTypes.Email)?.Value
            ?? User.FindFirst("email")?.Value
            ?? string.Empty;
    }

    private static string BuildUserName(string? firstName, string? lastName)
    {
        var fullName = string.Join(' ', new[] { firstName, lastName }.Where(value => !string.IsNullOrWhiteSpace(value)));
        return fullName.Trim();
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
