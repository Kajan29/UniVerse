using System.Text;
using System.Text.Json;
using UniVerse.Api.DTOs.SupportTickets;
using UniVerse.Api.Models;

namespace UniVerse.Api.Services.SupportTickets;

public class AiSupportTicketIntakeService : IAiSupportTicketIntakeService
{
    private const string OpenAiModel = "gpt-4.1-mini";
    private const string GeminiModel = "gemini-1.5-flash";

    private static readonly string[] SupportedCategories =
    [
        SupportTicketCategories.EventManagement,
        SupportTicketCategories.StudyAreaSupport,
        SupportTicketCategories.SportsBooking,
        SupportTicketCategories.SportsCity,
        SupportTicketCategories.SportsCouncil,
        SupportTicketCategories.SportsHub,
        SupportTicketCategories.TeamManagement,
        SupportTicketCategories.MediaClub,
        SupportTicketCategories.AccountAccessSupport,
        SupportTicketCategories.TechnicalIssue,
        SupportTicketCategories.PaymentIssue,
        SupportTicketCategories.AcademicSupport,
        SupportTicketCategories.GeneralInquiry,
    ];

    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;
    private readonly ILogger<AiSupportTicketIntakeService> _logger;

    public AiSupportTicketIntakeService(
        HttpClient httpClient,
        IConfiguration configuration,
        ILogger<AiSupportTicketIntakeService> logger)
    {
        _httpClient = httpClient;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task<SupportTicketAiIntakeSuggestionDto> AnalyzeAsync(string rawInput, CancellationToken cancellationToken = default)
    {
        var sanitizedInput = (rawInput ?? string.Empty).Trim();
        if (sanitizedInput.Length < 6)
        {
            throw new InvalidOperationException("Please provide more details so AI can prepare the ticket.");
        }

        var openAiApiKey = Environment.GetEnvironmentVariable("OPENAI_API_KEY")
            ?? _configuration["OpenAI:ApiKey"]
            ?? string.Empty;
        var configuredModel = (Environment.GetEnvironmentVariable("OPENAI_MODEL")
            ?? _configuration["OpenAI:Model"]
            ?? OpenAiModel).Trim();
        var geminiApiKey = Environment.GetEnvironmentVariable("GEMINI_API_KEY")
            ?? _configuration["Gemini:ApiKey"]
            ?? string.Empty;

        if (string.IsNullOrWhiteSpace(configuredModel))
        {
            configuredModel = OpenAiModel;
        }

        if (!string.IsNullOrWhiteSpace(openAiApiKey))
        {
            var openAiResult = await TryOpenAiSuggestionAsync(sanitizedInput, openAiApiKey, configuredModel, cancellationToken);
            if (openAiResult != null)
            {
                return openAiResult;
            }
        }
        else
        {
            _logger.LogWarning("OPENAI_API_KEY is not configured for support intake.");
        }

        if (!string.IsNullOrWhiteSpace(geminiApiKey))
        {
            var geminiResult = await TryGeminiSuggestionAsync(sanitizedInput, geminiApiKey, cancellationToken);
            if (geminiResult != null)
            {
                return geminiResult;
            }
        }
        else
        {
            _logger.LogWarning("GEMINI_API_KEY is not configured for support intake.");
        }

        _logger.LogWarning("AI providers unavailable for support intake. Using rules-based professional English fallback.");
        return BuildRulesFallbackSuggestion(sanitizedInput);
    }

    private async Task<SupportTicketAiIntakeSuggestionDto?> TryOpenAiSuggestionAsync(
        string rawInput,
        string apiKey,
        string modelName,
        CancellationToken cancellationToken)
    {
        try
        {
            using var request = BuildOpenAiRequest(rawInput, apiKey, modelName);
            using var response = await _httpClient.SendAsync(request, cancellationToken);
            var responseBody = await response.Content.ReadAsStringAsync(cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("OpenAI intake call failed with status {StatusCode}.", response.StatusCode);
                return null;
            }

            var content = ExtractOpenAiAssistantContent(responseBody);
            if (string.IsNullOrWhiteSpace(content))
            {
                _logger.LogWarning("OpenAI intake returned empty content.");
                return null;
            }

            var parsed = ParseSuggestion(content, modelName);
            return NormalizeSuggestion(parsed, rawInput, modelName);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "OpenAI support intake parsing failed.");
            return null;
        }
    }

    private async Task<SupportTicketAiIntakeSuggestionDto?> TryGeminiSuggestionAsync(
        string rawInput,
        string apiKey,
        CancellationToken cancellationToken)
    {
        try
        {
            using var request = BuildGeminiRequest(rawInput, apiKey);
            using var response = await _httpClient.SendAsync(request, cancellationToken);
            var responseBody = await response.Content.ReadAsStringAsync(cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("Gemini intake call failed with status {StatusCode}.", response.StatusCode);
                return null;
            }

            var content = ExtractGeminiAssistantContent(responseBody);
            if (string.IsNullOrWhiteSpace(content))
            {
                _logger.LogWarning("Gemini intake returned empty content.");
                return null;
            }

            var parsed = ParseSuggestion(content, GeminiModel);
            return NormalizeSuggestion(parsed, rawInput, GeminiModel);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Gemini support intake parsing failed.");
            return null;
        }
    }

    private static HttpRequestMessage BuildOpenAiRequest(string rawInput, string apiKey, string modelName)
    {
        var prompt = BuildUnifiedPrompt(rawInput);

        var payload = new
        {
            model = modelName,
            response_format = new { type = "json_object" },
            messages = new object[]
            {
                new
                {
                    role = "system",
                    content = "You are a multilingual university support assistant. Convert mixed-language input into professional English for a support form. Return JSON only."
                },
                new
                {
                    role = "user",
                    content = prompt
                }
            },
            temperature = 0.2,
            max_tokens = 700
        };

        var request = new HttpRequestMessage(HttpMethod.Post, "https://api.openai.com/v1/chat/completions")
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
        };

        request.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", apiKey);
        return request;
    }

    private static HttpRequestMessage BuildGeminiRequest(string rawInput, string apiKey)
    {
        var prompt = BuildUnifiedPrompt(rawInput);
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
                temperature = 0.2,
                topP = 0.9,
                maxOutputTokens = 700
            }
        };

        return new HttpRequestMessage(HttpMethod.Post, endpoint)
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
        };
    }

    private static string BuildUnifiedPrompt(string rawInput)
    {
        var categories = string.Join(", ", SupportedCategories);

        var sb = new StringBuilder();
        sb.AppendLine("User submitted a Contact Us message.");
        sb.AppendLine("Input may be English, Tanglish, Tamil, Sinhala, or mixed language.");
        sb.AppendLine("Translate and normalize it into professional English for a university support ticket form.");
        sb.AppendLine();
        sb.AppendLine("Return a JSON object with these keys only:");
        sb.AppendLine("- translatedEnglishText: Full meaning translated to clear professional English.");
        sb.AppendLine("- subject: Professional English support ticket subject (5-160 chars).");
        sb.AppendLine("- description: Detailed professional English description suitable for support team (10-2000 chars).");
        sb.AppendLine($"- category: One of [{categories}].");
        sb.AppendLine("- requesterName: Extract if present, else empty string.");
        sb.AppendLine("- requesterEmail: Extract if present, else empty string.");
        sb.AppendLine("- requesterPhoneNumber: Extract if present, else empty string.");
        sb.AppendLine("- detectedLanguage: short language tag like ta/en/ta-Latn/mixed.");
        sb.AppendLine();
        sb.AppendLine("Rules:");
        sb.AppendLine("- Keep meaning accurate; do not invent facts.");
        sb.AppendLine("- If message is already English, improve readability and preserve intent.");
        sb.AppendLine("- Subject and description must be in English only.");
        sb.AppendLine("- category must be valid from the allowed list.");
        sb.AppendLine("- Return strictly valid JSON.");
        sb.AppendLine();
        sb.AppendLine("Raw user input:");
        sb.AppendLine(rawInput);

        return sb.ToString();
    }

    private static string ExtractOpenAiAssistantContent(string responseBody)
    {
        using var doc = JsonDocument.Parse(responseBody);

        if (!doc.RootElement.TryGetProperty("choices", out var choices)
            || choices.ValueKind != JsonValueKind.Array
            || choices.GetArrayLength() == 0)
        {
            return string.Empty;
        }

        var first = choices[0];
        if (!first.TryGetProperty("message", out var message))
        {
            return string.Empty;
        }

        if (!message.TryGetProperty("content", out var content) || content.ValueKind != JsonValueKind.String)
        {
            return string.Empty;
        }

        return content.GetString() ?? string.Empty;
    }

    private static string ExtractGeminiAssistantContent(string responseBody)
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

    private static SupportTicketAiIntakeSuggestionDto ParseSuggestion(string jsonContent, string modelName)
    {
        using var doc = JsonDocument.Parse(jsonContent);
        var root = doc.RootElement;

        return new SupportTicketAiIntakeSuggestionDto
        {
            TranslatedEnglishText = GetString(root, "translatedEnglishText"),
            Subject = GetString(root, "subject"),
            Description = GetString(root, "description"),
            Category = GetString(root, "category"),
            RequesterName = GetOptionalString(root, "requesterName"),
            RequesterEmail = GetOptionalString(root, "requesterEmail"),
            RequesterPhoneNumber = GetOptionalString(root, "requesterPhoneNumber"),
            DetectedLanguage = GetOptionalString(root, "detectedLanguage"),
            Model = modelName,
        };
    }

    private static string GetString(JsonElement root, string propertyName)
    {
        if (!root.TryGetProperty(propertyName, out var property) || property.ValueKind != JsonValueKind.String)
        {
            return string.Empty;
        }

        return property.GetString()?.Trim() ?? string.Empty;
    }

    private static string? GetOptionalString(JsonElement root, string propertyName)
    {
        var value = GetString(root, propertyName);
        return string.IsNullOrWhiteSpace(value) ? null : value;
    }

    private static SupportTicketAiIntakeSuggestionDto NormalizeSuggestion(SupportTicketAiIntakeSuggestionDto suggestion, string rawInput, string modelName)
    {
        var normalizedCategory = NormalizeCategory(suggestion.Category);
        var fallbackText = BuildEnglishCategorySummary(normalizedCategory);

        var translatedEnglish = Coalesce(suggestion.TranslatedEnglishText, fallbackText, 2000);
        if (!ContainsLatinChars(translatedEnglish))
        {
            translatedEnglish = fallbackText;
        }

        var subject = Coalesce(suggestion.Subject, string.Empty, 160);
        var description = Coalesce(suggestion.Description, string.Empty, 2000);

        if (subject.Length < 5 || !ContainsLatinChars(subject))
        {
            subject = BuildEnglishSubjectFallback(normalizedCategory);
        }

        if (description.Length < 10 || !ContainsLatinChars(description))
        {
            description = BuildEnglishDescriptionFallback(translatedEnglish, rawInput);
        }

        return new SupportTicketAiIntakeSuggestionDto
        {
            TranslatedEnglishText = translatedEnglish,
            Subject = subject,
            Description = description,
            Category = normalizedCategory,
            RequesterName = TrimOrNull(suggestion.RequesterName, 120),
            RequesterEmail = TrimOrNull(suggestion.RequesterEmail, 120),
            RequesterPhoneNumber = TrimOrNull(suggestion.RequesterPhoneNumber, 20),
            DetectedLanguage = TrimOrNull(suggestion.DetectedLanguage, 32),
            Model = modelName,
        };
    }

    private static SupportTicketAiIntakeSuggestionDto BuildRulesFallbackSuggestion(string rawInput)
    {
        var normalizedCategory = InferCategory(rawInput);
        var translatedEnglish = BuildEnglishDescriptionFallback(BuildEnglishCategorySummary(normalizedCategory), rawInput);

        return new SupportTicketAiIntakeSuggestionDto
        {
            TranslatedEnglishText = translatedEnglish,
            Subject = BuildEnglishSubjectFallback(normalizedCategory),
            Description = translatedEnglish,
            Category = normalizedCategory,
            RequesterName = null,
            RequesterEmail = null,
            RequesterPhoneNumber = null,
            DetectedLanguage = "unknown",
            Model = "rules-fallback",
        };
    }

    private static string BuildEnglishSubjectFallback(string category)
    {
        return category switch
        {
            SupportTicketCategories.AccountAccessSupport => "Unable to sign in to account",
            SupportTicketCategories.TechnicalIssue => "Technical issue requires assistance",
            SupportTicketCategories.StudyAreaSupport => "Study area booking assistance needed",
            SupportTicketCategories.SportsBooking => "Sports facility booking issue",
            SupportTicketCategories.EventManagement => "Event registration or schedule issue",
            SupportTicketCategories.PaymentIssue => "Payment-related support request",
            _ => "Support request requires review"
        };
    }

    private static string BuildEnglishCategorySummary(string category)
    {
        return category switch
        {
            SupportTicketCategories.AccountAccessSupport => "The user is facing an account access or login issue and needs assistance to regain access.",
            SupportTicketCategories.TechnicalIssue => "The user reported a technical problem affecting normal platform usage.",
            SupportTicketCategories.StudyAreaSupport => "The user encountered a study area seat or booking-related issue.",
            SupportTicketCategories.SportsBooking => "The user experienced an issue while booking a sports facility or slot.",
            SupportTicketCategories.EventManagement => "The user reported an issue related to event registration, volunteering, or scheduling.",
            SupportTicketCategories.PaymentIssue => "The user reported a billing, fee, or payment processing issue.",
            _ => "The user submitted a support request that needs administrative review."
        };
    }

    private static string BuildEnglishDescriptionFallback(string translatedEnglishSummary, string rawInput)
    {
        var sanitizedRaw = rawInput.Trim();
        if (sanitizedRaw.Length > 500)
        {
            sanitizedRaw = sanitizedRaw[..500].TrimEnd();
        }

        return $"{translatedEnglishSummary}\n\nOriginal user message:\n{sanitizedRaw}";
    }

    private static string Coalesce(string? first, string fallback, int maxLength)
    {
        var value = string.IsNullOrWhiteSpace(first) ? fallback : first.Trim();
        if (value.Length > maxLength)
        {
            return value[..maxLength].TrimEnd();
        }

        return value;
    }

    private static string NormalizeCategory(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return SupportTicketCategories.GeneralInquiry;
        }

        var normalized = value.Trim().ToLowerInvariant();
        normalized = normalized switch
        {
            SupportTicketCategories.Events => SupportTicketCategories.EventManagement,
            SupportTicketCategories.Sports => SupportTicketCategories.SportsBooking,
            SupportTicketCategories.ClubManagement => SupportTicketCategories.TeamManagement,
            SupportTicketCategories.TechnicalSupport => SupportTicketCategories.TechnicalIssue,
            SupportTicketCategories.AccountProblem => SupportTicketCategories.AccountAccessSupport,
            _ => normalized
        };

        return SupportedCategories.Contains(normalized) ? normalized : SupportTicketCategories.GeneralInquiry;
    }

    private static string InferCategory(string text)
    {
        var value = text.ToLowerInvariant();

        if (value.Contains("study") || value.Contains("seat") || value.Contains("library"))
        {
            return SupportTicketCategories.StudyAreaSupport;
        }

        if (value.Contains("sports") || value.Contains("court") || value.Contains("ground") || value.Contains("booking"))
        {
            return SupportTicketCategories.SportsBooking;
        }

        if (value.Contains("event") || value.Contains("volunteer") || value.Contains("registration"))
        {
            return SupportTicketCategories.EventManagement;
        }

        if (value.Contains("payment") || value.Contains("refund") || value.Contains("invoice") || value.Contains("fee"))
        {
            return SupportTicketCategories.PaymentIssue;
        }

        if (value.Contains("login") || value.Contains("password") || value.Contains("otp") || value.Contains("account"))
        {
            return SupportTicketCategories.AccountAccessSupport;
        }

        if (value.Contains("error") || value.Contains("bug") || value.Contains("crash") || value.Contains("not working"))
        {
            return SupportTicketCategories.TechnicalIssue;
        }

        return SupportTicketCategories.GeneralInquiry;
    }

    private static string? TrimOrNull(string? value, int maxLength)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        var trimmed = value.Trim();
        return trimmed.Length > maxLength ? trimmed[..maxLength] : trimmed;
    }

    private static bool ContainsLatinChars(string value)
    {
        return value.Any(ch => (ch >= 'A' && ch <= 'Z') || (ch >= 'a' && ch <= 'z'));
    }
}
