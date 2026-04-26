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
using UniVerse.Api.Models.Authentication;
using UniVerse.Api.Services.Email;
using UniVerse.Api.Services.Media;
using UniVerse.Api.Services.Notifications;
using UniVerse.Api.Services.SupportTickets;

namespace UniVerse.Api.Controllers;

[ApiController]
[Route("api/support-tickets")]
public class SupportTicketsController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IEmailService _emailService;
    // ...existing code...

    [Authorize(Roles = "Admin")]
    [HttpPost("{ticketId:int}/admin-reply")]
    [Consumes("application/json")]
    public ActionResult<SupportTicketMessageDto> AddAdminReply(int ticketId, [FromBody] AddSupportTicketMessageDto dto)
    {
        return BadRequest(new
        {
            message = "Ticket chat is disabled. Use the admin ticket workflow so any further discussion becomes a linked follow-up ticket."
        });
    }

    [Authorize(Roles = "Admin")]
    [HttpPost("{ticketId:int}/close")]
    public ActionResult<SupportTicketDto> CloseTicket(int ticketId, [FromBody] CloseSupportTicketDto dto)
    {
        return BadRequest(new
        {
            message = "Tickets close automatically after the student views a resolved ticket. Admins should resolve the ticket instead of closing it manually."
        });
    }

    // Helpers to get admin info from claims
    private int GetAdminIdOrDefault()
    {
        var idStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(idStr, out var id) ? id : 0;
    }

    private string GetAdminNameOrDefault()
    {
        var name = User.FindFirstValue(ClaimTypes.Name);
        return string.IsNullOrWhiteSpace(name) ? "Admin" : name;
    }
    // ...existing code...
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<SupportTicketsController> _logger;
    private readonly INotificationService _notificationService;
    private readonly ICloudinaryMediaService _cloudinaryMediaService;
    private readonly IAiSupportTicketIntakeService _aiSupportTicketIntakeService;

    private const long MaxAttachmentBytes = 10 * 1024 * 1024;
    private static readonly string[] AllowedAttachmentExtensions = [".jpg", ".jpeg", ".png", ".webp", ".gif"];
    private static readonly string[] AllowedAttachmentContentTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];

    private static readonly string[] HighPriorityKeywords = ["urgent", "exam", "deadline"];
    private static readonly string[] MediumPriorityKeywords = ["login issue", "login", "error", "failed", "cannot"];
    private static readonly string[] LowPriorityKeywords = ["suggestion", "feedback", "idea", "improvement"];

    private static readonly string[] PaymentCategoryKeywords = ["payment", "fee", "invoice", "refund", "billing", "card", "transaction"];
    private static readonly string[] EventCategoryKeywords = ["event", "registration", "volunteer", "function", "schedule", "ticket pass"];
    private static readonly string[] StudyAreaCategoryKeywords = ["study area", "study room", "seat", "booking", "quiet zone", "library"];
    private static readonly string[] SportsBookingKeywords = ["facility", "sports booking", "court", "ground", "slot", "reserve"];
    private static readonly string[] SportsCityKeywords = ["sports city", "leaderboard", "points", "match result", "player stat"];
    private static readonly string[] SportsCouncilKeywords = ["sports council", "council", "task", "attendance", "role"];
    private static readonly string[] SportsHubKeywords = ["team", "league", "fixture", "player", "sports hub"];
    private static readonly string[] TeamManagementKeywords = ["team management", "captain", "join request", "team booking", "announcement"];
    private static readonly string[] MediaClubKeywords = ["media", "gallery", "poster", "image upload", "media request"];
    private static readonly string[] AcademicCategoryKeywords = ["course", "module", "lecture", "assignment", "grade", "exam"];
    private static readonly string[] AccountCategoryKeywords = ["login", "password", "account", "verification", "email", "otp", "auth"];
    private static readonly string[] TechnicalCategoryKeywords = ["bug", "error", "crash", "issue", "not working", "technical", "500", "404"];

    private static readonly Dictionary<string, string> CategoryAssignmentHints = new(StringComparer.OrdinalIgnoreCase)
    {
        [SupportTicketCategories.EventManagement] = "event",
        [SupportTicketCategories.StudyAreaSupport] = "study",
        [SupportTicketCategories.SportsBooking] = "sports",
        [SupportTicketCategories.SportsCity] = "sports",
        [SupportTicketCategories.SportsCouncil] = "sports",
        [SupportTicketCategories.SportsHub] = "sports",
        [SupportTicketCategories.TeamManagement] = "sports",
        [SupportTicketCategories.MediaClub] = "media",
        [SupportTicketCategories.AccountAccessSupport] = "support",
        [SupportTicketCategories.PaymentIssue] = "finance",
        [SupportTicketCategories.TechnicalIssue] = "developer",
        [SupportTicketCategories.AcademicSupport] = "support",
        [SupportTicketCategories.AccountProblem] = "support",
        [SupportTicketCategories.GeneralInquiry] = "support"
    };

    private static readonly List<SupportTicketFaqSuggestionDto> FaqCatalog =
    [
        new SupportTicketFaqSuggestionDto { Question = "I cannot log in", Answer = "Use Forgot Password, then confirm your account email verification and OTP validity before trying again." },
        new SupportTicketFaqSuggestionDto { Question = "Study area seat booking failed", Answer = "Check active seat restrictions, selected time slot, and seat availability, then retry." },
        new SupportTicketFaqSuggestionDto { Question = "Sports facility booking issue", Answer = "Verify slot availability, booking date, and your booking status history in Sports City booking." },
        new SupportTicketFaqSuggestionDto { Question = "Event registration issue", Answer = "Check event visibility, registration period, and your existing registration/request status." },
        new SupportTicketFaqSuggestionDto { Question = "Payment did not go through", Answer = "Check transaction reference and network status. Include payment reference in the ticket for finance review." },
        new SupportTicketFaqSuggestionDto { Question = "Media upload or poster issue", Answer = "Retry with supported file size/type and include the exact error message if upload fails." },
        new SupportTicketFaqSuggestionDto { Question = "General platform error", Answer = "Share page URL, timestamp, browser/device, and exact error text to speed up resolution." }
    ];

    public SupportTicketsController(
        AppDbContext context,
        IEmailService emailService,
        ICloudinaryMediaService cloudinaryMediaService,
        INotificationService notificationService,
        IAiSupportTicketIntakeService aiSupportTicketIntakeService,
        IServiceScopeFactory scopeFactory,
        IConfiguration configuration,
        ILogger<SupportTicketsController> logger)
    {
        _context = context;
        _emailService = emailService;
        _cloudinaryMediaService = cloudinaryMediaService;
        _notificationService = notificationService;
        _aiSupportTicketIntakeService = aiSupportTicketIntakeService;
        _scopeFactory = scopeFactory;
        _configuration = configuration;
        _logger = logger;
    }

    [HttpPost("faq-suggestions")]
    public ActionResult<IEnumerable<SupportTicketFaqSuggestionDto>> GetFaqSuggestions([FromBody] SupportTicketFaqSuggestionsRequestDto dto)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(new { message = "Validation failed" });
        }

        var text = dto.Text.Trim().ToLowerInvariant();
        var category = NormalizeFaqCategory(dto.Category);

        var suggestions = category switch
        {
            SupportTicketCategories.StudyAreaSupport => FaqCatalog.Where(item => item.Question.Contains("Study area", StringComparison.OrdinalIgnoreCase)).Take(3).ToList(),
            SupportTicketCategories.SportsBooking => FaqCatalog.Where(item => item.Question.Contains("Sports facility", StringComparison.OrdinalIgnoreCase)).Take(3).ToList(),
            SupportTicketCategories.EventManagement => FaqCatalog.Where(item => item.Question.Contains("Event", StringComparison.OrdinalIgnoreCase)).Take(3).ToList(),
            SupportTicketCategories.PaymentIssue => FaqCatalog.Where(item => item.Question.Contains("Payment", StringComparison.OrdinalIgnoreCase)).Take(3).ToList(),
            SupportTicketCategories.MediaClub => FaqCatalog.Where(item => item.Question.Contains("Media", StringComparison.OrdinalIgnoreCase)).Take(3).ToList(),
            SupportTicketCategories.AccountAccessSupport or SupportTicketCategories.AccountProblem or SupportTicketCategories.TechnicalSupport or SupportTicketCategories.TechnicalIssue => FaqCatalog.Where(item => item.Question.Contains("log in", StringComparison.OrdinalIgnoreCase) || item.Question.Contains("error", StringComparison.OrdinalIgnoreCase)).Take(3).ToList(),
            _ => FaqCatalog
                .Where(item => (text.Contains("study") || text.Contains("seat") || text.Contains("booking")) && item.Question.Contains("Study area", StringComparison.OrdinalIgnoreCase)
                    || (text.Contains("sports") || text.Contains("facility") || text.Contains("court") || text.Contains("ground")) && item.Question.Contains("Sports", StringComparison.OrdinalIgnoreCase)
                    || text.Contains("login") && item.Question.Contains("log in", StringComparison.OrdinalIgnoreCase)
                    || text.Contains("event") && item.Question.Contains("Event", StringComparison.OrdinalIgnoreCase)
                    || text.Contains("payment") && item.Question.Contains("Payment", StringComparison.OrdinalIgnoreCase)
                    || (text.Contains("media") || text.Contains("poster") || text.Contains("upload")) && item.Question.Contains("Media", StringComparison.OrdinalIgnoreCase)
                    || text.Contains("error") && item.Question.Contains("error", StringComparison.OrdinalIgnoreCase))
                .Take(3)
                .ToList()
        };

        if (suggestions.Count == 0)
        {
            suggestions = FaqCatalog.Take(2).ToList();
        }

        return Ok(suggestions);
    }

    private static string? NormalizeFaqCategory(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        var normalized = value.Trim().ToLowerInvariant();
        return normalized switch
        {
            SupportTicketCategories.StudyArea => SupportTicketCategories.StudyAreaSupport,
            SupportTicketCategories.Events => SupportTicketCategories.EventManagement,
            SupportTicketCategories.Sports => SupportTicketCategories.SportsBooking,
            SupportTicketCategories.ClubManagement => SupportTicketCategories.TeamManagement,
            SupportTicketCategories.TechnicalSupport => SupportTicketCategories.TechnicalIssue,
            SupportTicketCategories.AccountProblem => SupportTicketCategories.AccountAccessSupport,
            _ => SupportTicketCategories.IsValid(normalized) ? normalized : null
        };
    }

    [HttpPost("ai-intake")]
    public async Task<ActionResult<SupportTicketAiIntakeSuggestionDto>> GetAiIntakeSuggestion(
        [FromBody] SupportTicketAiIntakeRequestDto dto,
        CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(new { message = "Validation failed" });
        }

        try
        {
            var suggestion = await _aiSupportTicketIntakeService.AnalyzeAsync(dto.Text, cancellationToken);
            return Ok(suggestion);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to generate AI intake suggestion.");
            return StatusCode(StatusCodes.Status500InternalServerError, new { message = "Failed to prepare AI suggestion." });
        }
    }

    [HttpPost]
    [Consumes("application/json")]
    public async Task<ActionResult<SupportTicketDto>> CreateTicket([FromBody] CreateSupportTicketDto dto)
    {
        return await CreateTicketCoreAsync(
            dto.Name,
            dto.Email,
            dto.PhoneNumber,
            dto.Subject,
            dto.Category,
            dto.Description,
            dto.Source,
            null,
            HttpContext.RequestAborted);
    }

    [HttpPost("with-attachment")]
    [Consumes("multipart/form-data")]
    public async Task<ActionResult<SupportTicketDto>> CreateTicketWithAttachment([FromForm] CreateSupportTicketFormDto dto, CancellationToken cancellationToken)
    {
        return await CreateTicketCoreAsync(
            dto.Name,
            dto.Email,
            dto.PhoneNumber,
            dto.Subject,
            dto.Category,
            dto.Description,
            dto.Source,
            dto.Attachment,
            cancellationToken);
    }

    private async Task<ActionResult<SupportTicketDto>> CreateTicketCoreAsync(
        string? name,
        string? email,
        string? phoneNumber,
        string subject,
        string? category,
        string description,
        string? source,
        IFormFile? attachment,
        CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
            return BadRequest(new { message = "Validation failed", errors });
        }

        if (string.IsNullOrWhiteSpace(subject) || subject.Trim().Length < 5)
        {
            return BadRequest(new { message = "Subject must be at least 5 characters long." });
        }

        if (string.IsNullOrWhiteSpace(description) || description.Trim().Length < 10)
        {
            return BadRequest(new { message = "Description must be at least 10 characters long." });
        }

        if (attachment != null)
        {
            var attachmentValidationError = ValidateImageAttachment(attachment);
            if (attachmentValidationError != null)
            {
                return BadRequest(new { message = attachmentValidationError });
            }
        }

        var currentUserId = GetUserIdOrDefault();
        var currentUserType = GetUserType();
        var isStudentUser = currentUserId > 0
            && string.Equals(currentUserType, "User", StringComparison.OrdinalIgnoreCase);
        var linkedUser = isStudentUser
            ? await _context.Users.AsNoTracking().FirstOrDefaultAsync(item => item.Id == currentUserId, cancellationToken)
            : null;

        var requesterName = !string.IsNullOrWhiteSpace(name)
            ? name.Trim()
            : BuildUserName(linkedUser?.FirstName, linkedUser?.LastName);
        var requesterEmail = !string.IsNullOrWhiteSpace(email)
            ? email.Trim()
            : linkedUser?.Email?.Trim();

        if (string.IsNullOrWhiteSpace(requesterName))
        {
            return BadRequest(new { message = "Please provide your name." });
        }

        if (string.IsNullOrWhiteSpace(requesterEmail))
        {
            return BadRequest(new { message = "Please provide your email address." });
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

        var smart = InferSmartTicketing(subject, description, category);
        var nowUtc = DateTime.UtcNow;
        var assignedAdminId = await FindAutoAssigneeIdAsync(smart.Category);

        var ticket = new SupportTicket
        {
            TicketCode = GenerateTicketCode(),
            UserId = linkedUser?.Id,
            RequesterName = requesterName,
            RequesterEmail = requesterEmail,
            RequesterPhoneNumber = string.IsNullOrWhiteSpace(phoneNumber) ? null : phoneNumber.Trim(),
            Subject = subject.Trim(),
            Category = smart.Category,
            Priority = smart.Priority,
            Description = description.Trim(),
            AttachmentImageUrl = attachmentImageUrl,
            AttachmentImagePublicId = attachmentImagePublicId,
            Status = SupportTicketStatuses.Open,
            Source = string.IsNullOrWhiteSpace(source) ? "contact-page" : source.Trim().ToLowerInvariant(),
            TriageReason = smart.Reason,
            TagsCsv = string.Join(',', smart.Tags),
            AssignedAdminId = assignedAdminId,
            AssignedAtUtc = assignedAdminId.HasValue ? nowUtc : null,
            CreatedAtUtc = nowUtc,
            UpdatedAtUtc = nowUtc,
        };

        var initialMessage = new SupportTicketMessage
        {
            Ticket = ticket,
            UserId = linkedUser?.Id,
            SenderType = SupportTicketMessageSenders.Student,
            SenderName = requesterName,
            Message = description.Trim(),
            AttachmentImageUrl = attachmentImageUrl,
            AttachmentImagePublicId = attachmentImagePublicId,
            IsInternalNote = false,
            CreatedAtUtc = nowUtc,
        };

        ticket.Messages.Add(initialMessage);

        _context.SupportTickets.Add(ticket);
        _context.SupportTicketMessages.Add(initialMessage);

        await _context.SaveChangesAsync(cancellationToken);

        QueueTicketCreatedWork(ticket);
        return Ok(MapTicket(ticket, includeInternalMessages: false));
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
            .Include(item => item.ParentTicket)
            .Include(item => item.FollowUpTickets)
            .Include(item => item.AssignedAdmin)
            .Include(item => item.UpdatedByAdmin)
            .Include(item => item.Messages.OrderBy(m => m.CreatedAtUtc))
            .Where(item => (userId > 0 && item.UserId == userId)
                || ((item.UserId == null || item.UserId == 0)
                    && item.RequesterEmail != null
                    && item.RequesterEmail.Trim().ToLower() == normalizedUserEmail))
            .OrderByDescending(item => item.CreatedAtUtc)
            .Take(100)
            .ToListAsync();

        return Ok(tickets.Select(item => MapTicket(item, includeInternalMessages: false)));
    }

    [Authorize]
    [HttpGet("{ticketId:int}/messages")]
    public async Task<ActionResult<IEnumerable<SupportTicketMessageDto>>> GetMyTicketMessages(int ticketId)
    {
        var ticket = await GetAuthorizedStudentTicketAsync(ticketId);
        if (ticket == null)
        {
            return NotFound(new { message = "Support ticket not found." });
        }

        if (ticket.Status == SupportTicketStatuses.Resolved || ticket.Status == SupportTicketStatuses.Closed)
        {
            return BadRequest(new { message = "This ticket conversation is already completed. Create a linked follow-up ticket if the issue is still not fixed." });
        }

        var messages = await _context.SupportTicketMessages
            .AsNoTracking()
            .Where(item => item.TicketId == ticketId && !item.IsInternalNote)
            .OrderBy(item => item.CreatedAtUtc)
            .ToListAsync();

        return Ok(messages.Select(MapMessage));
    }

    [Authorize]
    [HttpPost("{ticketId:int}/messages")]
    [Consumes("application/json")]
    public async Task<ActionResult<SupportTicketMessageDto>> AddStudentMessage(int ticketId, [FromBody] AddSupportTicketMessageDto dto)
    {
        return await AddStudentMessageCoreAsync(ticketId, dto.Message, null, CancellationToken.None);
    }

    [Authorize]
    [HttpPost("{ticketId:int}/messages")]
    [Consumes("multipart/form-data")]
    public async Task<ActionResult<SupportTicketMessageDto>> AddStudentMessageWithAttachment(int ticketId, [FromForm] AddSupportTicketMessageFormDto dto, CancellationToken cancellationToken)
    {
        return await AddStudentMessageCoreAsync(ticketId, dto.Message, dto.Attachment, cancellationToken);
    }

    private async Task<ActionResult<SupportTicketMessageDto>> AddStudentMessageCoreAsync(int ticketId, string messageText, IFormFile? attachment, CancellationToken cancellationToken)
    {
        var ticket = await GetAuthorizedStudentTicketAsync(ticketId);
        if (ticket == null)
        {
            return NotFound(new { message = "Support ticket not found." });
        }

        var shouldCreateReplyTicket = ticket.Status == SupportTicketStatuses.Resolved
            || ticket.Status == SupportTicketStatuses.Closed;

        return BadRequest(new
        {
            message = shouldCreateReplyTicket
                ? "This conversation is complete. Use Reply With New Ticket to create a linked follow-up ticket."
                : "Ticket chat is disabled. If you need to continue the discussion later, create a new ticket so each conversation stays separate."
        });
    }

    [Authorize]
    [HttpPost("{ticketId:int}/follow-up")]
    public async Task<ActionResult<SupportTicketDto>> CreateFollowUpTicket(int ticketId, [FromBody] ReopenSupportTicketDto dto)
    {
        return await CreateFollowUpTicketCoreAsync(ticketId, dto);
    }

    [Authorize]
    [HttpPost("{ticketId:int}/reopen")]
    public async Task<ActionResult<SupportTicketDto>> ReopenTicket(int ticketId, [FromBody] ReopenSupportTicketDto dto)
    {
        return await CreateFollowUpTicketCoreAsync(ticketId, dto);
    }

    [Authorize]
    [HttpPost("{ticketId:int}/acknowledge-resolution")]
    public async Task<ActionResult<SupportTicketDto>> AcknowledgeResolution(int ticketId)
    {
        var ticket = await GetAuthorizedStudentTicketAsync(ticketId);
        if (ticket == null)
        {
            return NotFound(new { message = "Support ticket not found." });
        }

        if (ticket.Status == SupportTicketStatuses.Closed)
        {
            var hydratedClosed = await GetHydratedTicketAsync(ticket.Id);
            return Ok(MapTicket(hydratedClosed ?? ticket, includeInternalMessages: false));
        }

        if (ticket.Status != SupportTicketStatuses.Resolved)
        {
            return BadRequest(new { message = "Only resolved tickets can be closed after requester review." });
        }

        var nowUtc = DateTime.UtcNow;
        ticket.Status = SupportTicketStatuses.Closed;
        ticket.ClosedAtUtc = nowUtc;
        ticket.UpdatedAtUtc = nowUtc;

        _context.SupportTicketMessages.Add(new SupportTicketMessage
        {
            TicketId = ticket.Id,
            UserId = ticket.UserId,
            SenderType = SupportTicketMessageSenders.System,
            SenderName = "System",
            Message = "Requester reviewed the resolution and the ticket was closed automatically.",
            IsInternalNote = false,
            CreatedAtUtc = nowUtc,
        });

        await _context.SaveChangesAsync();
        await PublishTicketUpdatedNotificationAsync(ticket, "Requester reviewed the resolution and closed the ticket.");

        var hydrated = await GetHydratedTicketAsync(ticket.Id);
        return Ok(MapTicket(hydrated ?? ticket, includeInternalMessages: false));
    }

    private async Task<ActionResult<SupportTicketDto>> CreateFollowUpTicketCoreAsync(int ticketId, ReopenSupportTicketDto dto)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(new { message = "Validation failed" });
        }

        var ticket = await GetAuthorizedStudentTicketAsync(ticketId);
        if (ticket == null)
        {
            return NotFound(new { message = "Support ticket not found." });
        }

        if (ticket.Status != SupportTicketStatuses.Resolved && ticket.Status != SupportTicketStatuses.Closed)
        {
            return BadRequest(new { message = "Only resolved or closed tickets can create a linked follow-up ticket." });
        }

        var reason = dto.Reason.Trim();
        var nowUtc = DateTime.UtcNow;
        var smart = InferSmartTicketing(ticket.Subject, reason, ticket.Category);
        var assignedAdminId = ticket.AssignedAdminId ?? await FindAutoAssigneeIdAsync(ticket.Category);

        var followUpTicket = new SupportTicket
        {
            TicketCode = GenerateTicketCode(),
            UserId = ticket.UserId,
            ParentTicketId = ticket.Id,
            RequesterName = ticket.RequesterName,
            RequesterEmail = ticket.RequesterEmail,
            RequesterPhoneNumber = ticket.RequesterPhoneNumber,
            Subject = BuildFollowUpSubject(ticket.Subject, ticket.TicketCode),
            Category = ticket.Category,
            Priority = smart.Priority,
            Description = reason,
            Status = SupportTicketStatuses.Open,
            Source = "ticket-follow-up",
            TriageReason = $"Follow-up linked to {ticket.TicketCode}. {smart.Reason}",
            TagsCsv = string.Join(',', smart.Tags
                .Append("follow-up")
                .Append(ticket.TicketCode.ToLowerInvariant())
                .Distinct(StringComparer.OrdinalIgnoreCase)),
            FollowUpReason = reason,
            AssignedAdminId = assignedAdminId,
            AssignedAtUtc = assignedAdminId.HasValue ? nowUtc : null,
            CreatedAtUtc = nowUtc,
            UpdatedAtUtc = nowUtc,
        };

        var initialMessage = new SupportTicketMessage
        {
            Ticket = followUpTicket,
            UserId = followUpTicket.UserId,
            SenderType = SupportTicketMessageSenders.Student,
            SenderName = followUpTicket.RequesterName,
            Message = reason,
            IsInternalNote = false,
            CreatedAtUtc = nowUtc,
        };

        followUpTicket.Messages.Add(initialMessage);

        ticket.Status = SupportTicketStatuses.Closed;
        ticket.ClosedAtUtc ??= nowUtc;
        ticket.UpdatedAtUtc = nowUtc;

        _context.SupportTickets.Add(followUpTicket);
        _context.SupportTicketMessages.Add(initialMessage);
        _context.SupportTicketMessages.Add(new SupportTicketMessage
        {
            TicketId = ticket.Id,
            UserId = ticket.UserId,
            SenderType = SupportTicketMessageSenders.System,
            SenderName = "System",
            Message = $"Linked follow-up ticket created: {followUpTicket.TicketCode}",
            IsInternalNote = false,
            CreatedAtUtc = nowUtc,
        });

        await _context.SaveChangesAsync();
        await PublishTicketUpdatedNotificationAsync(ticket, $"Linked follow-up ticket {followUpTicket.TicketCode} was created.");
        QueueTicketCreatedWork(followUpTicket);

        var hydrated = await GetHydratedTicketAsync(followUpTicket.Id);
        return Ok(MapTicket(hydrated ?? followUpTicket, includeInternalMessages: false));
    }

    private async Task<SupportTicket?> GetAuthorizedStudentTicketAsync(int ticketId)
    {
        if (!string.Equals(GetUserType(), "User", StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }

        var userId = GetUserIdOrDefault();
        var userEmail = GetUserEmailOrDefault().Trim().ToLowerInvariant();

        return await _context.SupportTickets
            .Include(item => item.ParentTicket)
            .Include(item => item.FollowUpTickets)
            .Include(item => item.Messages.OrderBy(m => m.CreatedAtUtc))
            .Include(item => item.AssignedAdmin)
            .Include(item => item.UpdatedByAdmin)
            .FirstOrDefaultAsync(item => item.Id == ticketId
                && ((userId > 0 && item.UserId == userId)
                    || (item.RequesterEmail != null && item.RequesterEmail.Trim().ToLower() == userEmail)));
    }

    private static string GenerateTicketCode()
    {
        return $"SUP-{DateTime.UtcNow:yyyyMMddHHmmss}-{RandomNumberGenerator.GetInt32(1000, 9999)}";
    }

    private static string BuildFollowUpSubject(string subject, string ticketCode)
    {
        var prefix = "Follow-up: ";
        var suffix = $" [{ticketCode}]";
        var baseSubject = string.IsNullOrWhiteSpace(subject) ? "Support issue" : subject.Trim();
        var maxBaseLength = 160 - prefix.Length - suffix.Length;

        if (maxBaseLength <= 0)
        {
            return $"{prefix}{ticketCode}";
        }

        if (baseSubject.Length > maxBaseLength)
        {
            baseSubject = baseSubject[..maxBaseLength].TrimEnd();
        }

        return $"{prefix}{baseSubject}{suffix}";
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
                <strong>Category:</strong> {WebUtility.HtmlEncode(FormatLabel(ticket.Category))}<br/>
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
                <strong>Priority:</strong> {WebUtility.HtmlEncode(FormatLabel(ticket.Priority))}<br/>
                <strong>Triage:</strong> {WebUtility.HtmlEncode(ticket.TriageReason)}</p>
                <p><strong>Issue:</strong><br/>{WebUtility.HtmlEncode(ticket.Description).Replace("\n", "<br/>")}</p>";

            await (emailService ?? _emailService).SendNotificationEmailAsync(supportEmail, subject, body);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to notify support team for ticket {TicketCode}", ticket.TicketCode);
        }
    }

    private async Task PublishTicketCreatedNotificationAsync(
        SupportTicket ticket,
        INotificationService? notificationService = null)
    {
        try
        {
            var notifier = notificationService ?? _notificationService;

            await notifier.NotifyAdminsAsync(new NotificationMessageDto
            {
                Type = "support-ticket-created",
                Title = "New support ticket",
                Message = $"{ticket.TicketCode}: {ticket.Subject}",
                Data = new
                {
                    ticket.Id,
                    ticket.TicketCode,
                    ticket.Subject,
                    ticket.RequesterName,
                    ticket.RequesterEmail,
                    Status = NormalizeLifecycleStatus(ticket.Status),
                    ticket.Priority,
                    ticket.Category,
                    ticket.CreatedAtUtc
                }
            });

            if (ticket.UserId.HasValue)
            {
                await notifier.NotifyUserAsync(ticket.UserId.Value, new NotificationMessageDto
                {
                    Type = "support-ticket-received",
                    Title = "Support request received",
                    Message = $"Your ticket {ticket.TicketCode} has been received.",
                    Data = new
                    {
                        ticket.Id,
                        ticket.TicketCode,
                        Status = NormalizeLifecycleStatus(ticket.Status),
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

    private async Task PublishStudentMessageNotificationAsync(SupportTicket ticket, SupportTicketMessage message)
    {
        try
        {
            await _notificationService.NotifyAdminsAsync(new NotificationMessageDto
            {
                Type = "support-ticket-student-message",
                Title = "Student replied on support ticket",
                Message = $"{ticket.TicketCode}: {message.Message[..Math.Min(message.Message.Length, 80)]}",
                Data = new
                {
                    ticket.Id,
                    ticket.TicketCode,
                    Status = NormalizeLifecycleStatus(ticket.Status),
                    ticket.Priority,
                    MessageId = message.Id,
                    message.CreatedAtUtc
                }
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to publish student support message notification for {TicketCode}", ticket.TicketCode);
        }
    }

    private async Task PublishTicketUpdatedNotificationAsync(SupportTicket ticket, string updateText)
    {
        try
        {
            await _notificationService.NotifyAdminsAsync(new NotificationMessageDto
            {
                Type = "support-ticket-updated-admin",
                Title = "Support ticket updated",
                Message = $"{ticket.TicketCode}: {updateText}",
                Data = new
                {
                    ticket.Id,
                    ticket.TicketCode,
                    Status = NormalizeLifecycleStatus(ticket.Status),
                    ticket.Priority,
                    ticket.UpdatedAtUtc
                }
            });

            if (ticket.UserId.HasValue)
            {
                await _notificationService.NotifyUserAsync(ticket.UserId.Value, new NotificationMessageDto
                {
                    Type = "support-ticket-updated",
                    Title = "Support ticket updated",
                    Message = $"{ticket.TicketCode}: {updateText}",
                    Data = new
                    {
                        ticket.Id,
                        ticket.TicketCode,
                        Status = NormalizeLifecycleStatus(ticket.Status),
                        ticket.Priority,
                        ticket.UpdatedAtUtc
                    }
                });
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to publish support ticket update notifications for {TicketCode}", ticket.TicketCode);
        }
    }

    private void QueueTicketCreatedWork(SupportTicket ticket)
    {
        var snapshot = new SupportTicket
        {
            Id = ticket.Id,
            UserId = ticket.UserId,
            TicketCode = ticket.TicketCode,
            RequesterName = ticket.RequesterName,
            RequesterEmail = ticket.RequesterEmail,
            RequesterPhoneNumber = ticket.RequesterPhoneNumber,
            Subject = ticket.Subject,
            Status = NormalizeLifecycleStatus(ticket.Status),
            Priority = ticket.Priority,
            Category = ticket.Category,
            Description = ticket.Description,
            TriageReason = ticket.TriageReason,
            CreatedAtUtc = ticket.CreatedAtUtc,
            UpdatedAtUtc = ticket.UpdatedAtUtc,
        };

        _ = Task.Run(async () =>
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var emailService = scope.ServiceProvider.GetRequiredService<IEmailService>();
                var notificationService = scope.ServiceProvider.GetRequiredService<INotificationService>();

                await Task.WhenAll(
                    PublishTicketCreatedNotificationAsync(snapshot, notificationService),
                    NotifyRequesterCreatedAsync(snapshot, emailService),
                    NotifySupportTeamAsync(snapshot, emailService));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to queue support ticket notifications for {TicketCode}", snapshot.TicketCode);
            }
        });
    }

    private async Task<SupportTicket?> GetHydratedTicketAsync(int ticketId)
    {
        return await _context.SupportTickets
            .AsNoTracking()
            .Include(item => item.ParentTicket)
            .Include(item => item.FollowUpTickets)
            .Include(item => item.AssignedAdmin)
            .Include(item => item.UpdatedByAdmin)
            .Include(item => item.Messages.OrderBy(m => m.CreatedAtUtc))
            .FirstOrDefaultAsync(item => item.Id == ticketId);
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

    private static string FormatLabel(string value)
    {
        return string.Join(' ', value
            .Split('-', StringSplitOptions.RemoveEmptyEntries)
            .Select(part => char.ToUpperInvariant(part[0]) + part[1..]));
    }

    private static string NormalizeLifecycleStatus(string value)
    {
        var normalized = value.Trim().ToLowerInvariant();
        return normalized == SupportTicketStatuses.Escalated
            ? SupportTicketStatuses.InProgress
            : normalized;
    }

    private static string BuildUserName(string? firstName, string? lastName)
    {
        var fullName = string.Join(' ', new[] { firstName, lastName }.Where(value => !string.IsNullOrWhiteSpace(value)));
        return fullName.Trim();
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

    private static SupportTicketLinkedTicketDto? MapLinkedTicket(SupportTicket? ticket)
    {
        if (ticket == null)
        {
            return null;
        }

        return new SupportTicketLinkedTicketDto
        {
            Id = ticket.Id,
            TicketCode = ticket.TicketCode,
            Subject = ticket.Subject,
            Category = ticket.Category,
            Priority = ticket.Priority,
            Status = NormalizeLifecycleStatus(ticket.Status),
            Description = ticket.Description,
            ResolutionSummary = ticket.ResolutionSummary,
            CreatedAtUtc = ticket.CreatedAtUtc,
            ResolvedAtUtc = ticket.ResolvedAtUtc,
            ClosedAtUtc = ticket.ClosedAtUtc,
            UpdatedAtUtc = ticket.UpdatedAtUtc,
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
            ParentTicketId = ticket.ParentTicketId,
            RequesterName = ticket.RequesterName,
            RequesterEmail = ticket.RequesterEmail,
            RequesterPhoneNumber = ticket.RequesterPhoneNumber,
            Subject = ticket.Subject,
            Category = ticket.Category,
            Priority = ticket.Priority,
            Description = ticket.Description,
            AttachmentImageUrl = ticket.AttachmentImageUrl,
            Status = NormalizeLifecycleStatus(ticket.Status),
            Source = ticket.Source,
            TriageReason = ticket.TriageReason,
            Tags = ParseTags(ticket.TagsCsv),
            AdminResponse = ticket.AdminResponse,
            ResolutionSummary = ticket.ResolutionSummary,
            FollowUpReason = ticket.FollowUpReason,
            AssignedAdminId = ticket.AssignedAdminId,
            AssignedAdminName = BuildUserName(ticket.AssignedAdmin?.FirstName, ticket.AssignedAdmin?.LastName),
            UpdatedByAdminId = ticket.UpdatedByAdminId,
            UpdatedByAdminName = BuildUserName(ticket.UpdatedByAdmin?.FirstName, ticket.UpdatedByAdmin?.LastName),
            AssignedAtUtc = ticket.AssignedAtUtc,
            FirstRespondedAtUtc = ticket.FirstRespondedAtUtc,
            ResolvedAtUtc = ticket.ResolvedAtUtc,
            ClosedAtUtc = ticket.ClosedAtUtc,
            ReopenedAtUtc = ticket.ReopenedAtUtc,
            FollowUpCount = ticket.FollowUpTickets?.Count ?? 0,
            ParentTicket = MapLinkedTicket(ticket.ParentTicket),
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

    private static (string Priority, string Category, string Reason, string[] Tags) InferSmartTicketing(string subject, string description, string? requestedCategory)
    {
        var text = $"{subject} {description}".ToLowerInvariant();

        var priority = SupportTicketPriorities.Medium;
        var reason = "Auto triage: default medium priority";

        if (HighPriorityKeywords.Any(text.Contains))
        {
            priority = SupportTicketPriorities.High;
            reason = "Auto triage: urgent/exam/deadline keyword detected";
        }
        else if (MediumPriorityKeywords.Any(text.Contains))
        {
            priority = SupportTicketPriorities.Medium;
            reason = "Auto triage: login/error keyword detected";
        }
        else if (LowPriorityKeywords.Any(text.Contains))
        {
            priority = SupportTicketPriorities.Low;
            reason = "Auto triage: suggestion/feedback keyword detected";
        }

        var category = SupportTicketCategories.GeneralInquiry;
        if (PaymentCategoryKeywords.Any(text.Contains))
        {
            category = SupportTicketCategories.PaymentIssue;
        }
        else if (EventCategoryKeywords.Any(text.Contains))
        {
            category = SupportTicketCategories.EventManagement;
        }
        else if (StudyAreaCategoryKeywords.Any(text.Contains))
        {
            category = SupportTicketCategories.StudyAreaSupport;
        }
        else if (SportsCouncilKeywords.Any(text.Contains))
        {
            category = SupportTicketCategories.SportsCouncil;
        }
        else if (SportsCityKeywords.Any(text.Contains))
        {
            category = SupportTicketCategories.SportsCity;
        }
        else if (SportsBookingKeywords.Any(text.Contains))
        {
            category = SupportTicketCategories.SportsBooking;
        }
        else if (SportsHubKeywords.Any(text.Contains))
        {
            category = SupportTicketCategories.SportsHub;
        }
        else if (TeamManagementKeywords.Any(text.Contains))
        {
            category = SupportTicketCategories.TeamManagement;
        }
        else if (MediaClubKeywords.Any(text.Contains))
        {
            category = SupportTicketCategories.MediaClub;
        }
        else if (AcademicCategoryKeywords.Any(text.Contains))
        {
            category = SupportTicketCategories.AcademicSupport;
        }
        else if (AccountCategoryKeywords.Any(text.Contains))
        {
            category = SupportTicketCategories.AccountAccessSupport;
        }
        else if (TechnicalCategoryKeywords.Any(text.Contains))
        {
            category = SupportTicketCategories.TechnicalIssue;
        }
        else if (!string.IsNullOrWhiteSpace(requestedCategory))
        {
            var normalized = requestedCategory.Trim().ToLowerInvariant();
            normalized = normalized switch
            {
                SupportTicketCategories.TechnicalSupport => SupportTicketCategories.TechnicalIssue,
                SupportTicketCategories.Events => SupportTicketCategories.EventManagement,
                SupportTicketCategories.Sports => SupportTicketCategories.SportsBooking,
                SupportTicketCategories.ClubManagement => SupportTicketCategories.TeamManagement,
                SupportTicketCategories.AccountProblem => SupportTicketCategories.AccountAccessSupport,
                _ => normalized
            };

            if (SupportTicketCategories.IsValid(normalized))
            {
                category = normalized;
            }
        }

        var tags = new List<string>
        {
            category,
            priority,
            "auto-triaged"
        };

        if (text.Contains("exam")) tags.Add("exam");
        if (text.Contains("payment")) tags.Add("payment");
        if (text.Contains("login")) tags.Add("login");
        if (text.Contains("error")) tags.Add("bug");
        if (text.Contains("study")) tags.Add("study-area");
        if (text.Contains("sports")) tags.Add("sports");
        if (text.Contains("event")) tags.Add("events");

        return (priority, category, reason, tags.Distinct(StringComparer.OrdinalIgnoreCase).ToArray());
    }

    private async Task<int?> FindAutoAssigneeIdAsync(string category)
    {
        var activeAdmins = await _context.Admins
            .AsNoTracking()
            .Where(item => item.IsActive)
            .Select(item => new { item.Id, item.Department, item.Role })
            .ToListAsync();

        if (activeAdmins.Count == 0)
        {
            return null;
        }

        if (CategoryAssignmentHints.TryGetValue(category, out var hint))
        {
            var hit = activeAdmins.FirstOrDefault(item =>
                (!string.IsNullOrWhiteSpace(item.Department) && item.Department.Contains(hint, StringComparison.OrdinalIgnoreCase))
                || (!string.IsNullOrWhiteSpace(item.Role) && item.Role.Contains(hint, StringComparison.OrdinalIgnoreCase))
                || (string.Equals(hint, "developer", StringComparison.OrdinalIgnoreCase)
                    && !string.IsNullOrWhiteSpace(item.Department)
                    && (item.Department.Contains("it", StringComparison.OrdinalIgnoreCase)
                        || item.Department.Contains("tech", StringComparison.OrdinalIgnoreCase))));

            if (hit != null)
            {
                return hit.Id;
            }
        }

        return activeAdmins
            .OrderBy(item => item.Role == "superadmin")
            .Select(item => (int?)item.Id)
            .FirstOrDefault();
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
}
