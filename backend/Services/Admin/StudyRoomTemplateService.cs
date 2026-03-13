using System.Text;
using System.Text.Json;
using UniVerse.Api.DTOs.Admin;
using UniVerse.Api.Models;

namespace UniVerse.Api.Services.Admin;

public class StudyRoomTemplateService : IStudyRoomTemplateService
{
    private static readonly HashSet<string> AllowedFurnitureTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "one-side-2chair",
        "double-side-2chair",
        "double-side-3chair"
    };

    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;
    private readonly ILogger<StudyRoomTemplateService> _logger;

    public StudyRoomTemplateService(HttpClient httpClient, IConfiguration configuration, ILogger<StudyRoomTemplateService> logger)
    {
        _httpClient = httpClient;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task<StudyRoomTemplateResponseDto> GenerateTemplatesAsync(
        StudyRoomLayout room,
        List<StudyRoomFurnitureItemDto> currentFurniture,
        int templateCount,
        CancellationToken cancellationToken = default)
    {
        var boundedTemplateCount = Math.Clamp(templateCount, 1, 6);
        var fallbackTemplates = GenerateFallbackTemplates(room, currentFurniture, boundedTemplateCount);

        var apiKey = Environment.GetEnvironmentVariable("GEMINI_API_KEY")
                     ?? _configuration["Gemini:ApiKey"]
                     ?? string.Empty;

        if (string.IsNullOrWhiteSpace(apiKey))
        {
            return new StudyRoomTemplateResponseDto
            {
                UsedAi = false,
                Message = "Gemini API key not configured. Generated rule-based templates.",
                Templates = fallbackTemplates
            };
        }

        try
        {
            var aiTemplates = await GenerateGeminiTemplatesAsync(room, currentFurniture, boundedTemplateCount, apiKey, cancellationToken);
            if (aiTemplates.Count == 0)
            {
                return new StudyRoomTemplateResponseDto
                {
                    UsedAi = false,
                    Message = "Gemini could not return valid layouts. Generated rule-based templates.",
                    Templates = fallbackTemplates
                };
            }

            return new StudyRoomTemplateResponseDto
            {
                UsedAi = true,
                Message = "AI templates generated from your room size and current furniture set.",
                Templates = aiTemplates
            };
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Gemini template generation failed. Using fallback templates.");
            return new StudyRoomTemplateResponseDto
            {
                UsedAi = false,
                Message = "AI generation failed. Generated rule-based templates.",
                Templates = fallbackTemplates
            };
        }
    }

    private async Task<List<StudyRoomTemplateDto>> GenerateGeminiTemplatesAsync(
        StudyRoomLayout room,
        List<StudyRoomFurnitureItemDto> currentFurniture,
        int templateCount,
        string apiKey,
        CancellationToken cancellationToken)
    {
        var endpoint = $"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={apiKey}";

        var prompt = BuildPrompt(room, currentFurniture, templateCount);
        var requestPayload = new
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
                temperature = 0.4,
                topP = 0.9,
                maxOutputTokens = 2500
            }
        };

        using var request = new HttpRequestMessage(HttpMethod.Post, endpoint)
        {
            Content = new StringContent(JsonSerializer.Serialize(requestPayload), Encoding.UTF8, "application/json")
        };

        using var response = await _httpClient.SendAsync(request, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            throw new InvalidOperationException($"Gemini API error ({response.StatusCode}): {body}");
        }

        var candidateText = ExtractGeminiText(body);
        if (string.IsNullOrWhiteSpace(candidateText))
        {
            return new List<StudyRoomTemplateDto>();
        }

        var cleaned = StripMarkdownCodeFence(candidateText);
        using var doc = JsonDocument.Parse(cleaned);

        if (!doc.RootElement.TryGetProperty("templates", out var templatesElement) || templatesElement.ValueKind != JsonValueKind.Array)
        {
            return new List<StudyRoomTemplateDto>();
        }

        var templates = new List<StudyRoomTemplateDto>();
        var index = 1;
        foreach (var template in templatesElement.EnumerateArray())
        {
            var normalized = NormalizeTemplate(template, room, index++);
            if (normalized != null)
            {
                templates.Add(normalized);
            }
        }

        return templates;
    }

    private static string BuildPrompt(StudyRoomLayout room, List<StudyRoomFurnitureItemDto> currentFurniture, int templateCount)
    {
        var furnitureJson = JsonSerializer.Serialize(currentFurniture.Select(f => new
        {
            type = f.Type,
            length = f.Length,
            width = f.Width,
            hasPlug = f.HasPlug
        }));

                var sb = new StringBuilder();
                sb.AppendLine("You are a layout planning assistant.");
                sb.AppendLine($"Create {templateCount} different room layout templates as STRICT JSON only.");
                sb.AppendLine();
                sb.AppendLine("Room:");
                sb.AppendLine($"- width: {room.Width}");
                sb.AppendLine($"- height: {room.Height}");
                sb.AppendLine($"- shape: {room.Shape}");
                sb.AppendLine($"- entranceSide: {room.EntranceSide}");
                sb.AppendLine();
                sb.AppendLine("Furniture inventory (use same count and same types, keep dimensions):");
                sb.AppendLine(furnitureJson);
                sb.AppendLine();
                sb.AppendLine("Rules:");
                sb.AppendLine("- Keep all furniture inside room boundaries.");
                sb.AppendLine("- Keep readable spacing between items.");
                sb.AppendLine("- Use x/y as top-left coordinates in same pixel space.");
                sb.AppendLine("- rotation only 0,90,180,270.");
                sb.AppendLine("- Keep furniture realistic and not overlapping where possible.");
                sb.AppendLine("- Return valid JSON with this exact schema:");
                sb.AppendLine("{");
                sb.AppendLine("  \"templates\": [");
                sb.AppendLine("    {");
                sb.AppendLine("      \"name\": \"Template name\",");
                sb.AppendLine("      \"description\": \"Short description\",");
                sb.AppendLine("      \"furniture\": [");
                sb.AppendLine("        {");
                sb.AppendLine("          \"type\": \"one-side-2chair|double-side-2chair|double-side-3chair\",");
                sb.AppendLine("          \"length\": 90,");
                sb.AppendLine("          \"width\": 60,");
                sb.AppendLine("          \"x\": 100,");
                sb.AppendLine("          \"y\": 120,");
                sb.AppendLine("          \"rotation\": 0,");
                sb.AppendLine("          \"hasPlug\": false,");
                sb.AppendLine("          \"label\": \"Table 1\"");
                sb.AppendLine("        }");
                sb.AppendLine("      ]");
                sb.AppendLine("    }");
                sb.AppendLine("  ]");
                sb.AppendLine("}");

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
                if (part.TryGetProperty("text", out var textValue) && textValue.ValueKind == JsonValueKind.String)
                {
                    return textValue.GetString() ?? string.Empty;
                }
            }
        }

        return string.Empty;
    }

    private static string StripMarkdownCodeFence(string input)
    {
        var text = input.Trim();
        if (!text.StartsWith("```") || !text.EndsWith("```"))
        {
            return text;
        }

        var firstLineBreak = text.IndexOf('\n');
        if (firstLineBreak < 0)
        {
            return text.Trim('`');
        }

        var inner = text[(firstLineBreak + 1)..];
        var lastFence = inner.LastIndexOf("```");
        return lastFence >= 0 ? inner[..lastFence].Trim() : inner.Trim();
    }

    private static StudyRoomTemplateDto? NormalizeTemplate(JsonElement element, StudyRoomLayout room, int index)
    {
        if (!element.TryGetProperty("furniture", out var furnitureElement) || furnitureElement.ValueKind != JsonValueKind.Array)
        {
            return null;
        }

        var furniture = new List<StudyRoomFurnitureItemDto>();
        var tableNumber = 1;
        foreach (var item in furnitureElement.EnumerateArray())
        {
            if (!item.TryGetProperty("type", out var typeEl) || typeEl.ValueKind != JsonValueKind.String)
            {
                continue;
            }

            var type = (typeEl.GetString() ?? string.Empty).Trim().ToLowerInvariant();
            if (!AllowedFurnitureTypes.Contains(type))
            {
                continue;
            }

            var length = Clamp(item.TryGetProperty("length", out var lengthEl) ? lengthEl.GetInt32() : GetDefaultSize(type).length, 60, 220);
            var width = Clamp(item.TryGetProperty("width", out var widthEl) ? widthEl.GetInt32() : GetDefaultSize(type).width, 50, 160);

            var x = Clamp(item.TryGetProperty("x", out var xEl) ? xEl.GetInt32() : 0, 0, Math.Max(0, room.Width - length));
            var y = Clamp(item.TryGetProperty("y", out var yEl) ? yEl.GetInt32() : 0, 0, Math.Max(0, room.Height - width));

            var rawRotation = item.TryGetProperty("rotation", out var rEl) ? rEl.GetInt32() : 0;
            var normalizedRotation = NormalizeRotation(rawRotation);

            var hasPlug = item.TryGetProperty("hasPlug", out var plugEl) && plugEl.ValueKind == JsonValueKind.True;
            var label = item.TryGetProperty("label", out var labelEl) && labelEl.ValueKind == JsonValueKind.String
                ? (labelEl.GetString() ?? string.Empty).Trim()
                : $"Table {tableNumber}";

            furniture.Add(new StudyRoomFurnitureItemDto
            {
                Id = $"tpl-{index}-{tableNumber}",
                Type = type,
                Length = length,
                Width = width,
                X = x,
                Y = y,
                Rotation = normalizedRotation,
                TableNumber = tableNumber,
                HasPlug = hasPlug,
                Label = string.IsNullOrWhiteSpace(label) ? $"Table {tableNumber}" : label
            });

            tableNumber++;
        }

        if (furniture.Count == 0)
        {
            return null;
        }

        var usedArea = furniture.Sum(item => item.Length * item.Width);
        var roomArea = Math.Max(1, room.Width * room.Height);

        var name = element.TryGetProperty("name", out var nameEl) && nameEl.ValueKind == JsonValueKind.String
            ? (nameEl.GetString() ?? $"AI Template {index}").Trim()
            : $"AI Template {index}";
        var description = element.TryGetProperty("description", out var descEl) && descEl.ValueKind == JsonValueKind.String
            ? (descEl.GetString() ?? string.Empty).Trim()
            : "AI-generated layout";

        return new StudyRoomTemplateDto
        {
            TemplateId = $"ai-{index}",
            Name = string.IsNullOrWhiteSpace(name) ? $"AI Template {index}" : name,
            Description = string.IsNullOrWhiteSpace(description) ? "AI-generated layout" : description,
            SpaceUsageRatio = Math.Round((decimal)usedArea / roomArea, 4),
            Furniture = furniture
        };
    }

    private static List<StudyRoomTemplateDto> GenerateFallbackTemplates(StudyRoomLayout room, List<StudyRoomFurnitureItemDto> currentFurniture, int templateCount)
    {
        var inventory = currentFurniture
            .Select((f, index) => new StudyRoomFurnitureItemDto
            {
                Id = $"base-{index + 1}",
                Type = f.Type,
                Length = f.Length > 0 ? f.Length : GetDefaultSize(f.Type).length,
                Width = f.Width > 0 ? f.Width : GetDefaultSize(f.Type).width,
                X = 0,
                Y = 0,
                Rotation = NormalizeRotation(f.Rotation),
                TableNumber = index + 1,
                HasPlug = f.HasPlug,
                Label = string.IsNullOrWhiteSpace(f.Label) ? $"Table {index + 1}" : f.Label
            })
            .ToList();

        var templates = new List<StudyRoomTemplateDto>();
        var builders = new Func<StudyRoomLayout, List<StudyRoomFurnitureItemDto>, StudyRoomTemplateDto>[]
        {
            BuildRowTemplate,
            BuildZigzagTemplate,
            BuildPerimeterTemplate
        };

        for (var i = 0; i < Math.Min(templateCount, builders.Length); i++)
        {
            templates.Add(builders[i](room, inventory));
        }

        return templates;
    }

    private static StudyRoomTemplateDto BuildRowTemplate(StudyRoomLayout room, List<StudyRoomFurnitureItemDto> inventory)
    {
        var placed = PlaceByPattern(room, inventory, horizontalSpacing: 28, verticalSpacing: 28, zigzag: false, perimeter: false);
        return BuildTemplate("fallback-row", "Balanced Rows", "Even rows with clear walkways.", room, placed);
    }

    private static StudyRoomTemplateDto BuildZigzagTemplate(StudyRoomLayout room, List<StudyRoomFurnitureItemDto> inventory)
    {
        var placed = PlaceByPattern(room, inventory, horizontalSpacing: 24, verticalSpacing: 32, zigzag: true, perimeter: false);
        return BuildTemplate("fallback-zigzag", "Zigzag Collaboration", "Alternating rows for better movement and collaboration.", room, placed);
    }

    private static StudyRoomTemplateDto BuildPerimeterTemplate(StudyRoomLayout room, List<StudyRoomFurnitureItemDto> inventory)
    {
        var placed = PlaceByPattern(room, inventory, horizontalSpacing: 22, verticalSpacing: 22, zigzag: false, perimeter: true);
        return BuildTemplate("fallback-perimeter", "Perimeter Focus", "Keeps center open by using edge-priority placement.", room, placed);
    }

    private static StudyRoomTemplateDto BuildTemplate(string id, string name, string description, StudyRoomLayout room, List<StudyRoomFurnitureItemDto> furniture)
    {
        var usedArea = furniture.Sum(item => item.Length * item.Width);
        var roomArea = Math.Max(1, room.Width * room.Height);
        return new StudyRoomTemplateDto
        {
            TemplateId = id,
            Name = name,
            Description = description,
            SpaceUsageRatio = Math.Round((decimal)usedArea / roomArea, 4),
            Furniture = furniture
        };
    }

    private static List<StudyRoomFurnitureItemDto> PlaceByPattern(
        StudyRoomLayout room,
        List<StudyRoomFurnitureItemDto> inventory,
        int horizontalSpacing,
        int verticalSpacing,
        bool zigzag,
        bool perimeter)
    {
        var result = new List<StudyRoomFurnitureItemDto>();
        var left = 20;
        var top = 20;
        var rowHeight = 0;
        var zigzagOffset = 0;

        foreach (var item in inventory)
        {
            var clone = new StudyRoomFurnitureItemDto
            {
                Id = item.Id,
                Type = item.Type,
                Length = item.Length,
                Width = item.Width,
                Rotation = item.Rotation,
                TableNumber = item.TableNumber,
                HasPlug = item.HasPlug,
                Label = item.Label,
            };

            if (perimeter)
            {
                // Edge-priority placement around room perimeter.
                var index = result.Count;
                var side = index % 4;
                switch (side)
                {
                    case 0:
                        clone.X = Clamp(20 + (index / 4) * (clone.Length + horizontalSpacing), 0, Math.Max(0, room.Width - clone.Length));
                        clone.Y = 20;
                        break;
                    case 1:
                        clone.X = Math.Max(0, room.Width - clone.Length - 20);
                        clone.Y = Clamp(20 + (index / 4) * (clone.Width + verticalSpacing), 0, Math.Max(0, room.Height - clone.Width));
                        break;
                    case 2:
                        clone.X = Clamp(20 + (index / 4) * (clone.Length + horizontalSpacing), 0, Math.Max(0, room.Width - clone.Length));
                        clone.Y = Math.Max(0, room.Height - clone.Width - 20);
                        break;
                    default:
                        clone.X = 20;
                        clone.Y = Clamp(20 + (index / 4) * (clone.Width + verticalSpacing), 0, Math.Max(0, room.Height - clone.Width));
                        break;
                }

                result.Add(clone);
                continue;
            }

            var currentX = left + (zigzag ? zigzagOffset : 0);
            if (currentX + clone.Length > room.Width - 20)
            {
                left = 20;
                top += rowHeight + verticalSpacing;
                rowHeight = 0;
                zigzagOffset = zigzag && zigzagOffset == 0 ? 32 : 0;
                currentX = left + (zigzag ? zigzagOffset : 0);
            }

            clone.X = Clamp(currentX, 0, Math.Max(0, room.Width - clone.Length));
            clone.Y = Clamp(top, 0, Math.Max(0, room.Height - clone.Width));
            left = clone.X + clone.Length + horizontalSpacing;
            rowHeight = Math.Max(rowHeight, clone.Width);

            result.Add(clone);
        }

        return result;
    }

    private static int NormalizeRotation(int value)
    {
        var normalized = ((value % 360) + 360) % 360;
        return normalized switch
        {
            < 45 => 0,
            < 135 => 90,
            < 225 => 180,
            < 315 => 270,
            _ => 0
        };
    }

    private static int Clamp(int value, int min, int max)
    {
        if (max < min)
        {
            return min;
        }

        return Math.Min(Math.Max(value, min), max);
    }

    private static (int length, int width) GetDefaultSize(string type)
    {
        return type switch
        {
            "one-side-2chair" => (90, 60),
            "double-side-2chair" => (90, 80),
            "double-side-3chair" => (120, 80),
            _ => (90, 60)
        };
    }
}
