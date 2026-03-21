using UniVerse.Api.Models;

namespace UniVerse.Api.Services.SupportTickets;

public interface IAiSupportTicketResponseService
{
    Task<string> GenerateReplyAsync(SupportTicket ticket, string? tone, string? extraContext, CancellationToken cancellationToken = default);
}
