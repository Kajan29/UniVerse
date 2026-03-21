using System.Text;
using System.Text.Json;
using UniVerse.Api.Models;

namespace UniVerse.Api.Services.SupportTickets;

public class AiSupportTicketResponseService : IAiSupportTicketResponseService
{
    private const string GeminiModel = "gemini-1.5-flash";

    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;
    private readonly ILogger<AiSupportTicketResponseService> _logger;

    public AiSupportTicketResponseService(
        HttpClient httpClient,
        IConfiguration configuration,
        ILogger<AiSupportTicketResponseService> logger)
    {
        _httpClient = httpClient;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task<string> GenerateReplyAsync(
        SupportTicket ticket,
        string? tone,
        string? extraContext,
        CancellationToken cancellationToken = default)
    {
        var apiKey = Environment.GetEnvironmentVariable("GEMINI_API_KEY")
            ?? _configuration["Gemini:ApiKey"]
            ?? string.Empty;

        if (string.IsNullOrWhiteSpace(apiKey))
        {
            _logger.LogWarning("Gemini API key is not configured. Using fallback support ticket response for ticket {TicketCode}.", ticket.TicketCode);
            return BuildFallbackReply(ticket, tone, extraContext);
        }

        var prompt = BuildPrompt(ticket, tone, extraContext);
        var endpoint = $"https://generativelanguage.googleapis.com/v1beta/models/{GeminiModel}:generateContent?key={apiKey}";
        var payload = new
        {
            contents = new[]
            {
                new
                {
                    parts = new[]
                    {
                        new { text = prompt }
                    }
                }
            },
            generationConfig = new
            {
                temperature = 0.5,
                topP = 0.9,
                maxOutputTokens = 700
            }
        };

        using var request = new HttpRequestMessage(HttpMethod.Post, endpoint)
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
        };

        using var response = await _httpClient.SendAsync(request, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogWarning("Gemini API failed for ticket {TicketCode}. Status: {StatusCode}", ticket.TicketCode, response.StatusCode);
            return BuildFallbackReply(ticket, tone, extraContext);
        }

        var text = ExtractGeminiText(body);
        if (string.IsNullOrWhiteSpace(text))
        {
            _logger.LogWarning("Gemini returned an empty response for ticket {TicketCode}. Using fallback.", ticket.TicketCode);
            return BuildFallbackReply(ticket, tone, extraContext);
        }

        return text.Trim();
    }

    private static string BuildPrompt(SupportTicket ticket, string? tone, string? extraContext)
    {
        var safeTone = string.IsNullOrWhiteSpace(tone) ? "professional, empathetic, and solution-oriented" : tone.Trim();
        var safeExtraContext = string.IsNullOrWhiteSpace(extraContext) ? "None" : extraContext.Trim();

        var sb = new StringBuilder();
        sb.AppendLine("You are a senior university helpdesk admin drafting a reply to a student support ticket.");
        sb.AppendLine("Write one polished response in plain text.");
        sb.AppendLine();
        sb.AppendLine("Rules:");
        sb.AppendLine($"- Tone: {safeTone}");
        sb.AppendLine("- Be clear, respectful, and concise.");
        sb.AppendLine("- Acknowledge the issue and include practical next steps.");
        sb.AppendLine("- If the issue is unresolved, explain what will happen next and when.");
        sb.AppendLine("- If details are missing, ask for the minimum specific details needed.");
        sb.AppendLine("- Do not invent actions already completed unless given in context.");
        sb.AppendLine("- Keep the response within 140-220 words.");
        sb.AppendLine("- Output only the final message text, no headings or markdown.");
        sb.AppendLine();
        sb.AppendLine("Ticket details:");
        sb.AppendLine($"- Ticket code: {ticket.TicketCode}");
        sb.AppendLine($"- Requester name: {ticket.RequesterName}");
        sb.AppendLine($"- Requester email: {ticket.RequesterEmail}");
        sb.AppendLine($"- Category: {ticket.Category}");
        sb.AppendLine($"- Priority: {ticket.Priority}");
        sb.AppendLine($"- Current status: {ticket.Status}");
        sb.AppendLine($"- Subject: {ticket.Subject}");
        sb.AppendLine("- Description:");
        sb.AppendLine(ticket.Description);
        sb.AppendLine();
        sb.AppendLine("Existing admin response (if any):");
        sb.AppendLine(string.IsNullOrWhiteSpace(ticket.AdminResponse) ? "None" : ticket.AdminResponse);
        sb.AppendLine();
        sb.AppendLine("Extra admin context:");
        sb.AppendLine(safeExtraContext);

        return sb.ToString();
    }

    private static string ExtractGeminiText(string responseBody)
    {
        using var doc = JsonDocument.Parse(responseBody);
        if (!doc.RootElement.TryGetProperty("candidates", out var candidates) || candidates.ValueKind != JsonValueKind.Array)
        {
            return string.Empty;
        }

        foreach (var candidate in candidates.EnumerateArray())
        {
            if (!candidate.TryGetProperty("content", out var content))
            {
                continue;
            }

            if (!content.TryGetProperty("parts", out var parts) || parts.ValueKind != JsonValueKind.Array)
            {
                continue;
            }

            foreach (var part in parts.EnumerateArray())
            {
                if (part.TryGetProperty("text", out var text) && text.ValueKind == JsonValueKind.String)
                {
                    return text.GetString() ?? string.Empty;
                }
            }
        }

        return string.Empty;
    }

    private static string BuildFallbackReply(SupportTicket ticket, string? tone, string? extraContext)
    {
        var effectiveTone = string.IsNullOrWhiteSpace(tone)
            ? "professional and empathetic"
            : tone.Trim();

        var hasExtraContext = !string.IsNullOrWhiteSpace(extraContext);
        var studentName = string.IsNullOrWhiteSpace(ticket.RequesterName) ? "there" : ticket.RequesterName.Trim();

        var lines = new List<string>
        {
            $"Hi {studentName},",
            string.Empty,
            $"Thank you for your message about \"{ticket.Subject}\". We understand how this is affecting you, and we are currently reviewing the issue with our support team.",
            string.Empty,
            $"Based on your ticket details, we will continue handling this with a {effectiveTone} approach and keep your request prioritized as {ticket.Priority}.",
        };

        if (hasExtraContext)
        {
            lines.Add("We have also noted the additional context you provided and included it in our follow-up.");
        }

        lines.Add(string.Empty);
        lines.Add("Our next update will include either a confirmed fix or specific next steps, and we will share that as soon as possible.");
        lines.Add("If you have any screenshots, timestamps, or error details, please reply with them so we can resolve this faster.");
        lines.Add(string.Empty);
        lines.Add("Best regards,");
        lines.Add("UniVerse Support Team");

        return string.Join(Environment.NewLine, lines);
    }
}
