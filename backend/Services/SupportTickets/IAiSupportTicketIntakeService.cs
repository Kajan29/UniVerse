using UniVerse.Api.DTOs.SupportTickets;

namespace UniVerse.Api.Services.SupportTickets;

public interface IAiSupportTicketIntakeService
{
    Task<SupportTicketAiIntakeSuggestionDto> AnalyzeAsync(string rawInput, CancellationToken cancellationToken = default);
}
