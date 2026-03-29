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

            var mergedTemplates = MergeTemplates(aiTemplates, fallbackTemplates, boundedTemplateCount);

            return new StudyRoomTemplateResponseDto
            {
                UsedAi = true,
                Message = "AI templates generated and refined for full-room usage.",
                Templates = mergedTemplates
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

    private static List<StudyRoomTemplateDto> MergeTemplates(
        List<StudyRoomTemplateDto> aiTemplates,
        List<StudyRoomTemplateDto> fallbackTemplates,
        int limit)
    {
        var merged = new List<StudyRoomTemplateDto>();

        foreach (var template in aiTemplates)
        {
            if (merged.Count >= limit)
            {
                break;
            }

            merged.Add(template);
        }

        foreach (var template in fallbackTemplates)
        {
            if (merged.Count >= limit)
            {
                break;
            }

            if (merged.Any(item => item.TemplateId.Equals(template.TemplateId, StringComparison.OrdinalIgnoreCase)))
            {
                continue;
            }

            merged.Add(template);
        }

        return merged;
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
            if (templates.Count >= templateCount)
            {
                break;
            }

            var normalized = NormalizeTemplate(template, room, currentFurniture, index++);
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
                sb.AppendLine("- Keep the entrance lane clear so people can walk in from the entrance to room center.");
                sb.AppendLine("- Use ALL furniture from inventory and keep exact counts per table type.");
                sb.AppendLine("- Ensure layouts use room footprint efficiently by spreading tables across the whole usable space.");
                sb.AppendLine("- Use all three table categories when available: 2-chair, 4-chair, and 6-chair tables.");
                sb.AppendLine("- Spread placement across room area (avoid clustering in one corner).");
                sb.AppendLine("- Prioritize 6-chair near collaborative center zones, 4-chair in mid zones, 2-chair near edges.");
                sb.AppendLine("- Use x/y as top-left coordinates in same pixel space.");
                sb.AppendLine("- rotation only 0,90,180,270.");
                sb.AppendLine("- Keep furniture realistic and not overlapping where possible.");
                sb.AppendLine($"- Return exactly {templateCount} templates.");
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

    private static StudyRoomTemplateDto? NormalizeTemplate(JsonElement element, StudyRoomLayout room, List<StudyRoomFurnitureItemDto> currentFurniture, int index)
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

        if (!MatchesInventory(currentFurniture, furniture))
        {
            return null;
        }

        var entranceLane = GetEntranceLane(room, 18);
        if (furniture.Any(item => Intersects(item.X, item.Y, item.Length, item.Width, entranceLane)))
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
            .OrderByDescending(item => GetTablePriority(item.Type))
            .ThenByDescending(item => item.Length * item.Width)
            .ToList();

        var templates = new List<StudyRoomTemplateDto>();
        var builders = new Func<StudyRoomLayout, List<StudyRoomFurnitureItemDto>, StudyRoomTemplateDto>[]
        {
            BuildCollaborativeCoreTemplate,
            BuildBalancedRowsTemplate,
            BuildPerimeterFlowTemplate,
            BuildMaxCoverageTemplate,
            BuildStudyPodsTemplate
        };

        for (var i = 0; i < Math.Min(templateCount, builders.Length); i++)
        {
            templates.Add(builders[i](room, inventory));
        }

        return templates;
    }

    private static StudyRoomTemplateDto BuildCollaborativeCoreTemplate(StudyRoomLayout room, List<StudyRoomFurnitureItemDto> inventory)
    {
        var placed = PlaceBySlotGrid(room, inventory, xSpacing: 32, ySpacing: 30, lanePadding: 24, zigzag: false, perimeterBias: false, maximizeCoverage: false);
        return BuildTemplate("fallback-core", "Collaborative Core", "6-chair tables move toward center while keeping clear entrance flow.", room, placed);
    }

    private static StudyRoomTemplateDto BuildBalancedRowsTemplate(StudyRoomLayout room, List<StudyRoomFurnitureItemDto> inventory)
    {
        var placed = PlaceBySlotGrid(room, inventory, xSpacing: 28, ySpacing: 34, lanePadding: 22, zigzag: true, perimeterBias: false, maximizeCoverage: true);
        return BuildTemplate("fallback-rows", "Balanced Rows", "Alternating rows improve movement with mixed 2/4/6-chair zones.", room, placed);
    }

    private static StudyRoomTemplateDto BuildPerimeterFlowTemplate(StudyRoomLayout room, List<StudyRoomFurnitureItemDto> inventory)
    {
        var placed = PlaceBySlotGrid(room, inventory, xSpacing: 24, ySpacing: 24, lanePadding: 20, zigzag: false, perimeterBias: true, maximizeCoverage: true);
        return BuildTemplate("fallback-flow", "Perimeter Flow", "Uses room perimeter while keeping entrance-to-center circulation open.", room, placed);
    }

    private static StudyRoomTemplateDto BuildMaxCoverageTemplate(StudyRoomLayout room, List<StudyRoomFurnitureItemDto> inventory)
    {
        var placed = PlaceBySlotGrid(room, inventory, xSpacing: 20, ySpacing: 20, lanePadding: 20, zigzag: true, perimeterBias: false, maximizeCoverage: true);
        return BuildTemplate("fallback-coverage", "Max Coverage Grid", "Spreads inventory across the full room to maximize usable coverage.", room, placed);
    }

    private static StudyRoomTemplateDto BuildStudyPodsTemplate(StudyRoomLayout room, List<StudyRoomFurnitureItemDto> inventory)
    {
        var placed = PlaceBySlotGrid(room, inventory, xSpacing: 36, ySpacing: 28, lanePadding: 18, zigzag: true, perimeterBias: false, maximizeCoverage: true);
        return BuildTemplate("fallback-pods", "Study Pods", "Creates distributed pods while preserving wide movement channels.", room, placed);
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

    private static List<StudyRoomFurnitureItemDto> PlaceBySlotGrid(
        StudyRoomLayout room,
        List<StudyRoomFurnitureItemDto> inventory,
        int xSpacing,
        int ySpacing,
        int lanePadding,
        bool zigzag,
        bool perimeterBias,
        bool maximizeCoverage)
    {
        const int margin = 20;
        const int clearance = 8;

        var result = new List<StudyRoomFurnitureItemDto>();
        var lane = GetEntranceLane(room, lanePadding);

        var count = Math.Max(1, inventory.Count);
        var cols = Math.Max(1, (int)Math.Ceiling(Math.Sqrt((double)count * room.Width / Math.Max(1, room.Height))));
        var rows = Math.Max(1, (int)Math.Ceiling((double)count / cols));

        var usableWidth = Math.Max(100, room.Width - margin * 2);
        var usableHeight = Math.Max(100, room.Height - margin * 2);
        var stepX = Math.Max(40, usableWidth / cols);
        var stepY = Math.Max(40, usableHeight / rows);

        var slotCenters = new List<(int x, int y)>();
        for (var row = 0; row < rows; row++)
        {
            var rowOffset = zigzag && row % 2 == 1 ? stepX / 2 : 0;
            for (var col = 0; col < cols; col++)
            {
                var centerX = margin + col * stepX + stepX / 2 + rowOffset;
                var centerY = margin + row * stepY + stepY / 2;
                centerX = Clamp(centerX, margin, room.Width - margin);
                centerY = Clamp(centerY, margin, room.Height - margin);
                slotCenters.Add((centerX, centerY));
            }
        }

        if (maximizeCoverage)
        {
            slotCenters = OrderSlotsByCoverage(slotCenters);
        }
        else
        {
            slotCenters = perimeterBias
                ? slotCenters.OrderByDescending(point => DistanceFromCenter(point.x, point.y, room.Width, room.Height)).ToList()
                : slotCenters.OrderBy(point => DistanceFromCenter(point.x, point.y, room.Width, room.Height)).ToList();
        }

        foreach (var item in inventory.Select((f, i) => (f, i)))
        {
            var source = item.f;
            var clone = new StudyRoomFurnitureItemDto
            {
                Id = source.Id,
                Type = source.Type,
                Length = source.Length,
                Width = source.Width,
                Rotation = source.Rotation,
                TableNumber = item.i + 1,
                HasPlug = source.HasPlug,
                Label = string.IsNullOrWhiteSpace(source.Label) ? $"Table {item.i + 1}" : source.Label,
            };

            if (item.i >= slotCenters.Count)
            {
                slotCenters.Add((
                    Clamp(margin + (item.i % cols) * stepX + stepX / 2, margin, room.Width - margin),
                    Clamp(margin + (item.i / cols) * stepY + stepY / 2, margin, room.Height - margin)
                ));
            }

            var slot = slotCenters[item.i];
            var placed = TryPlaceFurniture(clone, slot.x, slot.y, room, lane, result, clearance, xSpacing, ySpacing);
            if (!placed)
            {
                // Last resort safe clamp to avoid out-of-bounds.
                clone.X = Clamp(slot.x - clone.Length / 2, margin, Math.Max(margin, room.Width - clone.Length - margin));
                clone.Y = Clamp(slot.y - clone.Width / 2, margin, Math.Max(margin, room.Height - clone.Width - margin));

                if (Intersects(clone.X, clone.Y, clone.Length, clone.Width, lane))
                {
                    ShiftOutOfLane(clone, lane, room, margin);
                }
            }

            // 6-chair and 4-chair tables should generally face entrance lane direction for readability.
            clone.Rotation = GetEntranceAwareRotation(room.EntranceSide, clone.Type);

            result.Add(clone);
        }

        return result;
    }

    private static List<(int x, int y)> OrderSlotsByCoverage(List<(int x, int y)> source)
    {
        if (source.Count <= 2)
        {
            return source;
        }

        var remaining = new List<(int x, int y)>(source);
        var ordered = new List<(int x, int y)>
        {
            remaining[0]
        };
        remaining.RemoveAt(0);

        while (remaining.Count > 0)
        {
            var bestIndex = 0;
            var bestMinDistance = double.MinValue;

            for (var index = 0; index < remaining.Count; index++)
            {
                var candidate = remaining[index];
                var minDistance = ordered.Min(existing => Distance(candidate.x, candidate.y, existing.x, existing.y));
                if (minDistance > bestMinDistance)
                {
                    bestMinDistance = minDistance;
                    bestIndex = index;
                }
            }

            ordered.Add(remaining[bestIndex]);
            remaining.RemoveAt(bestIndex);
        }

        return ordered;
    }

    private static bool TryPlaceFurniture(
        StudyRoomFurnitureItemDto item,
        int centerX,
        int centerY,
        StudyRoomLayout room,
        (int x, int y, int w, int h) lane,
        List<StudyRoomFurnitureItemDto> placed,
        int clearance,
        int xSpacing,
        int ySpacing)
    {
        var offsets = new List<(int x, int y)> { (0, 0) };
        var spreadX = Math.Max(24, xSpacing);
        var spreadY = Math.Max(24, ySpacing);

        for (var ring = 1; ring <= 4; ring++)
        {
            offsets.Add((ring * spreadX, 0));
            offsets.Add((-ring * spreadX, 0));
            offsets.Add((0, ring * spreadY));
            offsets.Add((0, -ring * spreadY));
            offsets.Add((ring * spreadX, ring * spreadY));
            offsets.Add((ring * spreadX, -ring * spreadY));
            offsets.Add((-ring * spreadX, ring * spreadY));
            offsets.Add((-ring * spreadX, -ring * spreadY));
        }

        foreach (var offset in offsets)
        {
            var x = Clamp(centerX - item.Length / 2 + offset.x, 20, Math.Max(20, room.Width - item.Length - 20));
            var y = Clamp(centerY - item.Width / 2 + offset.y, 20, Math.Max(20, room.Height - item.Width - 20));

            if (Intersects(x, y, item.Length, item.Width, lane))
            {
                continue;
            }

            if (placed.Any(other => IntersectsWithClearance(x, y, item.Length, item.Width, other.X, other.Y, other.Length, other.Width, clearance)))
            {
                continue;
            }

            item.X = x;
            item.Y = y;
            return true;
        }

        return false;
    }

    private static int GetEntranceAwareRotation(string entranceSide, string tableType)
    {
        var side = (entranceSide ?? "bottom").Trim().ToLowerInvariant();
        var type = (tableType ?? string.Empty).Trim().ToLowerInvariant();

        if (type == "one-side-2chair")
        {
            return side switch
            {
                "top" => 180,
                "right" => 270,
                "left" => 90,
                _ => 0
            };
        }

        return side is "left" or "right" ? 90 : 0;
    }

    private static void ShiftOutOfLane(StudyRoomFurnitureItemDto item, (int x, int y, int w, int h) lane, StudyRoomLayout room, int margin)
    {
        var moveX = lane.w > lane.h ? 0 : (item.X < room.Width / 2 ? -1 : 1) * (lane.w / 2 + 16);
        var moveY = lane.w > lane.h ? (item.Y < room.Height / 2 ? -1 : 1) * (lane.h / 2 + 16) : 0;
        item.X = Clamp(item.X + moveX, margin, Math.Max(margin, room.Width - item.Length - margin));
        item.Y = Clamp(item.Y + moveY, margin, Math.Max(margin, room.Height - item.Width - margin));
    }

    private static int GetTablePriority(string type)
    {
        return (type ?? string.Empty).Trim().ToLowerInvariant() switch
        {
            "double-side-3chair" => 3,
            "double-side-2chair" => 2,
            "one-side-2chair" => 1,
            _ => 0
        };
    }

    private static bool MatchesInventory(List<StudyRoomFurnitureItemDto> expected, List<StudyRoomFurnitureItemDto> actual)
    {
        if (expected.Count != actual.Count)
        {
            return false;
        }

        var expectedCounts = expected
            .GroupBy(item => (item.Type ?? string.Empty).Trim().ToLowerInvariant())
            .ToDictionary(group => group.Key, group => group.Count());
        var actualCounts = actual
            .GroupBy(item => (item.Type ?? string.Empty).Trim().ToLowerInvariant())
            .ToDictionary(group => group.Key, group => group.Count());

        return expectedCounts.Count == actualCounts.Count
               && expectedCounts.All(entry => actualCounts.TryGetValue(entry.Key, out var count) && count == entry.Value);
    }

    private static (int x, int y, int w, int h) GetEntranceLane(StudyRoomLayout room, int padding)
    {
        var side = (room.EntranceSide ?? "bottom").Trim().ToLowerInvariant();
        var laneWidth = Math.Max(80, room.Width / 4);
        var laneHeight = Math.Max(80, room.Height / 4);

        return side switch
        {
            "top" => (room.Width / 2 - laneWidth / 2, 0, laneWidth, room.Height / 2 + padding),
            "bottom" => (room.Width / 2 - laneWidth / 2, room.Height / 2 - padding, laneWidth, room.Height / 2 + padding),
            "left" => (0, room.Height / 2 - laneHeight / 2, room.Width / 2 + padding, laneHeight),
            "right" => (room.Width / 2 - padding, room.Height / 2 - laneHeight / 2, room.Width / 2 + padding, laneHeight),
            _ => (room.Width / 2 - laneWidth / 2, room.Height / 2 - padding, laneWidth, room.Height / 2 + padding)
        };
    }

    private static bool Intersects(int x, int y, int w, int h, (int x, int y, int w, int h) rect)
    {
        return x < rect.x + rect.w && x + w > rect.x && y < rect.y + rect.h && y + h > rect.y;
    }

    private static bool IntersectsWithClearance(int x1, int y1, int w1, int h1, int x2, int y2, int w2, int h2, int clearance)
    {
        return x1 < x2 + w2 + clearance
               && x1 + w1 + clearance > x2
               && y1 < y2 + h2 + clearance
               && y1 + h1 + clearance > y2;
    }

    private static double DistanceFromCenter(int x, int y, int roomWidth, int roomHeight)
    {
        var dx = x - roomWidth / 2.0;
        var dy = y - roomHeight / 2.0;
        return Math.Sqrt(dx * dx + dy * dy);
    }

    private static double Distance(int x1, int y1, int x2, int y2)
    {
        var dx = x1 - x2;
        var dy = y1 - y2;
        return Math.Sqrt((dx * dx) + (dy * dy));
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
