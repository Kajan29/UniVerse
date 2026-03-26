using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using UniVerse.Api.DTOs.Media;

namespace UniVerse.Api.Services.Media;

public class AiPosterGenerationService : IAiPosterGenerationService
{
    private const string GeminiModel = "gemini-1.5-flash";

    private static readonly List<PosterTemplateMetadata> Templates =
    [
        new PosterTemplateMetadata
        {
            Id = 1,
            Name = "Event Announcement",
            LayoutType = "headline-top-with-details-bottom",
            DefaultTextFields = ["Title", "Date", "Venue", "Call to Action"],
            ColorPalette = ["#0F172A", "#2563EB", "#F8FAFC", "#38BDF8"]
        },
        new PosterTemplateMetadata
        {
            Id = 2,
            Name = "Workshop Invite",
            LayoutType = "center-focus-with-speaker-details",
            DefaultTextFields = ["Workshop Name", "Speaker", "Time", "Registration"],
            ColorPalette = ["#111827", "#059669", "#ECFDF5", "#34D399"]
        },
        new PosterTemplateMetadata
        {
            Id = 3,
            Name = "Sports Day",
            LayoutType = "dynamic-diagonal-with-score-strip",
            DefaultTextFields = ["Event", "Date", "Location", "Team Spirit Line"],
            ColorPalette = ["#7F1D1D", "#DC2626", "#FEF2F2", "#F59E0B"]
        },
        new PosterTemplateMetadata
        {
            Id = 4,
            Name = "Cultural Night",
            LayoutType = "hero-center-with-program-list",
            DefaultTextFields = ["Event Name", "Performances", "Date & Time", "Tickets"],
            ColorPalette = ["#312E81", "#C026D3", "#FDF4FF", "#F59E0B"]
        }
    ];

    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;
    private readonly IAiPosterPromptBuilder _promptBuilder;
    private readonly ILogger<AiPosterGenerationService> _logger;

    public AiPosterGenerationService(
        HttpClient httpClient,
        IConfiguration configuration,
        IAiPosterPromptBuilder promptBuilder,
        ILogger<AiPosterGenerationService> logger)
    {
        _httpClient = httpClient;
        _configuration = configuration;
        _promptBuilder = promptBuilder;
        _logger = logger;
    }

    public PosterTemplateMetadata? GetTemplateById(int? templateId)
    {
        if (!templateId.HasValue)
        {
            return null;
        }

        return Templates.FirstOrDefault(t => t.Id == templateId.Value);
    }

    public async Task<GeneratePosterResponse> GeneratePosterAsync(GeneratePosterRequest request, CancellationToken cancellationToken = default)
    {
        var selectedTemplate = GetTemplateById(request.TemplateId);
        var prompt = _promptBuilder.BuildPrompt(selectedTemplate, request.Description, request.Style);

        var apiKey = Environment.GetEnvironmentVariable("GEMINI_API_KEY")
            ?? _configuration["Gemini:ApiKey"]
            ?? string.Empty;

        if (string.IsNullOrWhiteSpace(apiKey))
        {
            _logger.LogWarning("Gemini API key is not configured. Using deterministic fallback poster JSON.");
            return new GeneratePosterResponse
            {
                Prompt = prompt,
                Design = BuildFallbackDesign(selectedTemplate, request.Style, request.Description)
            };
        }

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
                temperature = 0.6,
                topP = 0.9,
                maxOutputTokens = 1400,
                responseMimeType = "application/json"
            }
        };

        using var requestMessage = new HttpRequestMessage(HttpMethod.Post, endpoint)
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
        };

        using var response = await _httpClient.SendAsync(requestMessage, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogWarning("Gemini poster generation failed. Status: {StatusCode}", response.StatusCode);
            return new GeneratePosterResponse
            {
                Prompt = prompt,
                Design = BuildFallbackDesign(selectedTemplate, request.Style, request.Description)
            };
        }

        var text = ExtractGeminiText(body);
        var parsedDesign = ParsePosterDesign(text);

        if (parsedDesign == null)
        {
            _logger.LogWarning("Gemini returned invalid JSON payload for poster generation. Falling back.");
            parsedDesign = BuildFallbackDesign(selectedTemplate, request.Style, request.Description);
        }

        return new GeneratePosterResponse
        {
            Prompt = prompt,
            Design = NormalizeDesign(parsedDesign, selectedTemplate, request.Style)
        };
    }

    private static PosterDesignJson NormalizeDesign(PosterDesignJson design, PosterTemplateMetadata? selectedTemplate, string requestedStyle)
    {
        design.Template = string.IsNullOrWhiteSpace(design.Template)
            ? selectedTemplate?.Name ?? "Custom"
            : design.Template.Trim();
        design.Style = string.IsNullOrWhiteSpace(design.Style)
            ? requestedStyle
            : design.Style.Trim();

        design.Colors = design.Colors
            .Where(IsValidHex)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(6)
            .ToList();

        if (design.Colors.Count == 0)
        {
            design.Colors = selectedTemplate?.ColorPalette?.Take(3).ToList() ?? ["#0F172A", "#2563EB", "#F8FAFC"];
        }

        var safeElements = new List<PosterDesignElement>();
        foreach (var element in design.Elements.Take(20))
        {
            if (string.IsNullOrWhiteSpace(element.Id))
            {
                element.Id = Guid.NewGuid().ToString("N");
            }

            var type = (element.Type ?? "text").Trim().ToLowerInvariant();
            if (type != "text" && type != "image" && type != "shape")
            {
                type = "text";
            }

            element.Type = type;
            element.X = Clamp(element.X, 0, 1200);
            element.Y = Clamp(element.Y, 0, 1600);
            element.Width = Clamp(element.Width, 40, 1200);
            element.Height = Clamp(element.Height, 20, 1600);
            element.Properties ??= new PosterElementProperties();

            if (!string.IsNullOrWhiteSpace(element.Properties.Color) && !IsValidHex(element.Properties.Color))
            {
                element.Properties.Color = null;
            }

            if (element.Type == "text" && string.IsNullOrWhiteSpace(element.Properties.Content))
            {
                element.Properties.Content = "Untitled";
            }

            safeElements.Add(element);
        }

        if (safeElements.Count == 0)
        {
            safeElements = BuildFallbackDesign(selectedTemplate, requestedStyle, "").Elements;
        }

        design.Elements = safeElements;
        return design;
    }

    private static decimal Clamp(decimal value, decimal min, decimal max)
    {
        if (value < min) return min;
        if (value > max) return max;
        return value;
    }

    private static bool IsValidHex(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return false;
        }

        return Regex.IsMatch(value.Trim(), "^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$");
    }

    private static PosterDesignJson? ParsePosterDesign(string raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
        {
            return null;
        }

        var cleaned = raw.Trim();
        if (cleaned.StartsWith("```") && cleaned.EndsWith("```"))
        {
            cleaned = cleaned.Trim('`');
            cleaned = cleaned.Replace("json", string.Empty, StringComparison.OrdinalIgnoreCase).Trim();
        }

        PosterDesignJson? parsed = TryDeserialize(cleaned);
        if (parsed != null)
        {
            return parsed;
        }

        var start = cleaned.IndexOf('{');
        var end = cleaned.LastIndexOf('}');
        if (start >= 0 && end > start)
        {
            var jsonSlice = cleaned.Substring(start, end - start + 1);
            return TryDeserialize(jsonSlice);
        }

        return null;
    }

    private static PosterDesignJson? TryDeserialize(string json)
    {
        try
        {
            var options = new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            };
            return JsonSerializer.Deserialize<PosterDesignJson>(json, options);
        }
        catch
        {
            return null;
        }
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

    private static PosterDesignJson BuildFallbackDesign(PosterTemplateMetadata? template, string style, string description)
    {
        var title = string.IsNullOrWhiteSpace(description) ? "University Event" : description.Trim();
        var palette = template?.ColorPalette?.Take(3).ToList() ?? ["#0F172A", "#2563EB", "#F8FAFC"];

        return new PosterDesignJson
        {
            Template = template?.Name ?? "Custom",
            Style = style,
            Colors = palette,
            Elements =
            [
                new PosterDesignElement
                {
                    Id = Guid.NewGuid().ToString("N"),
                    Type = "text",
                    X = 100,
                    Y = 120,
                    Width = 1000,
                    Height = 120,
                    Properties = new PosterElementProperties
                    {
                        Content = title,
                        FontSize = 64,
                        Color = palette[0]
                    }
                },
                new PosterDesignElement
                {
                    Id = Guid.NewGuid().ToString("N"),
                    Type = "text",
                    X = 110,
                    Y = 280,
                    Width = 900,
                    Height = 80,
                    Properties = new PosterElementProperties
                    {
                        Content = "Join us for an unforgettable experience",
                        FontSize = 36,
                        Color = palette.Count > 1 ? palette[1] : "#2563EB"
                    }
                },
                new PosterDesignElement
                {
                    Id = Guid.NewGuid().ToString("N"),
                    Type = "shape",
                    X = 90,
                    Y = 420,
                    Width = 420,
                    Height = 120,
                    Properties = new PosterElementProperties
                    {
                        Content = "Register Now",
                        FontSize = 30,
                        Color = palette.Count > 2 ? palette[2] : "#F8FAFC",
                        Shape = "rounded-rectangle"
                    }
                }
            ]
        };
    }
}
